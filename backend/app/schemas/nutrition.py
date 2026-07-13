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


# ===== 영양 대시보드 스키마 =====

class DailyNutrition(BaseSchema):
    """일별 영양 섭취 데이터"""
    date: str  # YYYY-MM-DD
    calories: float = 0
    protein: float = 0
    carbohydrates: float = 0
    fat: float = 0
    recipes_count: int = 0


class NutritionSummary(BaseSchema):
    """기간별 영양 섭취 요약"""
    period: str  # "week" | "month"
    start_date: str
    end_date: str
    days_count: int  # 실제 데이터가 있는 일수

    # 총합
    total_calories: float = 0
    total_protein: float = 0
    total_carbohydrates: float = 0
    total_fat: float = 0

    # 일 평균
    avg_calories: float = 0
    avg_protein: float = 0
    avg_carbohydrates: float = 0
    avg_fat: float = 0

    # 일일 권장량 대비 % (평균 기준)
    calories_percent: float = 0
    protein_percent: float = 0
    carbohydrates_percent: float = 0
    fat_percent: float = 0

    # 부족한 영양소 (70% 미만)
    deficient_nutrients: list[str] = []

    # 일별 상세 데이터
    daily_data: list[DailyNutrition] = []


class RecommendedRecipe(BaseSchema):
    """추천 레시피"""
    id: int
    title: str
    image_url: str | None = None
    nutrient_amount: float  # 해당 영양소 함량


class NutritionRecommendation(BaseSchema):
    """영양소 기반 레시피 추천"""
    message: str  # "단백질이 부족해요!"
    nutrient: str  # "protein"
    deficit_percent: float  # 부족한 정도 (%)
    recommended_recipes: list[RecommendedRecipe] = []
