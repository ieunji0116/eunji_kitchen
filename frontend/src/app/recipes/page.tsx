"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Loading, Empty } from "@/components/ui";
import { recipesApi } from "@/lib/api";
import { RecipeList } from "@/types";

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "쉬움",
  medium: "보통",
  hard: "어려움",
};

const DIFFICULTY_STYLES: Record<string, string> = {
  easy: "bg-neutral-100 text-neutral-600",
  medium: "bg-neutral-200 text-neutral-700",
  hard: "bg-neutral-900 text-white",
};

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<RecipeList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadRecipes();
  }, []);

  const loadRecipes = async () => {
    try {
      const data = await recipesApi.getAll();
      setRecipes(data);
    } catch (err) {
      console.error("레시피 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRecipes = recipes.filter((recipe) =>
    recipe.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">레시피</h1>
          <p className="text-sm text-neutral-500 mt-1">
            총 {recipes.length}개의 레시피
          </p>
        </div>
        <Link
          href="/recipes/new"
          className="px-4 py-2 bg-neutral-900 text-white hover:bg-neutral-800 transition-colors font-medium text-sm"
        >
          + 새 레시피
        </Link>
      </div>

      {/* 검색바 */}
      <div className="relative">
        <input
          type="text"
          placeholder="레시피 검색..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-3 pl-11 bg-white border border-neutral-200 focus:outline-none focus:border-neutral-400 transition-colors"
        />
        <svg
          className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      {/* 레시피 목록 */}
      {isLoading ? (
        <Loading text="레시피를 불러오는 중..." />
      ) : filteredRecipes.length === 0 ? (
        <Empty
          icon="N"
          title={searchQuery ? "검색 결과가 없어요" : "아직 레시피가 없어요"}
          description={
            searchQuery
              ? "다른 검색어로 시도해보세요"
              : "새 레시피를 추가해보세요!"
          }
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredRecipes.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="bg-white border border-neutral-200 overflow-hidden hover:border-neutral-400 hover:-translate-y-0.5 transition-all duration-200 group"
            >
              {/* 이미지 */}
              <div className="aspect-square bg-neutral-100 relative overflow-hidden">
                {recipe.image_url ? (
                  <img
                    src={recipe.image_url}
                    alt={recipe.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center">
                    <div className="w-12 h-12 bg-white flex items-center justify-center border border-neutral-200 mb-1">
                      <span className="text-xl text-neutral-400">R</span>
                    </div>
                    <span className="text-[10px] text-neutral-400">No image</span>
                  </div>
                )}
                {/* 카테고리 뱃지 오버레이 */}
                {recipe.category && (
                  <div className="absolute top-2 left-2">
                    <span className="bg-white/95 backdrop-blur-sm text-neutral-700 text-[10px] font-medium px-1.5 py-0.5">
                      {recipe.category.name}
                    </span>
                  </div>
                )}
              </div>

              {/* 정보 */}
              <div className="p-3">
                <h3 className="font-semibold text-sm text-neutral-900 mb-2 line-clamp-1 group-hover:text-neutral-600 transition-colors">
                  {recipe.title}
                </h3>

                {/* 칼로리 & 금액 */}
                <div className="flex items-center gap-3 text-xs text-neutral-600 mb-2">
                  {recipe.total_calories != null && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">{recipe.total_calories}</span>
                      <span className="text-neutral-400">kcal</span>
                    </span>
                  )}
                  {recipe.total_cost != null && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">{recipe.total_cost.toLocaleString()}</span>
                      <span className="text-neutral-400">원</span>
                    </span>
                  )}
                </div>

                {/* 하단 태그들 */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {recipe.cooking_time && (
                    <span className="text-[10px] text-neutral-500 flex items-center gap-0.5 bg-neutral-100 px-1.5 py-0.5">
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      {recipe.cooking_time}분
                    </span>
                  )}

                  {recipe.difficulty && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 font-medium ${
                        DIFFICULTY_STYLES[recipe.difficulty] ||
                        "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {DIFFICULTY_LABELS[recipe.difficulty] || recipe.difficulty}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
