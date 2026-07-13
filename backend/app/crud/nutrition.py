import re
from datetime import date, datetime, timedelta
from collections import defaultdict

from sqlalchemy import select, and_, desc
from sqlalchemy.orm import Session, joinedload

from .base import CRUDBase
from ..models import (
    IngredientNutrition,
    RecipeNutrition,
    Recipe,
    RecipeIngredient,
    CookingRecord,
    Ingredient,
)
from ..schemas.nutrition import (
    IngredientNutritionCreate,
    IngredientNutritionUpdate,
    DAILY_RECOMMENDED,
    DailyNutrition,
    NutritionSummary,
    NutritionRecommendation,
    RecommendedRecipe,
)


class CRUDIngredientNutrition(CRUDBase[IngredientNutrition, IngredientNutritionCreate, IngredientNutritionUpdate]):
    def get_by_ingredient_id(self, db: Session, *, ingredient_id: int) -> IngredientNutrition | None:
        stmt = select(IngredientNutrition).where(
            IngredientNutrition.ingredient_id == ingredient_id
        )
        return db.scalars(stmt).first()

    def create_or_update(
        self, db: Session, *, ingredient_id: int, obj_in: IngredientNutritionCreate | IngredientNutritionUpdate
    ) -> IngredientNutrition:
        existing = self.get_by_ingredient_id(db, ingredient_id=ingredient_id)
        if existing:
            return self.update(db, db_obj=existing, obj_in=obj_in)

        if isinstance(obj_in, IngredientNutritionUpdate):
            create_data = IngredientNutritionCreate(
                ingredient_id=ingredient_id,
                **obj_in.model_dump(exclude_unset=True)
            )
            return self.create(db, obj_in=create_data)
        return self.create(db, obj_in=obj_in)


class CRUDRecipeNutrition(CRUDBase[RecipeNutrition, dict, dict]):
    def get_by_recipe_id(self, db: Session, *, recipe_id: int) -> RecipeNutrition | None:
        stmt = select(RecipeNutrition).where(RecipeNutrition.recipe_id == recipe_id)
        return db.scalars(stmt).first()

    def calculate_recipe_nutrition(self, db: Session, *, recipe_id: int) -> dict:
        """레시피의 총 영양 정보 계산 (재료 기반)"""
        stmt = (
            select(Recipe)
            .options(
                joinedload(Recipe.recipe_ingredients)
                .joinedload(RecipeIngredient.ingredient)
            )
            .where(Recipe.id == recipe_id)
        )
        recipe = db.scalars(stmt).unique().first()

        if not recipe:
            return None

        total_nutrition = {
            "calories": 0,
            "protein": 0,
            "carbohydrates": 0,
            "fat": 0,
            "fiber": 0,
            "sodium": 0,
            "sugar": 0,
        }

        for ri in recipe.recipe_ingredients:
            if not ri.ingredient:
                continue

            ingredient = ri.ingredient

            # 양 파싱 (예: "100", "1/2" 등)
            amount = self._parse_amount(ri.amount)
            if amount == 0:
                continue

            # 단위 변환 (g 기준)
            grams = self._convert_to_grams(amount, ri.unit)
            if grams is None or grams == 0:
                continue

            # 100g 기준 영양정보를 실제 양으로 변환
            multiplier = grams / 100

            # ingredients 테이블에서 직접 영양정보 가져오기
            if ingredient.calories:
                total_nutrition["calories"] += float(ingredient.calories) * multiplier
            if ingredient.protein:
                total_nutrition["protein"] += float(ingredient.protein) * multiplier
            if ingredient.carbohydrates:
                total_nutrition["carbohydrates"] += float(ingredient.carbohydrates) * multiplier
            if ingredient.fat:
                total_nutrition["fat"] += float(ingredient.fat) * multiplier
            if ingredient.fiber:
                total_nutrition["fiber"] += float(ingredient.fiber) * multiplier
            if ingredient.sodium:
                total_nutrition["sodium"] += float(ingredient.sodium) * multiplier
            if ingredient.sugar:
                total_nutrition["sugar"] += float(ingredient.sugar) * multiplier

        # 1인분 기준으로 변환
        servings = recipe.servings or 1
        per_serving = {k: round(v / servings, 2) for k, v in total_nutrition.items()}

        return {
            "recipe_id": recipe_id,
            "total": total_nutrition,
            "per_serving": per_serving,
            "servings": servings,
        }

    def _convert_to_grams(self, amount: float, unit: str) -> float | None:
        """단위를 g으로 변환"""
        if not unit:
            return amount  # 단위가 없으면 g으로 간주

        conversions = {
            'g': 1,
            'kg': 1000,
            'ml': 1,
            'L': 1000,
            '큰술': 15,
            '작은술': 5,
            '꼬집': 0.5,
            '컵': 200,
            '약간': 1,
        }

        if unit in conversions:
            return amount * conversions[unit]

        # 개수 단위는 대략적인 무게로 변환 (평균값 사용)
        # 실제로는 재료별로 다르지만 대략적인 값 사용
        count_units = {
            '개': 100,  # 평균 100g
            '마리': 150,  # 평균 150g
            '모': 300,  # 두부 1모 약 300g
            '장': 3,  # 김 1장 약 3g
            '대': 50,  # 대파 1대 약 50g
            '톨': 10,  # 생강 1톨 약 10g
            '알': 50,  # 계란 1알 약 50g
            '봉': 108,  # 카레여왕 1봉 108g
            '공기': 200,  # 밥 1공기 200g
        }

        if unit in count_units:
            return amount * count_units[unit]

        return amount  # 알 수 없는 단위는 그대로 반환

    def calculate_daily_percentage(self, nutrition: dict) -> dict:
        """일일 권장량 대비 비율 계산"""
        percentage = {}
        for key, recommended in DAILY_RECOMMENDED.items():
            value = nutrition.get(key, 0)
            if value and recommended:
                percentage[key] = round((value / recommended) * 100, 1)
            else:
                percentage[key] = None
        return percentage

    def _parse_amount(self, amount_str: str | None) -> float:
        """양 문자열을 숫자로 변환"""
        if not amount_str:
            return 0

        try:
            # 숫자만 추출
            import re
            numbers = re.findall(r'[\d.]+', amount_str)
            if numbers:
                return float(numbers[0])
        except (ValueError, TypeError):
            pass

        return 0


