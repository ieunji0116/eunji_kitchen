from .base import CRUDBase
from .user import user
from .category import category_crud
from .ingredient import ingredient_crud
from .recipe import recipe_crud
from .meal_plan import meal_plan_crud, meal_template_crud, generate_shopping_list
from .fridge import fridge_crud, substitute_crud
from .shopping import shopping_list_crud
from .cooking import cooking_session_crud, cooking_record_crud
from .cart import shopping_link_crud, cart_item_crud
from .nutrition import ingredient_nutrition_crud, recipe_nutrition_crud

__all__ = [
    "CRUDBase",
    "user",
    "category_crud",
    "ingredient_crud",
    "recipe_crud",
    "meal_plan_crud",
    "meal_template_crud",
    "generate_shopping_list",
    "fridge_crud",
    "substitute_crud",
    "shopping_list_crud",
    "cooking_session_crud",
    "cooking_record_crud",
    "shopping_link_crud",
    "cart_item_crud",
    "ingredient_nutrition_crud",
    "recipe_nutrition_crud",
]
