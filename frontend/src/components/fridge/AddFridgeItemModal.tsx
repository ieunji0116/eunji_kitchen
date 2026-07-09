"use client";

import { useState, useEffect, useRef } from "react";
import { Button, Input, Select } from "@/components/ui";
import { FridgeItemCreate } from "@/types";
import { ingredientsApi } from "@/lib/api";

interface IngredientOption {
  id: number;
  name: string;
  category?: string | null;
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

  // 자동완성 관련
  const [searchText, setSearchText] = useState("");
  const [suggestions, setSuggestions] = useState<IngredientOption[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<IngredientOption | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // 검색어 변경 시 자동완성
  useEffect(() => {
    const searchIngredients = async () => {
      if (searchText.length < 1) {
        setSuggestions([]);
        return;
      }

      try {
        const results = await ingredientsApi.search(searchText);
        setSuggestions(results);
      } catch (err) {
        console.error("검색 실패:", err);
      }
    };

    const debounce = setTimeout(searchIngredients, 200);
    return () => clearTimeout(debounce);
  }, [searchText]);

  // 외부 클릭 시 자동완성 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectIngredient = (ingredient: IngredientOption) => {
    setSelectedIngredient(ingredient);
    setSearchText(ingredient.name);
    setFormData({
      ...formData,
      ingredient_id: ingredient.id,
      custom_name: undefined,
    });
    setShowSuggestions(false);
  };

  const handleSearchTextChange = (text: string) => {
    setSearchText(text);
    setSelectedIngredient(null);
    setFormData({
      ...formData,
      ingredient_id: undefined,
      custom_name: text,
    });
    setShowSuggestions(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchText.trim()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        ...formData,
        custom_name: selectedIngredient ? undefined : searchText,
        expiry_date: formData.expiry_date || undefined,
      });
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
    setSearchText("");
    setSelectedIngredient(null);
    setSuggestions([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="p-4 border-b">
          <h2 className="text-lg font-bold">재료 추가</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* 재료 검색 (자동완성) */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              재료 이름
            </label>
            <input
              ref={searchInputRef}
              type="text"
              value={searchText}
              onChange={(e) => handleSearchTextChange(e.target.value)}
              onFocus={() => setShowSuggestions(true)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="재료를 검색하세요 (예: 양파)"
              required
            />
            {selectedIngredient && (
              <span className="absolute right-3 top-8 text-green-500 text-sm">
                ✓
              </span>
            )}

            {/* 자동완성 드롭다운 */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                ref={suggestionsRef}
                className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto"
              >
                {suggestions.map((ing) => (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => handleSelectIngredient(ing)}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 flex justify-between items-center"
                  >
                    <span>{ing.name}</span>
                    {ing.category && (
                      <span className="text-xs text-gray-400">{ing.category}</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* 새 재료 안내 */}
            {showSuggestions && searchText.length > 0 && suggestions.length === 0 && (
              <div className="absolute z-10 w-full mt-1 bg-gray-50 border rounded-lg px-3 py-2 text-sm text-gray-600">
                "{searchText}" - 새 재료로 추가됩니다
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="수량"
              value={formData.quantity || ""}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              placeholder="예: 3"
            />
            <Input
              label="단위"
              value={formData.unit || ""}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="예: 개"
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
            <label className="block text-sm font-medium text-gray-700 mb-1">메모</label>
            <textarea
              value={formData.memo || ""}
              onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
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
