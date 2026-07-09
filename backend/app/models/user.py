from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BaseModel

if TYPE_CHECKING:
    from .recipe import Recipe
    from .fridge import FridgeItem
    from .meal_plan import MealPlan
    from .shopping import ShoppingList
    from .cooking import CookingRecord
    from .cart import CartItem


class UserRole(str, Enum):
    ADMIN = "admin"
    USER = "user"


class UserGrade(str, Enum):
    """사용자 등급 - 추후 확장 가능"""
    BRONZE = "bronze"
    SILVER = "silver"
    GOLD = "gold"
    PLATINUM = "platinum"
    DIAMOND = "diamond"


class User(BaseModel):
    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)

    # Profile
    full_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    profile_image: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Role & Grade
    role: Mapped[str] = mapped_column(String(20), default=UserRole.USER.value)
    grade: Mapped[str] = mapped_column(String(20), default=UserGrade.BRONZE.value)

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)

    # Stats (for grade calculation)
    total_recipes: Mapped[int] = mapped_column(Integer, default=0)
    total_cooking_count: Mapped[int] = mapped_column(Integer, default=0)

    # Relationships
    recipes: Mapped[list["Recipe"]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    fridge_items: Mapped[list["FridgeItem"]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    meal_plans: Mapped[list["MealPlan"]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    shopping_lists: Mapped[list["ShoppingList"]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    cooking_records: Mapped[list["CookingRecord"]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan",
    )
    cart_items: Mapped[list["CartItem"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<User(id={self.id}, email={self.email}, role={self.role})>"

    @property
    def is_admin(self) -> bool:
        return self.role == UserRole.ADMIN.value
