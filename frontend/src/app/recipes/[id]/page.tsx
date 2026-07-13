"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRecipe } from "@/hooks";
import { useAuth } from "@/contexts";
import { recipesApi } from "@/lib/api";
import { RecipeDetail } from "@/components/recipe";
import { Button, Loading } from "@/components/ui";

interface RecipePageProps {
  params: { id: string } | Promise<{ id: string }>;
}

export default function RecipePage({ params }: RecipePageProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);

  // Next.js 14/15 호환: params가 Promise일 수도 있고 아닐 수도 있음
  const resolvedParams = params instanceof Promise ? use(params) : params;
  const { id } = resolvedParams;
  const { recipe, isLoading, error } = useRecipe(Number(id));

  const isOwner = user && recipe && (user.id === recipe.user_id || user.role === "admin");

  const handleDelete = async () => {
    if (!confirm("정말 이 레시피를 삭제하시겠습니까?")) return;

    setIsDeleting(true);
    try {
      await recipesApi.delete(Number(id));
      router.push("/recipes");
    } catch (err) {
      console.error("삭제 실패:", err);
      alert("삭제에 실패했습니다.");
    } finally {
      setIsDeleting(false);
    }
  };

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
      <div className="flex items-center justify-between mb-6">
        <Link href="/recipes">
          <Button variant="ghost" size="sm">
            ← 목록으로
          </Button>
        </Link>

        {isOwner && (
          <div className="flex gap-2">
            <Link href={`/recipes/${id}/edit`}>
              <Button variant="ghost" size="sm">
                수정
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              isLoading={isDeleting}
              className="text-red-600 hover:bg-red-50"
            >
              삭제
            </Button>
          </div>
        )}
      </div>
      <RecipeDetail recipe={recipe} />
    </div>
  );
}
