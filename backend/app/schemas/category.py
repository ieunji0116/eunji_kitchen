from .base import BaseSchema, TimestampSchema


class CategoryBase(BaseSchema):
    name: str
    description: str | None = None


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseSchema):
    name: str | None = None
    description: str | None = None


class CategoryResponse(CategoryBase, TimestampSchema):
    id: int


class CategoryList(BaseSchema):
    id: int
    name: str
