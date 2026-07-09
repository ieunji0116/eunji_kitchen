import re
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from .base import CRUDBase
from ..models import CookingSession, CookingStepProgress, CookingRecord, Recipe, CookingStep
from ..schemas import CookingSessionCreate, CookingSessionUpdate, CookingRecordCreate, CookingRecordUpdate


class CRUDCookingSession(CRUDBase[CookingSession, CookingSessionCreate, CookingSessionUpdate]):
    def get_with_details(self, db: Session, id: int) -> CookingSession | None:
        stmt = (
            select(CookingSession)
            .options(
                joinedload(CookingSession.recipe),
                joinedload(CookingSession.step_progress).joinedload(CookingStepProgress.step),
            )
            .where(CookingSession.id == id)
        )
        return db.scalar(stmt)

    def start_session(self, db: Session, *, obj_in: CookingSessionCreate) -> CookingSession:
        """요리 세션 시작"""
        session = CookingSession(
            recipe_id=obj_in.recipe_id,
            servings_multiplier=obj_in.servings_multiplier,
        )
        db.add(session)
        db.flush()

        # 레시피의 모든 단계에 대해 진행 상황 생성
        stmt = select(CookingStep).where(CookingStep.recipe_id == obj_in.recipe_id).order_by(CookingStep.step_number)
        steps = list(db.scalars(stmt).all())

        for step in steps:
            progress = CookingStepProgress(
                session_id=session.id,
                step_id=step.id,
            )
            db.add(progress)

        db.commit()
        db.refresh(session)
        return session

    def complete_step(self, db: Session, *, session_id: int, step_id: int) -> CookingStepProgress | None:
        """단계 완료 처리"""
        stmt = select(CookingStepProgress).where(
            CookingStepProgress.session_id == session_id,
            CookingStepProgress.step_id == step_id,
        )
        progress = db.scalar(stmt)

        if progress:
            progress.is_completed = True
            progress.completed_at = datetime.now()

            # 다음 단계로 이동
            session = db.get(CookingSession, session_id)
            if session:
                session.current_step += 1

            db.commit()
            db.refresh(progress)

        return progress

    def complete_session(self, db: Session, *, session_id: int) -> CookingSession | None:
        """요리 세션 완료"""
        session = db.get(CookingSession, session_id)
        if session:
            session.is_completed = True
            session.completed_at = datetime.now()
            db.commit()
            db.refresh(session)
        return session

    def get_cooking_mode_data(self, db: Session, *, session_id: int) -> dict | None:
        """요리 모드용 전체 데이터"""
        session = self.get_with_details(db, session_id)
        if not session:
            return None

        # 레시피 상세 정보
        recipe_stmt = (
            select(Recipe)
            .options(
                joinedload(Recipe.recipe_ingredients),
                joinedload(Recipe.steps),
            )
            .where(Recipe.id == session.recipe_id)
        )
        recipe = db.scalar(recipe_stmt)

        # 인분 조절된 재료 계산
        adjusted_ingredients = []
        if recipe:
            for ri in recipe.recipe_ingredients:
                adjusted = {
                    "name": ri.ingredient.name if ri.ingredient else "",
                    "original_amount": ri.amount,
                    "unit": ri.unit,
                    "adjusted_amount": self._adjust_amount(ri.amount, session.servings_multiplier),
                    "is_optional": ri.is_optional,
                }
                adjusted_ingredients.append(adjusted)

        return {
            "session": session,
            "steps": session.step_progress,
            "total_steps": len(session.step_progress),
            "completed_steps": sum(1 for p in session.step_progress if p.is_completed),
            "adjusted_ingredients": adjusted_ingredients,
        }

    def _adjust_amount(self, amount: str | None, multiplier: float) -> str | None:
        """재료 양 조절"""
        if not amount:
            return None

        # 숫자 추출 시도
        match = re.search(r"(\d+\.?\d*)", amount)
        if match:
            num = float(match.group(1))
            adjusted_num = num * multiplier

            # 정수로 표현 가능하면 정수로
            if adjusted_num == int(adjusted_num):
                adjusted_num = int(adjusted_num)

            return amount.replace(match.group(1), str(adjusted_num))

        return amount

    def extract_timer_from_step(self, step_description: str) -> int | None:
        """조리 단계에서 타이머 시간 추출 (분 단위)"""
        patterns = [
            r"(\d+)분간",
            r"(\d+)분\s*(?:동안|정도)",
            r"(\d+)분",
            r"(\d+)시간",
        ]

        for pattern in patterns:
            match = re.search(pattern, step_description)
            if match:
                minutes = int(match.group(1))
                if "시간" in pattern:
                    minutes *= 60
                return minutes

        return None

    def start_step_time(self, db: Session, *, session_id: int, step_id: int) -> CookingStepProgress | None:
        """스텝 시간 측정 시작"""
        stmt = select(CookingStepProgress).where(
            CookingStepProgress.session_id == session_id,
            CookingStepProgress.step_id == step_id,
        )
        progress = db.scalar(stmt)

        if progress:
            progress.step_started_at = datetime.now()
            progress.step_ended_at = None
            progress.duration_seconds = None
            db.commit()
            db.refresh(progress)

        return progress

    def end_step_time(self, db: Session, *, session_id: int, step_id: int) -> CookingStepProgress | None:
        """스텝 시간 측정 종료"""
        stmt = select(CookingStepProgress).where(
            CookingStepProgress.session_id == session_id,
            CookingStepProgress.step_id == step_id,
        )
        progress = db.scalar(stmt)

        if progress and progress.step_started_at:
            progress.step_ended_at = datetime.now()
            # 소요 시간 계산 (초 단위)
            delta = progress.step_ended_at - progress.step_started_at
            progress.duration_seconds = int(delta.total_seconds())
            db.commit()
            db.refresh(progress)

        return progress

    def get_session_time_stats(self, db: Session, *, session_id: int) -> dict | None:
        """세션의 스텝별 시간 통계"""
        session = self.get_with_details(db, session_id)
        if not session:
            return None

        steps_stats = []
        total_seconds = 0

        for sp in session.step_progress:
            step_stat = {
                "step_id": sp.step_id,
                "step_number": sp.step.step_number,
                "description": sp.step.description[:50] + "..." if len(sp.step.description) > 50 else sp.step.description,
                "step_started_at": sp.step_started_at.isoformat() if sp.step_started_at else None,
                "step_ended_at": sp.step_ended_at.isoformat() if sp.step_ended_at else None,
                "duration_seconds": sp.duration_seconds,
                "duration_formatted": self._format_duration(sp.duration_seconds) if sp.duration_seconds else None,
            }
            steps_stats.append(step_stat)
            if sp.duration_seconds:
                total_seconds += sp.duration_seconds

        return {
            "session_id": session_id,
            "recipe_id": session.recipe_id,
            "recipe_title": session.recipe.title if session.recipe else None,
            "steps": steps_stats,
            "total_duration_seconds": total_seconds,
            "total_duration_formatted": self._format_duration(total_seconds),
        }

    def get_recipe_time_stats(self, db: Session, *, recipe_id: int) -> dict:
        """레시피의 평균 스텝별 시간 통계 (여러 세션 기반)"""
        # 완료된 세션들 조회
        stmt = (
            select(CookingSession)
            .options(
                joinedload(CookingSession.step_progress).joinedload(CookingStepProgress.step),
            )
            .where(
                CookingSession.recipe_id == recipe_id,
                CookingSession.is_completed == True,
            )
        )
        sessions = list(db.scalars(stmt).unique().all())

        if not sessions:
            return {
                "recipe_id": recipe_id,
                "total_sessions": 0,
                "steps": [],
                "average_total_duration": None,
            }

        # 스텝별 시간 수집
        step_times: dict[int, list[int]] = {}  # step_id -> [durations]
        step_info: dict[int, dict] = {}  # step_id -> step info

        for session in sessions:
            for sp in session.step_progress:
                if sp.duration_seconds:
                    if sp.step_id not in step_times:
                        step_times[sp.step_id] = []
                        step_info[sp.step_id] = {
                            "step_number": sp.step.step_number,
                            "description": sp.step.description[:50] + "..." if len(sp.step.description) > 50 else sp.step.description,
                        }
                    step_times[sp.step_id].append(sp.duration_seconds)

        # 평균 계산
        steps_stats = []
        total_avg = 0

        for step_id, times in sorted(step_times.items(), key=lambda x: step_info[x[0]]["step_number"]):
            avg = sum(times) / len(times)
            total_avg += avg
            steps_stats.append({
                "step_id": step_id,
                "step_number": step_info[step_id]["step_number"],
                "description": step_info[step_id]["description"],
                "average_duration_seconds": int(avg),
                "average_duration_formatted": self._format_duration(int(avg)),
                "min_duration_seconds": min(times),
                "max_duration_seconds": max(times),
                "sample_count": len(times),
            })

        return {
            "recipe_id": recipe_id,
            "total_sessions": len(sessions),
            "steps": steps_stats,
            "average_total_duration_seconds": int(total_avg),
            "average_total_duration_formatted": self._format_duration(int(total_avg)),
        }

    def _format_duration(self, seconds: int) -> str:
        """초를 읽기 쉬운 형식으로 변환"""
        if seconds < 60:
            return f"{seconds}초"
        elif seconds < 3600:
            minutes = seconds // 60
            secs = seconds % 60
            return f"{minutes}분 {secs}초" if secs else f"{minutes}분"
        else:
            hours = seconds // 3600
            minutes = (seconds % 3600) // 60
            return f"{hours}시간 {minutes}분" if minutes else f"{hours}시간"


