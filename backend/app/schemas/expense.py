from decimal import Decimal

from .base import BaseSchema


class CategoryExpense(BaseSchema):
    """카테고리별 지출"""
    category: str  # "육류", "채소" 등
    total: Decimal
    percentage: float
    items_count: int


class MonthlyExpense(BaseSchema):
    """월별 지출"""
    year: int
    month: int
    total: Decimal
    items_count: int


class TopPurchase(BaseSchema):
    """상위 구매 항목"""
    ingredient_name: str
    price: Decimal
    quantity: int
    purchased_at: str


class ExpenseSummary(BaseSchema):
    """지출 요약"""
    current_month: MonthlyExpense
    previous_month: MonthlyExpense | None
    change_amount: Decimal  # 증감액 (양수: 증가, 음수: 감소)
    change_percentage: float  # 증감률
    by_category: list[CategoryExpense]
    top_purchases: list[TopPurchase]


class RecipeExpense(BaseSchema):
    """레시피별 비용"""
    recipe_id: int
    recipe_title: str
    recipe_image: str | None
    total_cost: Decimal
    times_cooked: int
    avg_cost_per_cook: Decimal
