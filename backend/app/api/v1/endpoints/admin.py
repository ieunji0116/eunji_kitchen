from fastapi import APIRouter, HTTPException, Query, status

from app.api.deps import DbSession, CurrentAdmin, Pagination
from app.crud import shopping_link_crud, ingredient_crud, user
from app.models.cart import ShopType
from app.schemas.cart import (
    ShoppingLinkCreate,
    ShoppingLinkUpdate,
    ShoppingLinkResponse,
    ShoppingLinkList,
)
from app.schemas.user import UserResponse, UserList, AdminUserUpdate
from app.schemas.ingredient import IngredientWithNutrition, IngredientListWithNutrition, IngredientCreate, IngredientUpdate, IngredientResponse

router = APIRouter()


# =============== 쇼핑 링크 관리 ===============

@router.get("/shopping-links", response_model=ShoppingLinkList)
def get_shopping_links(
    db: DbSession,
    current_admin: CurrentAdmin,
    pagination: Pagination,
    search: str | None = Query(None, description="재료명 검색"),
):
    """쇼핑 링크 목록 조회 (관리자)"""
    items, total = shopping_link_crud.get_all_with_ingredient(
        db, skip=pagination.skip, limit=pagination.limit, search=search
    )

    return ShoppingLinkList(
        items=[
            ShoppingLinkResponse(
                id=item.id,
                ingredient_id=item.ingredient_id,
                ingredient_name=item.ingredient.name if item.ingredient else None,
                shop_type=item.shop_type,
                shop_name=item.shop_name,
                shop_url=item.shop_url,
                product_name=item.product_name,
                price=item.price,
                unit=item.unit,
                is_active=item.is_active,
                created_at=item.created_at,
                updated_at=item.updated_at,
            )
            for item in items
        ],
        total=total,
    )


