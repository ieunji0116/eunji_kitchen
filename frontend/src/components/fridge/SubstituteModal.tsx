"use client";

import { useState, useEffect } from "react";
import { Button, Loading } from "@/components/ui";
import { fridgeApi } from "@/lib/api";
import { SubstituteIngredient, MissingIngredient } from "@/types";

interface SubstituteModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredient: MissingIngredient;
}

export function SubstituteModal({ isOpen, onClose, ingredient }: SubstituteModalProps) {
  const [substitutes, setSubstitutes] = useState<SubstituteIngredient[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isOpen && ingredient.id) {
      loadSubstitutes();
    }
  }, [isOpen, ingredient.id]);

  const loadSubstitutes = async () => {
    setIsLoading(true);
    try {
      const data = await fridgeApi.getSubstitutes(ingredient.id);
      setSubstitutes(data);
    } catch (err) {
      console.error("대체 재료 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-bold">
            {ingredient.name} 대체 재료
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl"
          >
            &times;
          </button>
        </div>

        <div className="p-4">
          {isLoading ? (
            <Loading text="대체 재료를 찾는 중..." />
          ) : substitutes.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-4xl mb-2">🔍</p>
              <p className="text-gray-500">등록된 대체 재료가 없어요</p>
              <p className="text-sm text-gray-400 mt-1">
                관리자가 대체 재료를 등록하면 여기에 표시됩니다
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {substitutes.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-800">
                        {sub.substitute?.name || sub.substitute_name}
                      </p>
                      {sub.ratio && (
                        <p className="text-sm text-blue-600">
                          비율: {sub.ratio}
                        </p>
                      )}
                    </div>
                    <span className="text-2xl">🔄</span>
                  </div>
                  {sub.note && (
                    <p className="text-sm text-gray-500 mt-2 pt-2 border-t">
                      💡 {sub.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t">
          <Button variant="secondary" onClick={onClose} className="w-full">
            닫기
          </Button>
        </div>
      </div>
    </div>
  );
}
