import { apiClient } from "./client";
import type {
  Recipe,
  RecipeList,
  RecipeCreate,
  RecipeUpdate,
  RecipeSearchParams,
  PaginationParams,
} from "@/types";

export const recipesApi = {
  getAll: (params?: PaginationParams) =>
    apiClient.get<RecipeList[]>("/recipes", params),

  search: (params: RecipeSearchParams & PaginationParams) =>
    apiClient.get<RecipeList[]>("/recipes/search", params as Record<string, string | number | undefined>),

  getById: (id: number) =>
    apiClient.get<Recipe>(`/recipes/${id}`),

  create: (data: RecipeCreate) =>
    apiClient.post<Recipe>("/recipes", data),

  update: (id: number, data: RecipeUpdate) =>
    apiClient.patch<Recipe>(`/recipes/${id}`, data),

  delete: (id: number) =>
    apiClient.delete<void>(`/recipes/${id}`),
};
