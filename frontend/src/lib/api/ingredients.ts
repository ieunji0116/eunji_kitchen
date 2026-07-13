import { apiClient } from "./client";
import type { Ingredient } from "@/types";

export interface IngredientSearchResult {
  id: number;
  name: string;
  category?: string | null;
  default_unit?: string | null;
  price_per_unit?: number | null;  // 단위당 가격 (100g당 등)
  price_unit?: string | null;      // 가격 기준 단위
  calories?: number | null;        // 칼로리 (100g당)
}

export interface IngredientCategories {
  categories: string[];
  used_categories: string[];
}

export const ingredientsApi = {
  // 재료 검색 (자동완성)
  search: (q: string, category?: string, limit: number = 20) =>
    apiClient.get<IngredientSearchResult[]>("/ingredients/search", {
      q,
      category,
      limit,
    }),

  // 카테고리 목록
  getCategories: () =>
    apiClient.get<IngredientCategories>("/ingredients/categories"),

  // 인기 재료
  getPopular: (limit: number = 20) =>
    apiClient.get<IngredientSearchResult[]>("/ingredients/popular", { limit }),

  // 카테고리별 재료
  getByCategory: (category: string) =>
    apiClient.get<IngredientSearchResult[]>(`/ingredients/by-category/${category}`),

  // 전체 목록
  getAll: (skip: number = 0, limit: number = 20) =>
    apiClient.get<Ingredient[]>("/ingredients", { skip, limit }),

  // 단일 조회
  getById: (id: number) =>
    apiClient.get<Ingredient>(`/ingredients/${id}`),

  // 생성
  create: (name: string) =>
    apiClient.post<Ingredient>("/ingredients", { name }),

  // 일괄 생성
  bulkCreate: (names: string[]) =>
    apiClient.post<Ingredient[]>("/ingredients/bulk", { names }),
};
