from sqlalchemy import select, func
from sqlalchemy.orm import Session, joinedload

from .base import CRUDBase
from .fridge import fridge_crud
from ..models import ShoppingList, ShoppingItem, MealPlan, MealPlanItem, RecipeIngredient
from ..models.shopping import INGREDIENT_CATEGORIES
from ..schemas import ShoppingListCreate, ShoppingListUpdate


class CRUDShoppingList(CRUDBase[ShoppingList, ShoppingListCreate, ShoppingListUpdate]):
    def get_with_items(self, db: Session, id: int) -> ShoppingList | None:
        stmt = (
            select(ShoppingList)
            .options(
                joinedload(ShoppingList.items).joinedload(ShoppingItem.ingredient)
            )
            .where(ShoppingList.id == id)
        )
        return db.scalar(stmt)

    def get_multi_with_counts(self, db: Session, *, skip: int = 0, limit: int = 20) -> list[dict]:
        """목록 조회 (아이템 수 포함)"""
        stmt = (
            select(ShoppingList)
            .order_by(ShoppingList.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        lists = list(db.scalars(stmt).all())

        results = []
        for sl in lists:
            total = len(sl.items) if sl.items else 0
            checked = sum(1 for item in sl.items if item.is_checked) if sl.items else 0
            results.append({
                "id": sl.id,
                "name": sl.name,
                "is_completed": sl.is_completed,
                "total_items": total,
                "checked_items": checked,
            })
        return results

    def get_grouped_by_category(self, db: Session, id: int) -> dict | None:
        """카테고리별로 그룹화된 장보기 목록"""
        shopping_list = self.get_with_items(db, id)
        if not shopping_list:
            return None

        categories = {}
        for item in shopping_list.items:
            cat = item.category or "기타"
            if cat not in categories:
                categories[cat] = []
            categories[cat].append(item)

        return {
            "id": shopping_list.id,
            "name": shopping_list.name,
            "is_completed": shopping_list.is_completed,
            "categories": [
                {"category": cat, "items": items}
                for cat, items in categories.items()
            ],
        }

    def generate_from_meal_plan(
        self,
        db: Session,
        *,
        meal_plan_id: int,
        name: str | None = None,
        exclude_fridge_items: bool = True,
    ) -> ShoppingList:
        """식단표 기반 장보기 목록 자동 생성"""
        # 식단표의 모든 레시피에서 재료 추출
        stmt = (
            select(MealPlanItem)
            .options(joinedload(MealPlanItem.recipe).joinedload(RecipeIngredient))
            .where(MealPlanItem.meal_plan_id == meal_plan_id)
        )
        meal_items = list(db.scalars(stmt).unique().all())

        # 재료 집계
        ingredients_needed = {}  # ingredient_id -> {name, total_amount, unit}

        for meal_item in meal_items:
            if not meal_item.recipe:
                continue
            for ri in meal_item.recipe.recipe_ingredients:
                if not ri.ingredient_id:
                    continue

                ing_id = ri.ingredient_id
                if ing_id not in ingredients_needed:
                    ingredients_needed[ing_id] = {
                        "ingredient_id": ing_id,
                        "name": ri.ingredient.name if ri.ingredient else "",
                        "amounts": [],
                        "unit": ri.unit,
                    }
                if ri.amount:
                    ingredients_needed[ing_id]["amounts"].append(ri.amount)

        # 냉장고에 있는 재료 제외
        if exclude_fridge_items:
            fridge_ids = set(fridge_crud.get_ingredient_ids(db))
            ingredients_needed = {
                k: v for k, v in ingredients_needed.items()
                if k not in fridge_ids
            }

        # 장보기 목록 생성
        meal_plan = db.get(MealPlan, meal_plan_id)
        list_name = name or f"{meal_plan.year}년 {meal_plan.month}월 장보기"

        shopping_list = ShoppingList(
            name=list_name,
            meal_plan_id=meal_plan_id,
        )
        db.add(shopping_list)
        db.flush()

        # 아이템 추가
        for ing_id, data in ingredients_needed.items():
            # 카테고리 자동 분류
            category = self._categorize_ingredient(data["name"])

            item = ShoppingItem(
                shopping_list_id=shopping_list.id,
                ingredient_id=ing_id,
                quantity=", ".join(data["amounts"]) if data["amounts"] else None,
                unit=data["unit"],
                category=category,
            )
            db.add(item)

        db.commit()
        db.refresh(shopping_list)
        return shopping_list

    def _categorize_ingredient(self, ingredient_name: str) -> str:
        """재료를 마트 코너별로 분류"""
        for category, ingredients in INGREDIENT_CATEGORIES.items():
            for ing in ingredients:
                if ing in ingredient_name:
                    return category
        return "기타"

    def toggle_item(self, db: Session, *, item_id: int) -> ShoppingItem | None:
        """아이템 체크/해제 토글"""
        item = db.get(ShoppingItem, item_id)
        if item:
            item.is_checked = not item.is_checked
            db.commit()
            db.refresh(item)
        return item

    def mark_in_fridge(self, db: Session, *, item_id: int, in_fridge: bool) -> ShoppingItem | None:
        """냉장고에 있음 표시"""
        item = db.get(ShoppingItem, item_id)
        if item:
            item.is_in_fridge = in_fridge
            db.commit()
            db.refresh(item)
        return item


shopping_list_crud = CRUDShoppingList(ShoppingList)
