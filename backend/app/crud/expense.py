import re
from datetime import date
from decimal import Decimal
from collections import defaultdict

from sqlalchemy import select, and_, extract
from sqlalchemy.orm import Session, joinedload

from ..models import CookingRecord, RecipeIngredient
from ..schemas.expense import (
    ExpenseSummary,
    MonthlyExpense,
    CategoryExpense,
    TopPurchase,
    RecipeExpense,
)


def get_expense_summary(
    db: Session, *, user_id: int, year: int | None = None, month: int | None = None
) -> ExpenseSummary:
    """월별 지출 요약 (요리 기록 기반)"""
    today = date.today()
    target_year = year or today.year
    target_month = month or today.month

    # 이번 달 지출 (요리 기록 기반)
    current_month = _get_monthly_expense_from_cooking(db, user_id, target_year, target_month)

    # 저번 달 지출
    prev_month_num = target_month - 1
    prev_year = target_year
    if prev_month_num == 0:
        prev_month_num = 12
        prev_year = target_year - 1

    previous_month = _get_monthly_expense_from_cooking(db, user_id, prev_year, prev_month_num)

    # 증감 계산
    change_amount = current_month.total - (previous_month.total if previous_month else Decimal(0))
    if previous_month and previous_month.total > 0:
        change_percentage = float((change_amount / previous_month.total) * 100)
    else:
        change_percentage = 0.0

    # 카테고리별 지출 (요리 기록 기반)
    by_category = _get_category_breakdown_from_cooking(db, user_id, target_year, target_month)

    # 상위 사용 재료
    top_purchases = _get_top_ingredients_from_cooking(db, user_id, target_year, target_month)

    return ExpenseSummary(
        current_month=current_month,
        previous_month=previous_month if previous_month.total > 0 else None,
        change_amount=change_amount,
        change_percentage=round(change_percentage, 1),
        by_category=by_category,
        top_purchases=top_purchases,
    )


def _get_monthly_expense_from_cooking(
    db: Session, user_id: int, year: int, month: int
) -> MonthlyExpense:
    """월별 총 지출 계산 (요리 기록 기반)"""
    # 해당 월의 요리 기록 조회
    stmt = (
        select(CookingRecord)
        .options(joinedload(CookingRecord.recipe))
        .where(
            and_(
                CookingRecord.user_id == user_id,
                extract("year", CookingRecord.cooked_at) == year,
                extract("month", CookingRecord.cooked_at) == month,
            )
        )
    )
    records = db.scalars(stmt).unique().all()

    total = Decimal(0)
    items_count = 0

    for record in records:
        if not record.recipe_id:
            continue

        # 레시피의 재료 비용 계산
        cost = _calculate_recipe_ingredient_cost(db, record.recipe_id)
        total += cost
        items_count += 1

    return MonthlyExpense(
        year=year,
        month=month,
        total=total,
        items_count=items_count,
    )


def _calculate_recipe_ingredient_cost(db: Session, recipe_id: int) -> Decimal:
    """레시피의 재료 비용 계산 (재료의 price_per_unit 기반)"""
    stmt = (
        select(RecipeIngredient)
        .options(joinedload(RecipeIngredient.ingredient))
        .where(RecipeIngredient.recipe_id == recipe_id)
    )
    recipe_ingredients = db.scalars(stmt).unique().all()

    total_cost = Decimal(0)

    for ri in recipe_ingredients:
        if not ri.ingredient:
            continue

        # 재료의 price_per_unit 사용
        if ri.ingredient.price_per_unit:
            # amount 파싱 시도 (숫자만 추출)
            amount_value = Decimal(1)  # 기본값
            if ri.amount:
                try:
                    # "200g", "2개", "1/2컵" 등에서 숫자 추출
                    match = re.search(r'[\d.]+', ri.amount)
                    if match:
                        amount_value = Decimal(match.group())
                except:
                    pass

            # price_unit이 "100g"일 경우 amount에 맞춰 계산
            # 단순화: price_per_unit * 사용량 (대략적 계산)
            total_cost += ri.ingredient.price_per_unit * amount_value / Decimal(100)

    return total_cost


def _get_category_breakdown_from_cooking(
    db: Session, user_id: int, year: int, month: int
) -> list[CategoryExpense]:
    """카테고리별 지출 분석 (요리 기록 기반)"""
    # 해당 월의 요리 기록 조회
    stmt = (
        select(CookingRecord)
        .where(
            and_(
                CookingRecord.user_id == user_id,
                extract("year", CookingRecord.cooked_at) == year,
                extract("month", CookingRecord.cooked_at) == month,
            )
        )
    )
    records = db.scalars(stmt).all()

    category_totals: dict[str, dict] = defaultdict(
        lambda: {"total": Decimal(0), "items_count": 0}
    )
    grand_total = Decimal(0)

    for record in records:
        if not record.recipe_id:
            continue

        # 레시피의 재료들 조회
        ri_stmt = (
            select(RecipeIngredient)
            .options(joinedload(RecipeIngredient.ingredient))
            .where(RecipeIngredient.recipe_id == record.recipe_id)
        )
        recipe_ingredients = db.scalars(ri_stmt).unique().all()

        for ri in recipe_ingredients:
            if not ri.ingredient or not ri.ingredient.price_per_unit:
                continue

            # 비용 계산
            amount_value = Decimal(1)
            if ri.amount:
                try:
                    match = re.search(r'[\d.]+', ri.amount)
                    if match:
                        amount_value = Decimal(match.group())
                except:
                    pass

            cost = ri.ingredient.price_per_unit * amount_value / Decimal(100)
            category = ri.ingredient.category or "기타"

            category_totals[category]["total"] += cost
            category_totals[category]["items_count"] += 1
            grand_total += cost

    # 비율 계산 및 정렬
    result = []
    for category, data in sorted(category_totals.items(), key=lambda x: x[1]["total"], reverse=True):
        percentage = float((data["total"] / grand_total) * 100) if grand_total > 0 else 0
        result.append(
            CategoryExpense(
                category=category,
                total=data["total"],
                percentage=round(percentage, 1),
                items_count=data["items_count"],
            )
        )

    return result