ingredient_nutrition_crud = CRUDIngredientNutrition(IngredientNutrition)
recipe_nutrition_crud = CRUDRecipeNutrition(RecipeNutrition)


# ===== 영양 대시보드 기능 =====

NUTRIENT_NAMES_KO = {
    "calories": "칼로리",
    "protein": "단백질",
    "carbohydrates": "탄수화물",
    "fat": "지방",
}


def get_user_nutrition_summary(
    db: Session, *, user_id: int, period: str = "week"
) -> NutritionSummary:
    """사용자의 기간별 영양 섭취 요약"""
    today = date.today()

    # 기간 계산
    if period == "week":
        start_date = today - timedelta(days=6)
        end_date = today
    else:  # month
        start_date = today.replace(day=1)
        end_date = today

    # 해당 기간의 요리 기록 조회
    stmt = (
        select(CookingRecord)
        .options(
            joinedload(CookingRecord.recipe)
            .joinedload(Recipe.recipe_ingredients)
            .joinedload(RecipeIngredient.ingredient)
        )
        .where(
            and_(
                CookingRecord.user_id == user_id,
                CookingRecord.cooked_at >= datetime.combine(start_date, datetime.min.time()),
                CookingRecord.cooked_at <= datetime.combine(end_date, datetime.max.time()),
            )
        )
    )
    records = db.scalars(stmt).unique().all()

    # 일별 영양 데이터 집계
    daily_nutrition: dict[str, dict] = defaultdict(
        lambda: {"calories": 0, "protein": 0, "carbohydrates": 0, "fat": 0, "recipes_count": 0}
    )

    for record in records:
        if not record.recipe:
            continue

        record_date = record.cooked_at.strftime("%Y-%m-%d")
        servings = record.servings or record.recipe.servings or 1

        # 레시피의 영양 정보 계산
        recipe_nutrition = _calculate_recipe_nutrition_from_ingredients(
            record.recipe, servings
        )

        daily_nutrition[record_date]["calories"] += recipe_nutrition["calories"]
        daily_nutrition[record_date]["protein"] += recipe_nutrition["protein"]
        daily_nutrition[record_date]["carbohydrates"] += recipe_nutrition["carbohydrates"]
        daily_nutrition[record_date]["fat"] += recipe_nutrition["fat"]
        daily_nutrition[record_date]["recipes_count"] += 1

    # 일별 데이터 리스트 생성
    daily_data = [
        DailyNutrition(
            date=d,
            calories=round(data["calories"], 1),
            protein=round(data["protein"], 1),
            carbohydrates=round(data["carbohydrates"], 1),
            fat=round(data["fat"], 1),
            recipes_count=data["recipes_count"],
        )
        for d, data in sorted(daily_nutrition.items())
    ]

    # 총합 계산
    total_calories = sum(d.calories for d in daily_data)
    total_protein = sum(d.protein for d in daily_data)
    total_carbohydrates = sum(d.carbohydrates for d in daily_data)
    total_fat = sum(d.fat for d in daily_data)

    # 평균 계산 (데이터가 있는 날 기준)
    days_count = len(daily_data) or 1
    avg_calories = total_calories / days_count
    avg_protein = total_protein / days_count
    avg_carbohydrates = total_carbohydrates / days_count
    avg_fat = total_fat / days_count

    # 일일 권장량 대비 % 계산
    calories_percent = round((avg_calories / DAILY_RECOMMENDED["calories"]) * 100, 1)
    protein_percent = round((avg_protein / DAILY_RECOMMENDED["protein"]) * 100, 1)
    carbohydrates_percent = round((avg_carbohydrates / DAILY_RECOMMENDED["carbohydrates"]) * 100, 1)
    fat_percent = round((avg_fat / DAILY_RECOMMENDED["fat"]) * 100, 1)

    # 부족한 영양소 (70% 미만)
    deficient_nutrients = []
    if protein_percent < 70:
        deficient_nutrients.append("protein")
    if carbohydrates_percent < 70:
        deficient_nutrients.append("carbohydrates")
    if fat_percent < 70:
        deficient_nutrients.append("fat")

    return NutritionSummary(
        period=period,
        start_date=start_date.isoformat(),
        end_date=end_date.isoformat(),
        days_count=days_count,
        total_calories=round(total_calories, 1),
        total_protein=round(total_protein, 1),
        total_carbohydrates=round(total_carbohydrates, 1),
        total_fat=round(total_fat, 1),
        avg_calories=round(avg_calories, 1),
        avg_protein=round(avg_protein, 1),
        avg_carbohydrates=round(avg_carbohydrates, 1),
        avg_fat=round(avg_fat, 1),
        calories_percent=calories_percent,
        protein_percent=protein_percent,
        carbohydrates_percent=carbohydrates_percent,
        fat_percent=fat_percent,
        deficient_nutrients=deficient_nutrients,
        daily_data=daily_data,
    )


