"use client";

import { useState, useEffect, useMemo } from "react";
import type { Recipe, RecipeIngredient } from "@/types";
import { nutritionApi, RecipeNutritionResponse } from "@/lib/api/nutrition";
import { cookingApi } from "@/lib/api";

interface RecipeDetailProps {
  recipe: Recipe;
}

interface RecipeTimeStats {
  recipe_id: number;
  total_sessions: number;
  steps: Array<{
    step_id: number;
    step_number: number;
    description: string;
    average_duration_seconds: number;
    average_duration_formatted: string;
    min_duration_seconds: number;
    max_duration_seconds: number;
    sample_count: number;
  }>;
  average_total_duration_seconds: number;
  average_total_duration_formatted: string;
}

const NUTRITION_LABELS: Record<string, { label: string; unit: string; color: string }> = {
  calories: { label: "칼로리", unit: "kcal", color: "bg-red-500" },
  protein: { label: "단백질", unit: "g", color: "bg-blue-500" },
  carbohydrates: { label: "탄수화물", unit: "g", color: "bg-yellow-500" },
  fat: { label: "지방", unit: "g", color: "bg-orange-500" },
  fiber: { label: "식이섬유", unit: "g", color: "bg-green-500" },
  sodium: { label: "나트륨", unit: "mg", color: "bg-purple-500" },
  sugar: { label: "당류", unit: "g", color: "bg-pink-500" },
};

// 단위 변환 (g 기준으로 환산)
function convertToGrams(amount: number, unit: string): number | null {
  const conversions: Record<string, number> = {
    'g': 1,
    'kg': 1000,
    'ml': 1,
    'L': 1000,
    '큰술': 15,
    '작은술': 5,
    '꼬집': 0.5,
    '컵': 200,
    '약간': 1,
    '개': 100,
    '마리': 150,
    '모': 300,
    '장': 3,
    '대': 50,
    '톨': 10,
    '알': 50,
    '봉': 108,
    '공기': 200,
  };
  return conversions[unit] !== undefined ? amount * conversions[unit] : null;
}

// 재료별 칼로리/가격 계산
function getIngredientStats(ri: RecipeIngredient): { calories: number | null; price: number | null } {
  const amount = parseFloat(ri.amount || "0");
  const unit = ri.unit || "";
  const ingredient = ri.ingredient as { calories?: string | number | null; price_per_unit?: string | number | null; price_unit?: string | null };

  if (!amount || !unit) return { calories: null, price: null };

  let calories = null;
  let price = null;

  // 칼로리 계산 (100g 기준)
  if (ingredient.calories) {
    const cal = typeof ingredient.calories === 'string' ? parseFloat(ingredient.calories) : ingredient.calories;
    const grams = convertToGrams(amount, unit);
    if (grams !== null && cal) {
      calories = Math.round((cal / 100) * grams);
    }
  }

  // 가격 계산
  if (ingredient.price_per_unit && ingredient.price_unit) {
    const pricePerUnit = typeof ingredient.price_per_unit === 'string' ? parseFloat(ingredient.price_per_unit) : ingredient.price_per_unit;
    const grams = convertToGrams(amount, unit);
    if (grams !== null && pricePerUnit) {
      const priceUnitMatch = ingredient.price_unit.match(/(\d+)/);
      const priceUnitAmount = priceUnitMatch ? parseFloat(priceUnitMatch[1]) : 100;
      price = Math.round((pricePerUnit / priceUnitAmount) * grams);
    }
  }

  return { calories, price };
}

