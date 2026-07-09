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
};
