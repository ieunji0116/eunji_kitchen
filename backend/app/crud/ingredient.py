from sqlalchemy import select, or_, func, case
from sqlalchemy.orm import Session

from .base import CRUDBase
from ..models import Ingredient
from ..models.ingredient import INGREDIENT_CATEGORY_MAP
from ..schemas import IngredientCreate, IngredientUpdate


class CRUDIngredient(CRUDBase[Ingredient, IngredientCreate, IngredientUpdate]):
    def get_by_name(self, db: Session, *, name: str) -> Ingredient | None:
        stmt = select(Ingredient).where(Ingredient.name == name)
        return db.scalar(stmt)

    def get_or_create(self, db: Session, *, name: str) -> Ingredient:
        ingredient = self.get_by_name(db, name=name)
        if not ingredient:
            # 자동 카테고리 분류
            category = Ingredient.get_category_for_name(name)
            ingredient = Ingredient(name=name, category=category)
            db.add(ingredient)
            db.commit()
            db.refresh(ingredient)
        return ingredient

    def search(
        self,
        db: Session,
        *,
        keyword: str,
        category: str | None = None,
        limit: int = 20,
    ) -> list[Ingredient]:
        """재료 검색 (자동완성용)"""
        stmt = select(Ingredient)

        # 이름 또는 별칭으로 검색
        search_pattern = f"%{keyword}%"
        stmt = stmt.where(
            or_(
                Ingredient.name.ilike(search_pattern),
                Ingredient.aliases.ilike(search_pattern),
            )
        )

        if category:
            stmt = stmt.where(Ingredient.category == category)

        # 정확히 일치하는 것 먼저, 그 다음 부분 일치
        stmt = stmt.order_by(
            # 정확히 시작하는 것 우선
            case(
                (Ingredient.name.ilike(f"{keyword}%"), 0),
                else_=1
            ),
            Ingredient.name
        ).limit(limit)

        return list(db.scalars(stmt).all())

    def get_by_category(self, db: Session, *, category: str) -> list[Ingredient]:
        """카테고리별 재료 조회"""
        stmt = select(Ingredient).where(Ingredient.category == category).order_by(Ingredient.name)
        return list(db.scalars(stmt).all())

    def get_all_categories(self, db: Session) -> list[str]:
        """모든 카테고리 목록"""
        stmt = select(Ingredient.category).distinct().where(Ingredient.category.isnot(None))
        return list(db.scalars(stmt).all())

    def get_popular(self, db: Session, *, limit: int = 20) -> list[Ingredient]:
        """인기 재료 (레시피에 많이 사용된 순)"""
        from ..models import RecipeIngredient

        stmt = (
            select(Ingredient, func.count(RecipeIngredient.id).label("usage_count"))
            .join(RecipeIngredient, RecipeIngredient.ingredient_id == Ingredient.id, isouter=True)
            .group_by(Ingredient.id)
            .order_by(func.count(RecipeIngredient.id).desc())
            .limit(limit)
        )
        results = db.execute(stmt).all()
        return [r[0] for r in results]

    def bulk_create(self, db: Session, *, names: list[str]) -> list[Ingredient]:
        """여러 재료 일괄 생성"""
        ingredients = []
        for name in names:
            ing = self.get_or_create(db, name=name.strip())
            ingredients.append(ing)
        return ingredients

    def count_with_filters(
        self,
        db: Session,
        *,
        search: str | None = None,
        category: str | None = None,
    ) -> int:
        """필터 조건에 맞는 재료 수 조회"""
        stmt = select(func.count()).select_from(Ingredient)

        if search:
            search_pattern = f"%{search}%"
            stmt = stmt.where(
                or_(
                    Ingredient.name.ilike(search_pattern),
                    Ingredient.aliases.ilike(search_pattern),
                )
            )

        if category:
            stmt = stmt.where(Ingredient.category == category)

        return db.scalar(stmt) or 0


ingredient_crud = CRUDIngredient(Ingredient)
