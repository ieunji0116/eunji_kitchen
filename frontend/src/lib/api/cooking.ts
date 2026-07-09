import { apiClient } from "./client";
import type {
  CookingSession,
  CookingSessionCreate,
  CookingModeData,
  CookingRecord,
  CookingRecordCreate,
  TimerInfo,
} from "@/types";

export const cookingApi = {
  // 요리 모드 (세션)
  startSession: (data: CookingSessionCreate) =>
    apiClient.post<CookingSession>("/cooking/sessions", data),

  getSession: (sessionId: number) =>
    apiClient.get<CookingModeData>(`/cooking/sessions/${sessionId}`),

  completeStep: (sessionId: number, stepId: number) =>
    apiClient.post<{ step_id: number; is_completed: boolean }>(
      `/cooking/sessions/${sessionId}/steps/${stepId}/complete`,
      {}
    ),

  completeSession: (sessionId: number) =>
    apiClient.post<{ session_id: number; is_completed: boolean }>(
      `/cooking/sessions/${sessionId}/complete`,
      {}
    ),

  getTimerInfo: (sessionId: number, stepId: number) =>
    apiClient.get<TimerInfo>(`/cooking/sessions/${sessionId}/timer/${stepId}`),

  // 스텝 시간 측정
  startStepTime: (sessionId: number, stepId: number) =>
    apiClient.post<{ step_id: number; step_started_at: string }>(
      `/cooking/sessions/${sessionId}/steps/${stepId}/start-time`,
      {}
    ),

  endStepTime: (sessionId: number, stepId: number) =>
    apiClient.post<{
      step_id: number;
      step_started_at: string;
      step_ended_at: string;
      duration_seconds: number;
    }>(`/cooking/sessions/${sessionId}/steps/${stepId}/end-time`, {}),

  getSessionTimeStats: (sessionId: number) =>
    apiClient.get<{
      session_id: number;
      recipe_id: number;
      recipe_title: string | null;
      steps: Array<{
        step_id: number;
        step_number: number;
        description: string;
        step_started_at: string | null;
        step_ended_at: string | null;
        duration_seconds: number | null;
        duration_formatted: string | null;
      }>;
      total_duration_seconds: number;
      total_duration_formatted: string;
    }>(`/cooking/sessions/${sessionId}/time-stats`),

  getRecipeTimeStats: (recipeId: number) =>
    apiClient.get<{
      recipe_id: number;
      total_sessions: number;
      steps: Array<{
        step_id: number;
        step_number: number;
        description: string;
        average_duration_seconds: number;
        average_duration_formatted: string;
        min_duration_seconds: number;
        max_duration_seconds: number;
        sample_count: number;
      }>;
      average_total_duration_seconds: number;
      average_total_duration_formatted: string;
    }>(`/cooking/recipes/${recipeId}/time-stats`),

  // 요리 기록
  getRecords: (limit: number = 20) =>
    apiClient.get<CookingRecord[]>("/cooking/records", { limit }),

  getRecordsByRecipe: (recipeId: number) =>
    apiClient.get<CookingRecord[]>(`/cooking/records/recipe/${recipeId}`),

  getStats: () =>
    apiClient.get<{
      total_cooked: number;
      average_rating: number | null;
      most_cooked_recipe_id: number | null;
      most_cooked_count: number;
    }>("/cooking/records/stats"),

  createRecord: (data: CookingRecordCreate) =>
    apiClient.post<CookingRecord>("/cooking/records", data),

  updateRecord: (id: number, data: Partial<CookingRecordCreate>) =>
    apiClient.patch<CookingRecord>(`/cooking/records/${id}`, data),

  deleteRecord: (id: number) =>
    apiClient.delete<void>(`/cooking/records/${id}`),
};
