"use client";

import { useState, useEffect } from "react";
import { Button, Input, Select } from "@/components/ui";
import { IngredientSearch } from "@/components/recipe";
import { FridgeItemCreate } from "@/types";

interface RecentIngredient {
  id: number;
  name: string;
  category?: string | null;
  storage_location?: string | null;
  unit?: string | null;
}

interface AddFridgeItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: FridgeItemCreate) => Promise<void>;
}

const STORAGE_OPTIONS = [
  { value: "냉장", label: "🧊 냉장" },
  { value: "냉동", label: "❄️ 냉동" },
  { value: "실온", label: "🏠 실온" },
];

const UNIT_OPTIONS = [
  { value: "g", label: "g" },
  { value: "kg", label: "kg" },
  { value: "ml", label: "ml" },
  { value: "L", label: "L" },
  { value: "개", label: "개" },
  { value: "알", label: "알" },
  { value: "장", label: "장" },
  { value: "줄기", label: "줄기" },
  { value: "큰술", label: "큰술" },
  { value: "작은술", label: "작은술" },
  { value: "컵", label: "컵" },
  { value: "꼬집", label: "꼬집" },
  { value: "팩", label: "팩" },
  { value: "봉", label: "봉" },
  { value: "병", label: "병" },
  { value: "통", label: "통" },
  { value: "번", label: "번" },
];

const RECENT_INGREDIENTS_KEY = "recentFridgeIngredients";
const MAX_RECENT_ITEMS = 8;

// 최근 추가한 재료 저장
function saveRecentIngredient(ingredient: RecentIngredient) {
  try {
    const stored = localStorage.getItem(RECENT_INGREDIENTS_KEY);
    let recent: RecentIngredient[] = stored ? JSON.parse(stored) : [];

    // 중복 제거
    recent = recent.filter((r) => r.id !== ingredient.id);

    // 맨 앞에 추가
    recent.unshift(ingredient);

    // 최대 개수 제한
    if (recent.length > MAX_RECENT_ITEMS) {
      recent = recent.slice(0, MAX_RECENT_ITEMS);
    }

    localStorage.setItem(RECENT_INGREDIENTS_KEY, JSON.stringify(recent));
  } catch (err) {
    console.error("최근 재료 저장 실패:", err);
  }
}

// 최근 추가한 재료 불러오기
function getRecentIngredients(): RecentIngredient[] {
  try {
    const stored = localStorage.getItem(RECENT_INGREDIENTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function AddFridgeItemModal({ isOpen, onClose, onSubmit }: AddFridgeItemModalProps) {
  const [formData, setFormData] = useState<FridgeItemCreate>({
    custom_name: "",
    ingredient_id: undefined,
    quantity: "",
    unit: "",
    storage_location: "냉장",
    expiry_date: "",
    memo: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ingredientName, setIngredientName] = useState("");
  const [selectedIngredientId, setSelectedIngredientId] = useState<number | undefined>();

  // 최근 재료
  const [recentIngredients, setRecentIngredients] = useState<RecentIngredient[]>([]);

  // 모달 열릴 때 최근 재료 로드
  useEffect(() => {
    if (isOpen) {
      setRecentIngredients(getRecentIngredients());
    }
  }, [isOpen]);

  const handleIngredientChange = (name: string, ingredient?: { id: number }) => {
    const ingredientId = ingredient?.id;
    setIngredientName(name);
    setSelectedIngredientId(ingredientId);
    setFormData({
      ...formData,
      ingredient_id: ingredientId,
      custom_name: ingredientId ? undefined : name,
    });
  };

  const handleSelectRecentIngredient = (recent: RecentIngredient) => {
    setIngredientName(recent.name);
    setSelectedIngredientId(recent.id);
    setFormData({
      ...formData,
      ingredient_id: recent.id,
      custom_name: undefined,
      storage_location: recent.storage_location || "냉장",
      unit: recent.unit || "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingredientName.trim()) return;

    setIsSubmitting(true);
    try {
      // 빈 문자열을 undefined로 변환하여 백엔드 validation 에러 방지
      await onSubmit({
        ingredient_id: selectedIngredientId,
        custom_name: selectedIngredientId ? undefined : ingredientName,
        quantity: formData.quantity || undefined,
        unit: formData.unit || undefined,
        storage_location: formData.storage_location || undefined,
        expiry_date: formData.expiry_date || undefined,
        memo: formData.memo || undefined,
      });

      // 최근 재료에 저장
      if (selectedIngredientId) {
        saveRecentIngredient({
          id: selectedIngredientId,
          name: ingredientName,
          storage_location: formData.storage_location,
          unit: formData.unit,
        });
      }

      handleClose();
    } catch (err) {
      alert("추가 중 오류가 발생했습니다");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      custom_name: "",
      ingredient_id: undefined,
      quantity: "",
      unit: "",
      storage_location: "냉장",
      expiry_date: "",
      memo: "",
    });
    setIngredientName("");
    setSelectedIngredientId(undefined);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white shadow-soft-lg w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto border border-neutral-200">
        <div className="p-4 border-b border-neutral-200">
          <h2 className="text-lg font-bold text-neutral-900">재료 추가</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* 자주 쓰는 재료 (최근 추가) */}
          {recentIngredients.length > 0 && !ingredientName && (
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                최근 추가한 재료
              </label>
              <div className="flex flex-wrap gap-2">
                {recentIngredients.map((recent) => (
                  <button
                    key={recent.id}
                    type="button"
                    onClick={() => handleSelectRecentIngredient(recent)}
                    className={`px-3 py-1.5 text-sm transition ${
                      selectedIngredientId === recent.id
                        ? "bg-neutral-900 text-white"
                        : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                    }`}
                  >
                    {recent.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 재료 검색 - IngredientSearch 컴포넌트 사용 */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              재료 이름
            </label>
            <IngredientSearch
              value={ingredientName}
              onChange={handleIngredientChange}
              placeholder="재료를 검색하세요 (예: 양파)"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="수량"
              value={formData.quantity || ""}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              placeholder="예: 500"
            />
            <Select
              label="단위"
              options={UNIT_OPTIONS}
              value={formData.unit || ""}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="선택"
            />
          </div>

          <Select
            label="보관 위치"
            options={STORAGE_OPTIONS}
            value={formData.storage_location || "냉장"}
            onChange={(e) => setFormData({ ...formData, storage_location: e.target.value })}
          />

          <Input
            label="유통기한"
            type="date"
            value={formData.expiry_date || ""}
            onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">메모</label>
            <textarea
              value={formData.memo || ""}
              onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-neutral-900"
              rows={2}
              placeholder="메모"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={handleClose} className="flex-1">
              취소
            </Button>
            <Button type="submit" isLoading={isSubmitting} className="flex-1">
              추가
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
