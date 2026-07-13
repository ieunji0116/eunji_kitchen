from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BaseModel
from ..core.database import Base

if TYPE_CHECKING:
    from .category import Category
    from .ingredient import Ingredient
    from .user import User


class Recipe(BaseModel):
    __tablename__ = "recipes"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    cooking_time: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 분 단위
    servings: Mapped[int] = mapped_column(Integer, default=1)
    difficulty: Mapped[str | None] = mapped_column(String(20), nullable=True)  # 쉬움, 보통, 어려움
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    category_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("categories.id"), nullable=True
    )

    # Owner
    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)

    # Relationships
    category: Mapped["Category | None"] = relationship(back_populates="recipes")
    owner: Mapped["User | None"] = relationship(back_populates="recipes")
    steps: Mapped[list["CookingStep"]] = relationship(
        back_populates="recipe",
        cascade="all, delete-orphan",
        order_by="CookingStep.step_number",
    )
    recipe_ingredients: Mapped[list["RecipeIngredient"]] = relationship(
        back_populates="recipe",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Recipe(id={self.id}, title={self.title})>"


class CookingStep(Base):
    __tablename__ = "cooking_steps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    recipe_id: Mapped[int] = mapped_column(Integer, ForeignKey("recipes.id"), nullable=False)
    step_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str | None] = mapped_column(String(100), nullable=True)  # 단계별 제목
    description: Mapped[str] = mapped_column(Text, nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    tip: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    recipe: Mapped["Recipe"] = relationship(back_populates="steps")

    def __repr__(self) -> str:
        return f"<CookingStep(id={self.id}, step={self.step_number})>"


class RecipeIngredient(Base):
    """레시피-재료 연결 테이블 (Association Object 패턴)"""

    __tablename__ = "recipe_ingredients"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    recipe_id: Mapped[int] = mapped_column(Integer, ForeignKey("recipes.id"), nullable=False)
    ingredient_id: Mapped[int] = mapped_column(Integer, ForeignKey("ingredients.id"), nullable=False)
    amount: Mapped[str | None] = mapped_column(String(50), nullable=True)
    unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_optional: Mapped[bool] = mapped_column(default=False)

    # Relationships
    recipe: Mapped["Recipe"] = relationship(back_populates="recipe_ingredients")
    ingredient: Mapped["Ingredient"] = relationship(back_populates="recipe_ingredients")

    def __repr__(self) -> str:
        return f"<RecipeIngredient(recipe_id={self.recipe_id}, ingredient_id={self.ingredient_id})>"
