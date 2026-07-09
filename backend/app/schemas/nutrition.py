from pydantic import Field

from .base import BaseSchema


class NutritionBase(BaseSchema):
    calories: float | None = Field(None, ge=0, description="칼로리 (kcal)")
    protein: float | None = Field(None, ge=0, description="단백질 (g)")
    carbohydrates: float | None = Field(None, ge=0, description="탄수화물 (g)")
    fat: float | None = Field(None, ge=0, description="지방 (g)")
    fiber: float | None = Field(None, ge=0, description="식이섬유 (g)")
    sodium: float | None = Field(None, ge=0, description="나트륨 (mg)")
    sugar: float | None = Field(None, ge=0, description="당류 (g)")


class IngredientNutritionCreate(NutritionBase):
    ingredient_id: int
    serving_size: str | None = None


class IngredientNutritionUpdate(NutritionBase):
    serving_size: str | None = None


class IngredientNutritionResponse(NutritionBase):
    id: int
    ingredient_id: int
    serving_size: str | None = None


class RecipeNutritionResponse(NutritionBase):
    id: int
    recipe_id: int
    per_serving: bool = True  # 1인분 기준


# 일일 영양소 권장량 대비 비율
class NutritionPercentage(BaseSchema):
    calories: float | None = None  # 2000 kcal 기준
    protein: float | None = None  # 50g 기준
    carbohydrates: float | None = None  # 300g 기준
    fat: float | None = None  # 65g 기준
    fiber: float | None = None  # 25g 기준
    sodium: float | None = None  # 2000mg 기준
    sugar: float | None = None  # 50g 기준


class RecipeNutritionDetail(BaseSchema):
    nutrition: RecipeNutritionResponse
    daily_percentage: NutritionPercentage


# 일일 권장량 기준
DAILY_RECOMMENDED = {
    "calories": 2000,
    "protein": 50,
    "carbohydrates": 300,
    "fat": 65,
    "fiber": 25,
    "sodium": 2000,
    "sugar": 50,
}
