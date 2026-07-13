from fastapi import APIRouter, Query

from ....api.deps import DbSession, CurrentUser
from ....crud.expense import get_expense_summary, get_recipe_expenses
from ....schemas.expense import ExpenseSummary, RecipeExpense

router = APIRouter()


@router.get("/summary", response_model=ExpenseSummary)
def get_summary(
    current_user: CurrentUser,
    db: DbSession,
    year: int | None = Query(None, description="년도 (기본값: 현재 년)"),
    month: int | None = Query(None, ge=1, le=12, description="월 (기본값: 현재 월)"),
):
    """월별 지출 요약

    - 이번 달 총 지출
    - 저번 달 대비 증감
    - 카테고리별 분석
    - 상위 구매 항목
    """
    return get_expense_summary(db, user_id=current_user.id, year=year, month=month)


@router.get("/by-recipe", response_model=list[RecipeExpense])
def get_by_recipe(
    current_user: CurrentUser,
    db: DbSession,
    year: int | None = Query(None, description="년도 (기본값: 현재 년)"),
    month: int | None = Query(None, ge=1, le=12, description="월 (기본값: 현재 월)"),
):
    """레시피별 비용 분석

    - 레시피별 총 비용
    - 요리 횟수
    - 1회 평균 비용
    """
    return get_recipe_expenses(db, user_id=current_user.id, year=year, month=month)