def _get_top_ingredients_from_cooking(
    db: Session, user_id: int, year: int, month: int, limit: int = 5
) -> list[TopPurchase]:
    """상위 사용 재료 (요리 기록 기반)"""
    # 해당 월의 요리 기록 조회
    stmt = (
        select(CookingRecord)
        .where(
            and_(
                CookingRecord.user_id == user_id,
                extract("year", CookingRecord.cooked_at) == year,
                extract("month", CookingRecord.cooked_at) == month,
            )
        )
    )
    records = db.scalars(stmt).all()

    # 재료별 비용 집계
    ingredient_costs: dict[str, dict] = defaultdict(
        lambda: {"total_cost": Decimal(0), "usage_count": 0, "last_used": None}
    )

    for record in records:
        if not record.recipe_id:
            continue

        # 레시피의 재료들 조회
        ri_stmt = (
            select(RecipeIngredient)
            .options(joinedload(RecipeIngredient.ingredient))
            .where(RecipeIngredient.recipe_id == record.recipe_id)
        )
        recipe_ingredients = db.scalars(ri_stmt).unique().all()

        for ri in recipe_ingredients:
            if not ri.ingredient or not ri.ingredient.price_per_unit:
                continue

            # 비용 계산
            amount_value = Decimal(1)
            if ri.amount:
                try:
                    match = re.search(r'[\d.]+', ri.amount)
                    if match:
                        amount_value = Decimal(match.group())
                except:
                    pass

            cost = ri.ingredient.price_per_unit * amount_value / Decimal(100)
            name = ri.ingredient.name

            ingredient_costs[name]["total_cost"] += cost
            ingredient_costs[name]["usage_count"] += 1
            ingredient_costs[name]["last_used"] = record.cooked_at.isoformat() if record.cooked_at else None

    # 비용 높은 순 정렬
    sorted_ingredients = sorted(
        ingredient_costs.items(),
        key=lambda x: x[1]["total_cost"],
        reverse=True
    )

    return [
        TopPurchase(
            ingredient_name=name,
            price=data["total_cost"],
            quantity=data["usage_count"],
            purchased_at=data["last_used"],
        )
        for name, data in sorted_ingredients[:limit]
    ]


def get_recipe_expenses(
    db: Session, *, user_id: int, year: int | None = None, month: int | None = None
) -> list[RecipeExpense]:
    """레시피별 비용 분석"""
    today = date.today()
    target_year = year or today.year
    target_month = month or today.month

    # 해당 월의 요리 기록 조회
    stmt = (
        select(CookingRecord)
        .options(joinedload(CookingRecord.recipe))
        .where(
            and_(
                CookingRecord.user_id == user_id,
                extract("year", CookingRecord.cooked_at) == target_year,
                extract("month", CookingRecord.cooked_at) == target_month,
            )
        )
    )
    records = db.scalars(stmt).unique().all()

    # 레시피별 집계
    recipe_data: dict[int, dict] = defaultdict(
        lambda: {"recipe": None, "total_cost": Decimal(0), "times_cooked": 0}
    )

    for record in records:
        if not record.recipe:
            continue

        recipe_id = record.recipe_id
        recipe_data[recipe_id]["recipe"] = record.recipe
        recipe_data[recipe_id]["times_cooked"] += 1

        # 레시피의 예상 비용 계산 (재료 기반)
        cost = _estimate_recipe_cost(db, record.recipe_id)
        recipe_data[recipe_id]["total_cost"] += cost

    # 결과 생성
    result = []
    for recipe_id, data in recipe_data.items():
        if data["recipe"]:
            result.append(
                RecipeExpense(
                    recipe_id=recipe_id,
                    recipe_title=data["recipe"].title,
                    recipe_image=data["recipe"].image_url,
                    total_cost=data["total_cost"],
                    times_cooked=data["times_cooked"],
                    avg_cost_per_cook=data["total_cost"] / data["times_cooked"] if data["times_cooked"] > 0 else Decimal(0),
                )
            )

    # 비용 높은 순 정렬
    result.sort(key=lambda x: x.total_cost, reverse=True)
    return result


def _estimate_recipe_cost(db: Session, recipe_id: int) -> Decimal:
    """레시피의 예상 비용 계산 (재료의 price_per_unit 기반)"""
    # _calculate_recipe_ingredient_cost와 동일한 로직 사용
    return _calculate_recipe_ingredient_cost(db, recipe_id)
