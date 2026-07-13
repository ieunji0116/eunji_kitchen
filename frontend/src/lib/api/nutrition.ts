import { apiClient } from "./client";

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sodium: number;
  sugar: number;
}

export interface DailyPercentage {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sodium: number;
  sugar: number;
}

export interface RecipeNutritionResponse {
  recipe_id: number;
  servings: number;
  per_serving: NutritionInfo;
  total: NutritionInfo;
  daily_percentage: DailyPercentage;
  daily_recommended: NutritionInfo;
}

export interface DailyRecommendedResponse {
  recommended: NutritionInfo;
  units: Record<string, string>;
}

import type { NutritionSummary, NutritionRecommendation } from "@/types";

export const nutritionApi = {
  // 레시피 영양정보 조회
  getRecipeNutrition: (recipeId: number) =>
    apiClient.get<RecipeNutritionResponse>(`/nutrition/recipes/${recipeId}`),

  // 인분 수 조절된 레시피 영양정보
  getRecipeNutritionPerServing: (recipeId: number, servings: number) =>
    apiClient.get<{
      recipe_id: number;
      servings: number;
      nutrition: NutritionInfo;
      daily_percentage: DailyPercentage;
    }>(`/nutrition/recipes/${recipeId}/per-serving`, { servings }),

  // 일일 권장량 조회
  getDailyRecommended: () =>
    apiClient.get<DailyRecommendedResponse>("/nutrition/daily-recommended"),

  // ===== 영양 대시보드 =====

  // 기간별 영양 섭취 요약
  getSummary: (period: "week" | "month" = "week") =>
    apiClient.get<NutritionSummary>("/nutrition/summary", { period }),

  // 부족한 영양소 기반 레시피 추천
  getRecommendations: (period: "week" | "month" = "week") =>
    apiClient.get<NutritionRecommendation[]>("/nutrition/recommendations", { period }),
};
