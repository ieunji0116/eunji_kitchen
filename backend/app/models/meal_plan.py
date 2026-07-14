from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BaseModel
from ..core.database import Base

if TYPE_CHECKING:
    from .recipe import Recipe
    from .user import User


class MealType(str):
    BREAKFAST = "breakfast"
    LUNCH = "lunch"
    DINNER = "dinner"
    SNACK = "snack"


class MealPlan(BaseModel):
    """월간/주간 식단표"""
    __tablename__ = "meal_plans"

    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    month: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    owner: Mapped["User | None"] = relationship(back_populates="meal_plans")
    meals: Mapped[list["MealPlanItem"]] = relationship(
        back_populates="meal_plan",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<MealPlan(id={self.id}, {self.year}-{self.month})>"


class MealPlanItem(Base):
    """식단표의 개별 식사 항목"""
    __tablename__ = "meal_plan_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meal_plan_id: Mapped[int] = mapped_column(Integer, ForeignKey("meal_plans.id"), nullable=False)
    recipe_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("recipes.id"), nullable=True)

    meal_date: Mapped[date] = mapped_column(Date, nullable=False)
    meal_type: Mapped[str] = mapped_column(String(20), nullable=False)  # breakfast, lunch, dinner, snack
    custom_meal_name: Mapped[str | None] = mapped_column(String(200), nullable=True)  # 레시피 없이 직접 입력
    custom_meal_cost: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 직접 입력한 식사 비용
    memo: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    meal_plan: Mapped["MealPlan"] = relationship(back_populates="meals")
    recipe: Mapped["Recipe | None"] = relationship()

    def __repr__(self) -> str:
        return f"<MealPlanItem(id={self.id}, date={self.meal_date}, type={self.meal_type})>"


class MealTemplate(BaseModel):
    """반복 식단 템플릿"""
    __tablename__ = "meal_templates"

    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    owner: Mapped["User | None"] = relationship()
    items: Mapped[list["MealTemplateItem"]] = relationship(
        back_populates="template",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<MealTemplate(id={self.id}, name={self.name})>"


class MealTemplateItem(Base):
    """식단 템플릿의 개별 식사 항목"""
    __tablename__ = "meal_template_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    template_id: Mapped[int] = mapped_column(Integer, ForeignKey("meal_templates.id"), nullable=False)
    recipe_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("recipes.id"), nullable=True)

    meal_type: Mapped[str] = mapped_column(String(20), nullable=False)  # breakfast, lunch, dinner, snack
    custom_meal_name: Mapped[str | None] = mapped_column(String(200), nullable=True)

    # Relationships
    template: Mapped["MealTemplate"] = relationship(back_populates="items")
    recipe: Mapped["Recipe | None"] = relationship()

    def __repr__(self) -> str:
        return f"<MealTemplateItem(id={self.id}, type={self.meal_type})>"
