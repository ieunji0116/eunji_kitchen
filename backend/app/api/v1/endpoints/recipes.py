from decimal import Decimal

from fastapi import APIRouter, Query

from ....api.deps import DbSession, Pagination, CurrentUser
from ....core.exceptions import NotFoundException
from ....crud import recipe_crud
from ....models import Recipe
from ....schemas import (
    RecipeCreate,
    RecipeUpdate,
    RecipeResponse,
    RecipeList,
    RecipeSearchParams,
    DifficultyType,
)

router = APIRouter()


def _calculate_recipe_totals(recipe: Recipe) -> dict:
    """레시피의 총 칼로리와 비용을 계산"""
    total_calories = Decimal(0)
    total_cost = Decimal(0)
    has_calories = False
    has_cost = False

    for ri in recipe.recipe_ingredients:
        ingredient = ri.ingredient
        if not ingredient:
            continue

        # amount 파싱 (예: "100", "2", "1/2")
        amount = Decimal(0)
        if ri.amount:
            try:
                # 분수 처리
                if "/" in ri.amount:
                    parts = ri.amount.split("/")
                    amount = Decimal(parts[0]) / Decimal(parts[1])
                else:
                    amount = Decimal(ri.amount)
            except:
                amount = Decimal(1)  # 파싱 실패 시 기본값

        # 칼로리 계산 (100g 기준 -> amount 기준)
        if ingredient.calories:
            has_calories = True
            # amount가 g 단위인 경우
            if ri.unit in ["g", "ml"]:
                total_calories += (ingredient.calories * amount) / 100
            elif ri.unit in ["kg", "L"]:
                total_calories += (ingredient.calories * amount * 1000) / 100
            else:
                # 개, 큰술 등은 대략 1개 = 30g으로 계산
                total_calories += (ingredient.calories * amount * 30) / 100

        # 비용 계산
        if ingredient.price_per_unit:
            has_cost = True
            price_unit = ingredient.price_unit or "100g"
            # 단위 변환
            if ri.unit in ["g", "ml"]:
                if "100g" in price_unit or "100ml" in price_unit:
                    total_cost += (ingredient.price_per_unit * amount) / 100
                elif "1kg" in price_unit or "1L" in price_unit:
                    total_cost += (ingredient.price_per_unit * amount) / 1000
                else:
                    total_cost += ingredient.price_per_unit * amount / 100
            elif ri.unit in ["kg", "L"]:
                if "100g" in price_unit or "100ml" in price_unit:
                    total_cost += ingredient.price_per_unit * amount * 10
                elif "1kg" in price_unit or "1L" in price_unit:
                    total_cost += ingredient.price_per_unit * amount
                else:
                    total_cost += ingredient.price_per_unit * amount
            else:
                # 개, 큰술 등
                total_cost += ingredient.price_per_unit * amount

    return {
        "total_calories": int(total_calories) if has_calories else None,
        "total_cost": int(total_cost) if has_cost else None,
    }


def _to_recipe_list(recipe: Recipe) -> dict:
    """Recipe 모델을 RecipeList 스키마로 변환 (칼로리/비용 포함)"""
    totals = _calculate_recipe_totals(recipe)
    return {
        "id": recipe.id,
        "title": recipe.title,
        "cooking_time": recipe.cooking_time,
        "difficulty": recipe.difficulty,
        "image_url": recipe.image_url,
        "category": recipe.category,
        "total_calories": totals["total_calories"],
        "total_cost": totals["total_cost"],
    }


@router.get("/", response_model=list[RecipeList])
def get_recipes(db: DbSession, pagination: Pagination):
    """레시피 목록 조회"""
    recipes = recipe_crud.get_multi_with_category(db, skip=pagination.skip, limit=pagination.limit)
    return [_to_recipe_list(r) for r in recipes]


@router.get("/search", response_model=list[RecipeList])
def search_recipes(
    db: DbSession,
    pagination: Pagination,
    keyword: str | None = Query(None, description="검색 키워드"),
    category_id: int | None = Query(None, description="카테고리 ID"),
    difficulty: DifficultyType | None = Query(None, description="난이도"),
    max_cooking_time: int | None = Query(None, ge=1, description="최대 조리 시간(분)"),
):
    """레시피 검색"""
    params = RecipeSearchParams(
        keyword=keyword,
        category_id=category_id,
        difficulty=difficulty,
        max_cooking_time=max_cooking_time,
    )
    recipes = recipe_crud.search(db, params=params, skip=pagination.skip, limit=pagination.limit)
    return [_to_recipe_list(r) for r in recipes]


@router.get("/{recipe_id}", response_model=RecipeResponse)
def get_recipe(recipe_id: int, db: DbSession):
    """레시피 상세 조회"""
    recipe = recipe_crud.get_with_details(db, recipe_id)
    if not recipe:
        raise NotFoundException("레시피를 찾을 수 없습니다")
    return recipe


@router.post("/", response_model=RecipeResponse, status_code=201)
def create_recipe(recipe_in: RecipeCreate, db: DbSession, current_user: CurrentUser):
    """레시피 생성"""
    return recipe_crud.create_with_details(db, obj_in=recipe_in, user_id=current_user.id)


@router.patch("/{recipe_id}", response_model=RecipeResponse)
def update_recipe(recipe_id: int, recipe_in: RecipeUpdate, db: DbSession):
    """레시피 수정"""
    recipe = recipe_crud.get(db, recipe_id)
    if not recipe:
        raise NotFoundException("레시피를 찾을 수 없습니다")
    return recipe_crud.update_with_details(db, db_obj=recipe, obj_in=recipe_in)


@router.delete("/{recipe_id}", status_code=204)
def delete_recipe(recipe_id: int, db: DbSession):
    """레시피 삭제"""
    recipe = recipe_crud.delete(db, id=recipe_id)
    if not recipe:
        raise NotFoundException("레시피를 찾을 수 없습니다")
