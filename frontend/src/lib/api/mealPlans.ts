import { apiClient } from "./client";
import type {
  MealPlan,
  MealPlanCreate,
  MealPlanItemCreate,
  MealPlanItem,
  MonthCalendar,
} from "@/types";

export const mealPlansApi = {
  getCalendar: (year: number, month: number) =>
    apiClient.get<MonthCalendar>("/meal-plans/calendar", { year, month }),

  getById: (id: number) =>
    apiClient.get<MealPlan>(`/meal-plans/${id}`),

  create: (data: MealPlanCreate) =>
    apiClient.post<MealPlan>("/meal-plans", data),

  addMeal: (mealPlanId: number, data: MealPlanItemCreate) =>
    apiClient.post<MealPlanItem>(`/meal-plans/${mealPlanId}/meals`, data),

  removeMeal: (mealId: number) =>
    apiClient.delete<void>(`/meal-plans/meals/${mealId}`),

  // ========== 자동 장보기 목록 생성 ==========
  generateShoppingList: (startDate: string, endDate: string, excludeFridge: boolean = true) =>
    apiClient.post<GenerateShoppingListResponse>("/meal-plans/generate-shopping-list", {
      start_date: startDate,
      end_date: endDate,
      exclude_fridge: excludeFridge,
    }),

  previewShoppingList: (startDate: string, endDate: string, excludeFridge: boolean = true) =>
    apiClient.get<GenerateShoppingListResponse>("/meal-plans/shopping-list-preview", {
      start_date: startDate,
      end_date: endDate,
      exclude_fridge: excludeFridge,
    }),

  // ========== 반복 식단 템플릿 ==========
  getTemplates: () =>
    apiClient.get<MealTemplateList[]>("/meal-plans/templates"),

  getTemplate: (templateId: number) =>
    apiClient.get<MealTemplate>(`/meal-plans/templates/${templateId}`),

  createTemplate: (data: MealTemplateCreate) =>
    apiClient.post<MealTemplate>("/meal-plans/templates", data),

  updateTemplate: (templateId: number, data: Partial<MealTemplateCreate>) =>
    apiClient.patch<MealTemplate>(`/meal-plans/templates/${templateId}`, data),

  deleteTemplate: (templateId: number) =>
    apiClient.delete<void>(`/meal-plans/templates/${templateId}`),

  applyTemplate: (templateId: number, targetDate: string) =>
    apiClient.post<MealPlanItem[]>(`/meal-plans/templates/${templateId}/apply`, {
      template_id: templateId,
      target_date: targetDate,
    }),
};

// 장보기 목록 자동 생성 타입
export interface ShoppingListIngredient {
  ingredient_id: number;
  ingredient_name: string;
  total_amount: string;
  unit: string | null;
  category: string | null;
  in_fridge: boolean;
  fridge_quantity: string | null;
  need_to_buy: boolean;
  recipes: string[];
}

export interface GenerateShoppingListResponse {
  start_date: string;
  end_date: string;
  ingredients: ShoppingListIngredient[];
  total_recipes: number;
  excluded_count: number;
}

// 식단 템플릿 타입
export interface MealTemplateItemCreate {
  meal_type: "breakfast" | "lunch" | "dinner" | "snack";
  recipe_id?: number;
  custom_meal_name?: string;
}

export interface MealTemplateCreate {
  name: string;
  description?: string;
  meals: MealTemplateItemCreate[];
}

export interface MealTemplateItem {
  id: number;
  meal_type: "breakfast" | "lunch" | "dinner" | "snack";
  recipe_id: number | null;
  recipe: {
    id: number;
    title: string;
    image_url: string | null;
  } | null;
  custom_meal_name: string | null;
}

export interface MealTemplate {
  id: number;
  name: string;
  description: string | null;
  meals: MealTemplateItem[];
  created_at: string;
  updated_at: string;
}

export interface MealTemplateList {
  id: number;
  name: string;
  description: string | null;
  meals_count: number;
}
