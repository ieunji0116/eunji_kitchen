"use client";

import { useState } from "react";
import { MealPlanItem, MealType, MEAL_TYPE_LABELS } from "@/types";

interface MealCellProps {
  mealType: MealType;
  meals: MealPlanItem[];
  onAdd: () => void;
  onMealClick: (meal: MealPlanItem) => void;
  onRemove: (mealId: number) => void;
}

const MEAL_COLORS: Record<MealType, string> = {
  breakfast: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200",
  lunch: "bg-green-100 text-green-800 hover:bg-green-200",
  dinner: "bg-blue-100 text-blue-800 hover:bg-blue-200",
  snack: "bg-purple-100 text-purple-800 hover:bg-purple-200",
};

const MEAL_ICONS: Record<MealType, string> = {
  breakfast: "🌅",
  lunch: "☀️",
  dinner: "🌙",
  snack: "🍪",
};

export function MealCell({ mealType, meals, onAdd, onMealClick, onRemove }: MealCellProps) {
  const [hoveredMealId, setHoveredMealId] = useState<number | null>(null);

  if (meals.length === 0) {
    return (
      <button
        onClick={onAdd}
        className="w-full text-left text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded px-1 py-0.5 transition"
      >
        <span className="opacity-50">{MEAL_ICONS[mealType]}</span>
        <span className="ml-1">+</span>
      </button>
    );
  }

  return (
    <div className="space-y-0.5">
      {meals.map((meal) => (
        <div
          key={meal.id}
          className={`relative text-xs rounded px-1 py-0.5 cursor-pointer truncate ${MEAL_COLORS[mealType]} transition`}
          onClick={() => onMealClick(meal)}
          onMouseEnter={() => setHoveredMealId(meal.id)}
          onMouseLeave={() => setHoveredMealId(null)}
        >
          <span>{MEAL_ICONS[mealType]} </span>
          <span className="truncate">
            {meal.recipe?.title || meal.custom_meal_name || "메뉴"}
          </span>

          {hoveredMealId === meal.id && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemove(meal.id);
              }}
              className="absolute right-0.5 top-0.5 text-red-500 hover:text-red-700 bg-white rounded-full w-4 h-4 flex items-center justify-center text-xs shadow"
            >
              ×
            </button>
          )}
        </div>
      ))}

      <button
        onClick={onAdd}
        className="w-full text-left text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded px-1 transition"
      >
        +
      </button>
    </div>
  );
}
