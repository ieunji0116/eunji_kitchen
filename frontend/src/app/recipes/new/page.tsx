"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { recipesApi, ApiError } from "@/lib/api";
import { useCategories } from "@/hooks";
import { Button, Input, Select } from "@/components/ui";
import type { RecipeCreate, CookingStepCreate, RecipeIngredientCreate, DifficultyType } from "@/types";

const DIFFICULTY_OPTIONS = [
  { value: "쉬움", label: "쉬움" },
  { value: "보통", label: "보통" },
  { value: "어려움", label: "어려움" },
];

export default function NewRecipePage() {
  const router = useRouter();
  const { categories } = useCategories();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    cooking_time: "",
    servings: "1",
    difficulty: "" as DifficultyType | "",
    category_id: "",
  });

  const [ingredients, setIngredients] = useState<RecipeIngredientCreate[]>([
    { name: "", amount: "", unit: "" },
  ]);

  const [steps, setSteps] = useState<CookingStepCreate[]>([
    { step_number: 1, description: "" },
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const recipeData: RecipeCreate = {
        title: formData.title,
        description: formData.description || undefined,
        cooking_time: formData.cooking_time ? Number(formData.cooking_time) : undefined,
        servings: Number(formData.servings),
        difficulty: formData.difficulty || undefined,
        category_id: formData.category_id ? Number(formData.category_id) : undefined,
        ingredients: ingredients.filter((i) => i.name?.trim()),
        steps: steps.filter((s) => s.description.trim()),
      };

      await recipesApi.create(recipeData);
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("레시피 저장 중 오류가 발생했습니다");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const addIngredient = () => {
    setIngredients([...ingredients, { name: "", amount: "", unit: "" }]);
  };

  const updateIngredient = (index: number, field: keyof RecipeIngredientCreate, value: string) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [field]: value };
    setIngredients(updated);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const addStep = () => {
    setSteps([...steps, { step_number: steps.length + 1, description: "" }]);
  };

  const updateStep = (index: number, description: string) => {
    const updated = [...steps];
    updated[index] = { ...updated[index], description };
    setSteps(updated);
  };

  const removeStep = (index: number) => {
    const updated = steps.filter((_, i) => i !== index);
    setSteps(updated.map((s, i) => ({ ...s, step_number: i + 1 })));
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href="/">
          <Button variant="ghost" size="sm">
            ← 취소
          </Button>
        </Link>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">새 레시피 작성</h1>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 기본 정보 */}
        <section className="bg-white p-6 rounded-lg shadow-sm space-y-4">
          <h2 className="font-semibold text-gray-800">기본 정보</h2>

          <Input
            label="레시피 이름"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
            placeholder="예: 김치찌개"
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="조리 시간(분)"
              type="number"
              min="1"
              value={formData.cooking_time}
              onChange={(e) => setFormData({ ...formData, cooking_time: e.target.value })}
              placeholder="30"
            />
            <Input
              label="인분"
              type="number"
              min="1"
              value={formData.servings}
              onChange={(e) => setFormData({ ...formData, servings: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="난이도"
              options={DIFFICULTY_OPTIONS}
              value={formData.difficulty}
              onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as DifficultyType })}
              placeholder="선택"
            />
            <Select
              label="카테고리"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              value={formData.category_id}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
              placeholder="선택"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">설명</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              rows={3}
              placeholder="레시피에 대한 간단한 설명"
            />
          </div>
        </section>

        {/* 재료 */}
        <section className="bg-white p-6 rounded-lg shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-800">재료</h2>
            <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
              + 추가
            </Button>
          </div>

          <div className="space-y-3">
            {ingredients.map((ingredient, index) => (
              <div key={index} className="flex gap-2 items-start">
                <Input
                  placeholder="재료명"
                  value={ingredient.name || ""}
                  onChange={(e) => updateIngredient(index, "name", e.target.value)}
                  className="flex-1"
                />
                <Input
                  placeholder="양"
                  value={ingredient.amount || ""}
                  onChange={(e) => updateIngredient(index, "amount", e.target.value)}
                  className="w-20"
                />
                <Input
                  placeholder="단위"
                  value={ingredient.unit || ""}
                  onChange={(e) => updateIngredient(index, "unit", e.target.value)}
                  className="w-20"
                />
                {ingredients.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeIngredient(index)}
                  >
                    ✕
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 조리 순서 */}
        <section className="bg-white p-6 rounded-lg shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-800">조리 순서</h2>
            <Button type="button" variant="outline" size="sm" onClick={addStep}>
              + 추가
            </Button>
          </div>

          <div className="space-y-4">
            {steps.map((step, index) => (
              <div key={index} className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-primary-500 text-white rounded-full flex items-center justify-center font-bold">
                  {step.step_number}
                </div>
                <div className="flex-1 flex gap-2">
                  <textarea
                    value={step.description}
                    onChange={(e) => updateStep(index, e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    rows={2}
                    placeholder="조리 방법을 입력하세요"
                  />
                  {steps.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeStep(index)}
                    >
                      ✕
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 제출 */}
        <div className="flex justify-end gap-3">
          <Link href="/">
            <Button type="button" variant="secondary">
              취소
            </Button>
          </Link>
          <Button type="submit" isLoading={isSubmitting}>
            저장
          </Button>
        </div>
      </form>
    </div>
  );
}
