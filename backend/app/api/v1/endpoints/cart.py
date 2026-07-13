from decimal import Decimal
from datetime import datetime

from fastapi import APIRouter, HTTPException, Query, status

from app.api.deps import DbSession, CurrentUser, Pagination
from app.crud import shopping_link_crud, cart_item_crud
from app.models.cart import ShopType, CartItemStatus
from app.schemas.cart import (
    CartItemCreate,
    CartItemUpdate,
    CartItemStatusUpdate,
    CartItemResponse,
    CartItemList,
    CartSummary,
    CartByStatus,
    CartShopGroup,
    ShopTypeInfo,
    ShopTypeList,
    ShoppingLinkResponse,
    CartCostPerServing,
)

router = APIRouter()


@router.get("/shop-types", response_model=ShopTypeList)
def get_shop_types():
    """사용 가능한 쇼핑몰 목록"""
    shops = [
        ShopTypeInfo(value=shop_type, display_name=ShopType.get_display_name(shop_type))
        for shop_type in ShopType.all_types()
    ]
    return ShopTypeList(shops=shops)


@router.get("", response_model=CartItemList)
def get_cart(
    db: DbSession,
    current_user: CurrentUser,
):
    """내 장바구니 조회"""
    items = cart_item_crud.get_user_cart(db, user_id=current_user.id)
    total_price = Decimal(0)

    response_items = []
    for item in items:
        item_price = None
        if item.shopping_link and item.shopping_link.price:
            item_price = item.shopping_link.price * item.quantity
            total_price += item_price

        response_items.append(CartItemResponse(
            id=item.id,
            user_id=item.user_id,
            ingredient_id=item.ingredient_id,
            ingredient_name=item.ingredient.name if item.ingredient else "알 수 없음",
            ingredient_category=item.ingredient.category if item.ingredient else None,
            shopping_link_id=item.shopping_link_id,
            shopping_link=ShoppingLinkResponse(
                id=item.shopping_link.id,
                ingredient_id=item.shopping_link.ingredient_id,
                shop_type=item.shopping_link.shop_type,
                shop_name=item.shopping_link.shop_name,
                shop_url=item.shopping_link.shop_url,
                product_name=item.shopping_link.product_name,
                price=item.shopping_link.price,
                quantity=item.shopping_link.quantity,
                unit=item.shopping_link.unit,
                is_active=item.shopping_link.is_active,
                created_at=item.shopping_link.created_at,
                updated_at=item.shopping_link.updated_at,
            ) if item.shopping_link else None,
            quantity=item.quantity,
            memo=item.memo,
            total_price=item_price,
            created_at=item.created_at,
            updated_at=item.updated_at,
        ))

    return CartItemList(
        items=response_items,
        total=len(response_items),
        total_price=total_price,
    )


@router.get("/summary", response_model=CartSummary)
def get_cart_summary(
    db: DbSession,
    current_user: CurrentUser,
):
    """장바구니 요약 (쇼핑몰별 그룹화)"""
    grouped = cart_item_crud.get_cart_by_shop(db, user_id=current_user.id)
    total_price = cart_item_crud.get_cart_total(db, user_id=current_user.id)

    items_by_shop: dict[str, list[CartItemResponse]] = {}
    total_items = 0

    for shop_type, items in grouped.items():
        response_items = []
        for item in items:
            item_price = None
            if item.shopping_link and item.shopping_link.price:
                item_price = item.shopping_link.price * item.quantity

            response_items.append(CartItemResponse(
                id=item.id,
                user_id=item.user_id,
                ingredient_id=item.ingredient_id,
                ingredient_name=item.ingredient.name if item.ingredient else "알 수 없음",
                ingredient_category=item.ingredient.category if item.ingredient else None,
                shopping_link_id=item.shopping_link_id,
                shopping_link=ShoppingLinkResponse(
                    id=item.shopping_link.id,
                    ingredient_id=item.shopping_link.ingredient_id,
                    shop_type=item.shopping_link.shop_type,
                    shop_name=item.shopping_link.shop_name,
                    shop_url=item.shopping_link.shop_url,
                    product_name=item.shopping_link.product_name,
                    price=item.shopping_link.price,
                    unit=item.shopping_link.unit,
                    is_active=item.shopping_link.is_active,
                    created_at=item.shopping_link.created_at,
                    updated_at=item.shopping_link.updated_at,
                ) if item.shopping_link else None,
                quantity=item.quantity,
                memo=item.memo,
                total_price=item_price,
                created_at=item.created_at,
                updated_at=item.updated_at,
            ))
            total_items += 1

        items_by_shop[shop_type] = response_items

    return CartSummary(
        total_items=total_items,
        total_price=total_price,
        items_by_shop=items_by_shop,
    )


