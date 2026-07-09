from datetime import date

from pydantic import Field

from .base import BaseSchema, TimestampSchema
from .ingredient import IngredientSimple


StorageLocation = str  # "냉장", "냉동", "실온"
ItemStatus = str  # "in_fridge", "shipping"


# Fridge Item
class FridgeItemBase(BaseSchema):
    ingredient_id: int | None = None
    custom_name: str | None = None
    quantity: str | None = None
    unit: str | None = None
    purchase_date: date | None = None
    expiry_date: date | None = None
    storage_location: str | None = None
    item_status: str = "in_fridge"  # in_fridge, shipping
    memo: str | None = None
    is_running_low: bool = False


class FridgeItemCreate(FridgeItemBase):
    pass


class FridgeItemUpdate(BaseSchema):
    ingredient_id: int | None = None
    custom_name: str | None = None
    quantity: str | None = None
    unit: str | None = None
    purchase_date: date | None = None
    expiry_date: date | None = None
    storage_location: str | None = None
    item_status: str | None = None
    memo: str | None = None
    is_running_low: bool | None = None


class FridgeItemResponse(FridgeItemBase, TimestampSchema):
    id: int
    ingredient: IngredientSimple | None = None
    name: str  # computed property

    @classmethod
    def from_orm_with_name(cls, obj):
        name = obj.ingredient.name if obj.ingredient else obj.custom_name or ""
        return cls(
            **{k: v for k, v in obj.__dict__.items() if not k.startswith("_")},
            name=name,
        )


class FridgeItemList(BaseSchema):
    id: int
    name: str
    quantity: str | None = None
    unit: str | None = None
    expiry_date: date | None = None
    storage_location: str | None = None
    item_status: str = "in_fridge"
    is_running_low: bool = False
    days_until_expiry: int | None = None  # 유통기한까지 남은 일수


# Substitute Ingredient
class SubstituteBase(BaseSchema):
    original_ingredient_id: int
    substitute_ingredient_id: int | None = None
    substitute_name: str | None = None
    ratio: str | None = None
    note: str | None = None


class SubstituteCreate(SubstituteBase):
    pass


class SubstituteResponse(SubstituteBase):
    id: int
    original: IngredientSimple
    substitute: IngredientSimple | None = None


# 냉장고 현황
class FridgeSummary(BaseSchema):
    total_items: int
    expiring_soon: int  # 3일 이내 유통기한
    expired: int
    running_low: int
    by_location: dict[str, int]  # {"냉장": 10, "냉동": 5, "실온": 3}
    by_status: dict[str, int]  # {"in_fridge": 15, "shipping": 3}


# 상태별 냉장고 그룹
class FridgeByStatus(BaseSchema):
    in_fridge: list[FridgeItemList] = []  # 냉장고에 보관중
    shipping: list[FridgeItemList] = []  # 배송중