def _calculate_recipe_nutrition_from_ingredients(recipe: Recipe, servings: int) -> dict:
    """레시피의 재료 기반 영양 정보 계산 (이미 로드된 관계 사용)"""
    nutrition = {"calories": 0, "protein": 0, "carbohydrates": 0, "fat": 0}

    for ri in recipe.recipe_ingredients:
        if not ri.ingredient:
            continue

        ingredient = ri.ingredient

        # 양 파싱
        amount = _parse_amount(ri.amount)
        if amount == 0:
            amount = 100  # 기본값

        # 100g 기준 영양정보를 실제 양으로 변환
        multiplier = amount / 100

        if ingredient.calories:
            nutrition["calories"] += float(ingredient.calories) * multiplier
        if ingredient.protein:
            nutrition["protein"] += float(ingredient.protein) * multiplier
        if ingredient.carbohydrates:
            nutrition["carbohydrates"] += float(ingredient.carbohydrates) * multiplier
        if ingredient.fat:
            nutrition["fat"] += float(ingredient.fat) * multiplier

    # 인분수로 조정
    recipe_servings = recipe.servings or 1
    multiplier = servings / recipe_servings

    return {k: v * multiplier for k, v in nutrition.items()}


def _parse_amount(amount_str: str | None) -> float:
    """양 문자열을 숫자로 변환"""
    if not amount_str:
        return 0
    try:
        numbers = re.findall(r"[\d.]+", amount_str)
        if numbers:
            return float(numbers[0])
    except (ValueError, TypeError):
        pass
    return 0


def get_nutrition_recommendations(
    db: Session, *, user_id: int, period: str = "week"
) -> list[NutritionRecommendation]:
    """부족한 영양소 기반 레시피 추천"""
    summary = get_user_nutrition_summary(db, user_id=user_id, period=period)

    recommendations = []

    for nutrient in summary.deficient_nutrients:
        percent = getattr(summary, f"{nutrient}_percent", 0)
        deficit = 100 - percent

        # 해당 영양소가 높은 레시피 검색
        recipes = _find_recipes_high_in_nutrient(db, nutrient=nutrient, limit=3)

        message = f"{NUTRIENT_NAMES_KO.get(nutrient, nutrient)}이 부족해요!"

        recommendations.append(
            NutritionRecommendation(
                message=message,
                nutrient=nutrient,
                deficit_percent=round(deficit, 1),
                recommended_recipes=recipes,
            )
        )

    return recommendations


def _find_recipes_high_in_nutrient(
    db: Session, *, nutrient: str, limit: int = 3
) -> list[RecommendedRecipe]:
    """특정 영양소가 높은 레시피 찾기"""
    # 모든 레시피와 재료 조회
    stmt = (
        select(Recipe)
        .options(
            joinedload(Recipe.recipe_ingredients).joinedload(RecipeIngredient.ingredient)
        )
        .limit(50)  # 성능을 위해 제한
    )
    recipes = db.scalars(stmt).unique().all()

    # 각 레시피의 해당 영양소 계산
    recipe_nutrients = []
    for recipe in recipes:
        total = 0
        for ri in recipe.recipe_ingredients:
            if ri.ingredient:
                value = getattr(ri.ingredient, nutrient, None)
                if value:
                    amount = _parse_amount(ri.amount) or 100
                    total += float(value) * (amount / 100)

        # 1인분 기준
        servings = recipe.servings or 1
        per_serving = total / servings

        recipe_nutrients.append((recipe, per_serving))

    # 영양소 높은 순으로 정렬
    recipe_nutrients.sort(key=lambda x: x[1], reverse=True)

    return [
        RecommendedRecipe(
            id=recipe.id,
            title=recipe.title,
            image_url=recipe.image_url,
            nutrient_amount=round(amount, 1),
        )
        for recipe, amount in recipe_nutrients[:limit]
        if amount > 0
    ]