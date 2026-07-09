from fastapi import APIRouter

from .endpoints import auth, users, categories, ingredients, recipes, meal_plans, fridge, shopping, cooking, cart, admin

api_router = APIRouter()

api_router.include_router(
    auth.router,
    prefix="/auth",
    tags=["auth"],
)
api_router.include_router(
    users.router,
    prefix="/users",
    tags=["users"],
)
api_router.include_router(
    recipes.router,
    prefix="/recipes",
    tags=["recipes"],
)
api_router.include_router(
    categories.router,
    prefix="/categories",
    tags=["categories"],
)
api_router.include_router(
    ingredients.router,
    prefix="/ingredients",
    tags=["ingredients"],
)
api_router.include_router(
    meal_plans.router,
    prefix="/meal-plans",
    tags=["meal-plans"],
)
api_router.include_router(
    fridge.router,
    prefix="/fridge",
    tags=["fridge"],
)
api_router.include_router(
    shopping.router,
    prefix="/shopping-lists",
    tags=["shopping"],
)
api_router.include_router(
    cooking.router,
    prefix="/cooking",
    tags=["cooking"],
)
api_router.include_router(
    cart.router,
    prefix="/cart",
    tags=["cart"],
)
api_router.include_router(
    admin.router,
    prefix="/admin",
    tags=["admin"],
)
