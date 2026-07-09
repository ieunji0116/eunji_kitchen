from datetime import datetime

from pydantic import Field

from .base import BaseSchema, TimestampSchema
from .recipe import RecipeList, CookingStepResponse


# Cooking Session (요리 모드)
class CookingSessionCreate(BaseSchema):
    recipe_id: int
    servings_multiplier: float = Field(default=1.0, ge=0.1, le=10.0)


class CookingSessionUpdate(BaseSchema):
    current_step: int | None = None
    is_completed: bool | None = None


class CookingSessionResponse(TimestampSchema):
    id: int
    recipe_id: int
    recipe: RecipeList
    servings_multiplier: float
    started_at: datetime
    completed_at: datetime | None = None
    is_completed: bool
    current_step: int


# Step Progress
class StepProgressUpdate(BaseSchema):
    is_completed: bool
    timer_started_at: datetime | None = None


class StepTimeUpdate(BaseSchema):
    """스텝 시간 측정"""
    action: str = Field(..., description="시작(start) 또는 종료(end)")


class StepProgressResponse(BaseSchema):
    id: int
    step_id: int
    step: CookingStepResponse
    is_completed: bool
    completed_at: datetime | None = None
    timer_started_at: datetime | None = None
    # 시간 측정
    step_started_at: datetime | None = None
    step_ended_at: datetime | None = None
    duration_seconds: int | None = None


# 요리 모드용 전체 데이터
class CookingModeData(BaseSchema):
    session: CookingSessionResponse
    steps: list[StepProgressResponse]
    total_steps: int
    completed_steps: int
    adjusted_ingredients: list[dict]  # 인분 조절된 재료 목록
    total_duration_seconds: int | None = None  # 총 소요 시간


# Cooking Record (요리 기록)
class CookingRecordCreate(BaseSchema):
    recipe_id: int
    session_id: int | None = None
    servings: int | None = None
    rating: int | None = Field(None, ge=1, le=5)
    photo_url: str | None = None
    taste_memo: str | None = None
    improvement_memo: str | None = None
    family_feedback: str | None = None


class CookingRecordUpdate(BaseSchema):
    rating: int | None = Field(None, ge=1, le=5)
    photo_url: str | None = None
    taste_memo: str | None = None
    improvement_memo: str | None = None
    family_feedback: str | None = None


class CookingRecordResponse(CookingRecordCreate, TimestampSchema):
    id: int
    cooked_at: datetime
    recipe: RecipeList
    total_duration_seconds: int | None = None  # 세션의 총 소요 시간


class CookingRecordList(BaseSchema):
    id: int
    recipe: RecipeList
    cooked_at: datetime
    rating: int | None = None
    photo_url: str | None = None


# 타이머
class TimerInfo(BaseSchema):
    step_id: int
    duration_minutes: int
    started_at: datetime | None = None
    remaining_seconds: int | None = None


# 스텝별 시간 통계
class StepTimeStats(BaseSchema):
    """레시피 스텝별 소요 시간 통계 (이전 요리 기록 기반)"""
    step_number: int
    step_description: str
    avg_duration_seconds: int | None = None
    min_duration_seconds: int | None = None
    max_duration_seconds: int | None = None
    records_count: int = 0


class RecipeTimeStats(BaseSchema):
    """레시피 전체 시간 통계"""
    recipe_id: int
    recipe_title: str
    avg_total_seconds: int | None = None
    steps: list[StepTimeStats]
