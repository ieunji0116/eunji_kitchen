from fastapi import APIRouter, Query

from ....api.deps import DbSession, Pagination
from ....core.exceptions import NotFoundException, ConflictException
from ....crud import meal_plan_crud
from ....schemas import (
    MealPlanCreate,
    MealPlanUpdate,
    MealPlanResponse,
    MealPlanList,
    MealPlanItemCreate,
    MealPlanItemResponse,
)

router = APIRouter()


@router.get("/", response_model=list[MealPlanList])
def get_meal_plans(db: DbSession, pagination: Pagination):
    """식단표 목록 조회"""
    return meal_plan_crud.get_multi(db, skip=pagination.skip, limit=pagination.limit)


@router.get("/calendar")
def get_calendar(
    db: DbSession,
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
):
    """월간 캘린더 데이터 조회"""
    return meal_plan_crud.get_calendar(db, year=year, month=month)


@router.get("/{meal_plan_id}", response_model=MealPlanResponse)
def get_meal_plan(meal_plan_id: int, db: DbSession):
    """식단표 상세 조회"""
    meal_plan = meal_plan_crud.get_with_meals(db, meal_plan_id)
    if not meal_plan:
        raise NotFoundException("식단표를 찾을 수 없습니다")
    return meal_plan


@router.post("/", response_model=MealPlanResponse, status_code=201)
def create_meal_plan(meal_plan_in: MealPlanCreate, db: DbSession):
    """식단표 생성"""
    # 같은 년/월 식단표 중복 체크
    existing = meal_plan_crud.get_by_month(db, year=meal_plan_in.year, month=meal_plan_in.month)
    if existing:
        raise ConflictException(f"{meal_plan_in.year}년 {meal_plan_in.month}월 식단표가 이미 존재합니다")
    return meal_plan_crud.create_with_meals(db, obj_in=meal_plan_in)


@router.patch("/{meal_plan_id}", response_model=MealPlanResponse)
def update_meal_plan(meal_plan_id: int, meal_plan_in: MealPlanUpdate, db: DbSession):
    """식단표 수정"""
    meal_plan = meal_plan_crud.get(db, meal_plan_id)
    if not meal_plan:
        raise NotFoundException("식단표를 찾을 수 없습니다")
    return meal_plan_crud.update(db, db_obj=meal_plan, obj_in=meal_plan_in)


@router.delete("/{meal_plan_id}", status_code=204)
def delete_meal_plan(meal_plan_id: int, db: DbSession):
    """식단표 삭제"""
    meal_plan = meal_plan_crud.delete(db, id=meal_plan_id)
    if not meal_plan:
        raise NotFoundException("식단표를 찾을 수 없습니다")


# 개별 식사 관리
@router.post("/{meal_plan_id}/meals", response_model=MealPlanItemResponse, status_code=201)
def add_meal(meal_plan_id: int, meal_in: MealPlanItemCreate, db: DbSession):
    """식단표에 식사 추가"""
    meal_plan = meal_plan_crud.get(db, meal_plan_id)
    if not meal_plan:
        raise NotFoundException("식단표를 찾을 수 없습니다")
    return meal_plan_crud.add_meal(db, meal_plan_id=meal_plan_id, meal_in=meal_in)


@router.delete("/meals/{meal_id}", status_code=204)
def remove_meal(meal_id: int, db: DbSession):
    """식사 삭제"""
    meal = meal_plan_crud.remove_meal(db, meal_id=meal_id)
    if not meal:
        raise NotFoundException("식사를 찾을 수 없습니다")
