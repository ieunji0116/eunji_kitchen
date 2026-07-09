from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from .base import BaseModel
from ..core.database import Base

if TYPE_CHECKING:
    from .recipe import Recipe, CookingStep
    from .user import User


class CookingSession(BaseModel):
    """요리 세션 (요리 모드에서 사용)"""
    __tablename__ = "cooking_sessions"

    recipe_id: Mapped[int] = mapped_column(Integer, ForeignKey("recipes.id"), nullable=False)
    servings_multiplier: Mapped[float] = mapped_column(default=1.0)  # 인분 배율

    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    current_step: Mapped[int] = mapped_column(Integer, default=1)

    # Relationships
    recipe: Mapped["Recipe"] = relationship()
    step_progress: Mapped[list["CookingStepProgress"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<CookingSession(id={self.id}, recipe_id={self.recipe_id})>"


class CookingStepProgress(Base):
    """요리 단계별 진행 상황"""
    __tablename__ = "cooking_step_progress"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("cooking_sessions.id"), nullable=False)
    step_id: Mapped[int] = mapped_column(Integer, ForeignKey("cooking_steps.id"), nullable=False)

    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    timer_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # 시간 측정 (시작/종료 버튼으로 측정)
    step_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)  # 스텝 시작 시간
    step_ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)  # 스텝 종료 시간
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 소요 시간 (초)

    # Relationships
    session: Mapped["CookingSession"] = relationship(back_populates="step_progress")
    step: Mapped["CookingStep"] = relationship()

    def __repr__(self) -> str:
        return f"<CookingStepProgress(session={self.session_id}, step={self.step_id})>"


class CookingRecord(BaseModel):
    """요리 기록 (완료된 요리)"""
    __tablename__ = "cooking_records"

    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    recipe_id: Mapped[int] = mapped_column(Integer, ForeignKey("recipes.id"), nullable=False)
    session_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("cooking_sessions.id"), nullable=True)

    cooked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    servings: Mapped[int | None] = mapped_column(Integer, nullable=True)

    rating: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 1-5 별점
    photo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    taste_memo: Mapped[str | None] = mapped_column(Text, nullable=True)  # 맛 메모
    improvement_memo: Mapped[str | None] = mapped_column(Text, nullable=True)  # 다음에 개선할 점
    family_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)  # 가족 반응

    # Relationships
    owner: Mapped["User | None"] = relationship(back_populates="cooking_records")
    recipe: Mapped["Recipe"] = relationship()
    session: Mapped["CookingSession | None"] = relationship()

    def __repr__(self) -> str:
        return f"<CookingRecord(id={self.id}, recipe_id={self.recipe_id})>"
