from datetime import date
from calendar import monthrange
from decimal import Decimal
from collections import defaultdict
import re

from sqlalchemy import select, and_
from sqlalchemy.orm import Session, joinedload

from .base import CRUDBase
from ..models import MealPlan, MealPlanItem, MealTemplate, MealTemplateItem, RecipeIngredient, Ingredient, FridgeItem
from ..schemas import MealPlanCreate, MealPlanUpdate, MealPlanItemCreate
from ..schemas.meal_plan import MealTemplateCreate, MealTemplateUpdate, MealTemplateItemCreate, GenerateShoppingListRequest


class CRUDMealPlan(CRUDBase[MealPlan, MealPlanCreate, MealPlanUpdate]):
    def get_by_month(self, db: Session, *, year: int, month: int) -> MealPlan | None:
        stmt = select(MealPlan).where(
            and_(MealPlan.year == year, MealPlan.month == month)
        )
        return db.scalar(stmt)

    def get_with_meals(self, db: Session, id: int) -> MealPlan | None:
        stmt = (
            select(MealPlan)
            .options(
                joinedload(MealPlan.meals).joinedload(MealPlanItem.recipe)
            )
            .where(MealPlan.id == id)
        )
        return db.scalar(stmt)

    def _calculate_recipe_cost(self, db: Session, recipe_id: int) -> Decimal:
        """레시피의 재료 비용 계산 (price_per_unit 기반)"""
        import re
        stmt = (
            select(RecipeIngredient)
            .options(joinedload(RecipeIngredient.ingredient))
            .where(RecipeIngredient.recipe_id == recipe_id)
        )
        recipe_ingredients = list(db.scalars(stmt).all())

        total_cost = Decimal(0)

        for ri in recipe_ingredients:
            if not ri.ingredient or not ri.ingredient.price_per_unit:
                continue

            # amount에서 숫자 추출
            amount_value = Decimal(1)
            if ri.amount:
                try:
                    match = re.search(r'[\d.]+', ri.amount)
                    if match:
                        amount_value = Decimal(match.group())
                except:
                    pass

            # price_per_unit은 100g당 가격이므로 비율 계산
            total_cost += ri.ingredient.price_per_unit * amount_value / Decimal(100)

        return total_cost

    def _calculate_recipe_nutrition(self, db: Session, recipe_id: int) -> dict:
        """레시피의 총 영양정보 계산 (1인분 기준)"""
        # 레시피의 재료들과 영양정보 조회
        stmt = (
            select(RecipeIngredient)
            .options(joinedload(RecipeIngredient.ingredient))
            .where(RecipeIngredient.recipe_id == recipe_id)
        )
        recipe_ingredients = list(db.scalars(stmt).all())

        total = {
            "calories": Decimal(0),
            "protein": Decimal(0),
            "fat": Decimal(0),
            "carbohydrates": Decimal(0),
            "sodium": Decimal(0),
        }

        for ri in recipe_ingredients:
            if not ri.ingredient:
                continue

            # 재료의 양을 숫자로 변환 (예: "200", "1.5" 등)
            amount = Decimal(0)
            if ri.amount:
                try:
                    amount = Decimal(ri.amount)
                except:
                    amount = Decimal(100)  # 변환 실패시 기본값

            # 100g 기준 영양정보를 실제 양에 맞게 계산
            ratio = amount / Decimal(100)

            if ri.ingredient.calories:
                total["calories"] += ri.ingredient.calories * ratio
            if ri.ingredient.protein:
                total["protein"] += ri.ingredient.protein * ratio
            if ri.ingredient.fat:
                total["fat"] += ri.ingredient.fat * ratio
            if ri.ingredient.carbohydrates:
                total["carbohydrates"] += ri.ingredient.carbohydrates * ratio
            if ri.ingredient.sodium:
                total["sodium"] += ri.ingredient.sodium * ratio

        return {k: float(v) for k, v in total.items()}

    def _evaluate_nutrition(self, calories: float, protein: float, fat: float, carbs: float, sodium: float) -> str:
        """영양 상태 평가 (good, okay, bad)"""
        # 하루 권장량 기준
        # 칼로리: 2000kcal, 단백질: 50g, 지방: 65g, 탄수화물: 300g, 나트륨: 2000mg

        score = 0
        issues = []

        # 칼로리 평가 (너무 적거나 많으면 감점)
        if 1500 <= calories <= 2500:
            score += 2
        elif 1200 <= calories <= 3000:
            score += 1
        else:
            issues.append("calories")

        # 단백질 (충분하면 가산점)
        if protein >= 40:
            score += 2
        elif protein >= 25:
            score += 1

        # 나트륨 (너무 많으면 감점)
        if sodium <= 2000:
            score += 2
        elif sodium <= 3000:
            score += 1
        else:
            issues.append("sodium")

        # 지방 비율 (너무 높으면 감점)
        if calories > 0:
            fat_ratio = (fat * 9) / calories * 100
            if fat_ratio <= 30:
                score += 1
            elif fat_ratio > 40:
                issues.append("fat")

        # 평가
        if score >= 5:
            return "good"
        elif score >= 3 and len(issues) == 0:
            return "okay"
        else:
            return "bad"

    def get_calendar(self, db: Session, *, year: int, month: int) -> dict:
        """월간 캘린더 데이터 조회"""
        meal_plan = self.get_by_month(db, year=year, month=month)
        if not meal_plan:
            return {"year": year, "month": month, "days": []}

        # 해당 월의 모든 식사 조회
        stmt = (
            select(MealPlanItem)
            .options(joinedload(MealPlanItem.recipe))
            .where(MealPlanItem.meal_plan_id == meal_plan.id)
            .order_by(MealPlanItem.meal_date)
        )
        meals = list(db.scalars(stmt).unique().all())

        # 레시피별 영양정보/비용 캐시
        recipe_nutrition_cache = {}
        recipe_cost_cache = {}

        # 날짜별로 그룹화
        _, days_in_month = monthrange(year, month)
        days = {}

        for day in range(1, days_in_month + 1):
            current_date = date(year, month, day)
            days[current_date] = {
                "date": current_date,
                "breakfast": [],
                "lunch": [],
                "dinner": [],
                "snack": [],
                "nutrition": {
                    "calories": 0,
                    "protein": 0,
                    "fat": 0,
                    "carbohydrates": 0,
                    "sodium": 0,
                },
                "cost": Decimal(0),  # 일별 예상 비용
                "rating": None,  # good, okay, bad
            }

        for meal in meals:
            if meal.meal_date in days:
                days[meal.meal_date][meal.meal_type].append(meal)

                # 레시피가 있으면 영양정보 및 비용 합산
                if meal.recipe_id:
                    if meal.recipe_id not in recipe_nutrition_cache:
                        recipe_nutrition_cache[meal.recipe_id] = self._calculate_recipe_nutrition(db, meal.recipe_id)
                    if meal.recipe_id not in recipe_cost_cache:
                        recipe_cost_cache[meal.recipe_id] = self._calculate_recipe_cost(db, meal.recipe_id)

                    nutrition = recipe_nutrition_cache[meal.recipe_id]
                    for key in ["calories", "protein", "fat", "carbohydrates", "sodium"]:
                        days[meal.meal_date]["nutrition"][key] += nutrition.get(key, 0)

                    # 비용 합산
                    days[meal.meal_date]["cost"] += recipe_cost_cache[meal.recipe_id]
                # 직접 입력한 식사의 비용 합산
                elif meal.custom_meal_cost:
                    days[meal.meal_date]["cost"] += meal.custom_meal_cost

        # 각 날짜의 영양 평가 및 비용 변환
        for day_data in days.values():
            n = day_data["nutrition"]
            # 식사가 있는 날만 평가
            if n["calories"] > 0:
                day_data["rating"] = self._evaluate_nutrition(
                    n["calories"], n["protein"], n["fat"], n["carbohydrates"], n["sodium"]
                )
                # 칼로리 반올림
                day_data["nutrition"]["calories"] = round(n["calories"])
            # 비용을 정수로 변환
            day_data["cost"] = int(day_data["cost"])

        return {
            "year": year,
            "month": month,
            "meal_plan_id": meal_plan.id,
            "days": list(days.values()),
        }

    def create_with_meals(self, db: Session, *, obj_in: MealPlanCreate) -> MealPlan:
        meal_plan = MealPlan(
            name=obj_in.name,
            year=obj_in.year,
            month=obj_in.month,
            description=obj_in.description,
        )
        db.add(meal_plan)
        db.flush()

        for meal_data in obj_in.meals:
            meal_item = MealPlanItem(
                meal_plan_id=meal_plan.id,
                meal_date=meal_data.meal_date,
                meal_type=meal_data.meal_type,
                recipe_id=meal_data.recipe_id,
                custom_meal_name=meal_data.custom_meal_name,
                custom_meal_cost=meal_data.custom_meal_cost,
                memo=meal_data.memo,
            )
            db.add(meal_item)

        db.commit()
        db.refresh(meal_plan)
        return meal_plan

    def add_meal(self, db: Session, *, meal_plan_id: int, meal_in: MealPlanItemCreate) -> MealPlanItem:
        meal_item = MealPlanItem(
            meal_plan_id=meal_plan_id,
            meal_date=meal_in.meal_date,
            meal_type=meal_in.meal_type,
            recipe_id=meal_in.recipe_id,
            custom_meal_name=meal_in.custom_meal_name,
            custom_meal_cost=meal_in.custom_meal_cost,
            memo=meal_in.memo,
        )
        db.add(meal_item)
        db.commit()
        db.refresh(meal_item)
        return meal_item

    def remove_meal(self, db: Session, *, meal_id: int) -> MealPlanItem | None:
        meal = db.get(MealPlanItem, meal_id)
        if meal:
            db.delete(meal)
            db.commit()
        return meal


