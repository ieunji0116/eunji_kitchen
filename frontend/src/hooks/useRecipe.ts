"use client";

import { useState, useEffect, useCallback } from "react";
import { recipesApi, ApiError } from "@/lib/api";
import type { Recipe } from "@/types";

export function useRecipe(id: number) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecipe = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await recipesApi.getById(id);
      setRecipe(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("레시피를 불러오는 중 오류가 발생했습니다");
      }
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRecipe();
  }, [fetchRecipe]);

  return {
    recipe,
    isLoading,
    error,
    refetch: fetchRecipe,
  };
}
