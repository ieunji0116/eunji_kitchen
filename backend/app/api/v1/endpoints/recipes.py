from fastapi import APIRouter, Query

from ....api.deps import DbSession, Pagination
from ....core.exceptions import NotFoundException
from ....crud import recipe_crud
from ....schemas import (
    RecipeCreate,
    RecipeUpdate,
    RecipeResponse,
    RecipeList,
    RecipeSearchParams,
    DifficultyType,
)

router = APIRouter()


@router.get("/", response_model=list[RecipeList])
def get_recipes(db: DbSession, pagination: Pagination):
    """레시피 목록 조회"""
    return recipe_crud.get_multi_with_category(db, skip=pagination.skip, limit=pagination.limit)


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
    return recipe_crud.search(db, params=params, skip=pagination.skip, limit=pagination.limit)


@router.get("/{recipe_id}", response_model=RecipeResponse)
def get_recipe(recipe_id: int, db: DbSession):
    """레시피 상세 조회"""
    recipe = recipe_crud.get_with_details(db, recipe_id)
    if not recipe:
        raise NotFoundException("레시피를 찾을 수 없습니다")
    return recipe


@router.post("/", response_model=RecipeResponse, status_code=201)
def create_recipe(recipe_in: RecipeCreate, db: DbSession):
    """레시피 생성"""
    return recipe_crud.create_with_details(db, obj_in=recipe_in)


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
