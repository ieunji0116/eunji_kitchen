import Link from "next/link";
import { Card, CardImage, CardContent } from "@/components/ui";
import type { RecipeList } from "@/types";

interface RecipeCardProps {
  recipe: RecipeList;
}

export function RecipeCard({ recipe }: RecipeCardProps) {
  return (
    <Link href={`/recipes/${recipe.id}`}>
      <Card hover>
        <CardImage src={recipe.image_url} alt={recipe.title} />
        <CardContent>
          <h3 className="font-semibold text-lg text-gray-800 mb-2">
            {recipe.title}
          </h3>
          <div className="flex flex-wrap gap-3 text-sm text-gray-500">
            {recipe.cooking_time && (
              <span className="flex items-center gap-1">
                <span>⏱️</span>
                <span>{recipe.cooking_time}분</span>
              </span>
            )}
            {recipe.difficulty && (
              <span className="flex items-center gap-1">
                <span>📊</span>
                <span>{recipe.difficulty}</span>
              </span>
            )}
            {recipe.category && (
              <span className="flex items-center gap-1">
                <span>🏷️</span>
                <span>{recipe.category.name}</span>
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
