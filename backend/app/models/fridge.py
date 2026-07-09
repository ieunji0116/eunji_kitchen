from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BaseModel
from ..core.database import Base

if TYPE_CHECKING:
    from .ingredient import Ingredient
    from .user import User


class FridgeItemStatus:
    """냉장고 아이템 상태"""
    IN_FRIDGE = "in_fridge"  # 냉장고에 보관중
    SHIPPING = "shipping"  # 배송중

    @classmethod
    def get_display_name(cls, status: str) -> str:
        names = {
            cls.IN_FRIDGE: "보관중",
            cls.SHIPPING: "배송중",
        }
        return names.get(status, status)


class FridgeItem(BaseModel):
    """냉장고 재료 관리"""
    __tablename__ = "fridge_items"

    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    ingredient_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("ingredients.id"), nullable=True)
    custom_name: Mapped[str | None] = mapped_column(String(100), nullable=True)  # 재료 DB에 없는 경우

    quantity: Mapped[str | None] = mapped_column(String(50), nullable=True)
    unit: Mapped[str | None] = mapped_column(String(20), nullable=True)

    purchase_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    storage_location: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 냉장, 냉동, 실온
    item_status: Mapped[str] = mapped_column(String(20), default=FridgeItemStatus.IN_FRIDGE, index=True)  # in_fridge, shipping
    memo: Mapped[str | None] = mapped_column(Text, nullable=True)

    is_running_low: Mapped[bool] = mapped_column(Boolean, default=False)  # 부족한 재료 표시

    # Relationships
    owner: Mapped["User | None"] = relationship(back_populates="fridge_items")
    ingredient: Mapped["Ingredient | None"] = relationship()

    @property
    def name(self) -> str:
        if self.ingredient:
            return self.ingredient.name
        return self.custom_name or ""

    def __repr__(self) -> str:
        return f"<FridgeItem(id={self.id}, name={self.name})>"


class SubstituteIngredient(Base):
    """대체 재료 정보"""
    __tablename__ = "substitute_ingredients"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    original_ingredient_id: Mapped[int] = mapped_column(Integer, ForeignKey("ingredients.id"), nullable=False)
    substitute_ingredient_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("ingredients.id"), nullable=True)

    substitute_name: Mapped[str | None] = mapped_column(String(100), nullable=True)  # 재료 DB에 없는 경우
    ratio: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 예: "1:1", "2배"
    note: Mapped[str | None] = mapped_column(Text, nullable=True)  # 예: "약간 단맛이 덜함"

    # Relationships
    original: Mapped["Ingredient"] = relationship(foreign_keys=[original_ingredient_id])
    substitute: Mapped["Ingredient | None"] = relationship(foreign_keys=[substitute_ingredient_id])

    def __repr__(self) -> str:
        return f"<SubstituteIngredient(original={self.original_ingredient_id}, sub={self.substitute_ingredient_id})>"
