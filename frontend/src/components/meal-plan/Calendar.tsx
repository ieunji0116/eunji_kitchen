"use client";

import { DayMeals, MealPlanItem, MealType, NutritionRating } from "@/types";
import { MealCell } from "./MealCell";

const RATING_CONFIG: Record<NutritionRating, { bg: string; text: string; icon: string }> = {
  good: { bg: "bg-neutral-900", text: "text-white", icon: "+" },
  okay: { bg: "bg-neutral-400", text: "text-white", icon: "~" },
  bad: { bg: "bg-neutral-200", text: "text-neutral-600", icon: "-" },
};

interface CalendarProps {
  year: number;
  month: number;
  days: DayMeals[];
  monthlyExpense?: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onAddMeal: (date: string, mealType: MealType) => void;
  onMealClick: (meal: MealPlanItem) => void;
  onRemoveMeal: (mealId: number) => void;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function Calendar({
  year,
  month,
  days,
  monthlyExpense = 0,
  onPrevMonth,
  onNextMonth,
  onAddMeal,
  onMealClick,
  onRemoveMeal,
}: CalendarProps) {
  // 달력 그리드를 위한 첫째 날 요일 계산
  const firstDayOfMonth = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  // 날짜별 데이터 맵
  const dayMap = new Map<string, DayMeals>();
  days.forEach((day) => {
    dayMap.set(day.date, day);
  });

  // 캘린더 그리드 생성
  const calendarDays: (number | null)[] = [];

  // 이전 달 빈칸
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }

  // 현재 달 날짜
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  const formatDate = (day: number) => {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  return (
    <div className="bg-white border border-neutral-200 overflow-hidden">
      {/* 헤더 */}
      <div className="bg-neutral-900 text-white p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={onPrevMonth}
            className="px-4 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-xl font-bold tracking-tight">
            {year}년 {month}월
          </h2>
          <button
            onClick={onNextMonth}
            className="px-4 py-2 text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* 요일 헤더 */}
      <div className="grid grid-cols-7 border-b border-neutral-200 bg-neutral-50">
        {WEEKDAYS.map((day, i) => (
          <div
            key={day}
            className={`p-3 text-center text-xs font-semibold uppercase tracking-wider ${
              i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-neutral-500"
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      {/* 캘린더 그리드 */}
      <div className="grid grid-cols-7">
        {calendarDays.map((day, index) => {
          if (day === null) {
            return <div key={`empty-${index}`} className="min-h-36 bg-neutral-50 border-r border-b border-neutral-100" />;
          }

          const dateStr = formatDate(day);
          const dayData = dayMap.get(dateStr);
          const isToday =
            new Date().toISOString().split("T")[0] === dateStr;
          const dayOfWeek = (firstDayOfMonth + day - 1) % 7;

          const nutrition = dayData?.nutrition;
          const rating = dayData?.rating;
          const cost = dayData?.cost;
          const hasNutrition = nutrition && nutrition.calories > 0;
          const hasCost = cost && cost > 0;

          return (
            <div
              key={day}
              className={`min-h-36 border-r border-b border-neutral-200 p-2 transition-colors ${
                isToday ? "bg-neutral-100" : "hover:bg-neutral-50"
              }`}
            >
              {/* 날짜 + 칼로리 + 평가 */}
              <div className="flex items-center gap-1.5 mb-1.5">
                <div
                  className={`text-sm font-bold ${
                    dayOfWeek === 0 ? "text-red-500" : dayOfWeek === 6 ? "text-blue-500" : "text-neutral-700"
                  } ${isToday ? "bg-neutral-900 text-white w-6 h-6 flex items-center justify-center" : ""}`}
                >
                  {day}
                </div>
                {hasNutrition && (
                  <>
                    <span className="text-xs text-neutral-500 font-medium">
                      {nutrition.calories}kcal
                    </span>
                    {rating && (
                      <span
                        className={`text-[10px] px-1 py-0.5 font-bold ${RATING_CONFIG[rating].bg} ${RATING_CONFIG[rating].text}`}
                        title={rating === "good" ? "균형 잡힌 식단" : rating === "okay" ? "보통" : "개선 필요"}
                      >
                        {RATING_CONFIG[rating].icon}
                      </span>
                    )}
                  </>
                )}
                {hasCost && (
                  <span className="text-xs text-neutral-500 font-medium">
                    {cost.toLocaleString()}원
                  </span>
                )}
              </div>

              <div className="space-y-0.5">
                {(["breakfast", "lunch", "dinner", "snack"] as MealType[]).map((mealType) => {
                  const meals = dayData?.[mealType] || [];
                  return (
                    <MealCell
                      key={mealType}
                      mealType={mealType}
                      meals={meals}
                      onAdd={() => onAddMeal(dateStr, mealType)}
                      onMealClick={onMealClick}
                      onRemove={onRemoveMeal}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
