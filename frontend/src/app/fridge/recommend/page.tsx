"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button, Loading, Empty, Card, CardContent } from "@/components/ui";
import { fridgeApi } from "@/lib/api";
import { RecipeRecommendation, RecipeRecommendationTiers, MissingIngredient } from "@/types";
import { SubstituteModal } from "@/components/fridge";

type TierKey = "perfect" | "almost" | "partial";

const TIER_INFO: Record<TierKey, { label: string; description: string; color: string; bgColor: string }> = {
  perfect: {
    label: "바로 만들 수 있어요!",
    description: "재료 100% 보유",
    color: "text-green-700",
    bgColor: "bg-green-50",
  },
  almost: {
    label: "조금만 더 있으면!",
    description: "재료 80% 이상 보유",
    color: "text-blue-700",
    bgColor: "bg-blue-50",
  },
  partial: {
    label: "장보면 만들 수 있어요",
    description: "재료 60% 이상 보유",
    color: "text-orange-700",
    bgColor: "bg-orange-50",
  },
};

function RecipeCard({
  recipe,
  onClickIngredient
}: {
  recipe: RecipeRecommendation;
  onClickIngredient: (ing: MissingIngredient) => void;
}) {
  return (
    <Card hover className="h-full">
      <CardContent className="p-0">
        {/* 이미지 - 링크로 연결 */}
        <Link href={`/recipes/${recipe.recipe_id}`}>
          <div className="relative h-32 bg-gray-100 rounded-t-xl overflow-hidden">
            {recipe.recipe_image ? (
              <img
                src={recipe.recipe_image}
                alt={recipe.recipe_title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl">
                🍳
              </div>
            )}
            {/* 매칭률 배지 */}
            <div
              className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold ${
                recipe.match_ratio >= 100
                  ? "bg-green-500 text-white"
                  : recipe.match_ratio >= 80
                  ? "bg-blue-500 text-white"
                  : "bg-orange-500 text-white"
              }`}
            >
              {recipe.match_ratio}%
            </div>
          </div>
        </Link>

        {/* 정보 */}
        <div className="p-3">
          <Link href={`/recipes/${recipe.recipe_id}`}>
            <h3 className="font-semibold text-gray-800 line-clamp-1 hover:text-blue-600">
              {recipe.recipe_title}
            </h3>
          </Link>
          <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
            {recipe.cooking_time && (
              <span>{recipe.cooking_time}분</span>
            )}
            {recipe.difficulty && (
              <span className="px-1.5 py-0.5 bg-gray-100 rounded">
                {recipe.difficulty}
              </span>
            )}
          </div>

          {/* 부족한 재료 - 클릭 시 대체 재료 모달 */}
          {recipe.missing_ingredients.length > 0 && (
            <div className="mt-2 pt-2 border-t">
              <p className="text-xs text-gray-500 mb-1">
                부족한 재료 ({recipe.missing_ingredients.length}개) - 클릭시 대체재료
              </p>
              <div className="flex flex-wrap gap-1">
                {recipe.missing_ingredients.slice(0, 3).map((ing) => (
                  <button
                    key={ing.id}
                    onClick={(e) => {
                      e.preventDefault();
                      onClickIngredient(ing);
                    }}
                    className="text-xs px-1.5 py-0.5 bg-red-50 text-red-600 rounded hover:bg-red-100 transition cursor-pointer"
                  >
                    {ing.name}
                  </button>
                ))}
                {recipe.missing_ingredients.length > 3 && (
                  <span className="text-xs text-gray-400">
                    +{recipe.missing_ingredients.length - 3}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function TierSection({
  tier,
  recipes,
  onClickIngredient,
}: {
  tier: TierKey;
  recipes: RecipeRecommendation[];
  onClickIngredient: (ing: MissingIngredient) => void;
}) {
  const info = TIER_INFO[tier];

  if (recipes.length === 0) return null;

  return (
    <div className="mb-8">
      <div className={`${info.bgColor} rounded-xl p-4 mb-4`}>
        <h2 className={`text-lg font-bold ${info.color}`}>
          {info.label}
        </h2>
        <p className="text-sm text-gray-600">{info.description}</p>
        <p className={`text-2xl font-bold ${info.color} mt-1`}>
          {recipes.length}개
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {recipes.map((recipe) => (
          <RecipeCard
            key={recipe.recipe_id}
            recipe={recipe}
            onClickIngredient={onClickIngredient}
          />
        ))}
      </div>
    </div>
  );
}

export default function FridgeRecommendPage() {
  const [data, setData] = useState<RecipeRecommendationTiers | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 대체 재료 모달
  const [selectedIngredient, setSelectedIngredient] = useState<MissingIngredient | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const result = await fridgeApi.recommendRecipesByTiers();
      setData(result);
    } catch (err) {
      console.error("추천 데이터 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleIngredientClick = (ing: MissingIngredient) => {
    setSelectedIngredient(ing);
  };

  const totalCount =
    (data?.summary.perfect_count || 0) +
    (data?.summary.almost_count || 0) +
    (data?.summary.partial_count || 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/fridge">
              <Button variant="ghost" size="sm">
                ← 냉장고
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">
              만들 수 있는 요리
            </h1>
          </div>
          <p className="text-gray-500 mt-1">
            내 냉장고 재료로 추천받은 레시피
          </p>
        </div>
      </div>

      {isLoading ? (
        <Loading text="추천 레시피를 분석하는 중..." />
      ) : !data || totalCount === 0 ? (
        <Empty
          icon="🍳"
          title="추천할 레시피가 없어요"
          description="냉장고에 재료를 추가하면 만들 수 있는 요리를 추천해드려요!"
          action={{ label: "재료 추가하기", href: "/fridge" }}
        />
      ) : (
        <>
          {/* 요약 */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              추천 요약
            </h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-3xl font-bold text-green-600">
                  {data.summary.perfect_count}
                </p>
                <p className="text-sm text-gray-600">바로 가능</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-4">
                <p className="text-3xl font-bold text-blue-600">
                  {data.summary.almost_count}
                </p>
                <p className="text-sm text-gray-600">거의 가능</p>
              </div>
              <div className="bg-orange-50 rounded-lg p-4">
                <p className="text-3xl font-bold text-orange-600">
                  {data.summary.partial_count}
                </p>
                <p className="text-sm text-gray-600">장보면 가능</p>
              </div>
            </div>
          </div>

          {/* 각 티어별 레시피 */}
          <TierSection tier="perfect" recipes={data.perfect} onClickIngredient={handleIngredientClick} />
          <TierSection tier="almost" recipes={data.almost} onClickIngredient={handleIngredientClick} />
          <TierSection tier="partial" recipes={data.partial} onClickIngredient={handleIngredientClick} />
        </>
      )}

      {/* 대체 재료 모달 */}
      {selectedIngredient && (
        <SubstituteModal
          isOpen={!!selectedIngredient}
          onClose={() => setSelectedIngredient(null)}
          ingredient={selectedIngredient}
        />
      )}
    </div>
  );
}