@router.get("/ingredient/{ingredient_id}/links", response_model=list[ShoppingLinkResponse])
def get_ingredient_shopping_links(
    ingredient_id: int,
    db: DbSession,
    current_user: CurrentUser,
):
    """재료의 쇼핑 링크 목록"""
    links = shopping_link_crud.get_by_ingredient(db, ingredient_id=ingredient_id)
    return [
        ShoppingLinkResponse(
            id=link.id,
            ingredient_id=link.ingredient_id,
            ingredient_name=link.ingredient.name if link.ingredient else None,
            shop_type=link.shop_type,
            shop_name=link.shop_name,
            shop_url=link.shop_url,
            product_name=link.product_name,
            price=link.price,
            quantity=link.quantity,
            unit=link.unit,
            is_active=link.is_active,
            created_at=link.created_at,
            updated_at=link.updated_at,
        )
        for link in links
    ]


@router.post("", response_model=CartItemResponse, status_code=status.HTTP_201_CREATED)
def add_to_cart(
    cart_item: CartItemCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    """장바구니에 추가"""
    item = cart_item_crud.add_to_cart(db, user_id=current_user.id, obj_in=cart_item)

    # Reload with relationships
    items = cart_item_crud.get_user_cart(db, user_id=current_user.id)
    item = next((i for i in items if i.id == item.id), None)

    if not item:
        raise HTTPException(status_code=404, detail="항목을 찾을 수 없습니다")

    item_price = None
    if item.shopping_link and item.shopping_link.price:
        item_price = item.shopping_link.price * item.quantity

    return CartItemResponse(
        id=item.id,
        user_id=item.user_id,
        ingredient_id=item.ingredient_id,
        ingredient_name=item.ingredient.name if item.ingredient else "알 수 없음",
        ingredient_category=item.ingredient.category if item.ingredient else None,
        shopping_link_id=item.shopping_link_id,
        shopping_link=ShoppingLinkResponse(
            id=item.shopping_link.id,
            ingredient_id=item.shopping_link.ingredient_id,
            shop_type=item.shopping_link.shop_type,
            shop_name=item.shopping_link.shop_name,
            shop_url=item.shopping_link.shop_url,
            product_name=item.shopping_link.product_name,
            price=item.shopping_link.price,
            quantity=item.shopping_link.quantity,
            unit=item.shopping_link.unit,
            is_active=item.shopping_link.is_active,
            created_at=item.shopping_link.created_at,
            updated_at=item.shopping_link.updated_at,
        ) if item.shopping_link else None,
        quantity=item.quantity,
        memo=item.memo,
        total_price=item_price,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.patch("/{item_id}", response_model=CartItemResponse)
def update_cart_item(
    item_id: int,
    update_data: CartItemUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    """장바구니 항목 수정"""
    from app.models.cart import CartItem
    item = db.get(CartItem, item_id)

    if not item or item.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="항목을 찾을 수 없습니다")

    item = cart_item_crud.update_cart_item(db, db_obj=item, obj_in=update_data)

    # Reload with relationships
    items = cart_item_crud.get_user_cart(db, user_id=current_user.id)
    item = next((i for i in items if i.id == item.id), None)

    if not item:
        raise HTTPException(status_code=404, detail="항목을 찾을 수 없습니다")

    item_price = None
    if item.shopping_link and item.shopping_link.price:
        item_price = item.shopping_link.price * item.quantity

    return CartItemResponse(
        id=item.id,
        user_id=item.user_id,
        ingredient_id=item.ingredient_id,
        ingredient_name=item.ingredient.name if item.ingredient else "알 수 없음",
        ingredient_category=item.ingredient.category if item.ingredient else None,
        shopping_link_id=item.shopping_link_id,
        shopping_link=ShoppingLinkResponse(
            id=item.shopping_link.id,
            ingredient_id=item.shopping_link.ingredient_id,
            shop_type=item.shopping_link.shop_type,
            shop_name=item.shopping_link.shop_name,
            shop_url=item.shopping_link.shop_url,
            product_name=item.shopping_link.product_name,
            price=item.shopping_link.price,
            quantity=item.shopping_link.quantity,
            unit=item.shopping_link.unit,
            is_active=item.shopping_link.is_active,
            created_at=item.shopping_link.created_at,
            updated_at=item.shopping_link.updated_at,
        ) if item.shopping_link else None,
        quantity=item.quantity,
        memo=item.memo,
        total_price=item_price,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_cart(
    item_id: int,
    db: DbSession,
    current_user: CurrentUser,
):
    """장바구니에서 제거"""
    success = cart_item_crud.remove_from_cart(db, user_id=current_user.id, item_id=item_id)
    if not success:
        raise HTTPException(status_code=404, detail="항목을 찾을 수 없습니다")


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(
    db: DbSession,
    current_user: CurrentUser,
):
    """장바구니 전체 비우기"""
    cart_item_crud.clear_cart(db, user_id=current_user.id)


# 헬퍼 함수 - CartItem을 CartItemResponse로 변환
def _item_to_response(item) -> CartItemResponse:
    item_price = None
    if item.shopping_link and item.shopping_link.price:
        item_price = item.shopping_link.price * item.quantity

    return CartItemResponse(
        id=item.id,
        user_id=item.user_id,
        ingredient_id=item.ingredient_id,
        ingredient_name=item.ingredient.name if item.ingredient else "알 수 없음",
        ingredient_category=item.ingredient.category if item.ingredient else None,
        shopping_link_id=item.shopping_link_id,
        shopping_link=ShoppingLinkResponse(
            id=item.shopping_link.id,
            ingredient_id=item.shopping_link.ingredient_id,
            shop_type=item.shopping_link.shop_type,
            shop_name=item.shopping_link.shop_name,
            shop_url=item.shopping_link.shop_url,
            product_name=item.shopping_link.product_name,
            price=item.shopping_link.price,
            quantity=item.shopping_link.quantity,
            unit=item.shopping_link.unit,
            is_active=item.shopping_link.is_active,
            created_at=item.shopping_link.created_at,
            updated_at=item.shopping_link.updated_at,
        ) if item.shopping_link else None,
        quantity=item.quantity,
        memo=item.memo,
        total_price=item_price,
        status=item.status,
        purchased_at=item.purchased_at,
        expiry_date=item.expiry_date,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.patch("/{item_id}/status", response_model=CartItemResponse)
def update_cart_item_status(
    item_id: int,
    status_update: CartItemStatusUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    """장바구니 아이템 상태 변경 (구매완료/배송중/냉장고)"""
    from app.models.cart import CartItem

    item = db.get(CartItem, item_id)
    if not item or item.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="항목을 찾을 수 없습니다")

    # 상태 유효성 검사
    valid_statuses = CartItemStatus.all_statuses()
    if status_update.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"유효하지 않은 상태입니다. 가능한 값: {', '.join(valid_statuses)}"
        )

    # 상태 업데이트
    item.status = status_update.status

    # 구매완료 시 구매 시간 기록
    if status_update.status == CartItemStatus.PURCHASED:
        item.purchased_at = datetime.now().isoformat()

    # 유통기한 설정 (냉장고 또는 배송중일 때)
    if status_update.expiry_date:
        item.expiry_date = status_update.expiry_date

    db.commit()
    db.refresh(item)

    # Reload with relationships
    items = cart_item_crud.get_user_cart(db, user_id=current_user.id)
    item = next((i for i in items if i.id == item.id), None)

    if not item:
        raise HTTPException(status_code=404, detail="항목을 찾을 수 없습니다")

    return _item_to_response(item)


@router.get("/by-status", response_model=CartByStatus)
def get_cart_by_status(
    db: DbSession,
    current_user: CurrentUser,
):
    """상태별 장바구니 조회"""
    items = cart_item_crud.get_user_cart(db, user_id=current_user.id)

    result = CartByStatus()
    for item in items:
        response = _item_to_response(item)
        if item.status == CartItemStatus.CART:
            result.cart.append(response)
        elif item.status == CartItemStatus.PURCHASED:
            result.purchased.append(response)
        elif item.status == CartItemStatus.SHIPPING:
            result.shipping.append(response)
        elif item.status == CartItemStatus.IN_FRIDGE:
            result.in_fridge.append(response)

    return result


@router.get("/cost-per-serving", response_model=CartCostPerServing)
def get_cost_per_serving(
    db: DbSession,
    current_user: CurrentUser,
    servings: int = Query(1, ge=1, description="인분 수"),
):
    """1인분당 비용 계산"""
    items = cart_item_crud.get_user_cart(db, user_id=current_user.id)

    # 장바구니 상태(cart)인 항목만 계산
    cart_items = [i for i in items if i.status == CartItemStatus.CART]

    total_price = Decimal(0)
    for item in cart_items:
        if item.shopping_link and item.shopping_link.price:
            total_price += item.shopping_link.price * item.quantity

    price_per_serving = total_price / servings if servings > 0 else Decimal(0)

    return CartCostPerServing(
        total_price=total_price,
        servings=servings,
        price_per_serving=price_per_serving,
        items_count=len(cart_items),
    )
