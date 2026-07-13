from decimal import Decimal
from pydantic import BaseModel, Field

from .base import TimestampSchema


# =============== Shopping Link (Admin) ===============

class ShoppingLinkBase(BaseModel):
    shop_type: str = Field(..., description="쇼핑몰 타입 (coupang, kurly, naver 등)")
    shop_name: str = Field(..., description="쇼핑몰 표시 이름")
    shop_url: str = Field(..., description="상품 링크")
    product_name: str | None = Field(None, description="상품명")
    price: Decimal | None = Field(None, description="가격")
    quantity: Decimal | None = Field(None, description="수량 (숫자)")
    unit: str | None = Field(None, description="단위 (g, kg, ml, L, 개, 팩 등)")
    is_active: bool = Field(True, description="활성화 여부")


class ShoppingLinkCreate(ShoppingLinkBase):
    ingredient_id: int = Field(..., description="재료 ID")


class ShoppingLinkUpdate(BaseModel):
    shop_type: str | None = None
    shop_name: str | None = None
    shop_url: str | None = None
    product_name: str | None = None
    price: Decimal | None = None
    quantity: Decimal | None = None
    unit: str | None = None
    is_active: bool | None = None


class ShoppingLinkResponse(ShoppingLinkBase, TimestampSchema):
    id: int
    ingredient_id: int
    ingredient_name: str | None = None

    class Config:
        from_attributes = True


class ShoppingLinkList(BaseModel):
    items: list[ShoppingLinkResponse]
    total: int


# =============== Cart Item (User) ===============

class CartItemBase(BaseModel):
    ingredient_id: int = Field(..., description="재료 ID")
    shopping_link_id: int | None = Field(None, description="선택한 쇼핑 링크 ID")
    quantity: int = Field(1, ge=1, description="수량")
    memo: str | None = Field(None, description="메모")


class CartItemCreate(CartItemBase):
    purchased_at: str | None = Field(None, description="구매일 (YYYY-MM-DD)")


class CartItemUpdate(BaseModel):
    shopping_link_id: int | None = None
    quantity: int | None = Field(None, ge=1)
    memo: str | None = None


class CartItemStatusUpdate(BaseModel):
    """장바구니 아이템 상태 업데이트"""
    status: str = Field(..., description="상태 (cart, purchased, shipping, in_fridge)")
    expiry_date: str | None = Field(None, description="유통기한 (YYYY-MM-DD)")


class CartItemResponse(TimestampSchema):
    id: int
    user_id: int
    ingredient_id: int
    ingredient_name: str
    ingredient_category: str | None = None
    shopping_link_id: int | None = None
    shopping_link: ShoppingLinkResponse | None = None
    quantity: int
    memo: str | None = None
    total_price: Decimal | None = None
    status: str = "cart"  # cart, purchased, shipping, in_fridge
    purchased_at: str | None = None
    expiry_date: str | None = None

    class Config:
        from_attributes = True


class CartItemList(BaseModel):
    items: list[CartItemResponse]
    total: int
    total_price: Decimal


# =============== Cart Summary ===============

class CartSummary(BaseModel):
    total_items: int
    total_price: Decimal
    items_by_shop: dict[str, list[CartItemResponse]]


class CartShopGroup(BaseModel):
    shop_type: str
    shop_name: str
    items: list[CartItemResponse]
    subtotal: Decimal


class CartByStatus(BaseModel):
    """상태별 장바구니 그룹"""
    cart: list[CartItemResponse] = []  # 장바구니
    purchased: list[CartItemResponse] = []  # 구매완료
    shipping: list[CartItemResponse] = []  # 배송중
    in_fridge: list[CartItemResponse] = []  # 냉장고


# =============== Shop Types ===============

class ShopTypeInfo(BaseModel):
    value: str
    display_name: str


class ShopTypeList(BaseModel):
    shops: list[ShopTypeInfo]


# =============== Cart Nutrition & Cost ===============

class CartNutritionSummary(BaseModel):
    """장바구니 영양정보 합계"""
    total_calories: Decimal = Decimal(0)
    total_carbohydrates: Decimal = Decimal(0)
    total_protein: Decimal = Decimal(0)
    total_fat: Decimal = Decimal(0)
    total_sodium: Decimal = Decimal(0)


class CartCostPerServing(BaseModel):
    """1인분당 비용 계산"""
    total_price: Decimal
    servings: int
    price_per_serving: Decimal
    items_count: int
