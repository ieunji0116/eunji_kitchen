import { apiClient } from "./client";
import type {
  User,
  AdminUserList,
  AdminIngredient,
  ShoppingLink,
  ShoppingLinkCreate,
} from "@/types";

export interface IngredientListResponse {
  items: AdminIngredient[];
  total: number;
}

export interface ShoppingLinkListResponse {
  items: ShoppingLink[];
  total: number;
}

export const adminApi = {
  // ===== 쇼핑 링크 관리 =====
  getShoppingLinks: (params?: { skip?: number; limit?: number; search?: string }) =>
    apiClient.get<ShoppingLinkListResponse>("/admin/shopping-links", params),

  createShoppingLink: (data: ShoppingLinkCreate) =>
    apiClient.post<ShoppingLink>("/admin/shopping-links", data),

  updateShoppingLink: (linkId: number, data: Partial<ShoppingLinkCreate>) =>
    apiClient.patch<ShoppingLink>(`/admin/shopping-links/${linkId}`, data),

  deleteShoppingLink: (linkId: number) =>
    apiClient.delete(`/admin/shopping-links/${linkId}`),

  // ===== 재료별 쇼핑 링크 =====
  getIngredientShoppingLinks: (ingredientId: number) =>
    apiClient.get<ShoppingLink[]>(`/admin/ingredients/${ingredientId}/shopping-links`),

  // ===== 재료 관리 =====
  getIngredients: (params?: { skip?: number; limit?: number; search?: string; category?: string }) =>
    apiClient.get<IngredientListResponse>("/admin/ingredients", params),

  createIngredient: (data: { name: string; category?: string | null }) =>
    apiClient.post<AdminIngredient>("/admin/ingredients", data),

  updateIngredient: (ingredientId: number, data: { name?: string; category?: string | null }) =>
    apiClient.patch<AdminIngredient>(`/admin/ingredients/${ingredientId}`, data),

  deleteIngredient: (ingredientId: number) =>
    apiClient.delete(`/admin/ingredients/${ingredientId}`),

  // ===== 회원 관리 =====
  getUsers: (params?: {
    skip?: number;
    limit?: number;
    search?: string;
    role?: string;
    grade?: string;
    is_active?: boolean;
  }) =>
    apiClient.get<AdminUserList>("/admin/users", params),

  getUser: (userId: number) =>
    apiClient.get<User>(`/admin/users/${userId}`),

  updateUser: (userId: number, data: {
    role?: string;
    grade?: string;
    is_active?: boolean;
    is_verified?: boolean;
  }) =>
    apiClient.patch<User>(`/admin/users/${userId}`, data),

  deleteUser: (userId: number) =>
    apiClient.delete(`/admin/users/${userId}`),
};
