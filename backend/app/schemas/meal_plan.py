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
    custom_meal_cost: int | None = None
    memo: str | None = None


class MealPlanItemCreate(MealPlanItemBase):
    pass


class MealPlanItemUpdate(BaseSchema):
    meal_date: date | None = None
    meal_type: MealTypeEnum | None = None
    recipe_id: int | None = None
    custom_meal_name: str | None = None
    custom_meal_cost: int | None = None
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


# 자동 장보기 목록 생성
class ShoppingListIngredient(BaseSchema):
    """장보기 목록에 포함될 재료"""
    ingredient_id: int
    ingredient_name: str
    total_amount: str
    unit: str | None = None
    category: str | None = None
    in_fridge: bool = False
    fridge_quantity: str | None = None
    need_to_buy: bool = True
    recipes: list[str] = []  # 이 재료를 사용하는 레시피 목록


class GenerateShoppingListRequest(BaseSchema):
    """장보기 목록 생성 요청"""
    start_date: date
    end_date: date
    exclude_fridge: bool = True  # 냉장고 재료 제외 여부


class GenerateShoppingListResponse(BaseSchema):
    """장보기 목록 생성 응답"""
    start_date: date
    end_date: date
    ingredients: list[ShoppingListIngredient]
    total_recipes: int
    excluded_count: int  # 냉장고에 있어서 제외된 재료 수


# 식단 템플릿
class MealTemplateItemCreate(BaseSchema):
    """템플릿 식사 항목"""
    meal_type: MealTypeEnum
    recipe_id: int | None = None
    custom_meal_name: str | None = None


class MealTemplateCreate(BaseSchema):
    """식단 템플릿 생성"""
    name: str = Field(min_length=1, max_length=100)
    description: str | None = None
    meals: list[MealTemplateItemCreate] = []


class MealTemplateUpdate(BaseSchema):
    """식단 템플릿 수정"""
    name: str | None = None
    description: str | None = None


class MealTemplateItemResponse(BaseSchema):
    """템플릿 식사 항목 응답"""
    id: int
    meal_type: MealTypeEnum
    recipe_id: int | None = None
    recipe: RecipeList | None = None
    custom_meal_name: str | None = None


class MealTemplateResponse(TimestampSchema):
    """식단 템플릿 응답"""
    id: int
    name: str
    description: str | None = None
    meals: list[MealTemplateItemResponse] = []


class MealTemplateList(BaseSchema):
    """식단 템플릿 목록"""
    id: int
    name: str
    description: str | None = None
    meals_count: int


class ApplyTemplateRequest(BaseSchema):
    """템플릿 적용 요청"""
    template_id: int
    target_date: date
