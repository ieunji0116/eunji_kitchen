"use client";

import { useRecipes } from "@/hooks";
import { RecipeList } from "@/components/recipe";

export default function HomePage() {
  const { recipes, isLoading, error } = useRecipes();

  return (
    <div>
      <section className="text-center mb-12">
        <h1 className="text-4xl font-bold text-primary-600 mb-2">
          은지의 주방
        </h1>
        <p className="text-gray-600">나만의 맛있는 레시피 모음</p>
      </section>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      <RecipeList recipes={recipes} isLoading={isLoading} />
    </div>
  );
}