meal_plan_crud = CRUDMealPlan(MealPlan)


class CRUDMealTemplate(CRUDBase[MealTemplate, MealTemplateCreate, MealTemplateUpdate]):
    """식단 템플릿 CRUD"""

    def get_user_templates(self, db: Session, *, user_id: int) -> list[MealTemplate]:
        """사용자의 템플릿 목록 조회"""
        stmt = (
            select(MealTemplate)
            .options(joinedload(MealTemplate.items).joinedload(MealTemplateItem.recipe))
            .where(MealTemplate.user_id == user_id)
            .order_by(MealTemplate.created_at.desc())
        )
        return list(db.scalars(stmt).unique().all())

    def get_with_items(self, db: Session, *, template_id: int) -> MealTemplate | None:
        """템플릿 상세 조회"""
        stmt = (
            select(MealTemplate)
            .options(joinedload(MealTemplate.items).joinedload(MealTemplateItem.recipe))
            .where(MealTemplate.id == template_id)
        )
        return db.scalar(stmt)

    def create_with_items(self, db: Session, *, obj_in: MealTemplateCreate, user_id: int) -> MealTemplate:
        """템플릿 생성"""
        template = MealTemplate(
            user_id=user_id,
            name=obj_in.name,
            description=obj_in.description,
        )
        db.add(template)
        db.flush()

        for meal_data in obj_in.meals:
            item = MealTemplateItem(
                template_id=template.id,
                meal_type=meal_data.meal_type,
                recipe_id=meal_data.recipe_id,
                custom_meal_name=meal_data.custom_meal_name,
            )
            db.add(item)

        db.commit()
        db.refresh(template)
        return template

    def apply_to_date(
        self,
        db: Session,
        *,
        template_id: int,
        target_date: date,
        meal_plan_id: int,
    ) -> list[MealPlanItem]:
        """템플릿을 특정 날짜에 적용"""
        template = self.get_with_items(db, template_id=template_id)
        if not template:
            return []

        created_items = []
        for item in template.items:
            meal_item = MealPlanItem(
                meal_plan_id=meal_plan_id,
                meal_date=target_date,
                meal_type=item.meal_type,
                recipe_id=item.recipe_id,
                custom_meal_name=item.custom_meal_name,
            )
            db.add(meal_item)
            created_items.append(meal_item)

        db.commit()
        return created_items

    def delete_template(self, db: Session, *, template_id: int) -> bool:
        """템플릿 삭제"""
        template = db.get(MealTemplate, template_id)
        if template:
            db.delete(template)
            db.commit()
            return True
        return False


