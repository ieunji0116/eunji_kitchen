from typing import Literal

from pydantic import Field

from .base import BaseSchema, TimestampSchema
from .category import CategoryList
from .ingredient import RecipeIngredientCreate, RecipeIngredientResponse


DifficultyType = Literal["쉬움", "보통", "어려움"]


# Cooking Step
class CookingStepBase(BaseSchema):
    step_number: int = Field(ge=1)
    title: str | None = None
    description: str
    image_url: str | None = None
    tip: str | None = None


class CookingStepCreate(CookingStepBase):
    pass


class CookingStepUpdate(BaseSchema):
    step_number: int | None = None
    title: str | None = None
    description: str | None = None
    image_url: str | None = None
    tip: str | None = None


class CookingStepResponse(CookingStepBase):
    id: int


# Recipe
class RecipeBase(BaseSchema):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    cooking_time: int | None = Field(None, ge=1, description="조리 시간(분)")
    servings: int = Field(default=1, ge=1, description="인분")
    difficulty: DifficultyType | None = None
    image_url: str | None = None
    category_id: int | None = None


class RecipeCreate(RecipeBase):
    ingredients: list[RecipeIngredientCreate] = []
    steps: list[CookingStepCreate] = []


class RecipeUpdate(BaseSchema):
    title: str | None = None
    description: str | None = None
    cooking_time: int | None = None
    servings: int | None = None
    difficulty: DifficultyType | None = None
    image_url: str | None = None
    category_id: int | None = None
    ingredients: list[RecipeIngredientCreate] | None = None
    steps: list[CookingStepCreate] | None = None


class RecipeResponse(RecipeBase, TimestampSchema):
    id: int
    user_id: int | None = None
    category: CategoryList | None = None
    steps: list[CookingStepResponse] = []
    recipe_ingredients: list[RecipeIngredientResponse] = []


class RecipeList(BaseSchema):
    id: int
    title: str
    cooking_time: int | None = None
    difficulty: DifficultyType | None = None
    image_url: str | None = None
    category: CategoryList | None = None
    total_calories: int | None = None  # 총 칼로리 (kcal)
    total_cost: int | None = None  # 총 비용 (원)


class RecipeSearchParams(BaseSchema):
    keyword: str | None = None
    category_id: int | None = None
    difficulty: DifficultyType | None = None
    max_cooking_time: int | None = None
