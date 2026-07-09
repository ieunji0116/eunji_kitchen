from fastapi import APIRouter

from ....api.deps import DbSession, Pagination
from ....core.exceptions import ConflictException, NotFoundException
from ....crud import category_crud
from ....schemas import CategoryCreate, CategoryUpdate, CategoryResponse, CategoryList

router = APIRouter()


@router.get("/", response_model=list[CategoryList])
def get_categories(db: DbSession, pagination: Pagination):
    """카테고리 목록 조회"""
    return category_crud.get_multi(db, skip=pagination.skip, limit=pagination.limit)


@router.get("/{category_id}", response_model=CategoryResponse)
def get_category(category_id: int, db: DbSession):
    """카테고리 상세 조회"""
    category = category_crud.get(db, category_id)
    if not category:
        raise NotFoundException("카테고리를 찾을 수 없습니다")
    return category


@router.post("/", response_model=CategoryResponse, status_code=201)
def create_category(category_in: CategoryCreate, db: DbSession):
    """카테고리 생성"""
    existing = category_crud.get_by_name(db, name=category_in.name)
    if existing:
        raise ConflictException("이미 존재하는 카테고리입니다")
    return category_crud.create(db, obj_in=category_in)


@router.patch("/{category_id}", response_model=CategoryResponse)
def update_category(category_id: int, category_in: CategoryUpdate, db: DbSession):
    """카테고리 수정"""
    category = category_crud.get(db, category_id)
    if not category:
        raise NotFoundException("카테고리를 찾을 수 없습니다")
    return category_crud.update(db, db_obj=category, obj_in=category_in)


@router.delete("/{category_id}", status_code=204)
def delete_category(category_id: int, db: DbSession):
    """카테고리 삭제"""
    category = category_crud.delete(db, id=category_id)
    if not category:
        raise NotFoundException("카테고리를 찾을 수 없습니다")
