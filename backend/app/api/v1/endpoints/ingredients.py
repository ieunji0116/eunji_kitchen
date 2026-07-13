from fastapi import APIRouter, Query
from pydantic import BaseModel

from ....api.deps import DbSession, Pagination
from ....core.exceptions import ConflictException, NotFoundException
from ....crud import ingredient_crud
from ....schemas import IngredientCreate, IngredientUpdate, IngredientResponse, IngredientSimple
from ....models.ingredient import INGREDIENT_CATEGORY_MAP

router = APIRouter()


class BulkIngredientCreate(BaseModel):
    names: list[str]


@router.get("/search", response_model=list[IngredientSimple])
def search_ingredients(
    db: DbSession,
    q: str = Query(..., min_length=1, description="검색어"),
    category: str | None = Query(None, description="카테고리 필터"),
    limit: int = Query(20, ge=1, le=50),
):
    """재료 검색 (자동완성)"""
    return ingredient_crud.search(db, keyword=q, category=category, limit=limit)


@router.get("/categories")
def get_categories(db: DbSession):
    """재료 카테고리 목록"""
    # DB에서 실제 사용된 카테고리
    used_categories = ingredient_crud.get_all_categories(db)
    # 미리 정의된 카테고리 맵
    return {
        "categories": list(INGREDIENT_CATEGORY_MAP.keys()),
        "used_categories": used_categories,
    }


@router.get("/popular", response_model=list[IngredientSimple])
def get_popular_ingredients(
    db: DbSession,
    limit: int = Query(20, ge=1, le=50),
):
    """인기 재료 (많이 사용된 순)"""
    return ingredient_crud.get_popular(db, limit=limit)


@router.get("/by-category/{category}", response_model=list[IngredientSimple])
def get_ingredients_by_category(
    category: str,
    db: DbSession,
):
    """카테고리별 재료 조회"""
    return ingredient_crud.get_by_category(db, category=category)


@router.get("/", response_model=list[IngredientSimple])
def get_ingredients(db: DbSession, pagination: Pagination):
    """재료 목록 조회"""
    return ingredient_crud.get_multi(db, skip=pagination.skip, limit=pagination.limit)


@router.get("/{ingredient_id}", response_model=IngredientResponse)
def get_ingredient(ingredient_id: int, db: DbSession):
    """재료 상세 조회"""
    ingredient = ingredient_crud.get(db, ingredient_id)
    if not ingredient:
        raise NotFoundException("재료를 찾을 수 없습니다")
    return ingredient


@router.post("/", response_model=IngredientResponse, status_code=201)
def create_ingredient(ingredient_in: IngredientCreate, db: DbSession):
    """재료 생성"""
    existing = ingredient_crud.get_by_name(db, name=ingredient_in.name)
    if existing:
        raise ConflictException("이미 존재하는 재료입니다")
    return ingredient_crud.get_or_create(db, name=ingredient_in.name)


@router.post("/bulk", response_model=list[IngredientResponse], status_code=201)
def bulk_create_ingredients(bulk_in: BulkIngredientCreate, db: DbSession):
    """여러 재료 일괄 생성"""
    return ingredient_crud.bulk_create(db, names=bulk_in.names)


@router.patch("/{ingredient_id}", response_model=IngredientResponse)
def update_ingredient(ingredient_id: int, ingredient_in: IngredientUpdate, db: DbSession):
    """재료 수정"""
    ingredient = ingredient_crud.get(db, ingredient_id)
    if not ingredient:
        raise NotFoundException("재료를 찾을 수 없습니다")
    return ingredient_crud.update(db, db_obj=ingredient, obj_in=ingredient_in)


@router.delete("/{ingredient_id}", status_code=204)
def delete_ingredient(ingredient_id: int, db: DbSession):
    """재료 삭제"""
    ingredient = ingredient_crud.delete(db, id=ingredient_id)
    if not ingredient:
        raise NotFoundException("재료를 찾을 수 없습니다")
