from sqlalchemy import select
from sqlalchemy.orm import Session

from .base import CRUDBase
from ..models import Category
from ..schemas import CategoryCreate, CategoryUpdate


class CRUDCategory(CRUDBase[Category, CategoryCreate, CategoryUpdate]):
    def get_by_name(self, db: Session, *, name: str) -> Category | None:
        stmt = select(Category).where(Category.name == name)
        return db.scalar(stmt)


category_crud = CRUDCategory(Category)
