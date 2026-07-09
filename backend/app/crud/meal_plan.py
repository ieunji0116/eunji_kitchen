from datetime import date
from calendar import monthrange

from sqlalchemy import select, and_
from sqlalchemy.orm import Session, joinedload

from .base import CRUDBase
from ..models import MealPlan, MealPlanItem
from ..schemas import MealPlanCreate, MealPlanUpdate, MealPlanItemCreate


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
            }

        for meal in meals:
            if meal.meal_date in days:
                days[meal.meal_date][meal.meal_type].append(meal)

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
