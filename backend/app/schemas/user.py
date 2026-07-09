from enum import Enum

from pydantic import BaseModel, EmailStr, Field, field_validator

from .base import TimestampSchema


class UserRole(str, Enum):
    ADMIN = "admin"
    USER = "user"


class UserGrade(str, Enum):
    BRONZE = "bronze"
    SILVER = "silver"
    GOLD = "gold"
    PLATINUM = "platinum"
    DIAMOND = "diamond"


# Auth Schemas
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: str
    type: str
    exp: int


class RefreshTokenRequest(BaseModel):
    refresh_token: str


# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    full_name: str | None = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=100)

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("비밀번호는 8자 이상이어야 합니다")
        if not any(c.isdigit() for c in v):
            raise ValueError("비밀번호에 숫자가 포함되어야 합니다")
        if not any(c.isalpha() for c in v):
            raise ValueError("비밀번호에 영문자가 포함되어야 합니다")
        return v


class UserUpdate(BaseModel):
    full_name: str | None = None
    profile_image: str | None = None


class UserPasswordUpdate(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=100)

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("비밀번호는 8자 이상이어야 합니다")
        if not any(c.isdigit() for c in v):
            raise ValueError("비밀번호에 숫자가 포함되어야 합니다")
        if not any(c.isalpha() for c in v):
            raise ValueError("비밀번호에 영문자가 포함되어야 합니다")
        return v


class UserResponse(TimestampSchema):
    id: int
    email: EmailStr
    username: str
    full_name: str | None
    profile_image: str | None
    role: UserRole
    grade: UserGrade
    is_active: bool
    is_verified: bool
    total_recipes: int
    total_cooking_count: int


class UserSummary(BaseModel):
    """간단한 유저 정보 (다른 스키마에서 참조용)"""
    id: int
    username: str
    profile_image: str | None


# Admin Schemas
class AdminUserUpdate(BaseModel):
    role: UserRole | None = None
    grade: UserGrade | None = None
    is_active: bool | None = None
    is_verified: bool | None = None


class UserList(BaseModel):
    users: list[UserResponse]
    total: int
    page: int
    per_page: int


# Login Schema
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
