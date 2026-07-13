"use client";

import { useState, useRef, useEffect, use, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { recipesApi, ApiError } from "@/lib/api";
import { useCategories, useRecipe } from "@/hooks";
import { useAuth } from "@/contexts";
import { Button, Input, Select, Loading } from "@/components/ui";
import { IngredientSearch } from "@/components/recipe";
import type { RecipeCreate, CookingStepCreate, RecipeIngredientCreate, DifficultyType } from "@/types";

// 자동 높이 조절 textarea 컴포넌트
function AutoResizeTextarea({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`resize-none overflow-hidden ${className}`}
      rows={1}
    />
  );
}

const DIFFICULTY_OPTIONS = [
  { value: "쉬움", label: "쉬움" },
  { value: "보통", label: "보통" },
  { value: "어려움", label: "어려움" },
];

// 확장된 재료 타입 (칼로리/가격 정보 포함)
interface ExtendedIngredient extends RecipeIngredientCreate {
  calories?: number | null;
  price_per_unit?: number | null;
  price_unit?: string | null;
}

// 단위 변환 (g 기준으로 환산)
function convertToGrams(amount: number, unit: string): number | null {
  const conversions: Record<string, number> = {
    'g': 1,
    'kg': 1000,
    'ml': 1,
    'L': 1000,
    '큰술': 15,
    '작은술': 5,
    '꼬집': 0.5,
    '컵': 200,
    '약간': 1,
    '개': 100,
    '마리': 150,
    '모': 300,
    '장': 3,
    '대': 50,
    '톨': 10,
    '알': 50,
    '봉': 108,
    '공기': 200,
  };
  return conversions[unit] !== undefined ? amount * conversions[unit] : null;
}

interface EditRecipePageProps {
  params: { id: string } | Promise<{ id: string }>;
}

