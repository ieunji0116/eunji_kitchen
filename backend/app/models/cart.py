from typing import TYPE_CHECKING
from decimal import Decimal

from sqlalchemy import ForeignKey, String, Numeric, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BaseModel

if TYPE_CHECKING:
    from .user import User
    from .ingredient import Ingredient


class ShopType:
    """쇼핑몰 타입"""
    COUPANG = "coupang"
    KURLY = "kurly"
    NAVER = "naver"
    EMART = "emart"
    HOMEPLUS = "homeplus"
    OTHER = "other"

    @classmethod
    def get_display_name(cls, shop_type: str) -> str:
        names = {
            cls.COUPANG: "쿠팡",
            cls.KURLY: "마켓컬리",
            cls.NAVER: "네이버쇼핑",
            cls.EMART: "이마트몰",
            cls.HOMEPLUS: "홈플러스",
            cls.OTHER: "기타",
        }
        return names.get(shop_type, shop_type)

    @classmethod
    def all_types(cls) -> list[str]:
        return [cls.COUPANG, cls.KURLY, cls.NAVER, cls.EMART, cls.HOMEPLUS, cls.OTHER]


class CartItemStatus:
    """장바구니 아이템 상태"""
    CART = "cart"  # 장바구니에 담김
    PURCHASED = "purchased"  # 구매 완료
    SHIPPING = "shipping"  # 배송중
    IN_FRIDGE = "in_fridge"  # 냉장고에 보관

    @classmethod
    def get_display_name(cls, status: str) -> str:
        names = {
            cls.CART: "장바구니",
            cls.PURCHASED: "구매완료",
            cls.SHIPPING: "배송중",
            cls.IN_FRIDGE: "냉장고",
        }
        return names.get(status, status)

    @classmethod
    def all_statuses(cls) -> list[str]:
        return [cls.CART, cls.PURCHASED, cls.SHIPPING, cls.IN_FRIDGE]


class IngredientShoppingLink(BaseModel):
    """재료별 쇼핑몰 링크 (관리자가 관리)"""
    __tablename__ = "ingredient_shopping_links"

    ingredient_id: Mapped[int] = mapped_column(ForeignKey("ingredients.id", ondelete="CASCADE"), index=True)
    shop_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # coupang, kurly, naver 등
    shop_name: Mapped[str] = mapped_column(String(100), nullable=False)  # 표시 이름
    shop_url: Mapped[str] = mapped_column(Text, nullable=False)  # 상품 링크
    product_name: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 상품명
    price: Mapped[Decimal | None] = mapped_column(Numeric(10, 0), nullable=True)  # 가격
    unit: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 단위 (예: 1kg, 500g)
    is_active: Mapped[bool] = mapped_column(default=True)  # 활성화 여부

    # Relationships
    ingredient: Mapped["Ingredient"] = relationship()

    def __repr__(self) -> str:
        return f"<IngredientShoppingLink(id={self.id}, ingredient_id={self.ingredient_id}, shop={self.shop_type})>"


class CartItem(BaseModel):
    """사용자 장바구니 항목"""
    __tablename__ = "cart_items"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    ingredient_id: Mapped[int] = mapped_column(ForeignKey("ingredients.id", ondelete="CASCADE"), index=True)
    shopping_link_id: Mapped[int | None] = mapped_column(ForeignKey("ingredient_shopping_links.id", ondelete="SET NULL"), nullable=True)
    quantity: Mapped[int] = mapped_column(default=1)
    memo: Mapped[str | None] = mapped_column(Text, nullable=True)

    # 상태 관리
    status: Mapped[str] = mapped_column(String(20), default=CartItemStatus.CART, index=True)  # cart, purchased, shipping, in_fridge
    purchased_at: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 구매 일시
    expiry_date: Mapped[str | None] = mapped_column(String(20), nullable=True)  # 유통기한 (YYYY-MM-DD)

    # Relationships
    user: Mapped["User"] = relationship(back_populates="cart_items")
    ingredient: Mapped["Ingredient"] = relationship()
    shopping_link: Mapped["IngredientShoppingLink"] = relationship()

    def __repr__(self) -> str:
        return f"<CartItem(id={self.id}, user_id={self.user_id}, ingredient_id={self.ingredient_id}, status={self.status})>"

    @property
    def total_price(self) -> Decimal | None:
        """총 가격 계산"""
        if self.shopping_link and self.shopping_link.price:
            return self.shopping_link.price * self.quantity
        return None
