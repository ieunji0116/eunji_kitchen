from fastapi import APIRouter

from ....api.deps import DbSession, Pagination
from ....core.exceptions import NotFoundException
from ....crud import shopping_list_crud
from ....schemas import (
    ShoppingListCreate,
    ShoppingListUpdate,
    ShoppingListResponse,
    ShoppingListList,
    ShoppingListGrouped,
    ShoppingItemCreate,
    ShoppingItemUpdate,
    GenerateShoppingListRequest,
)
from ....models import ShoppingItem

router = APIRouter()


@router.get("/", response_model=list[ShoppingListList])
def get_shopping_lists(db: DbSession, pagination: Pagination):
    """장보기 목록 리스트 조회"""
    return shopping_list_crud.get_multi_with_counts(db, skip=pagination.skip, limit=pagination.limit)


@router.get("/{list_id}", response_model=ShoppingListResponse)
def get_shopping_list(list_id: int, db: DbSession):
    """장보기 목록 상세 조회"""
    shopping_list = shopping_list_crud.get_with_items(db, list_id)
    if not shopping_list:
        raise NotFoundException("장보기 목록을 찾을 수 없습니다")

    # name 필드 추가
    items_with_name = []
    for item in shopping_list.items:
        item_dict = {
            "id": item.id,
            "ingredient_id": item.ingredient_id,
            "custom_name": item.custom_name,
            "quantity": item.quantity,
            "unit": item.unit,
            "category": item.category,
            "is_checked": item.is_checked,
            "is_in_fridge": item.is_in_fridge,
            "memo": item.memo,
            "ingredient": item.ingredient,
            "name": item.name,
        }
        items_with_name.append(item_dict)

    return {
        "id": shopping_list.id,
        "name": shopping_list.name,
        "meal_plan_id": shopping_list.meal_plan_id,
        "is_completed": shopping_list.is_completed,
        "created_at": shopping_list.created_at,
        "updated_at": shopping_list.updated_at,
        "items": items_with_name,
    }


@router.get("/{list_id}/grouped", response_model=ShoppingListGrouped)
def get_shopping_list_grouped(list_id: int, db: DbSession):
    """카테고리별로 그룹화된 장보기 목록"""
    result = shopping_list_crud.get_grouped_by_category(db, list_id)
    if not result:
        raise NotFoundException("장보기 목록을 찾을 수 없습니다")

    # name 필드 추가
    for category in result["categories"]:
        for item in category["items"]:
            if not hasattr(item, "name"):
                item.name = item.ingredient.name if item.ingredient else item.custom_name or ""

    return result


@router.post("/", response_model=ShoppingListResponse, status_code=201)
def create_shopping_list(list_in: ShoppingListCreate, db: DbSession):
    """장보기 목록 생성"""
    return shopping_list_crud.create(db, obj_in=list_in)


@router.post("/generate", response_model=ShoppingListResponse, status_code=201)
def generate_shopping_list(request: GenerateShoppingListRequest, db: DbSession):
    """식단표 기반 장보기 목록 자동 생성"""
    return shopping_list_crud.generate_from_meal_plan(
        db,
        meal_plan_id=request.meal_plan_id,
        name=request.name,
        exclude_fridge_items=request.exclude_fridge_items,
    )


@router.patch("/{list_id}", response_model=ShoppingListResponse)
def update_shopping_list(list_id: int, list_in: ShoppingListUpdate, db: DbSession):
    """장보기 목록 수정"""
    shopping_list = shopping_list_crud.get(db, list_id)
    if not shopping_list:
        raise NotFoundException("장보기 목록을 찾을 수 없습니다")
    return shopping_list_crud.update(db, db_obj=shopping_list, obj_in=list_in)


@router.delete("/{list_id}", status_code=204)
def delete_shopping_list(list_id: int, db: DbSession):
    """장보기 목록 삭제"""
    shopping_list = shopping_list_crud.delete(db, id=list_id)
    if not shopping_list:
        raise NotFoundException("장보기 목록을 찾을 수 없습니다")


# 아이템 관리
@router.post("/{list_id}/items", status_code=201)
def add_item(list_id: int, item_in: ShoppingItemCreate, db: DbSession):
    """장보기 목록에 아이템 추가"""
    shopping_list = shopping_list_crud.get(db, list_id)
    if not shopping_list:
        raise NotFoundException("장보기 목록을 찾을 수 없습니다")

    item = ShoppingItem(
        shopping_list_id=list_id,
        ingredient_id=item_in.ingredient_id,
        custom_name=item_in.custom_name,
        quantity=item_in.quantity,
        unit=item_in.unit,
        category=item_in.category,
        memo=item_in.memo,
    )
    db.add(item)
    db.commit()
    db.refresh(item)

    return {"id": item.id, "name": item.name, **item.__dict__}


@router.patch("/items/{item_id}/toggle")
def toggle_item(item_id: int, db: DbSession):
    """아이템 체크/해제 토글"""
    item = shopping_list_crud.toggle_item(db, item_id=item_id)
    if not item:
        raise NotFoundException("아이템을 찾을 수 없습니다")
    return {"id": item.id, "is_checked": item.is_checked}


@router.delete("/items/{item_id}", status_code=204)
def delete_item(item_id: int, db: DbSession):
    """아이템 삭제"""
    item = db.get(ShoppingItem, item_id)
    if not item:
        raise NotFoundException("아이템을 찾을 수 없습니다")
    db.delete(item)
    db.commit()
