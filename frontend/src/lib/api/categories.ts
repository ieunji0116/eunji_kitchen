import { apiClient } from "./client";
import type { Category, CategoryList, CategoryCreate, PaginationParams } from "@/types";

export const categoriesApi = {
  getAll: (params?: PaginationParams) =>
    apiClient.get<CategoryList[]>("/categories", params),

  getById: (id: number) =>
    apiClient.get<Category>(`/categories/${id}`),

  create: (data: CategoryCreate) =>
    apiClient.post<Category>("/categories", data),

  delete: (id: number) =>
    apiClient.delete<void>(`/categories/${id}`),
};
