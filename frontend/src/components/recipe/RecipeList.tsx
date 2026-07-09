"use client";

import { RecipeCard } from "./RecipeCard";
import { Loading, Empty } from "@/components/ui";
import type { RecipeList as RecipeListType } from "@/types";

interface RecipeListProps {
  recipes: RecipeListType[];
  isLoading?: boolean;
}

export function RecipeList({ recipes, isLoading }: RecipeListProps) {
  if (isLoading) {
    return <Loading text="레시피를 불러오는 중..." />;
  }

  if (recipes.length === 0) {
    return (
      <Empty
        icon="🍳"
        title="아직 등록된 레시피가 없어요"
        description="첫 번째 레시피를 추가해보세요!"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} />
      ))}
    </div>
  );
}
