from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session

from .base import CRUDBase
from ..models import User
from ..schemas import UserCreate, UserUpdate, AdminUserUpdate
from ..core.security import get_password_hash, verify_password


class CRUDUser(CRUDBase[User, UserCreate, UserUpdate]):
    def get_by_email(self, db: Session, *, email: str) -> User | None:
        """이메일로 사용자 조회"""
        stmt = select(User).where(User.email == email)
        return db.execute(stmt).scalar_one_or_none()

    def get_by_username(self, db: Session, *, username: str) -> User | None:
        """사용자명으로 사용자 조회"""
        stmt = select(User).where(User.username == username)
        return db.execute(stmt).scalar_one_or_none()

    def create(self, db: Session, *, obj_in: UserCreate) -> User:
        """새 사용자 생성"""
        db_obj = User(
            email=obj_in.email,
            username=obj_in.username,
            full_name=obj_in.full_name,
            hashed_password=get_password_hash(obj_in.password),
        )
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def authenticate(self, db: Session, *, email: str, password: str) -> User | None:
        """사용자 인증"""
        user = self.get_by_email(db, email=email)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        return user

    def update_password(self, db: Session, *, user: User, new_password: str) -> User:
        """비밀번호 변경"""
        user.hashed_password = get_password_hash(new_password)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def is_active(self, user: User) -> bool:
        """활성 사용자 여부"""
        return user.is_active

    def is_admin(self, user: User) -> bool:
        """관리자 여부"""
        return user.is_admin

    def admin_update(self, db: Session, *, db_obj: User, obj_in: AdminUserUpdate) -> User:
        """관리자 권한으로 사용자 정보 수정"""
        update_data = obj_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if value is not None:
                setattr(db_obj, field, value.value if hasattr(value, "value") else value)
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def increment_recipe_count(self, db: Session, *, user: User) -> User:
        """레시피 수 증가"""
        user.total_recipes += 1
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def increment_cooking_count(self, db: Session, *, user: User) -> User:
        """요리 횟수 증가"""
        user.total_cooking_count += 1
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def get_multi_with_filters(
        self,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 100,
        search: str | None = None,
        role: str | None = None,
        grade: str | None = None,
        is_active: bool | None = None,
    ) -> tuple[list[User], int]:
        """필터링된 사용자 목록 조회"""
        query = select(User)

        if search:
            query = query.where(
                or_(
                    User.email.ilike(f"%{search}%"),
                    User.username.ilike(f"%{search}%"),
                    User.full_name.ilike(f"%{search}%"),
                )
            )

        if role:
            query = query.where(User.role == role)

        if grade:
            query = query.where(User.grade == grade)

        if is_active is not None:
            query = query.where(User.is_active == is_active)

        # Count
        count_query = select(func.count()).select_from(query.subquery())
        total = db.scalar(count_query) or 0

        # Results
        query = query.order_by(User.created_at.desc()).offset(skip).limit(limit)
        users = list(db.scalars(query).all())

        return users, total


user = CRUDUser(User)
