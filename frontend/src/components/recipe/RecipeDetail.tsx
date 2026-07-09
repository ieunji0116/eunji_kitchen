import type { Recipe } from "@/types";

interface RecipeDetailProps {
  recipe: Recipe;
}

export function RecipeDetail({ recipe }: RecipeDetailProps) {
  return (
    <article className="max-w-4xl mx-auto">
      {/* 헤더 */}
      <header className="mb-8">
        {recipe.image_url && (
          <div className="w-full h-64 md:h-96 rounded-xl overflow-hidden mb-6">
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <h1 className="text-3xl font-bold text-gray-900 mb-4">{recipe.title}</h1>

        <div className="flex flex-wrap gap-4 text-gray-600">
          {recipe.cooking_time && (
            <span className="flex items-center gap-2">
              <span>⏱️</span>
              <span>{recipe.cooking_time}분</span>
            </span>
          )}
          {recipe.servings && (
            <span className="flex items-center gap-2">
              <span>👥</span>
              <span>{recipe.servings}인분</span>
            </span>
          )}
          {recipe.difficulty && (
            <span className="flex items-center gap-2">
              <span>📊</span>
              <span>{recipe.difficulty}</span>
            </span>
          )}
          {recipe.category && (
            <span className="flex items-center gap-2">
              <span>🏷️</span>
              <span>{recipe.category.name}</span>
            </span>
          )}
        </div>

        {recipe.description && (
          <p className="mt-4 text-gray-700 leading-relaxed">{recipe.description}</p>
        )}
      </header>

      {/* 재료 */}
      {recipe.recipe_ingredients.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">재료</h2>
          <ul className="bg-gray-50 rounded-lg p-4 space-y-2">
            {recipe.recipe_ingredients.map((ri) => (
              <li
                key={ri.id}
                className={`flex justify-between ${ri.is_optional ? "text-gray-500" : ""}`}
              >
                <span>
                  {ri.ingredient.name}
                  {ri.is_optional && " (선택)"}
                </span>
                <span>
                  {ri.amount}
                  {ri.unit && ` ${ri.unit}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 조리 순서 */}
      {recipe.steps.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">조리 순서</h2>
          <ol className="space-y-6">
            {recipe.steps.map((step) => (
              <li key={step.id} className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-primary-500 text-white rounded-full flex items-center justify-center font-bold">
                  {step.step_number}
                </div>
                <div className="flex-1">
                  <p className="text-gray-700">{step.description}</p>
                  {step.tip && (
                    <p className="mt-2 text-sm text-primary-600 bg-primary-50 p-2 rounded">
                      💡 {step.tip}
                    </p>
                  )}
                  {step.image_url && (
                    <img
                      src={step.image_url}
                      alt={`Step ${step.step_number}`}
                      className="mt-3 rounded-lg max-w-md"
                    />
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
