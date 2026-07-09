import { apiClient } from "./client";
import type {
  ShoppingList,
  ShoppingListCreate,
  ShoppingListSummary,
  ShoppingItemCreate,
  ShoppingItemsByCategory,
} from "@/types";

export const shoppingApi = {
  getAll: () =>
    apiClient.get<ShoppingListSummary[]>("/shopping-lists"),

  getById: (id: number) =>
    apiClient.get<ShoppingList>(`/shopping-lists/${id}`),

  getGrouped: (id: number) =>
    apiClient.get<{
      id: number;
      name: string;
      is_completed: boolean;
      categories: ShoppingItemsByCategory[];
    }>(`/shopping-lists/${id}/grouped`),

  create: (data: ShoppingListCreate) =>
    apiClient.post<ShoppingList>("/shopping-lists", data),

  generateFromMealPlan: (mealPlanId: number, name?: string, excludeFridgeItems: boolean = true) =>
    apiClient.post<ShoppingList>("/shopping-lists/generate", {
      meal_plan_id: mealPlanId,
      name,
      exclude_fridge_items: excludeFridgeItems,
    }),

  delete: (id: number) =>
    apiClient.delete<void>(`/shopping-lists/${id}`),

  addItem: (listId: number, data: ShoppingItemCreate) =>
    apiClient.post<any>(`/shopping-lists/${listId}/items`, data),

  toggleItem: (itemId: number) =>
    apiClient.patch<{ id: number; is_checked: boolean }>(`/shopping-lists/items/${itemId}/toggle`, {}),

  deleteItem: (itemId: number) =>
    apiClient.delete<void>(`/shopping-lists/items/${itemId}`),
};
