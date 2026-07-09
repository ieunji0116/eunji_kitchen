from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.database import Base

if TYPE_CHECKING:
    from .ingredient import Ingredient
    from .recipe import Recipe


class IngredientNutrition(Base):
    """재료별 영양 정보 (100g 기준)"""
    __tablename__ = "ingredient_nutrition"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ingredient_id: Mapped[int] = mapped_column(Integer, ForeignKey("ingredients.id"), nullable=False, unique=True)

    calories: Mapped[float | None] = mapped_column(Float, nullable=True)  # kcal
    protein: Mapped[float | None] = mapped_column(Float, nullable=True)  # g
    carbohydrates: Mapped[float | None] = mapped_column(Float, nullable=True)  # g
    fat: Mapped[float | None] = mapped_column(Float, nullable=True)  # g
    fiber: Mapped[float | None] = mapped_column(Float, nullable=True)  # g
    sodium: Mapped[float | None] = mapped_column(Float, nullable=True)  # mg
    sugar: Mapped[float | None] = mapped_column(Float, nullable=True)  # g

    serving_size: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 기준 단위

    # Relationships
    ingredient: Mapped["Ingredient"] = relationship()

    def __repr__(self) -> str:
        return f"<IngredientNutrition(ingredient_id={self.ingredient_id})>"


class RecipeNutrition(Base):
    """레시피별 총 영양 정보 (1인분 기준)"""
    __tablename__ = "recipe_nutrition"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    recipe_id: Mapped[int] = mapped_column(Integer, ForeignKey("recipes.id"), nullable=False, unique=True)

    calories: Mapped[float | None] = mapped_column(Float, nullable=True)
    protein: Mapped[float | None] = mapped_column(Float, nullable=True)
    carbohydrates: Mapped[float | None] = mapped_column(Float, nullable=True)
    fat: Mapped[float | None] = mapped_column(Float, nullable=True)
    fiber: Mapped[float | None] = mapped_column(Float, nullable=True)
    sodium: Mapped[float | None] = mapped_column(Float, nullable=True)
    sugar: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Relationships
    recipe: Mapped["Recipe"] = relationship()

    def __repr__(self) -> str:
        return f"<RecipeNutrition(recipe_id={self.recipe_id})>"
