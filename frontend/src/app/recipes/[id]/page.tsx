"use client";

import { use } from "react";
import Link from "next/link";
import { useRecipe } from "@/hooks";
import { RecipeDetail } from "@/components/recipe";
import { Button, Loading } from "@/components/ui";

interface RecipePageProps {
  params: Promise<{ id: string }>;
}

export default function RecipePage({ params }: RecipePageProps) {
  const { id } = use(params);
  const { recipe, isLoading, error } = useRecipe(Number(id));

  if (isLoading) {
    return <Loading text="레시피를 불러오는 중..." />;
  }

  if (error || !recipe) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">{error || "레시피를 찾을 수 없습니다"}</p>
        <Link href="/">
          <Button variant="outline">홈으로 돌아가기</Button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <Link href="/">
          <Button variant="ghost" size="sm">
            ← 목록으로
          </Button>
        </Link>
      </div>
      <RecipeDetail recipe={recipe} />
    </div>
  );
}