meal_template_crud = CRUDMealTemplate(MealTemplate)


def generate_shopping_list(
    db: Session,
    *,
    user_id: int,
    start_date: date,
    end_date: date,
    exclude_fridge: bool = True,
) -> dict:
    """
    식단표 기간에 필요한 장보기 목록 자동 생성
    - 해당 기간의 모든 레시피에서 재료 추출
    - 냉장고에 있는 재료는 제외 (옵션)
    """
    # 1. 해당 기간의 식단표 조회
    stmt = (
        select(MealPlanItem)
        .options(
            joinedload(MealPlanItem.recipe)
            .joinedload(RecipeIngredient.recipe)
        )
        .where(
            and_(
                MealPlanItem.meal_date >= start_date,
                MealPlanItem.meal_date <= end_date,
                MealPlanItem.recipe_id != None,
            )
        )
    )
    meal_items = list(db.scalars(stmt).unique().all())

    # 2. 레시피에서 재료 추출
    recipe_ids = list(set(item.recipe_id for item in meal_items if item.recipe_id))

    if not recipe_ids:
        return {
            "start_date": start_date,
            "end_date": end_date,
            "ingredients": [],
            "total_recipes": 0,
            "excluded_count": 0,
        }

    # 레시피별 재료 조회
    stmt = (
        select(RecipeIngredient)
        .options(joinedload(RecipeIngredient.ingredient))
        .where(RecipeIngredient.recipe_id.in_(recipe_ids))
    )
    recipe_ingredients = list(db.scalars(stmt).all())

    # 3. 재료별로 그룹화 및 양 합산
    ingredient_map = defaultdict(lambda: {
        "ingredient_id": None,
        "ingredient_name": "",
        "amounts": [],
        "unit": None,
        "category": None,
        "recipes": set(),
    })

    for ri in recipe_ingredients:
        if not ri.ingredient:
            continue

        ing_id = ri.ingredient_id
        ingredient_map[ing_id]["ingredient_id"] = ing_id
        ingredient_map[ing_id]["ingredient_name"] = ri.ingredient.name
        ingredient_map[ing_id]["unit"] = ri.unit or ri.ingredient.default_unit
        ingredient_map[ing_id]["category"] = ri.ingredient.category

        # 양 추출 (숫자만)
        if ri.amount:
            try:
                match = re.search(r'[\d.]+', ri.amount)
                if match:
                    ingredient_map[ing_id]["amounts"].append(float(match.group()))
            except:
                pass

        # 사용하는 레시피 추가
        # 레시피 이름 조회
        recipe = next((m.recipe for m in meal_items if m.recipe_id == ri.recipe_id), None)
        if recipe:
            ingredient_map[ing_id]["recipes"].add(recipe.title)

    # 4. 냉장고 재료 조회 (제외용)
    fridge_items = {}
    if exclude_fridge:
        stmt = (
            select(FridgeItem)
            .options(joinedload(FridgeItem.ingredient))
            .where(FridgeItem.user_id == user_id)
        )
        fridge_list = list(db.scalars(stmt).all())
        for item in fridge_list:
            if item.ingredient_id:
                fridge_items[item.ingredient_id] = {
                    "quantity": item.quantity,
                    "unit": item.unit,
                }

    # 5. 결과 생성
    result_ingredients = []
    excluded_count = 0

    for ing_id, data in ingredient_map.items():
        total_amount = sum(data["amounts"]) if data["amounts"] else 0
        in_fridge = ing_id in fridge_items
        fridge_qty = fridge_items.get(ing_id, {}).get("quantity") if in_fridge else None

        # 냉장고에 있으면 구매 불필요
        need_to_buy = not in_fridge
        if in_fridge:
            excluded_count += 1

        result_ingredients.append({
            "ingredient_id": data["ingredient_id"],
            "ingredient_name": data["ingredient_name"],
            "total_amount": str(total_amount) if total_amount else "적당량",
            "unit": data["unit"],
            "category": data["category"],
            "in_fridge": in_fridge,
            "fridge_quantity": fridge_qty,
            "need_to_buy": need_to_buy,
            "recipes": list(data["recipes"]),
        })

    # 구매 필요한 것 먼저, 그 다음 카테고리별 정렬
    result_ingredients.sort(key=lambda x: (not x["need_to_buy"], x["category"] or ""))

    return {
        "start_date": start_date,
        "end_date": end_date,
        "ingredients": result_ingredients,
        "total_recipes": len(recipe_ids),
        "excluded_count": excluded_count,
    }
