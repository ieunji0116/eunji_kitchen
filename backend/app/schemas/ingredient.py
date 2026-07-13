from decimal import Decimal
from .base import BaseSchema, TimestampSchema


# 영양정보 기본 스키마
class NutritionInfo(BaseSchema):
    serving_size: str | None = None  # 기준 단위 (예: 100g, 1개)
    calories: Decimal | None = None  # 칼로리 (kcal)
    carbohydrates: Decimal | None = None  # 탄수화물 (g)
    protein: Decimal | None = None  # 단백질 (g)
    fat: Decimal | None = None  # 지방 (g)
    sodium: Decimal | None = None  # 나트륨 (mg)
    sugar: Decimal | None = None  # 당류 (g)
    fiber: Decimal | None = None  # 식이섬유 (g)
    saturated_fat: Decimal | None = None  # 포화지방 (g)
    cholesterol: Decimal | None = None  # 콜레스테롤 (mg)
    price_per_unit: Decimal | None = None  # 단위당 가격 (원)
    price_unit: str | None = None  # 가격 기준 단위 (예: 100g, 1개)
    default_unit: str | None = None  # 레시피에서 사용할 기본 단위 (예: g, ml, 큰술, 개)


class IngredientBase(BaseSchema):
    name: str
    category: str | None = None


class IngredientCreate(IngredientBase, NutritionInfo):
    """재료 생성 (영양정보 포함)"""
    pass


class IngredientUpdate(NutritionInfo):
    """재료 수정 (영양정보 포함)"""
    name: str | None = None
    category: str | None = None


class IngredientNutritionUpdate(NutritionInfo):
    """영양정보만 업데이트"""
    pass


class IngredientResponse(IngredientBase, TimestampSchema):
    id: int


class IngredientWithNutrition(IngredientResponse):
    """영양정보 포함 재료 응답"""
    serving_size: str | None = None
    calories: Decimal | None = None
    carbohydrates: Decimal | None = None
    protein: Decimal | None = None
    fat: Decimal | None = None
    sodium: Decimal | None = None
    sugar: Decimal | None = None
    fiber: Decimal | None = None
    saturated_fat: Decimal | None = None
    cholesterol: Decimal | None = None
    price_per_unit: Decimal | None = None
    price_unit: str | None = None
    default_unit: str | None = None


class IngredientListWithNutrition(BaseSchema):
    """영양정보 포함 재료 목록"""
    items: list[IngredientWithNutrition]
    total: int


class IngredientList(BaseSchema):
    items: list[IngredientResponse]
    total: int


class IngredientSimple(BaseSchema):
    id: int
    name: str
    category: str | None = None
    price_per_unit: Decimal | None = None
    price_unit: str | None = None
    default_unit: str | None = None
    calories: Decimal | None = None  # 칼로리 (100g당)


# 레시피에서 사용하는 재료 스키마
class RecipeIngredientCreate(BaseSchema):
    ingredient_id: int | None = None
    name: str | None = None  # 새 재료 생성 시
    amount: str | None = None
    unit: str | None = None
    is_optional: bool = False


class RecipeIngredientResponse(BaseSchema):
    id: int
    ingredient: IngredientSimple
    amount: str | None = None
    unit: str | None = None
    is_optional: bool = False


# 영양정보 합계 계산 결과
class TotalNutrition(BaseSchema):
    """레시피 또는 장바구니의 총 영양정보"""
    total_calories: Decimal = Decimal(0)
    total_carbohydrates: Decimal = Decimal(0)
    total_protein: Decimal = Decimal(0)
    total_fat: Decimal = Decimal(0)
    total_sodium: Decimal = Decimal(0)
    total_sugar: Decimal = Decimal(0)
    total_fiber: Decimal = Decimal(0)

    # 권장 섭취량 대비 비율 (%)
    calories_percent: Decimal | None = None
    carbohydrates_percent: Decimal | None = None
    protein_percent: Decimal | None = None
    fat_percent: Decimal | None = None
    sodium_percent: Decimal | None = None


class NutritionPerServing(TotalNutrition):
    """1인분당 영양정보"""
    servings: int = 1
