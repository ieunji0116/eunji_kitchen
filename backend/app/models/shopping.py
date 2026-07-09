from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BaseModel
from ..core.database import Base

if TYPE_CHECKING:
    from .ingredient import Ingredient
    from .meal_plan import MealPlan
    from .user import User


class ShoppingList(BaseModel):
    """장보기 목록"""
    __tablename__ = "shopping_lists"

    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    meal_plan_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("meal_plans.id"), nullable=True)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)

    # Relationships
    owner: Mapped["User | None"] = relationship(back_populates="shopping_lists")
    meal_plan: Mapped["MealPlan | None"] = relationship()
    items: Mapped[list["ShoppingItem"]] = relationship(
        back_populates="shopping_list",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<ShoppingList(id={self.id}, name={self.name})>"


class ShoppingItem(Base):
    """장보기 목록 아이템"""
    __tablename__ = "shopping_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    shopping_list_id: Mapped[int] = mapped_column(Integer, ForeignKey("shopping_lists.id"), nullable=False)
    ingredient_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("ingredients.id"), nullable=True)

    custom_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    quantity: Mapped[str | None] = mapped_column(String(50), nullable=True)
    unit: Mapped[str | None] = mapped_column(String(20), nullable=True)

    category: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 채소, 정육, 유제품 등
    is_checked: Mapped[bool] = mapped_column(Boolean, default=False)
    is_in_fridge: Mapped[bool] = mapped_column(Boolean, default=False)  # 냉장고에 이미 있음

    memo: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    shopping_list: Mapped["ShoppingList"] = relationship(back_populates="items")
    ingredient: Mapped["Ingredient | None"] = relationship()

    @property
    def name(self) -> str:
        if self.ingredient:
            return self.ingredient.name
        return self.custom_name or ""

    def __repr__(self) -> str:
        return f"<ShoppingItem(id={self.id}, name={self.name})>"


# 재료별 마트 코너 분류
INGREDIENT_CATEGORIES = {
    "채소코너": ["양파", "마늘", "대파", "당근", "감자", "양배추", "배추", "시금치", "상추", "고추", "파프리카", "브로콜리", "버섯"],
    "정육코너": ["돼지고기", "소고기", "닭고기", "삼겹살", "목살", "안심", "등심", "다짐육"],
    "수산코너": ["고등어", "삼치", "연어", "새우", "오징어", "조개", "굴", "멸치"],
    "유제품": ["우유", "치즈", "버터", "요거트", "생크림", "계란"],
    "양념/소스": ["간장", "된장", "고추장", "소금", "설탕", "식초", "참기름", "들기름", "굴소스", "케첩", "마요네즈"],
    "면/곡류": ["쌀", "라면", "파스타", "우동", "소면", "당면"],
    "냉동식품": ["만두", "냉동밥", "아이스크림"],
    "음료": ["물", "주스", "탄산음료", "커피"],
}
