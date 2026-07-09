"use client";

import { useState, useEffect, useCallback } from "react";
import { categoriesApi, ApiError } from "@/lib/api";
import type { CategoryList } from "@/types";

export function useCategories() {
  const [categories, setCategories] = useState<CategoryList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await categoriesApi.getAll();
      setCategories(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("카테고리를 불러오는 중 오류가 발생했습니다");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    categories,
    isLoading,
    error,
    refetch: fetchCategories,
  };
}
