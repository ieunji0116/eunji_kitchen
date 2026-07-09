from pydantic import Field

from .base import BaseSchema, TimestampSchema
from .ingredient import IngredientList


# Shopping Item
class ShoppingItemBase(BaseSchema):
    ingredient_id: int | None = None
    custom_name: str | None = None
    quantity: str | None = None
    unit: str | None = None
    category: str | None = None
    is_checked: bool = False
    is_in_fridge: bool = False
    memo: str | None = None


class ShoppingItemCreate(ShoppingItemBase):
    pass


class ShoppingItemUpdate(BaseSchema):
    ingredient_id: int | None = None
    custom_name: str | None = None
    quantity: str | None = None
    unit: str | None = None
    category: str | None = None
    is_checked: bool | None = None
    is_in_fridge: bool | None = None
    memo: str | None = None


class ShoppingItemResponse(ShoppingItemBase):
    id: int
    ingredient: IngredientList | None = None
    name: str


# Shopping List
class ShoppingListBase(BaseSchema):
    name: str = Field(min_length=1, max_length=100)
    meal_plan_id: int | None = None


class ShoppingListCreate(ShoppingListBase):
    items: list[ShoppingItemCreate] = []


class ShoppingListUpdate(BaseSchema):
    name: str | None = None
    is_completed: bool | None = None


class ShoppingListResponse(ShoppingListBase, TimestampSchema):
    id: int
    is_completed: bool
    items: list[ShoppingItemResponse] = []


class ShoppingListList(BaseSchema):
    id: int
    name: str
    is_completed: bool
    total_items: int
    checked_items: int


# 카테고리별 그룹화
class ShoppingItemsByCategory(BaseSchema):
    category: str
    items: list[ShoppingItemResponse]


class ShoppingListGrouped(BaseSchema):
    id: int
    name: str
    is_completed: bool
    categories: list[ShoppingItemsByCategory]


# 식단표 기반 자동 생성
class GenerateShoppingListRequest(BaseSchema):
    meal_plan_id: int
    name: str | None = None
    exclude_fridge_items: bool = True  # 냉장고에 있는 재료 제외
