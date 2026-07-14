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
  onSubmit: (data: { recipe_id?: number; custom_meal_name?: string; custom_meal_cost?: number }) => void;
}

export function AddMealModal({ isOpen, date, mealType, onClose, onSubmit }: AddMealModalProps) {
  const [recipes, setRecipes] = useState<RecipeList[]>([]);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);
  const [customName, setCustomName] = useState("");
  const [customCost, setCustomCost] = useState("");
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
      onSubmit({
        custom_meal_name: customName.trim(),
        custom_meal_cost: customCost ? parseInt(customCost, 10) : undefined,
      });
    }
    handleClose();
  };

  const handleClose = () => {
    setSelectedRecipeId(null);
    setCustomName("");
    setCustomCost("");
    setSearchKeyword("");
    setMode("recipe");
    onClose();
  };

  if (!isOpen) return null;

  const dateObj = new Date(date);
  const formattedDate = `${dateObj.getMonth() + 1}월 ${dateObj.getDate()}일`;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white shadow-xl w-full max-w-md mx-4 max-h-[80vh] overflow-hidden flex flex-col">
        {/* 헤더 */}
        <div className="p-4 border-b border-neutral-200">
          <h2 className="text-lg font-bold text-neutral-900">
            {formattedDate} {MEAL_TYPE_LABELS[mealType]} 추가
          </h2>
        </div>

        {/* 탭 */}
        <div className="flex border-b border-neutral-200">
          <button
            onClick={() => setMode("recipe")}
            className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
              mode === "recipe"
                ? "text-neutral-900 border-b-2 border-neutral-900"
                : "text-neutral-500 hover:text-neutral-700"
            }`}
          >
            레시피에서 선택
          </button>
          <button
            onClick={() => setMode("custom")}
            className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
              mode === "custom"
                ? "text-neutral-900 border-b-2 border-neutral-900"
                : "text-neutral-500 hover:text-neutral-700"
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
                    className={`w-full text-left p-3 border transition ${
                      selectedRecipeId === recipe.id
                        ? "border-neutral-900 bg-neutral-50"
                        : "border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    <div className="font-medium text-neutral-900">{recipe.title}</div>
                    <div className="text-sm text-neutral-500 flex gap-3 mt-1">
                      {recipe.cooking_time && <span>{recipe.cooking_time}분</span>}
                      {recipe.total_cost != null && <span>{recipe.total_cost.toLocaleString()}원</span>}
                    </div>
                  </button>
                ))}
                {filteredRecipes.length === 0 && (
                  <p className="text-center text-neutral-500 py-4">
                    검색 결과가 없습니다
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">메뉴 이름</label>
                <input
                  type="text"
                  placeholder="예: 외식 - 피방"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">금액 (원)</label>
                <input
                  type="number"
                  placeholder="예: 15000"
                  value={customCost}
                  onChange={(e) => setCustomCost(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 transition-colors"
                />
                <p className="text-xs text-neutral-400 mt-1">식비 집계에 포함됩니다</p>
              </div>
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div className="p-4 border-t border-neutral-200 flex gap-2">
          <button
            onClick={handleClose}
            className="flex-1 px-4 py-2.5 border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 px-4 py-2.5 bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors"
            disabled={
              (mode === "recipe" && !selectedRecipeId) ||
              (mode === "custom" && !customName.trim())
            }
          >
            추가
          </button>
        </div>
      </div>
    </div>
  );
}
