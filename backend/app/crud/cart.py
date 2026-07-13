from decimal import Decimal

from sqlalchemy import select, func
from sqlalchemy.orm import Session, joinedload

from app.crud.base import CRUDBase
from app.models.cart import IngredientShoppingLink, CartItem, ShopType
from app.schemas.cart import (
    ShoppingLinkCreate,
    ShoppingLinkUpdate,
    CartItemCreate,
    CartItemUpdate,
)


class CRUDShoppingLink(CRUDBase[IngredientShoppingLink, ShoppingLinkCreate, ShoppingLinkUpdate]):
    """쇼핑 링크 CRUD (관리자용)"""

    def get_by_ingredient(
        self, db: Session, *, ingredient_id: int, active_only: bool = True
    ) -> list[IngredientShoppingLink]:
        """재료별 쇼핑 링크 조회"""
        query = select(IngredientShoppingLink).where(
            IngredientShoppingLink.ingredient_id == ingredient_id
        )
        if active_only:
            query = query.where(IngredientShoppingLink.is_active == True)
        query = query.order_by(IngredientShoppingLink.shop_type)
        return list(db.scalars(query).all())

    def get_by_shop_type(
        self, db: Session, *, shop_type: str, skip: int = 0, limit: int = 100
    ) -> list[IngredientShoppingLink]:
        """쇼핑몰별 링크 조회"""
        query = (
            select(IngredientShoppingLink)
            .where(IngredientShoppingLink.shop_type == shop_type)
            .where(IngredientShoppingLink.is_active == True)
            .offset(skip)
            .limit(limit)
        )
        return list(db.scalars(query).all())

    def get_all_with_ingredient(
        self, db: Session, *, skip: int = 0, limit: int = 100, search: str | None = None
    ) -> tuple[list[IngredientShoppingLink], int]:
        """재료 정보와 함께 조회"""
        query = select(IngredientShoppingLink).options(
            joinedload(IngredientShoppingLink.ingredient)
        )

        if search:
            from app.models.ingredient import Ingredient
            query = query.join(Ingredient).where(
                Ingredient.name.ilike(f"%{search}%")
            )

        # Count
        count_query = select(func.count()).select_from(IngredientShoppingLink)
        if search:
            from app.models.ingredient import Ingredient
            count_query = count_query.join(Ingredient).where(
                Ingredient.name.ilike(f"%{search}%")
            )
        total = db.scalar(count_query) or 0

        # Results
        query = query.order_by(IngredientShoppingLink.id.desc()).offset(skip).limit(limit)
        items = list(db.scalars(query).all())

        return items, total

    def create_link(
        self, db: Session, *, obj_in: ShoppingLinkCreate
    ) -> IngredientShoppingLink:
        """쇼핑 링크 생성"""
        db_obj = IngredientShoppingLink(
            ingredient_id=obj_in.ingredient_id,
            shop_type=obj_in.shop_type,
            shop_name=obj_in.shop_name,
            shop_url=obj_in.shop_url,
            product_name=obj_in.product_name,
            price=obj_in.price,
            quantity=obj_in.quantity,
            unit=obj_in.unit,
            is_active=obj_in.is_active,
        )
        db.add(db_obj)
        db.flush()

        # 재료의 price_per_unit 자동 업데이트
        self._update_ingredient_price(db, obj_in.ingredient_id, obj_in.price, obj_in.quantity, obj_in.unit)

        db.commit()
        db.refresh(db_obj)
        return db_obj

    def _update_ingredient_price(
        self, db: Session, ingredient_id: int, price: Decimal | None, quantity: Decimal | None, unit: str | None
    ) -> None:
        """쇼핑 링크 가격 정보로 재료의 price_per_unit 업데이트"""
        if not price or not quantity or quantity <= 0:
            return

        from app.models.ingredient import Ingredient
        from app.models.cart import UnitType

        ingredient = db.get(Ingredient, ingredient_id)
        if not ingredient:
            return

        # 단위를 기본 단위(g 또는 ml)로 변환하여 100g/ml당 가격 계산
        base_unit, ratio = UnitType.get_base_unit(unit or "g")
        base_quantity = quantity * ratio  # g 또는 ml 단위로 변환

        if base_quantity > 0:
            # 100g당 가격 계산
            price_per_100 = (price / base_quantity) * Decimal(100)
            ingredient.price_per_unit = price_per_100
            ingredient.price_unit = f"100{base_unit}"

    def update_link(
        self, db: Session, *, db_obj: IngredientShoppingLink, obj_in: ShoppingLinkUpdate
    ) -> IngredientShoppingLink:
        """쇼핑 링크 업데이트"""
        update_data = obj_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_obj, field, value)

        # 가격 정보가 업데이트되면 재료의 price_per_unit도 업데이트
        price = update_data.get("price", db_obj.price)
        quantity = update_data.get("quantity", db_obj.quantity)
        unit = update_data.get("unit", db_obj.unit)
        self._update_ingredient_price(db, db_obj.ingredient_id, price, quantity, unit)

        db.commit()
        db.refresh(db_obj)
        return db_obj


