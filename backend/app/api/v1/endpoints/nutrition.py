from typing import Literal

from fastapi import APIRouter, Query

from ....api.deps import DbSession, CurrentUser
from ....core.exceptions import NotFoundException
from ....crud import ingredient_nutrition_crud, recipe_nutrition_crud, ingredient_crud, recipe_crud
from ....crud.nutrition import get_user_nutrition_summary, get_nutrition_recommendations
from ....schemas import (
    IngredientNutritionCreate,
    IngredientNutritionUpdate,
    IngredientNutritionResponse,
    RecipeNutritionDetail,
    NutritionPercentage,
)
from ....schemas.nutrition import (
    DAILY_RECOMMENDED,
    NutritionSummary,
    NutritionRecommendation,
)

router = APIRouter()


@router.get("/ingredients/{ingredient_id}", response_model=IngredientNutritionResponse)
def get_ingredient_nutrition(ingredient_id: int, db: DbSession):
    """재료별 영양 정보 조회"""
    nutrition = ingredient_nutrition_crud.get_by_ingredient_id(db, ingredient_id=ingredient_id)
    if not nutrition:
        raise NotFoundException("영양 정보가 없습니다")
    return nutrition


@router.post("/ingredients/{ingredient_id}", response_model=IngredientNutritionResponse, status_code=201)
def create_ingredient_nutrition(
    ingredient_id: int,
    nutrition_in: IngredientNutritionCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    """재료 영양 정보 등록"""
    ingredient = ingredient_crud.get(db, ingredient_id)
    if not ingredient:
        raise NotFoundException("재료를 찾을 수 없습니다")

    nutrition_in.ingredient_id = ingredient_id
    return ingredient_nutrition_crud.create_or_update(
        db, ingredient_id=ingredient_id, obj_in=nutrition_in
    )


@router.patch("/ingredients/{ingredient_id}", response_model=IngredientNutritionResponse)
def update_ingredient_nutrition(
    ingredient_id: int,
    nutrition_in: IngredientNutritionUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    """재료 영양 정보 수정"""
    nutrition = ingredient_nutrition_crud.get_by_ingredient_id(db, ingredient_id=ingredient_id)
    if not nutrition:
        raise NotFoundException("영양 정보가 없습니다")

    return ingredient_nutrition_crud.update(db, db_obj=nutrition, obj_in=nutrition_in)


@router.get("/recipes/{recipe_id}")
def get_recipe_nutrition(recipe_id: int, db: DbSession):
    """레시피 영양 정보 조회 (재료 기반 자동 계산)"""
    recipe = recipe_crud.get(db, recipe_id)
    if not recipe:
        raise NotFoundException("레시피를 찾을 수 없습니다")

    result = recipe_nutrition_crud.calculate_recipe_nutrition(db, recipe_id=recipe_id)
    if not result:
        raise NotFoundException("레시피 영양 정보를 계산할 수 없습니다")

    # 일일 권장량 대비 비율 계산
    daily_percentage = recipe_nutrition_crud.calculate_daily_percentage(result["per_serving"])

    return {
        "recipe_id": recipe_id,
        "servings": result["servings"],
        "per_serving": result["per_serving"],
        "total": result["total"],
        "daily_percentage": daily_percentage,
        "daily_recommended": DAILY_RECOMMENDED,
    }


@router.get("/recipes/{recipe_id}/per-serving")
def get_recipe_nutrition_per_serving(
    recipe_id: int,
    servings: int = Query(1, ge=1, le=20, description="인분 수"),
    db: DbSession = None,
):
    """레시피 영양 정보 (인분 수 조절)"""
    recipe = recipe_crud.get(db, recipe_id)
    if not recipe:
        raise NotFoundException("레시피를 찾을 수 없습니다")

    result = recipe_nutrition_crud.calculate_recipe_nutrition(db, recipe_id=recipe_id)
    if not result:
        raise NotFoundException("레시피 영양 정보를 계산할 수 없습니다")

    # 요청된 인분 수로 조절
    original_servings = result["servings"]
    multiplier = servings / original_servings

    adjusted = {
        k: round(v * multiplier, 2) for k, v in result["per_serving"].items()
    }

    daily_percentage = recipe_nutrition_crud.calculate_daily_percentage(adjusted)

    return {
        "recipe_id": recipe_id,
        "servings": servings,
        "nutrition": adjusted,
        "daily_percentage": daily_percentage,
    }


@router.get("/daily-recommended")
def get_daily_recommended():
    """일일 영양소 권장량 조회"""
    return {
        "recommended": DAILY_RECOMMENDED,
        "units": {
            "calories": "kcal",
            "protein": "g",
            "carbohydrates": "g",
            "fat": "g",
            "fiber": "g",
            "sodium": "mg",
            "sugar": "g",
        }
    }


# ===== 영양 대시보드 엔드포인트 =====

@router.get("/summary", response_model=NutritionSummary)
def get_nutrition_summary(
    current_user: CurrentUser,
    db: DbSession,
    period: Literal["week", "month"] = Query("week", description="기간 (week/month)"),
):
    """사용자의 기간별 영양 섭취 요약"""
    return get_user_nutrition_summary(db, user_id=current_user.id, period=period)


@router.get("/recommendations", response_model=list[NutritionRecommendation])
def get_recommendations(
    current_user: CurrentUser,
    db: DbSession,
    period: Literal["week", "month"] = Query("week", description="기간 (week/month)"),
):
    """부족한 영양소 기반 레시피 추천"""
    return get_nutrition_recommendations(db, user_id=current_user.id, period=period)