export function RecipeDetail({ recipe }: RecipeDetailProps) {
  const [nutrition, setNutrition] = useState<RecipeNutritionResponse | null>(null);
  const [nutritionLoading, setNutritionLoading] = useState(false);
  const [showNutrition, setShowNutrition] = useState(true);
  const [timeStats, setTimeStats] = useState<RecipeTimeStats | null>(null);
  const [timeStatsLoading, setTimeStatsLoading] = useState(false);
  const [showTimeStats, setShowTimeStats] = useState(true);

  // 총 칼로리 및 금액 계산
  const totals = useMemo(() => {
    let totalCalories = 0;
    let totalPrice = 0;

    recipe.recipe_ingredients.forEach((ri) => {
      const stats = getIngredientStats(ri);
      if (stats.calories !== null) totalCalories += stats.calories;
      if (stats.price !== null) totalPrice += stats.price;
    });

    return { calories: totalCalories, price: totalPrice };
  }, [recipe.recipe_ingredients]);

  useEffect(() => {
    if (showNutrition && !nutrition) {
      loadNutrition();
    }
  }, [showNutrition]);

  useEffect(() => {
    if (showTimeStats && !timeStats) {
      loadTimeStats();
    }
  }, [showTimeStats]);

  const loadNutrition = async () => {
    setNutritionLoading(true);
    try {
      const data = await nutritionApi.getRecipeNutrition(recipe.id);
      setNutrition(data);
    } catch (err) {
      console.error("영양정보 로드 실패:", err);
    } finally {
      setNutritionLoading(false);
    }
  };

  const loadTimeStats = async () => {
    setTimeStatsLoading(true);
    try {
      const data = await cookingApi.getRecipeTimeStats(recipe.id);
      setTimeStats(data);
    } catch (err) {
      console.error("시간 통계 로드 실패:", err);
    } finally {
      setTimeStatsLoading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}초`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins}분 ${secs}초` : `${mins}분`;
  };
  return (
    <article className="max-w-4xl mx-auto">
      {/* 헤더 */}
      <header className="mb-8">
        {recipe.image_url && (
          <div className="w-full h-64 md:h-96 rounded-xl overflow-hidden mb-6">
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <h1 className="text-3xl font-bold text-gray-900 mb-4">{recipe.title}</h1>

        <div className="flex flex-wrap gap-4 text-gray-600">
          {recipe.cooking_time && (
            <span className="flex items-center gap-2">
              <span>⏱️</span>
              <span>{recipe.cooking_time}분</span>
            </span>
          )}
          {recipe.servings && (
            <span className="flex items-center gap-2">
              <span>👥</span>
              <span>{recipe.servings}인분</span>
            </span>
          )}
          {recipe.difficulty && (
            <span className="flex items-center gap-2">
              <span>📊</span>
              <span>{recipe.difficulty}</span>
            </span>
          )}
          {recipe.category && (
            <span className="flex items-center gap-2">
              <span>🏷️</span>
              <span>{recipe.category.name}</span>
            </span>
          )}
        </div>

        {recipe.description && (
          <p className="mt-4 text-gray-700 leading-relaxed">{recipe.description}</p>
        )}
      </header>

      {/* 재료 */}
      {recipe.recipe_ingredients.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">재료</h2>
          <div className="bg-gray-50 rounded-lg p-4 overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left text-sm font-medium text-gray-600 py-2">재료</th>
                  <th className="text-right text-sm font-medium text-gray-600 py-2 w-24">양</th>
                  <th className="text-right text-sm font-medium text-gray-600 py-2 w-24">칼로리</th>
                  <th className="text-right text-sm font-medium text-gray-600 py-2 w-24">금액</th>
                </tr>
              </thead>
              <tbody>
                {recipe.recipe_ingredients.map((ri) => {
                  const stats = getIngredientStats(ri);
                  return (
                    <tr
                      key={ri.id}
                      className={`border-b border-gray-100 last:border-0 ${ri.is_optional ? "text-gray-500" : ""}`}
                    >
                      <td className="py-2">
                        {ri.ingredient.name}
                        {ri.is_optional && " (선택)"}
                      </td>
                      <td className="py-2 text-right">
                        {ri.amount}
                        {ri.unit && ` ${ri.unit}`}
                      </td>
                      <td className="py-2 text-right">
                        {stats.calories !== null ? (
                          <span className="text-orange-600 font-medium">{stats.calories} kcal</span>
                        ) : (
                          <span className="text-gray-300">-</span>
                        )}
                      </td>
                      <td className="py-2 text-right">
                        {stats.price !== null ? (
                          <span className="text-green-600 font-medium">{stats.price.toLocaleString()}원</span>
                        ) : (
                          <span className="text-gray-300">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {(totals.calories > 0 || totals.price > 0) && (
                <tfoot>
                  <tr className="border-t-2 border-gray-300 bg-gray-100">
                    <td className="py-2 font-semibold text-gray-700">합계</td>
                    <td></td>
                    <td className="py-2 text-right">
                      {totals.calories > 0 ? (
                        <span className="font-bold text-orange-600">{totals.calories.toLocaleString()} kcal</span>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="py-2 text-right">
                      {totals.price > 0 ? (
                        <span className="font-bold text-green-600">{totals.price.toLocaleString()}원</span>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>
      )}

      {/* 영양정보 */}
      <section className="mb-8">
        <button
          onClick={() => setShowNutrition(!showNutrition)}
          className="flex items-center gap-2 text-xl font-bold text-gray-900 mb-4 hover:text-primary-600 transition"
        >
          <span>영양정보</span>
          <span className="text-sm font-normal text-gray-500">
            {showNutrition ? "▲" : "▼"}
          </span>
        </button>

        {showNutrition && (
          <div className="bg-gray-50 rounded-lg p-4">
            {nutritionLoading ? (
              <p className="text-gray-500 text-center py-4">영양정보 로딩 중...</p>
            ) : nutrition ? (
              <div>
                <p className="text-sm text-gray-600 mb-4">
                  1인분({recipe.servings}인분 기준) 영양성분
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(nutrition.per_serving).map(([key, value]) => {
                    const info = NUTRITION_LABELS[key];
                    if (!info) return null;
                    const percentage = nutrition.daily_percentage[key as keyof typeof nutrition.daily_percentage];
                    return (
                      <div key={key} className="bg-white rounded-lg p-3 shadow-sm">
                        <div className="text-sm text-gray-500 mb-1">{info.label}</div>
                        <div className="text-lg font-bold text-gray-800">
                          {Math.round(value)}{info.unit}
                        </div>
                        {percentage !== undefined && (
                          <div className="mt-2">
                            <div className="flex justify-between text-xs text-gray-500 mb-1">
                              <span>일일 권장량</span>
                              <span>{Math.round(percentage)}%</span>
                            </div>
                            <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${info.color} transition-all`}
                                style={{ width: `${Math.min(percentage, 100)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                영양정보가 등록되지 않았습니다
              </p>
            )}
          </div>
        )}
      </section>

      {/* 조리 시간 통계 */}
      <section className="mb-8">
        <button
          onClick={() => setShowTimeStats(!showTimeStats)}
          className="flex items-center gap-2 text-xl font-bold text-gray-900 mb-4 hover:text-primary-600 transition"
        >
          <span>조리 시간 통계</span>
          <span className="text-sm font-normal text-gray-500">
            {showTimeStats ? "▲" : "▼"}
          </span>
        </button>

        {showTimeStats && (
          <div className="bg-gray-50 rounded-lg p-4">
            {timeStatsLoading ? (
              <p className="text-gray-500 text-center py-4">시간 통계 로딩 중...</p>
            ) : timeStats && timeStats.total_sessions > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-gray-600">
                    {timeStats.total_sessions}회 요리 기록 기반
                  </p>
                  <div className="bg-blue-50 px-3 py-1 rounded-full">
                    <span className="text-sm text-blue-700 font-medium">
                      평균 {timeStats.average_total_duration_formatted || formatDuration(timeStats.average_total_duration_seconds)}
                    </span>
                  </div>
                </div>

                {timeStats.steps.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700 mb-2">단계별 평균 소요 시간</p>
                    {timeStats.steps.map((step) => (
                      <div
                        key={step.step_id}
                        className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-sm font-medium">
                            {step.step_number}
                          </span>
                          <span className="text-gray-700 text-sm line-clamp-1 max-w-[200px]">
                            {step.description}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-medium text-gray-800">
                            {step.average_duration_formatted || formatDuration(step.average_duration_seconds)}
                          </span>
                          {step.sample_count > 1 && (
                            <span className="text-xs text-gray-400 ml-1">
                              ({step.sample_count}회)
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                아직 조리 시간 기록이 없습니다
              </p>
            )}
          </div>
        )}
      </section>

      {/* 조리 순서 */}
      {recipe.steps.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">조리 순서</h2>
          <ol className="space-y-6">
            {recipe.steps.map((step) => (
              <li key={step.id} className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-primary-500 text-white rounded-full flex items-center justify-center font-bold">
                  {step.step_number}
                </div>
                <div className="flex-1">
                  {step.title && (
                    <h3 className="font-semibold text-gray-900 mb-1">{step.title}</h3>
                  )}
                  <p className="text-gray-700">{step.description}</p>
                  {step.tip && (
                    <p className="mt-2 text-sm text-primary-600 bg-primary-50 p-2 rounded">
                      💡 {step.tip}
                    </p>
                  )}
                  {step.image_url && (
                    <img
                      src={step.image_url}
                      alt={`Step ${step.step_number}`}
                      className="mt-3 rounded-lg max-w-md"
                    />
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
