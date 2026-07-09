import { apiClient } from "./client";
import type {
  CartItem,
  CartItemCreate,
  CartItemList,
  CartSummary,
  CartByStatus,
  CartCostPerServing,
  CartItemStatusUpdate,
  ShoppingLink,
} from "@/types";

export const cartApi = {
  // 장바구니 조회
  getCart: () =>
    apiClient.get<CartItemList>("/cart"),

  // 장바구니 요약 (쇼핑몰별 그룹화)
  getCartSummary: () =>
    apiClient.get<CartSummary>("/cart/summary"),

  // 재료의 쇼핑 링크 목록
  getIngredientLinks: (ingredientId: number) =>
    apiClient.get<ShoppingLink[]>(`/cart/ingredient/${ingredientId}/links`),

  // 장바구니에 추가
  addToCart: (data: CartItemCreate) =>
    apiClient.post<CartItem>("/cart", data),

  // 장바구니 항목 수정
  updateCartItem: (itemId: number, data: { shopping_link_id?: number; quantity?: number; memo?: string }) =>
    apiClient.patch<CartItem>(`/cart/${itemId}`, data),

  // 장바구니에서 제거
  removeFromCart: (itemId: number) =>
    apiClient.delete(`/cart/${itemId}`),

  // 장바구니 전체 비우기
  clearCart: () =>
    apiClient.delete("/cart"),

  // 상태별 장바구니 조회
  getCartByStatus: () =>
    apiClient.get<CartByStatus>("/cart/by-status"),

  // 아이템 상태 변경
  updateItemStatus: (itemId: number, data: CartItemStatusUpdate) =>
    apiClient.patch<CartItem>(`/cart/${itemId}/status`, data),

  // 1인분당 비용 계산
  getCostPerServing: (servings: number = 1) =>
    apiClient.get<CartCostPerServing>(`/cart/cost-per-serving?servings=${servings}`),
};