export default function EditRecipePage({ params }: EditRecipePageProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { categories } = useCategories();

  const resolvedParams = params instanceof Promise ? use(params) : params;
  const { id } = resolvedParams;
  const { recipe, isLoading: isLoadingRecipe } = useRecipe(Number(id));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    cooking_time: "",
    servings: "1",
    difficulty: "" as DifficultyType | "",
    category_id: "",
  });

  const [ingredients, setIngredients] = useState<ExtendedIngredient[]>([
    { name: "", amount: "", unit: "" },
  ]);

  const [steps, setSteps] = useState<CookingStepCreate[]>([
    { step_number: 1, title: "", description: "" },
  ]);

  // 레시피 데이터 로드 후 폼 초기화
  useEffect(() => {
    if (recipe && !isInitialized) {
      setFormData({
        title: recipe.title,
        description: recipe.description || "",
        cooking_time: recipe.cooking_time?.toString() || "",
        servings: recipe.servings?.toString() || "1",
        difficulty: recipe.difficulty || "",
        category_id: recipe.category_id?.toString() || "",
      });

      if (recipe.recipe_ingredients.length > 0) {
        setIngredients(
          recipe.recipe_ingredients.map((ri) => ({
            ingredient_id: ri.ingredient.id,
            name: ri.ingredient.name,
            amount: ri.amount || "",
            unit: ri.unit || "",
            is_optional: ri.is_optional,
            // 재료의 영양/가격 정보 (API에서 문자열로 올 수 있음)
            calories: ri.ingredient.calories ? parseFloat(String(ri.ingredient.calories)) : null,
            price_per_unit: ri.ingredient.price_per_unit ? parseFloat(String(ri.ingredient.price_per_unit)) : null,
            price_unit: ri.ingredient.price_unit || null,
          }))
        );
      }

      if (recipe.steps.length > 0) {
        setSteps(
          recipe.steps.map((s) => ({
            step_number: s.step_number,
            title: s.title || "",
            description: s.description,
          }))
        );
      }

      setIsInitialized(true);
    }
  }, [recipe, isInitialized]);

  // 총 칼로리 및 금액 계산
  const totals = useMemo(() => {
    let totalCalories = 0;
    let totalPrice = 0;
    let hasCaloriesData = false;
    let hasPriceData = false;

    ingredients.forEach((ing) => {
      const amount = parseFloat(ing.amount || "0");
      if (!amount || !ing.unit) return;

      if (ing.calories) {
        const grams = convertToGrams(amount, ing.unit);
        if (grams !== null) {
          totalCalories += (ing.calories / 100) * grams;
          hasCaloriesData = true;
        }
      }

      if (ing.price_per_unit && ing.price_unit) {
        const grams = convertToGrams(amount, ing.unit);
        if (grams !== null) {
          const priceUnitMatch = ing.price_unit.match(/(\d+)/);
          const priceUnitAmount = priceUnitMatch ? parseFloat(priceUnitMatch[1]) : 100;
          totalPrice += (ing.price_per_unit / priceUnitAmount) * grams;
          hasPriceData = true;
        }
      }
    });

    return {
      calories: hasCaloriesData ? Math.round(totalCalories) : null,
      price: hasPriceData ? Math.round(totalPrice) : null,
    };
  }, [ingredients]);

  // 권한 체크
  const isOwner = user && recipe && user.id === recipe.user_id;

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

      await recipesApi.update(Number(id), recipeData);
      router.push(`/recipes/${id}`);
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

  const updateIngredient = (index: number, field: keyof ExtendedIngredient, value: string) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [field]: value };
    setIngredients(updated);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const addStep = () => {
    setSteps([...steps, { step_number: steps.length + 1, title: "", description: "" }]);
  };

  const updateStepTitle = (index: number, title: string) => {
    const updated = [...steps];
    updated[index] = { ...updated[index], title };
    setSteps(updated);
  };

  const updateStepDescription = (index: number, description: string) => {
    const updated = [...steps];
    updated[index] = { ...updated[index], description };
    setSteps(updated);
  };

  const removeStep = (index: number) => {
    const updated = steps.filter((_, i) => i !== index);
    setSteps(updated.map((s, i) => ({ ...s, step_number: i + 1 })));
  };

  // 재료별 칼로리/가격 계산
  const getIngredientStats = (ing: ExtendedIngredient) => {
    const amount = parseFloat(ing.amount || "0");
    if (!amount || !ing.unit) return { calories: null, price: null };

    let calories = null;
    let price = null;

    if (ing.calories) {
      const grams = convertToGrams(amount, ing.unit);
      if (grams !== null) {
        calories = Math.round((ing.calories / 100) * grams);
      }
    }

    if (ing.price_per_unit && ing.price_unit) {
      const grams = convertToGrams(amount, ing.unit);
      if (grams !== null) {
        const priceUnitMatch = ing.price_unit.match(/(\d+)/);
        const priceUnitAmount = priceUnitMatch ? parseFloat(priceUnitMatch[1]) : 100;
        price = Math.round((ing.price_per_unit / priceUnitAmount) * grams);
      }
    }

    return { calories, price };
  };

  if (isLoadingRecipe) {
    return <Loading text="레시피를 불러오는 중..." />;
  }

  if (!recipe) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">레시피를 찾을 수 없습니다</p>
        <Link href="/">
          <Button variant="outline">홈으로 돌아가기</Button>
        </Link>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">수정 권한이 없습니다</p>
        <Link href={`/recipes/${id}`}>
          <Button variant="outline">레시피로 돌아가기</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Link href={`/recipes/${id}`}>
          <Button variant="ghost" size="sm">
            ← 취소
          </Button>
        </Link>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">레시피 수정</h1>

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

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left text-sm font-medium text-gray-600 py-2 px-2 min-w-[180px]">재료명</th>
                    <th className="text-left text-sm font-medium text-gray-600 py-2 px-2 w-20">양</th>
                    <th className="text-left text-sm font-medium text-gray-600 py-2 px-2 w-24">단위</th>
                    <th className="text-right text-sm font-medium text-gray-600 py-2 px-2 w-24">칼로리</th>
                    <th className="text-right text-sm font-medium text-gray-600 py-2 px-2 w-24">금액</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {ingredients.map((ingredient, index) => {
                    const stats = getIngredientStats(ingredient);
                    return (
                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-2 px-2">
                          <IngredientSearch
                            value={ingredient.name || ""}
                            onChange={(name, ingredientData) => {
                              const updated = [...ingredients];
                              updated[index] = {
                                ...updated[index],
                                name,
                                ingredient_id: ingredientData?.id,
                                unit: ingredientData?.default_unit || updated[index].unit,
                                calories: ingredientData?.calories ? parseFloat(String(ingredientData.calories)) : null,
                                price_per_unit: ingredientData?.price_per_unit ? parseFloat(String(ingredientData.price_per_unit)) : null,
                                price_unit: ingredientData?.price_unit,
                              };
                              setIngredients(updated);
                            }}
                            placeholder="재료명"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <Input
                            placeholder="양"
                            type="number"
                            min="0"
                            step="any"
                            value={ingredient.amount || ""}
                            onChange={(e) => updateIngredient(index, "amount", e.target.value)}
                            className="w-full"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <div className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-center text-gray-700">
                            {ingredient.unit || "-"}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right">
                          {stats.calories !== null ? (
                            <span className="text-sm text-orange-600 font-medium">{stats.calories} kcal</span>
                          ) : (
                            <span className="text-xs text-gray-300">-</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right">
                          {stats.price !== null ? (
                            <span className="text-sm text-green-600 font-medium">{stats.price.toLocaleString()}원</span>
                          ) : (
                            <span className="text-xs text-gray-300">-</span>
                          )}
                        </td>
                        <td className="py-2 px-2">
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
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {/* 합계 행 */}
                {(totals.calories !== null || totals.price !== null) && (
                  <tfoot>
                    <tr className="bg-gray-50 border-t-2 border-gray-300">
                      <td colSpan={3} className="py-3 px-2 text-right font-semibold text-gray-700">합계</td>
                      <td className="py-3 px-2 text-right">
                        {totals.calories !== null ? (
                          <span className="text-base font-bold text-orange-600">{totals.calories.toLocaleString()} kcal</span>
                        ) : (
                          <span className="text-xs text-gray-300">-</span>
                        )}
                      </td>
                      <td className="py-3 px-2 text-right">
                        {totals.price !== null ? (
                          <span className="text-base font-bold text-green-600">{totals.price.toLocaleString()}원</span>
                        ) : (
                          <span className="text-xs text-gray-300">-</span>
                        )}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                )}
              </table>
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
                  <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                      <Input
                        value={step.title || ""}
                        onChange={(e) => updateStepTitle(index, e.target.value)}
                        placeholder="단계 제목 (선택사항)"
                        className="flex-1"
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
                    <AutoResizeTextarea
                      value={step.description}
                      onChange={(value) => updateStepDescription(index, value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 min-h-[38px]"
                      placeholder="조리 방법을 입력하세요"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

        {/* 제출 */}
        <div className="flex justify-end gap-3">
          <Link href={`/recipes/${id}`}>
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