class CRUDCartItem(CRUDBase[CartItem, CartItemCreate, CartItemUpdate]):
    """장바구니 CRUD (사용자용)"""

    def get_user_cart(
        self, db: Session, *, user_id: int
    ) -> list[CartItem]:
        """사용자 장바구니 조회"""
        query = (
            select(CartItem)
            .options(
                joinedload(CartItem.ingredient),
                joinedload(CartItem.shopping_link),
            )
            .where(CartItem.user_id == user_id)
            .order_by(CartItem.created_at.desc())
        )
        return list(db.scalars(query).all())

    def get_cart_item(
        self, db: Session, *, user_id: int, ingredient_id: int, status: str | None = None
    ) -> CartItem | None:
        """특정 재료의 장바구니 항목 조회"""
        query = select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.ingredient_id == ingredient_id,
        )
        if status:
            query = query.where(CartItem.status == status)
        return db.scalar(query)

    def add_to_cart(
        self, db: Session, *, user_id: int, obj_in: CartItemCreate
    ) -> CartItem:
        """장바구니에 추가 (cart 상태인 동일 재료가 있으면 수량 증가)"""
        # cart 상태인 항목만 찾기 (다른 상태는 무시)
        existing = self.get_cart_item(
            db, user_id=user_id, ingredient_id=obj_in.ingredient_id, status="cart"
        )

        if existing:
            existing.quantity += obj_in.quantity
            if obj_in.shopping_link_id:
                existing.shopping_link_id = obj_in.shopping_link_id
            if obj_in.memo:
                existing.memo = obj_in.memo
            if obj_in.purchased_at:
                existing.purchased_at = obj_in.purchased_at
            db.commit()
            db.refresh(existing)
            return existing

        # 새 항목 생성 (항상 cart 상태로)
        db_obj = CartItem(
            user_id=user_id,
            ingredient_id=obj_in.ingredient_id,
            shopping_link_id=obj_in.shopping_link_id,
            quantity=obj_in.quantity,
            memo=obj_in.memo,
            status="cart",
            purchased_at=obj_in.purchased_at,
        )
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def update_cart_item(
        self, db: Session, *, db_obj: CartItem, obj_in: CartItemUpdate
    ) -> CartItem:
        """장바구니 항목 업데이트"""
        update_data = obj_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_obj, field, value)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def remove_from_cart(self, db: Session, *, user_id: int, item_id: int) -> bool:
        """장바구니에서 제거"""
        item = db.get(CartItem, item_id)
        if item and item.user_id == user_id:
            db.delete(item)
            db.commit()
            return True
        return False

    def clear_cart(self, db: Session, *, user_id: int) -> int:
        """장바구니 전체 비우기"""
        query = select(CartItem).where(CartItem.user_id == user_id)
        items = list(db.scalars(query).all())
        count = len(items)
        for item in items:
            db.delete(item)
        db.commit()
        return count

    def get_cart_total(self, db: Session, *, user_id: int) -> Decimal:
        """장바구니 총 금액"""
        items = self.get_user_cart(db, user_id=user_id)
        total = Decimal(0)
        for item in items:
            if item.shopping_link and item.shopping_link.price:
                total += item.shopping_link.price * item.quantity
        return total

    def get_cart_by_shop(
        self, db: Session, *, user_id: int
    ) -> dict[str, list[CartItem]]:
        """쇼핑몰별로 그룹화된 장바구니"""
        items = self.get_user_cart(db, user_id=user_id)
        grouped: dict[str, list[CartItem]] = {}

        for item in items:
            if item.shopping_link:
                shop_type = item.shopping_link.shop_type
            else:
                shop_type = "unselected"

            if shop_type not in grouped:
                grouped[shop_type] = []
            grouped[shop_type].append(item)

        return grouped


shopping_link_crud = CRUDShoppingLink(IngredientShoppingLink)
cart_item_crud = CRUDCartItem(CartItem)
