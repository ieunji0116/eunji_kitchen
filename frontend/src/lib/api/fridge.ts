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
  updateStatus: (id: number, status: FridgeItemStatus) =>
    apiClient.patch<FridgeItem>(`/fridge/${id}/status`, { status }),

  // 유통기한 임박 알림 + 레시피 추천
  getExpiringAlert: (days: number = 3) =>
    apiClient.get<ExpiringAlertResponse>("/fridge/expiring-alert", { days }),

  // 먼저 사용해야 할 재료 대시보드
  getUseFirst: () =>
    apiClient.get<UseFirstResponse>("/fridge/use-first"),
};

// 유통기한 알림 응답 타입
export interface ExpiringAlertItem {
  fridge_item: {
    id: number;
    name: string;
    quantity: string | null;
    unit: string | null;
    expiry_date: string;
    days_left: number | null;
    storage_location: string | null;
  };
  urgency: "urgent" | "warning";
  message: string;
  recommended_recipes: {
    recipe_id: number;
    recipe_title: string;
    recipe_image: string | null;
    cooking_time: number | null;
    difficulty: string | null;
  }[];
}

export interface ExpiringAlertResponse {
  alert_count: number;
  message: string;
  items: ExpiringAlertItem[];
}

export interface UseFirstResponse {
  summary: {
    expiring_count: number;
    expired_count: number;
    total_alert: number;
  };
  expiring_soon: {
    id: number;
    name: string;
    quantity: string | null;
    expiry_date: string;
    days_left: number | null;
    storage_location: string | null;
  }[];
  expired: {
    id: number;
    name: string;
    quantity: string | null;
    expiry_date: string;
    days_left: number | null;
    storage_location: string | null;
  }[];
  tip: string | null;
}
