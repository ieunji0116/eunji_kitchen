import { apiClient } from "./client";
import type {
  FridgeItem,
  FridgeItemCreate,
  FridgeSummary,
  FridgeByStatus,
  FridgeItemStatus,
  SubstituteIngredient,
  RecipeRecommendation,
  RecipeRecommendationTiers,
} from "@/types";

export const fridgeApi = {
  getAll: (location?: string) =>
    apiClient.get<FridgeItem[]>("/fridge", location ? { location } : undefined),

  getSummary: () =>
    apiClient.get<FridgeSummary>("/fridge/summary"),

  getExpiring: (days: number = 3) =>
    apiClient.get<FridgeItem[]>("/fridge/expiring", { days }),

  getExpired: () =>
    apiClient.get<FridgeItem[]>("/fridge/expired"),

  // 레시피 추천 (단순 목록)
  recommendRecipes: (minMatchRatio: number = 0.5) =>
    apiClient.get<RecipeRecommendation[]>("/fridge/recommend-recipes", {
      min_match_ratio: minMatchRatio,
    }),

  // 레시피 추천 (보유율별 분류)
  recommendRecipesByTiers: () =>
    apiClient.get<RecipeRecommendationTiers>("/fridge/recommend-recipes/tiers"),

  add: (data: FridgeItemCreate) =>
    apiClient.post<FridgeItem>("/fridge", data),

  update: (id: number, data: Partial<FridgeItemCreate>) =>
    apiClient.patch<FridgeItem>(`/fridge/${id}`, data),

  remove: (id: number) =>
    apiClient.delete<void>(`/fridge/${id}`),

  getSubstitutes: (ingredientId: number) =>
    apiClient.get<SubstituteIngredient[]>(`/fridge/substitutes/${ingredientId}`),

  // 상태별 조회 (배송중/냉장고)
  getByStatus: () =>
    apiClient.get<FridgeByStatus>("/fridge/by-status"),

  // 상태 변경
  updateStatus: (id: number, data: { item_status: FridgeItemStatus; expiry_date?: string | null }) =>
    apiClient.patch<FridgeItem>(`/fridge/${id}/status`, data),
};