@router.post("/shopping-links", response_model=ShoppingLinkResponse, status_code=status.HTTP_201_CREATED)
def create_shopping_link(
    link_data: ShoppingLinkCreate,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """쇼핑 링크 생성 (관리자)"""
    # 재료 존재 확인
    ingredient = ingredient_crud.get(db, id=link_data.ingredient_id)
    if not ingredient:
        raise HTTPException(status_code=404, detail="재료를 찾을 수 없습니다")

    link = shopping_link_crud.create_link(db, obj_in=link_data)

    # 쇼핑 링크의 가격 정보로 재료의 price_per_unit 업데이트
    if link_data.price and link_data.quantity and link_data.unit:
        price = link_data.price
        quantity = link_data.quantity
        unit = link_data.unit

        # 기준 단위당 가격 계산
        is_weight = unit in ["g", "kg", "ml", "L"]
        if is_weight:
            # g/ml 단위: 100g당/100ml당 가격 계산
            quantity_in_base = quantity
            if unit == "kg":
                quantity_in_base = quantity * 1000
            if unit == "L":
                quantity_in_base = quantity * 1000
            price_per_unit = (price / quantity_in_base) * 100
            price_unit = "100ml" if unit in ["ml", "L"] else "100g"
        else:
            # 개/팩/단 등: 1개당 가격 계산
            price_per_unit = price / quantity
            price_unit = f"1{unit}"

        # 재료 가격 정보 업데이트
        ingredient.price_per_unit = round(price_per_unit, 2)
        ingredient.price_unit = price_unit
        db.commit()
        db.refresh(ingredient)

    return ShoppingLinkResponse(
        id=link.id,
        ingredient_id=link.ingredient_id,
        ingredient_name=ingredient.name,
        shop_type=link.shop_type,
        shop_name=link.shop_name,
        shop_url=link.shop_url,
        product_name=link.product_name,
        price=link.price,
        unit=link.unit,
        is_active=link.is_active,
        created_at=link.created_at,
        updated_at=link.updated_at,
    )


@router.patch("/shopping-links/{link_id}", response_model=ShoppingLinkResponse)
def update_shopping_link(
    link_id: int,
    update_data: ShoppingLinkUpdate,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """쇼핑 링크 수정 (관리자)"""
    link = shopping_link_crud.get(db, id=link_id)
    if not link:
        raise HTTPException(status_code=404, detail="쇼핑 링크를 찾을 수 없습니다")

    link = shopping_link_crud.update_link(db, db_obj=link, obj_in=update_data)

    return ShoppingLinkResponse(
        id=link.id,
        ingredient_id=link.ingredient_id,
        ingredient_name=link.ingredient.name if link.ingredient else None,
        shop_type=link.shop_type,
        shop_name=link.shop_name,
        shop_url=link.shop_url,
        product_name=link.product_name,
        price=link.price,
        unit=link.unit,
        is_active=link.is_active,
        created_at=link.created_at,
        updated_at=link.updated_at,
    )


@router.delete("/shopping-links/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shopping_link(
    link_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """쇼핑 링크 삭제 (관리자)"""
    link = shopping_link_crud.get(db, id=link_id)
    if not link:
        raise HTTPException(status_code=404, detail="쇼핑 링크를 찾을 수 없습니다")

    shopping_link_crud.remove(db, id=link_id)


@router.get("/ingredients/{ingredient_id}/shopping-links", response_model=list[ShoppingLinkResponse])
def get_ingredient_shopping_links(
    ingredient_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """재료별 쇼핑 링크 조회 (관리자)"""
    ingredient = ingredient_crud.get(db, id=ingredient_id)
    if not ingredient:
        raise HTTPException(status_code=404, detail="재료를 찾을 수 없습니다")

    links = shopping_link_crud.get_by_ingredient(db, ingredient_id=ingredient_id, active_only=False)

    return [
        ShoppingLinkResponse(
            id=link.id,
            ingredient_id=link.ingredient_id,
            ingredient_name=ingredient.name,
            shop_type=link.shop_type,
            shop_name=link.shop_name,
            shop_url=link.shop_url,
            product_name=link.product_name,
            price=link.price,
            unit=link.unit,
            is_active=link.is_active,
            created_at=link.created_at,
            updated_at=link.updated_at,
        )
        for link in links
    ]


# =============== 재료 관리 ===============

@router.get("/ingredients", response_model=IngredientListWithNutrition)
def get_ingredients(
    db: DbSession,
    current_admin: CurrentAdmin,
    pagination: Pagination,
    search: str | None = Query(None, description="재료명 검색"),
    category: str | None = Query(None, description="카테고리 필터"),
):
    """재료 목록 조회 (관리자) - 영양정보 포함"""
    if search:
        items = ingredient_crud.search(db, keyword=search, category=category, limit=pagination.limit)
        total = ingredient_crud.count_with_filters(db, search=search, category=category)
    elif category:
        items = ingredient_crud.get_by_category(db, category=category)
        total = ingredient_crud.count_with_filters(db, category=category)
    else:
        items = ingredient_crud.get_multi(db, skip=pagination.skip, limit=pagination.limit)
        total = ingredient_crud.count(db)

    return IngredientListWithNutrition(
        items=[
            IngredientWithNutrition(
                id=item.id,
                name=item.name,
                category=item.category,
                serving_size=item.serving_size,
                calories=item.calories,
                carbohydrates=item.carbohydrates,
                protein=item.protein,
                fat=item.fat,
                sodium=item.sodium,
                sugar=item.sugar,
                fiber=item.fiber,
                saturated_fat=item.saturated_fat,
                cholesterol=item.cholesterol,
                price_per_unit=item.price_per_unit,
                price_unit=item.price_unit,
                default_unit=item.default_unit,
                created_at=item.created_at,
                updated_at=item.updated_at,
            )
            for item in items
        ],
        total=total,
    )


@router.post("/ingredients", response_model=IngredientResponse, status_code=status.HTTP_201_CREATED)
def create_ingredient(
    ingredient_data: IngredientCreate,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """재료 생성 (관리자)"""
    # 중복 확인
    existing = ingredient_crud.get_by_name(db, name=ingredient_data.name)
    if existing:
        raise HTTPException(status_code=400, detail="이미 존재하는 재료입니다")

    ingredient = ingredient_crud.create(db, obj_in=ingredient_data)

    return IngredientResponse(
        id=ingredient.id,
        name=ingredient.name,
        category=ingredient.category,
        created_at=ingredient.created_at,
        updated_at=ingredient.updated_at,
    )


@router.patch("/ingredients/{ingredient_id}", response_model=IngredientResponse)
def update_ingredient(
    ingredient_id: int,
    update_data: IngredientUpdate,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """재료 수정 (관리자)"""
    ingredient = ingredient_crud.get(db, id=ingredient_id)
    if not ingredient:
        raise HTTPException(status_code=404, detail="재료를 찾을 수 없습니다")

    ingredient = ingredient_crud.update(db, db_obj=ingredient, obj_in=update_data)

    return IngredientResponse(
        id=ingredient.id,
        name=ingredient.name,
        category=ingredient.category,
        created_at=ingredient.created_at,
        updated_at=ingredient.updated_at,
    )


@router.delete("/ingredients/{ingredient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ingredient(
    ingredient_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """재료 삭제 (관리자)"""
    ingredient = ingredient_crud.get(db, id=ingredient_id)
    if not ingredient:
        raise HTTPException(status_code=404, detail="재료를 찾을 수 없습니다")

    try:
        ingredient_crud.delete(db, id=ingredient_id)
    except Exception as e:
        # 외래키 제약조건 등으로 삭제 실패
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="이 재료는 레시피, 저장고, 장바구니 등에서 사용 중이어서 삭제할 수 없습니다. 먼저 해당 데이터를 삭제해주세요."
        )


# =============== 회원 관리 ===============

@router.get("/users", response_model=UserList)
def get_users(
    db: DbSession,
    current_admin: CurrentAdmin,
    pagination: Pagination,
    search: str | None = Query(None, description="이메일/사용자명 검색"),
    role: str | None = Query(None, description="역할 필터 (admin/user)"),
    grade: str | None = Query(None, description="등급 필터"),
    is_active: bool | None = Query(None, description="활성 상태 필터"),
):
    """회원 목록 조회 (관리자)"""
    users_list, total = user.get_multi_with_filters(
        db,
        skip=pagination.skip,
        limit=pagination.limit,
        search=search,
        role=role,
        grade=grade,
        is_active=is_active,
    )

    return UserList(
        users=[
            UserResponse(
                id=u.id,
                email=u.email,
                username=u.username,
                full_name=u.full_name,
                profile_image=u.profile_image,
                role=u.role,
                grade=u.grade,
                is_active=u.is_active,
                is_verified=u.is_verified,
                total_recipes=u.total_recipes,
                total_cooking_count=u.total_cooking_count,
                created_at=u.created_at,
                updated_at=u.updated_at,
            )
            for u in users_list
        ],
        total=total,
        page=(pagination.skip // pagination.limit) + 1,
        per_page=pagination.limit,
    )


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """회원 상세 조회 (관리자)"""
    target_user = user.get(db, id=user_id)
    if not target_user:
        raise HTTPException(status_code=404, detail="사용자를 찾을 수 없습니다")

    return UserResponse(
        id=target_user.id,
        email=target_user.email,
        username=target_user.username,
        full_name=target_user.full_name,
        profile_image=target_user.profile_image,
        role=target_user.role,
        grade=target_user.grade,
        is_active=target_user.is_active,
        is_verified=target_user.is_verified,
        total_recipes=target_user.total_recipes,
        total_cooking_count=target_user.total_cooking_count,
        created_at=target_user.created_at,
        updated_at=target_user.updated_at,
    )


@router.patch("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    update_data: AdminUserUpdate,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """회원 정보 수정 (관리자)"""
    target_user = user.get(db, id=user_id)
    if not target_user:
        raise HTTPException(status_code=404, detail="사용자를 찾을 수 없습니다")

    # 자기 자신의 관리자 권한은 삭제 불가
    if target_user.id == current_admin.id and update_data.role and update_data.role != "admin":
        raise HTTPException(status_code=400, detail="자신의 관리자 권한은 변경할 수 없습니다")

    target_user = user.admin_update(db, db_obj=target_user, obj_in=update_data)

    return UserResponse(
        id=target_user.id,
        email=target_user.email,
        username=target_user.username,
        full_name=target_user.full_name,
        profile_image=target_user.profile_image,
        role=target_user.role,
        grade=target_user.grade,
        is_active=target_user.is_active,
        is_verified=target_user.is_verified,
        total_recipes=target_user.total_recipes,
        total_cooking_count=target_user.total_cooking_count,
        created_at=target_user.created_at,
        updated_at=target_user.updated_at,
    )


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """회원 삭제 (관리자)"""
    if user_id == current_admin.id:
        raise HTTPException(status_code=400, detail="자기 자신은 삭제할 수 없습니다")

    target_user = user.get(db, id=user_id)
    if not target_user:
        raise HTTPException(status_code=404, detail="사용자를 찾을 수 없습니다")

    user.remove(db, id=user_id)
