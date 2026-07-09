"use client";

import { useState, useEffect } from "react";
import { Button, Input } from "@/components/ui";
import { recipesApi } from "@/lib/api";
import { RecipeList, MealType, MEAL_TYPE_LABELS } from "@/types";

interface AddMealModalProps {
  isOpen: boolean;
  date: string;
  mealType: MealType;
  onClose: () => void;
  onSubmit: (data: { recipe_id?: number; custom_meal_name?: string }) => void;
}

export function AddMealModal({ isOpen, date, mealType, onClose, onSubmit }: AddMealModalProps) {
  const [recipes, setRecipes] = useState<RecipeList[]>([]);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);
  const [customName, setCustomName] = useState("");
  const [mode, setMode] = useState<"recipe" | "custom">("recipe");

  useEffect(() => {
    if (isOpen) {
      loadRecipes();
    }
  }, [isOpen]);

  const loadRecipes = async () => {
    try {
      const data = await recipesApi.getAll();
      setRecipes(data);
    } catch (error) {
      console.error("레시피 로드 실패:", error);
    }
  };

  const filteredRecipes = recipes.filter((r) =>
    r.title.toLowerCase().includes(searchKeyword.toLowerCase())
  );

  const handleSubmit = () => {
    if (mode === "recipe" && selectedRecipeId) {
      onSubmit({ recipe_id: selectedRecipeId });
    } else if (mode === "custom" && customName.trim()) {
      onSubmit({ custom_meal_name: customName.trim() });
    }
    handleClose();
  };

  const handleClose = () => {
    setSelectedRecipeId(null);
    setCustomName("");
    setSearchKeyword("");
    setMode("recipe");
    onClose();
  };

  if (!isOpen) return null;

  const dateObj = new Date(date);
  const formattedDate = `${dateObj.getMonth() + 1}월 ${dateObj.getDate()}일`;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[80vh] overflow-hidden flex flex-col">
        {/* 헤더 */}
        <div className="p-4 border-b">
          <h2 className="text-lg font-bold">
            {formattedDate} {MEAL_TYPE_LABELS[mealType]} 추가
          </h2>
        </div>

        {/* 탭 */}
        <div className="flex border-b">
          <button
            onClick={() => setMode("recipe")}
            className={`flex-1 py-2 text-sm font-medium ${
              mode === "recipe"
                ? "text-primary-600 border-b-2 border-primary-600"
                : "text-gray-500"
            }`}
          >
            레시피에서 선택
          </button>
          <button
            onClick={() => setMode("custom")}
            className={`flex-1 py-2 text-sm font-medium ${
              mode === "custom"
                ? "text-primary-600 border-b-2 border-primary-600"
                : "text-gray-500"
            }`}
          >
            직접 입력
          </button>
        </div>

        {/* 콘텐츠 */}
        <div className="flex-1 overflow-y-auto p-4">
          {mode === "recipe" ? (
            <div>
              <Input
                placeholder="레시피 검색..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="mb-3"
              />
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {filteredRecipes.map((recipe) => (
                  <button
                    key={recipe.id}
                    onClick={() => setSelectedRecipeId(recipe.id)}
                    className={`w-full text-left p-3 rounded-lg border transition ${
                      selectedRecipeId === recipe.id
                        ? "border-primary-500 bg-primary-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="font-medium">{recipe.title}</div>
                    <div className="text-sm text-gray-500 flex gap-2">
                      {recipe.cooking_time && <span>⏱️ {recipe.cooking_time}분</span>}
                      {recipe.difficulty && <span>📊 {recipe.difficulty}</span>}
                    </div>
                  </button>
                ))}
                {filteredRecipes.length === 0 && (
                  <p className="text-center text-gray-500 py-4">
                    검색 결과가 없습니다
                  </p>
                )}
              </div>
            </div>
          ) : (
            <Input
              label="메뉴 이름"
              placeholder="예: 외식, 배달음식 등"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
          )}
        </div>

        {/* 푸터 */}
        <div className="p-4 border-t flex gap-2">
          <Button variant="secondary" onClick={handleClose} className="flex-1">
            취소
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-1"
            disabled={
              (mode === "recipe" && !selectedRecipeId) ||
              (mode === "custom" && !customName.trim())
            }
          >
            추가
          </Button>
        </div>
      </div>
    </div>
  );
}
