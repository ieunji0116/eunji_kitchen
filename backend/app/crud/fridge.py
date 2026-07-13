from datetime import date, timedelta

from sqlalchemy import select, and_, or_
from sqlalchemy.orm import Session, joinedload

from .base import CRUDBase
from ..models import FridgeItem, SubstituteIngredient, Recipe, RecipeIngredient
from ..schemas import FridgeItemCreate, FridgeItemUpdate


class CRUDFridge(CRUDBase[FridgeItem, FridgeItemCreate, FridgeItemUpdate]):
    def get_all_with_ingredient(self, db: Session) -> list[FridgeItem]:
        stmt = (
            select(FridgeItem)
            .options(joinedload(FridgeItem.ingredient))
            .order_by(FridgeItem.expiry_date.asc().nullslast())
        )
        return list(db.scalars(stmt).all())

    def get_by_location(self, db: Session, *, location: str) -> list[FridgeItem]:
        stmt = (
            select(FridgeItem)
            .options(joinedload(FridgeItem.ingredient))
            .where(FridgeItem.storage_location == location)
            .order_by(FridgeItem.expiry_date.asc().nullslast())
        )
        return list(db.scalars(stmt).all())

    def get_expiring_soon(self, db: Session, *, days: int = 3) -> list[FridgeItem]:
        """유통기한이 임박한 재료"""
        threshold = date.today() + timedelta(days=days)
        stmt = (
            select(FridgeItem)
            .options(joinedload(FridgeItem.ingredient))
            .where(
                and_(
                    FridgeItem.expiry_date != None,
                    FridgeItem.expiry_date <= threshold,
                    FridgeItem.expiry_date >= date.today(),
                )
            )
            .order_by(FridgeItem.expiry_date.asc())
        )
        return list(db.scalars(stmt).all())

    def get_expired(self, db: Session) -> list[FridgeItem]:
        """유통기한 지난 재료"""
        stmt = (
            select(FridgeItem)
            .options(joinedload(FridgeItem.ingredient))
            .where(
                and_(
                    FridgeItem.expiry_date != None,
                    FridgeItem.expiry_date < date.today(),
                )
            )
            .order_by(FridgeItem.expiry_date.asc())
        )
        return list(db.scalars(stmt).all())

    def get_summary(self, db: Session) -> dict:
        """냉장고 현황 요약"""
        all_items = self.get_all_with_ingredient(db)
        today = date.today()
        threshold = today + timedelta(days=3)

        summary = {
            "total_items": len(all_items),
            "expiring_soon": 0,
            "expired": 0,
            "running_low": 0,
            "by_location": {},
            "by_status": {"in_fridge": 0, "shipping": 0},
        }

        for item in all_items:
            # 유통기한 체크
            if item.expiry_date:
                if item.expiry_date < today:
                    summary["expired"] += 1
                elif item.expiry_date <= threshold:
                    summary["expiring_soon"] += 1

            # 부족한 재료
            if item.is_running_low:
                summary["running_low"] += 1

            # 보관 위치별
            location = item.storage_location or "기타"
            summary["by_location"][location] = summary["by_location"].get(location, 0) + 1

            # 상태별
            status = item.item_status or "in_fridge"
            if status in summary["by_status"]:
                summary["by_status"][status] += 1

        return summary

    def get_ingredient_ids(self, db: Session) -> list[int]:
        """냉장고에 있는 재료 ID 목록"""
        stmt = select(FridgeItem.ingredient_id).where(FridgeItem.ingredient_id != None)
        return list(db.scalars(stmt).all())

    def find_recipes_with_ingredients(
        self,
        db: Session,
        *,
        min_match_ratio: float = 0.5,
        user_id: int | None = None,
    ) -> list[dict]:
        """냉장고 재료로 만들 수 있는 레시피 추천 (냉장고 털기)"""
        fridge_ingredient_ids = set(self.get_ingredient_ids(db, user_id=user_id))

        if not fridge_ingredient_ids:
            return []

        # 모든 레시피와 재료 조회 (공개 레시피 또는 본인 레시피)
        stmt = (
            select(Recipe)
            .options(
                joinedload(Recipe.recipe_ingredients).joinedload(RecipeIngredient.ingredient)
            )
        )

        if user_id:
            stmt = stmt.where(
                or_(Recipe.is_public == True, Recipe.user_id == user_id)
            )

        recipes = list(db.scalars(stmt).unique().all())

        results = []
        for recipe in recipes:
            if not recipe.recipe_ingredients:
                continue

            # 필수 재료만 (is_optional 제외)
            required_ingredients = [
                ri for ri in recipe.recipe_ingredients
                if ri.ingredient_id and not ri.is_optional
            ]
            if not required_ingredients:
                continue

            required_ids = {ri.ingredient_id for ri in required_ingredients}

            # 보유한 재료 비율 계산
            matched = required_ids & fridge_ingredient_ids
            match_ratio = len(matched) / len(required_ids) if required_ids else 0

            if match_ratio >= min_match_ratio:
                # 부족한 재료 상세 정보
                missing_ids = required_ids - fridge_ingredient_ids
                missing_ingredients = [
                    {
                        "id": ri.ingredient_id,
                        "name": ri.ingredient.name if ri.ingredient else "알 수 없음",
                        "amount": ri.amount,
                        "unit": ri.unit,
                    }
                    for ri in required_ingredients
                    if ri.ingredient_id in missing_ids
                ]

                results.append({
                    "recipe": recipe,
                    "match_ratio": match_ratio,
                    "matched_count": len(matched),
                    "total_ingredients": len(required_ids),
                    "missing_ingredients": missing_ingredients,
                })

        # 매칭률 높은 순으로 정렬
        results.sort(key=lambda x: x["match_ratio"], reverse=True)
        return results

    def get_recipes_by_match_tiers(
        self,
        db: Session,
        *,
        user_id: int | None = None,
    ) -> dict:
        """
        보유율별 레시피 분류
        - perfect: 100% (바로 만들 수 있음)
        - almost: 80% 이상 (재료 조금만 더 있으면)
        - partial: 60% 이상 (장보면 만들 수 있음)
        """
        all_results = self.find_recipes_with_ingredients(
            db, min_match_ratio=0.6, user_id=user_id
        )

        tiers = {
            "perfect": [],  # 100%
            "almost": [],   # 80-99%
            "partial": [],  # 60-79%
        }

        for result in all_results:
            ratio = result["match_ratio"]
            if ratio >= 1.0:
                tiers["perfect"].append(result)
            elif ratio >= 0.8:
                tiers["almost"].append(result)
            else:
                tiers["partial"].append(result)

        return tiers

    def get_ingredient_ids(self, db: Session, user_id: int | None = None) -> list[int]:
        """냉장고에 있는 재료 ID 목록"""
        stmt = select(FridgeItem.ingredient_id).where(FridgeItem.ingredient_id != None)
        if user_id:
            stmt = stmt.where(FridgeItem.user_id == user_id)
        return list(db.scalars(stmt).all())


class CRUDSubstitute(CRUDBase[SubstituteIngredient, dict, dict]):
    def get_substitutes(self, db: Session, *, ingredient_id: int) -> list[SubstituteIngredient]:
        """특정 재료의 대체 재료 목록"""
        stmt = (
            select(SubstituteIngredient)
            .options(
                joinedload(SubstituteIngredient.original),
                joinedload(SubstituteIngredient.substitute),
            )
            .where(SubstituteIngredient.original_ingredient_id == ingredient_id)
        )
        return list(db.scalars(stmt).all())


fridge_crud = CRUDFridge(FridgeItem)
substitute_crud = CRUDSubstitute(SubstituteIngredient)
