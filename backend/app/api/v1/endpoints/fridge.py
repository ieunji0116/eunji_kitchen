from typing import Optional
from fastapi import APIRouter, Query

from ....api.deps import DbSession, CurrentUser
from ....core.exceptions import NotFoundException
from ....crud import fridge_crud, substitute_crud, ingredient_crud
from ....schemas import (
    FridgeItemCreate,
    FridgeItemUpdate,
    FridgeItemResponse,
    FridgeSummary,
    SubstituteResponse,
)
from ....models import User

router = APIRouter()


def _format_fridge_item(item) -> dict:
    """FridgeItem을 응답 형식으로 변환"""
    return {
        "id": item.id,
        "ingredient_id": item.ingredient_id,
        "custom_name": item.custom_name,
        "quantity": item.quantity,
        "unit": item.unit,
        "purchase_date": item.purchase_date,
        "expiry_date": item.expiry_date,
        "storage_location": item.storage_location,
        "item_status": item.item_status,
        "memo": item.memo,
        "is_running_low": item.is_running_low,
        "created_at": item.created_at,
        "updated_at": item.updated_at,
        "ingredient": item.ingredient,
        "name": item.name,
    }


@router.get("/", response_model=list[FridgeItemResponse])
def get_fridge_items(
    db: DbSession,
    location: str | None = Query(None, description="보관 위치 필터 (냉장, 냉동, 실온)"),
):
    """냉장고 재료 목록 조회"""
    if location:
        items = fridge_crud.get_by_location(db, location=location)
    else:
        items = fridge_crud.get_all_with_ingredient(db)

    return [_format_fridge_item(item) for item in items]


@router.get("/summary", response_model=FridgeSummary)
def get_fridge_summary(db: DbSession):
    """냉장고 현황 요약"""
    return fridge_crud.get_summary(db)


@router.get("/expiring", response_model=list[FridgeItemResponse])
def get_expiring_items(
    db: DbSession,
    days: int = Query(3, ge=1, le=30, description="유통기한 임박 기준 일수"),
):
    """유통기한 임박 재료 조회"""
    items = fridge_crud.get_expiring_soon(db, days=days)
    return [{"name": item.name, **item.__dict__} for item in items]


@router.get("/expired", response_model=list[FridgeItemResponse])
def get_expired_items(db: DbSession):
    """유통기한 지난 재료 조회"""
    items = fridge_crud.get_expired(db)
    return [{"name": item.name, **item.__dict__} for item in items]


@router.get("/recommend-recipes")
def recommend_recipes(
    db: DbSession,
    min_match_ratio: float = Query(0.5, ge=0.1, le=1.0, description="최소 재료 매칭 비율"),
):
    """냉장고 털기 - 보유 재료로 만들 수 있는 레시피 추천"""
    results = fridge_crud.find_recipes_with_ingredients(db, min_match_ratio=min_match_ratio)

    return [
        {
            "recipe_id": r["recipe"].id,
            "recipe_title": r["recipe"].title,
            "recipe_image": r["recipe"].image_url,
            "cooking_time": r["recipe"].cooking_time,
            "difficulty": r["recipe"].difficulty,
            "match_ratio": round(r["match_ratio"] * 100),
            "matched_count": r["matched_count"],
            "total_ingredients": r["total_ingredients"],
            "missing_ingredients": r["missing_ingredients"],
        }
        for r in results
    ]


@router.get("/recommend-recipes/tiers")
def recommend_recipes_by_tiers(db: DbSession):
    """
    보유율별 레시피 추천
    - perfect: 100% 보유 (바로 만들 수 있음!)
    - almost: 80% 이상 (재료 조금만 더 있으면!)
    - partial: 60% 이상 (장보면 만들 수 있음)
    """
    tiers = fridge_crud.get_recipes_by_match_tiers(db)

    def format_result(r):
        return {
            "recipe_id": r["recipe"].id,
            "recipe_title": r["recipe"].title,
            "recipe_image": r["recipe"].image_url,
            "cooking_time": r["recipe"].cooking_time,
            "difficulty": r["recipe"].difficulty,
            "match_ratio": round(r["match_ratio"] * 100),
            "matched_count": r["matched_count"],
            "total_ingredients": r["total_ingredients"],
            "missing_ingredients": r["missing_ingredients"],
        }

    return {
        "perfect": [format_result(r) for r in tiers["perfect"]],
        "almost": [format_result(r) for r in tiers["almost"]],
        "partial": [format_result(r) for r in tiers["partial"]],
        "summary": {
            "perfect_count": len(tiers["perfect"]),
            "almost_count": len(tiers["almost"]),
            "partial_count": len(tiers["partial"]),
        }
    }


@router.post("/", response_model=FridgeItemResponse, status_code=201)
def add_fridge_item(item_in: FridgeItemCreate, db: DbSession):
    """냉장고에 재료 추가"""
    # 재료 이름으로 추가하는 경우 자동으로 ingredient 생성/연결
    if item_in.custom_name and not item_in.ingredient_id:
        ingredient = ingredient_crud.get_or_create(db, name=item_in.custom_name)
        item_in.ingredient_id = ingredient.id
        item_in.custom_name = None

    item = fridge_crud.create(db, obj_in=item_in)
    return _format_fridge_item(item)


@router.patch("/{item_id}", response_model=FridgeItemResponse)
def update_fridge_item(item_id: int, item_in: FridgeItemUpdate, db: DbSession):
    """냉장고 재료 수정"""
    item = fridge_crud.get(db, item_id)
    if not item:
        raise NotFoundException("재료를 찾을 수 없습니다")
    updated = fridge_crud.update(db, db_obj=item, obj_in=item_in)
    return {"name": updated.name, **updated.__dict__}