class CRUDCookingRecord(CRUDBase[CookingRecord, CookingRecordCreate, CookingRecordUpdate]):
    def get_by_recipe(self, db: Session, *, recipe_id: int) -> list[CookingRecord]:
        stmt = (
            select(CookingRecord)
            .options(joinedload(CookingRecord.recipe))
            .where(CookingRecord.recipe_id == recipe_id)
            .order_by(CookingRecord.cooked_at.desc())
        )
        return list(db.scalars(stmt).all())

    def get_recent(self, db: Session, *, limit: int = 10) -> list[CookingRecord]:
        stmt = (
            select(CookingRecord)
            .options(joinedload(CookingRecord.recipe))
            .order_by(CookingRecord.cooked_at.desc())
            .limit(limit)
        )
        return list(db.scalars(stmt).all())

    def get_stats(self, db: Session) -> dict:
        """요리 통계"""
        all_records = self.get_multi(db, limit=1000)

        total = len(all_records)
        if total == 0:
            return {
                "total_cooked": 0,
                "average_rating": None,
                "most_cooked_recipe": None,
            }

        # 평균 별점
        ratings = [r.rating for r in all_records if r.rating]
        avg_rating = sum(ratings) / len(ratings) if ratings else None

        # 가장 많이 만든 레시피
        recipe_counts = {}
        for r in all_records:
            recipe_counts[r.recipe_id] = recipe_counts.get(r.recipe_id, 0) + 1

        most_cooked_id = max(recipe_counts, key=recipe_counts.get) if recipe_counts else None

        return {
            "total_cooked": total,
            "average_rating": round(avg_rating, 1) if avg_rating else None,
            "most_cooked_recipe_id": most_cooked_id,
            "most_cooked_count": recipe_counts.get(most_cooked_id, 0) if most_cooked_id else 0,
        }


cooking_session_crud = CRUDCookingSession(CookingSession)
cooking_record_crud = CRUDCookingRecord(CookingRecord)
