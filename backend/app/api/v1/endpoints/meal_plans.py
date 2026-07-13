from datetime import date

from fastapi import APIRouter, Query

from ....api.deps import DbSession, Pagination, CurrentUser
from ....core.exceptions import NotFoundException, ConflictException
from ....crud import meal_plan_crud, meal_template_crud, generate_shopping_list
from ....schemas import (
    MealPlanCreate,
    MealPlanUpdate,
    MealPlanResponse,
    MealPlanList,
    MealPlanItemCreate,
    MealPlanItemResponse,
    # 장보기 목록
    GenerateShoppingListRequest,
    GenerateShoppingListResponse,
    # 템플릿
    MealTemplateCreate,
    MealTemplateUpdate,
    MealTemplateResponse,
    MealTemplateList,
    ApplyTemplateRequest,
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


# ==================== 반복 식단 템플릿 ====================
# 주의: /{meal_plan_id} 보다 먼저 등록되어야 함

@router.get("/templates", response_model=list[MealTemplateList])
def get_templates(db: DbSession, current_user: CurrentUser):
    """내 식단 템플릿 목록 조회"""
    templates = meal_template_crud.get_user_templates(db, user_id=current_user.id)
    return [
        MealTemplateList(
            id=t.id,
            name=t.name,
            description=t.description,
            meals_count=len(t.items),
        )
        for t in templates
    ]


@router.get("/templates/{template_id}", response_model=MealTemplateResponse)
def get_template(template_id: int, db: DbSession, current_user: CurrentUser):
    """템플릿 상세 조회"""
    template = meal_template_crud.get_with_items(db, template_id=template_id)
    if not template:
        raise NotFoundException("템플릿을 찾을 수 없습니다")
    if template.user_id != current_user.id:
        raise NotFoundException("템플릿을 찾을 수 없습니다")
    return template


@router.post("/templates", response_model=MealTemplateResponse, status_code=201)
def create_template(
    template_in: MealTemplateCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    식단 템플릿 생성

    예: "평일 아침 루틴", "다이어트 식단" 등
    자주 사용하는 식단 패턴을 저장해두고 재사용
    """
    return meal_template_crud.create_with_items(
        db, obj_in=template_in, user_id=current_user.id
    )


@router.patch("/templates/{template_id}", response_model=MealTemplateResponse)
def update_template(
    template_id: int,
    template_in: MealTemplateUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    """템플릿 수정"""
    template = meal_template_crud.get(db, template_id)
    if not template or template.user_id != current_user.id:
        raise NotFoundException("템플릿을 찾을 수 없습니다")
    return meal_template_crud.update(db, db_obj=template, obj_in=template_in)


@router.delete("/templates/{template_id}", status_code=204)
def delete_template(template_id: int, db: DbSession, current_user: CurrentUser):
    """템플릿 삭제"""
    template = meal_template_crud.get(db, template_id)
    if not template or template.user_id != current_user.id:
        raise NotFoundException("템플릿을 찾을 수 없습니다")
    meal_template_crud.delete_template(db, template_id=template_id)


@router.post("/templates/{template_id}/apply", response_model=list[MealPlanItemResponse])
def apply_template(
    template_id: int,
    request: ApplyTemplateRequest,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    템플릿을 특정 날짜에 적용

    선택한 날짜에 템플릿의 모든 식사를 추가합니다.
    """
    template = meal_template_crud.get(db, template_id)
    if not template or template.user_id != current_user.id:
        raise NotFoundException("템플릿을 찾을 수 없습니다")

    # 해당 월의 식단표 찾기 또는 생성
    year = request.target_date.year
    month = request.target_date.month
    meal_plan = meal_plan_crud.get_by_month(db, year=year, month=month)

    if not meal_plan:
        from ....schemas import MealPlanCreate
        meal_plan = meal_plan_crud.create_with_meals(
            db,
            obj_in=MealPlanCreate(
                name=f"{year}년 {month}월 식단",
                year=year,
                month=month,
            )
        )

    items = meal_template_crud.apply_to_date(
        db,
        template_id=template_id,
        target_date=request.target_date,
        meal_plan_id=meal_plan.id,
    )
    return items


# ==================== 식단표 상세 ====================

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


# ==================== 자동 장보기 목록 생성 ====================

@router.post("/generate-shopping-list", response_model=GenerateShoppingListResponse)
def generate_shopping_list_endpoint(
    request: GenerateShoppingListRequest,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    식단표 기간에 필요한 장보기 목록 자동 생성

    - 선택한 기간의 모든 레시피에서 필요한 재료 추출
    - 냉장고에 있는 재료는 자동으로 제외 (옵션)
    - 재료별로 그룹화하여 총 필요량 계산
    """
    result = generate_shopping_list(
        db,
        user_id=current_user.id,
        start_date=request.start_date,
        end_date=request.end_date,
        exclude_fridge=request.exclude_fridge,
    )
    return result


@router.get("/shopping-list-preview")
def preview_shopping_list(
    db: DbSession,
    current_user: CurrentUser,
    start_date: date = Query(..., description="시작일"),
    end_date: date = Query(..., description="종료일"),
    exclude_fridge: bool = Query(True, description="냉장고 재료 제외"),
):
    """
    장보기 목록 미리보기 (GET 방식)
    """
    result = generate_shopping_list(
        db,
        user_id=current_user.id,
        start_date=start_date,
        end_date=end_date,
        exclude_fridge=exclude_fridge,
    )
    return result
