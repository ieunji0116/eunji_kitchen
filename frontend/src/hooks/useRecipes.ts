"use client";

import { useState, useEffect, useCallback } from "react";
import { recipesApi, ApiError } from "@/lib/api";
import type { RecipeList, RecipeSearchParams } from "@/types";

interface UseRecipesOptions {
  initialParams?: RecipeSearchParams;
}

export function useRecipes(options: UseRecipesOptions = {}) {
  const [recipes, setRecipes] = useState<RecipeList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecipes = useCallback(async (params?: RecipeSearchParams) => {
    setIsLoading(true);
    setError(null);

    try {
      const hasSearchParams = params && Object.values(params).some((v) => v !== undefined);
      const data = hasSearchParams
        ? await recipesApi.search(params)
        : await recipesApi.getAll();
      setRecipes(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("레시피를 불러오는 중 오류가 발생했습니다");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecipes(options.initialParams);
  }, [fetchRecipes, options.initialParams]);

  return {
    recipes,
    isLoading,
    error,
    refetch: fetchRecipes,
  };
}
