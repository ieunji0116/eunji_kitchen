"use client";

import { AdjustedIngredient } from "@/types";

interface IngredientsPanelProps {
  ingredients: AdjustedIngredient[];
  multiplier: number;
  onClose: () => void;
}

export function IngredientsPanel({ ingredients, multiplier, onClose }: IngredientsPanelProps) {
  return (
    <div className="w-80 bg-gray-800 rounded-xl p-4 h-fit sticky top-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-white">🥕 재료</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          ✕
        </button>
      </div>

      {multiplier !== 1 && (
        <div className="bg-primary-900/50 rounded-lg p-2 mb-4 text-sm text-primary-300">
          📌 {multiplier}배 분량으로 조정됨
        </div>
      )}

      <ul className="space-y-2">
        {ingredients.map((ing, idx) => (
          <li
            key={idx}
            className={`flex justify-between py-2 border-b border-gray-700 ${
              ing.is_optional ? "text-gray-400" : "text-white"
            }`}
          >
            <span>
              {ing.name}
              {ing.is_optional && " (선택)"}
            </span>
            <span className="text-gray-400">
              {ing.adjusted_amount || ing.original_amount}
              {ing.unit && ` ${ing.unit}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
