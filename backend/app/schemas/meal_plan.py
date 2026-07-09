from datetime import date
from typing import Literal

from pydantic import Field

from .base import BaseSchema, TimestampSchema
from .recipe import RecipeList


MealTypeEnum = Literal["breakfast", "lunch", "dinner", "snack"]

MEAL_TYPE_LABELS = {
    "breakfast": "아침",
    "lunch": "점심",
    "dinner": "저녁",
    "snack": "간식",
}


# Meal Plan Item
class MealPlanItemBase(BaseSchema):
    meal_date: date
    meal_type: MealTypeEnum
    recipe_id: int | None = None
    custom_meal_name: str | None = None
    memo: str | None = None


class MealPlanItemCreate(MealPlanItemBase):
    pass


class MealPlanItemUpdate(BaseSchema):
    meal_date: date | None = None
    meal_type: MealTypeEnum | None = None
    recipe_id: int | None = None
    custom_meal_name: str | None = None
    memo: str | None = None


class MealPlanItemResponse(MealPlanItemBase):
    id: int
    recipe: RecipeList | None = None


# Meal Plan
class MealPlanBase(BaseSchema):
    name: str = Field(min_length=1, max_length=100)
    year: int = Field(ge=2020, le=2100)
    month: int = Field(ge=1, le=12)
    description: str | None = None


class MealPlanCreate(MealPlanBase):
    meals: list[MealPlanItemCreate] = []


class MealPlanUpdate(BaseSchema):
    name: str | None = None
    description: str | None = None


class MealPlanResponse(MealPlanBase, TimestampSchema):
    id: int
    meals: list[MealPlanItemResponse] = []


class MealPlanList(BaseSchema):
    id: int
    name: str
    year: int
    month: int


# 캘린더 뷰용
class DayMeals(BaseSchema):
    date: date
    breakfast: list[MealPlanItemResponse] = []
    lunch: list[MealPlanItemResponse] = []
    dinner: list[MealPlanItemResponse] = []
    snack: list[MealPlanItemResponse] = []


class MonthCalendar(BaseSchema):
    year: int
    month: int
    days: list[DayMeals]
