from fastapi import APIRouter

from ....api.deps import DbSession, Pagination
from ....core.exceptions import NotFoundException
from ....crud import cooking_session_crud, cooking_record_crud
from ....schemas import (
    CookingSessionCreate,
    CookingSessionResponse,
    CookingModeData,
    CookingRecordCreate,
    CookingRecordUpdate,
    CookingRecordResponse,
    CookingRecordList,
)

router = APIRouter()


# ===== 요리 모드 (Cooking Session) =====

@router.post("/sessions", response_model=CookingSessionResponse, status_code=201)
def start_cooking_session(session_in: CookingSessionCreate, db: DbSession):
    """요리 모드 시작"""
    return cooking_session_crud.start_session(db, obj_in=session_in)


@router.get("/sessions/{session_id}")
def get_cooking_session(session_id: int, db: DbSession):
    """요리 모드 데이터 조회"""
    data = cooking_session_crud.get_cooking_mode_data(db, session_id=session_id)
    if not data:
        raise NotFoundException("요리 세션을 찾을 수 없습니다")
    return data


@router.post("/sessions/{session_id}/steps/{step_id}/complete")
def complete_step(session_id: int, step_id: int, db: DbSession):
    """단계 완료 처리"""
    progress = cooking_session_crud.complete_step(db, session_id=session_id, step_id=step_id)
    if not progress:
        raise NotFoundException("단계를 찾을 수 없습니다")
    return {"step_id": step_id, "is_completed": True}


@router.post("/sessions/{session_id}/complete")
def complete_session(session_id: int, db: DbSession):
    """요리 모드 완료"""
    session = cooking_session_crud.complete_session(db, session_id=session_id)
    if not session:
        raise NotFoundException("세션을 찾을 수 없습니다")
    return {"session_id": session_id, "is_completed": True}


@router.get("/sessions/{session_id}/timer/{step_id}")
def get_timer_info(session_id: int, step_id: int, db: DbSession):
    """단계의 타이머 정보"""
    session = cooking_session_crud.get_with_details(db, session_id)
    if not session:
        raise NotFoundException("세션을 찾을 수 없습니다")

    # 해당 단계 찾기
    step_progress = None
    for sp in session.step_progress:
        if sp.step_id == step_id:
            step_progress = sp
            break

    if not step_progress:
        raise NotFoundException("단계를 찾을 수 없습니다")

    # 타이머 시간 추출
    duration = cooking_session_crud.extract_timer_from_step(step_progress.step.description)

    return {
        "step_id": step_id,
        "duration_minutes": duration,
        "timer_started_at": step_progress.timer_started_at,
    }


@router.post("/sessions/{session_id}/steps/{step_id}/start-time")
def start_step_time(session_id: int, step_id: int, db: DbSession):
    """단계 시간 측정 시작"""
    progress = cooking_session_crud.start_step_time(db, session_id=session_id, step_id=step_id)
    if not progress:
        raise NotFoundException("단계를 찾을 수 없습니다")
    return {
        "step_id": step_id,
        "step_started_at": progress.step_started_at,
    }


@router.post("/sessions/{session_id}/steps/{step_id}/end-time")
def end_step_time(session_id: int, step_id: int, db: DbSession):
    """단계 시간 측정 종료"""
    progress = cooking_session_crud.end_step_time(db, session_id=session_id, step_id=step_id)
    if not progress:
        raise NotFoundException("단계를 찾을 수 없습니다")
    return {
        "step_id": step_id,
        "step_started_at": progress.step_started_at,
        "step_ended_at": progress.step_ended_at,
        "duration_seconds": progress.duration_seconds,
    }


@router.get("/sessions/{session_id}/time-stats")
def get_session_time_stats(session_id: int, db: DbSession):
    """세션의 스텝별 시간 통계"""
    stats = cooking_session_crud.get_session_time_stats(db, session_id=session_id)
    if stats is None:
        raise NotFoundException("세션을 찾을 수 없습니다")
    return stats


@router.get("/recipes/{recipe_id}/time-stats")
def get_recipe_time_stats(recipe_id: int, db: DbSession):
    """레시피의 평균 스텝별 시간 통계 (여러 세션 기반)"""
    return cooking_session_crud.get_recipe_time_stats(db, recipe_id=recipe_id)


# ===== 요리 기록 (Cooking Record) =====

@router.get("/records", response_model=list[CookingRecordList])
def get_cooking_records(db: DbSession, pagination: Pagination):
    """요리 기록 목록 조회"""
    return cooking_record_crud.get_recent(db, limit=pagination.limit)


@router.get("/records/stats")
def get_cooking_stats(db: DbSession):
    """요리 통계"""
    return cooking_record_crud.get_stats(db)


@router.get("/records/recipe/{recipe_id}", response_model=list[CookingRecordResponse])
def get_records_by_recipe(recipe_id: int, db: DbSession):
    """특정 레시피의 요리 기록"""
    return cooking_record_crud.get_by_recipe(db, recipe_id=recipe_id)


@router.get("/records/{record_id}", response_model=CookingRecordResponse)
def get_cooking_record(record_id: int, db: DbSession):
    """요리 기록 상세 조회"""
    record = cooking_record_crud.get(db, record_id)
    if not record:
        raise NotFoundException("요리 기록을 찾을 수 없습니다")
    return record


@router.post("/records", response_model=CookingRecordResponse, status_code=201)
def create_cooking_record(record_in: CookingRecordCreate, db: DbSession):
    """요리 기록 생성"""
    return cooking_record_crud.create(db, obj_in=record_in)


@router.patch("/records/{record_id}", response_model=CookingRecordResponse)
def update_cooking_record(record_id: int, record_in: CookingRecordUpdate, db: DbSession):
    """요리 기록 수정"""
    record = cooking_record_crud.get(db, record_id)
    if not record:
        raise NotFoundException("요리 기록을 찾을 수 없습니다")
    return cooking_record_crud.update(db, db_obj=record, obj_in=record_in)


@router.delete("/records/{record_id}", status_code=204)
def delete_cooking_record(record_id: int, db: DbSession):
    """요리 기록 삭제"""
    record = cooking_record_crud.delete(db, id=record_id)
    if not record:
        raise NotFoundException("요리 기록을 찾을 수 없습니다")
