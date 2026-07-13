from typing import TYPE_CHECKING
from decimal import Decimal

from sqlalchemy import String, Text, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BaseModel

if TYPE_CHECKING:
    from .recipe import RecipeIngredient


# 재료 카테고리
INGREDIENT_CATEGORY_MAP = {
    "채소": ["양파", "마늘", "대파", "당근", "감자", "양배추", "배추", "시금치", "상추", "고추", "파프리카", "브로콜리", "버섯", "호박", "오이", "토마토", "셀러리", "콩나물", "숙주", "미나리", "부추", "깻잎", "무", "생강"],
    "육류": ["돼지고기", "소고기", "닭고기", "삼겹살", "목살", "안심", "등심", "다짐육", "베이컨", "소시지", "햄", "닭가슴살", "닭다리", "갈비"],
    "해산물": ["고등어", "삼치", "연어", "새우", "오징어", "조개", "굴", "멸치", "참치", "게", "랍스터", "문어", "꽃게", "전복", "홍합", "바지락"],
    "유제품": ["우유", "치즈", "버터", "요거트", "생크림", "계란", "크림치즈", "모짜렐라", "파마산"],
    "양념": ["간장", "된장", "고추장", "소금", "설탕", "식초", "참기름", "들기름", "굴소스", "케첩", "마요네즈", "후추", "고춧가루", "카레가루", "미림", "맛술", "청주"],
    "곡류/면": ["쌀", "라면", "파스타", "우동", "소면", "당면", "찹쌀", "보리", "현미", "국수", "스파게티"],
    "과일": ["사과", "배", "귤", "오렌지", "바나나", "포도", "딸기", "수박", "참외", "레몬", "라임", "자몽", "키위", "망고"],
    "두부/콩": ["두부", "순두부", "유부", "콩", "검은콩", "땅콩", "아몬드", "호두"],
    "기타": [],
}


class Ingredient(BaseModel):
    __tablename__ = "ingredients"

    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, index=True)
    category: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    aliases: Mapped[str | None] = mapped_column(Text, nullable=True)  # 쉼표로 구분된 별칭들

    # 영양정보 (100g 기준)
    serving_size: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 기준 단위 (예: 100g, 1개)
    calories: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 칼로리 (kcal)
    carbohydrates: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 탄수화물 (g)
    protein: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 단백질 (g)
    fat: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 지방 (g)
    sodium: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 나트륨 (mg)
    sugar: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 당류 (g)
    fiber: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 식이섬유 (g)
    saturated_fat: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 포화지방 (g)
    cholesterol: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 콜레스테롤 (mg)

    # 가격 정보
    price_per_unit: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # 단위당 가격 (원)
    price_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)  # 가격 기준 단위 (예: 100g, 1개)

    # 기본 단위 (레시피에서 사용할 때)
    default_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)  # 예: g, ml, 큰술, 개

    # Relationships
    recipe_ingredients: Mapped[list["RecipeIngredient"]] = relationship(
        back_populates="ingredient"
    )

    def __repr__(self) -> str:
        return f"<Ingredient(id={self.id}, name={self.name}, category={self.category})>"

    @staticmethod
    def get_category_for_name(name: str) -> str | None:
        """재료 이름으로 카테고리 자동 분류"""
        for category, items in INGREDIENT_CATEGORY_MAP.items():
            if any(item in name for item in items):
                return category
        return "기타"
