from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from .base import CRUDBase
from .ingredient import ingredient_crud
from ..models import Recipe, CookingStep, RecipeIngredient, Ingredient
from ..schemas import RecipeCreate, RecipeUpdate, RecipeSearchParams


class CRUDRecipe(CRUDBase[Recipe, RecipeCreate, RecipeUpdate]):
    def get_with_details(self, db: Session, id: int) -> Recipe | None:
        stmt = (
            select(Recipe)
            .options(
                joinedload(Recipe.category),
                joinedload(Recipe.steps),
                joinedload(Recipe.recipe_ingredients).joinedload(RecipeIngredient.ingredient),
            )
            .where(Recipe.id == id)
        )
        return db.scalar(stmt)

    def get_multi_with_category(
        self,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 20,
    ) -> list[Recipe]:
        stmt = (
            select(Recipe)
            .options(
                joinedload(Recipe.category),
                joinedload(Recipe.recipe_ingredients).joinedload(RecipeIngredient.ingredient),
            )
            .order_by(Recipe.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(db.scalars(stmt).unique().all())

    def search(
        self,
        db: Session,
        *,
        params: RecipeSearchParams,
        skip: int = 0,
        limit: int = 20,
    ) -> list[Recipe]:
        stmt = select(Recipe).options(
            joinedload(Recipe.category),
            joinedload(Recipe.recipe_ingredients).joinedload(RecipeIngredient.ingredient),
        )

        if params.keyword:
            stmt = stmt.where(Recipe.title.ilike(f"%{params.keyword}%"))
        if params.category_id:
            stmt = stmt.where(Recipe.category_id == params.category_id)
        if params.difficulty:
            stmt = stmt.where(Recipe.difficulty == params.difficulty)
        if params.max_cooking_time:
            stmt = stmt.where(Recipe.cooking_time <= params.max_cooking_time)

        stmt = stmt.order_by(Recipe.created_at.desc()).offset(skip).limit(limit)
        return list(db.scalars(stmt).unique().all())

    def create_with_details(self, db: Session, *, obj_in: RecipeCreate, user_id: int) -> Recipe:
        # 레시피 기본 정보 생성
        recipe = Recipe(
            title=obj_in.title,
            description=obj_in.description,
            cooking_time=obj_in.cooking_time,
            servings=obj_in.servings,
            difficulty=obj_in.difficulty,
            image_url=obj_in.image_url,
            category_id=obj_in.category_id,
            user_id=user_id,
        )
        db.add(recipe)
        db.flush()

        # 조리 단계 추가
        for step_data in obj_in.steps:
            step = CookingStep(
                recipe_id=recipe.id,
                step_number=step_data.step_number,
                title=step_data.title,
                description=step_data.description,
                image_url=step_data.image_url,
                tip=step_data.tip,
            )
            db.add(step)

        # 재료 추가
        for ing_data in obj_in.ingredients:
            if ing_data.ingredient_id:
                ingredient_id = ing_data.ingredient_id
            elif ing_data.name:
                ingredient = ingredient_crud.get_or_create(db, name=ing_data.name)
                ingredient_id = ingredient.id
            else:
                continue

            recipe_ingredient = RecipeIngredient(
                recipe_id=recipe.id,
                ingredient_id=ingredient_id,
                amount=ing_data.amount,
                unit=ing_data.unit,
                is_optional=ing_data.is_optional,
            )
            db.add(recipe_ingredient)

        db.commit()
        db.refresh(recipe)
        return recipe

    def update_with_details(
        self,
        db: Session,
        *,
        db_obj: Recipe,
        obj_in: RecipeUpdate,
    ) -> Recipe:
        update_data = obj_in.model_dump(exclude_unset=True, exclude={"ingredients", "steps"})

        for field, value in update_data.items():
            setattr(db_obj, field, value)

        # 조리 단계 업데이트
        if obj_in.steps is not None:
            # 기존 단계 삭제
            for step in db_obj.steps:
                db.delete(step)

            # 새 단계 추가
            for step_data in obj_in.steps:
                step = CookingStep(
                    recipe_id=db_obj.id,
                    step_number=step_data.step_number,
                    title=step_data.title,
                    description=step_data.description,
                    image_url=step_data.image_url,
                    tip=step_data.tip,
                )
                db.add(step)

        # 재료 업데이트
        if obj_in.ingredients is not None:
            # 기존 재료 연결 삭제
            for ri in db_obj.recipe_ingredients:
                db.delete(ri)

            # 새 재료 연결 추가
            for ing_data in obj_in.ingredients:
                if ing_data.ingredient_id:
                    ingredient_id = ing_data.ingredient_id
                elif ing_data.name:
                    ingredient = ingredient_crud.get_or_create(db, name=ing_data.name)
                    ingredient_id = ingredient.id
                else:
                    continue

                recipe_ingredient = RecipeIngredient(
                    recipe_id=db_obj.id,
                    ingredient_id=ingredient_id,
                    amount=ing_data.amount,
                    unit=ing_data.unit,
                    is_optional=ing_data.is_optional,
                )
                db.add(recipe_ingredient)

        db.commit()
        db.refresh(db_obj)
        return db_obj


recipe_crud = CRUDRecipe(Recipe)
