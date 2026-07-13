import { apiClient } from "./client";
import type { ExpenseSummary, RecipeExpense } from "@/types";

export const expenseApi = {
  // 월별 지출 요약
  getSummary: (year?: number, month?: number) =>
    apiClient.get<ExpenseSummary>("/expenses/summary", { year, month }),

  // 레시피별 비용 분석
  getByRecipe: (year?: number, month?: number) =>
    apiClient.get<RecipeExpense[]>("/expenses/by-recipe", { year, month }),
};