@router.delete("/{item_id}", status_code=204)
def remove_fridge_item(item_id: int, db: DbSession):
    """냉장고에서 재료 삭제"""
    item = fridge_crud.delete(db, id=item_id)
    if not item:
        raise NotFoundException("재료를 찾을 수 없습니다")


# 상태별 조회
@router.get("/by-status")
def get_fridge_items_by_status(db: DbSession):
    """상태별 냉장고 재료 조회 (in_fridge, shipping)"""
    items = fridge_crud.get_all_with_ingredient(db)

    result = {
        "in_fridge": [],
        "shipping": [],
    }

    for item in items:
        status = item.item_status or "in_fridge"
        if status in result:
            result[status].append(_format_fridge_item(item))

    return result


# 상태 업데이트
@router.patch("/{item_id}/status", response_model=FridgeItemResponse)
def update_fridge_item_status(
    item_id: int,
    status: str = Query(..., description="상태 (in_fridge, shipping)"),
    db: DbSession = None,
):
    """냉장고 재료 상태 변경"""
    item = fridge_crud.get(db, item_id)
    if not item:
        raise NotFoundException("재료를 찾을 수 없습니다")

    if status not in ["in_fridge", "shipping"]:
        raise NotFoundException("유효하지 않은 상태입니다")

    updated = fridge_crud.update(db, db_obj=item, obj_in={"item_status": status})
    return _format_fridge_item(updated)


# 대체 재료
@router.get("/substitutes/{ingredient_id}", response_model=list[SubstituteResponse])
def get_substitutes(ingredient_id: int, db: DbSession):
    """대체 재료 조회"""
    return substitute_crud.get_substitutes(db, ingredient_id=ingredient_id)


# ==================== 유통기한 임박 알림 + 소비 레시피 추천 ====================

@router.get("/expiring-alert")
def get_expiring_alert(
    db: DbSession,
    days: int = Query(3, ge=1, le=30, description="유통기한 임박 기준 일수"),
):
    """
    유통기한 임박 재료 알림 + 해당 재료를 사용하는 레시피 추천

    - 유통기한이 N일 이내인 재료 조회
    - 각 재료를 사용하는 레시피 자동 추천
    - "이 재료 먼저 써야 해요!" 기능
    """
    from sqlalchemy import select
    from sqlalchemy.orm import joinedload
    from ....models import Recipe, RecipeIngredient

    # 유통기한 임박 재료 조회
    expiring_items = fridge_crud.get_expiring_soon(db, days=days)

    if not expiring_items:
        return {
            "alert_count": 0,
            "message": "유통기한 임박 재료가 없습니다!",
            "items": [],
        }

    result_items = []
    for item in expiring_items:
        # 해당 재료를 사용하는 레시피 찾기
        recommended_recipes = []
        if item.ingredient_id:
            stmt = (
                select(RecipeIngredient)
                .options(joinedload(RecipeIngredient.recipe))
                .where(RecipeIngredient.ingredient_id == item.ingredient_id)
            )
            recipe_ingredients = list(db.scalars(stmt).all())

            for ri in recipe_ingredients:
                if ri.recipe:
                    recommended_recipes.append({
                        "recipe_id": ri.recipe.id,
                        "recipe_title": ri.recipe.title,
                        "recipe_image": ri.recipe.image_url,
                        "cooking_time": ri.recipe.cooking_time,
                        "difficulty": ri.recipe.difficulty,
                    })

        # 남은 일수 계산
        from datetime import date
        days_left = (item.expiry_date - date.today()).days if item.expiry_date else None

        result_items.append({
            "fridge_item": {
                "id": item.id,
                "name": item.name,
                "quantity": item.quantity,
                "unit": item.unit,
                "expiry_date": item.expiry_date,
                "days_left": days_left,
                "storage_location": item.storage_location,
            },
            "urgency": "urgent" if days_left and days_left <= 1 else "warning",
            "message": f"{'오늘까지!' if days_left == 0 else f'{days_left}일 남음'}" if days_left is not None else "",
            "recommended_recipes": recommended_recipes[:5],  # 최대 5개
        })

    # 긴급도 순으로 정렬 (남은 일수 적은 순)
    result_items.sort(key=lambda x: x["fridge_item"]["days_left"] or 999)

    return {
        "alert_count": len(result_items),
        "message": f"유통기한 {days}일 이내 재료가 {len(result_items)}개 있어요!",
        "items": result_items,
    }


@router.get("/use-first")
def get_use_first_suggestions(db: DbSession):
    """
    "먼저 사용해야 할 재료" 대시보드용

    - 유통기한 임박 재료 (3일 이내)
    - 유통기한 지난 재료
    - 각각에 대한 추천 레시피
    """
    from datetime import date

    expiring = fridge_crud.get_expiring_soon(db, days=3)
    expired = fridge_crud.get_expired(db)

    def format_item(item):
        days_left = (item.expiry_date - date.today()).days if item.expiry_date else None
        return {
            "id": item.id,
            "name": item.name,
            "quantity": item.quantity,
            "expiry_date": item.expiry_date,
            "days_left": days_left,
            "storage_location": item.storage_location,
        }

    return {
        "summary": {
            "expiring_count": len(expiring),
            "expired_count": len(expired),
            "total_alert": len(expiring) + len(expired),
        },
        "expiring_soon": [format_item(item) for item in expiring],
        "expired": [format_item(item) for item in expired],
        "tip": "유통기한 임박 재료로 오늘 요리를 계획해보세요!" if expiring else None,
    }
