from fastapi import APIRouter, HTTPException, status, Query

from ....core.security import verify_password
from ....crud import user as user_crud
from ....schemas import (
    UserResponse,
    UserUpdate,
    UserPasswordUpdate,
    AdminUserUpdate,
    UserList,
)
from ...deps import DbSession, CurrentUser, CurrentAdmin

router = APIRouter()


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: CurrentUser,
):
    """내 정보 조회"""
    return current_user


@router.put("/me", response_model=UserResponse)
def update_me(
    user_in: UserUpdate,
    current_user: CurrentUser,
    db: DbSession,
):
    """내 정보 수정"""
    user = user_crud.user.update(db, db_obj=current_user, obj_in=user_in)
    return user


@router.put("/me/password", response_model=UserResponse)
def update_my_password(
    password_in: UserPasswordUpdate,
    current_user: CurrentUser,
    db: DbSession,
):
    """비밀번호 변경"""
    if not verify_password(password_in.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="현재 비밀번호가 올바르지 않습니다",
        )

    user = user_crud.user.update_password(
        db, user=current_user, new_password=password_in.new_password
    )
    return user


# Admin endpoints
@router.get("/", response_model=UserList)
def list_users(
    db: DbSession,
    current_admin: CurrentAdmin,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
):
    """사용자 목록 조회 (관리자)"""
    skip = (page - 1) * per_page
    users = user_crud.user.get_multi(db, skip=skip, limit=per_page)
    total = len(user_crud.user.get_multi(db, skip=0, limit=10000))  # TODO: count query

    return {
        "users": users,
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """특정 사용자 조회 (관리자)"""
    user = user_crud.user.get(db, id=user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다",
        )
    return user


@router.put("/{user_id}", response_model=UserResponse)
def admin_update_user(
    user_id: int,
    user_in: AdminUserUpdate,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """사용자 정보 수정 (관리자)"""
    user = user_crud.user.get(db, id=user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다",
        )

    user = user_crud.user.admin_update(db, db_obj=user, obj_in=user_in)
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: DbSession,
    current_admin: CurrentAdmin,
):
    """사용자 삭제 (관리자)"""
    user = user_crud.user.get(db, id=user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다",
        )

    # 자기 자신은 삭제 불가
    if user.id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="자기 자신은 삭제할 수 없습니다",
        )

    user_crud.user.remove(db, id=user_id)
