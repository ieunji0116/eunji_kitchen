"use client";

import { useState, useEffect, useMemo } from "react";
import { mealPlansApi } from "@/lib/api";
import type { MonthCalendar, DayNutrition } from "@/types";

const NUTRIENT_COLORS: Record<string, string> = {
  calories: "bg-orange-500",
  protein: "bg-blue-500",
  carbohydrates: "bg-green-500",
  fat: "bg-purple-500",
};

// 권장 섭취량 (일일 기준)
const DAILY_TARGETS = {
  calories: 2000,
  protein: 50,
  carbohydrates: 300,
  fat: 65,
};

interface ProgressBarProps {
  label: string;
  percent: number;
  color: string;
}

function ProgressBar({ label, percent, color }: ProgressBarProps) {
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const isLow = percent < 70;

  return (
    <div className="flex-1 text-center">
      <div className="text-xs text-gray-500 mb-1">{label}</div>
      <div className="text-sm font-bold mb-1">
        <span className={isLow ? "text-red-500" : "text-gray-900"}>
          {Math.round(percent)}%
        </span>
      </div>
      <div className="h-2 bg-neutral-200 overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${color}`}
          style={{ width: `${clampedPercent}%` }}
        />
      </div>
    </div>
  );
}

export function NutritionCard() {
  const [calendar, setCalendar] = useState<MonthCalendar | null>(null);
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  useEffect(() => {
    loadData();
  }, [selectedMonth]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await mealPlansApi.getCalendar(selectedMonth.year, selectedMonth.month);
      setCalendar(data);
    } catch (err) {
      console.error("캘린더 데이터 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // 기간에 따른 영양 데이터 계산
  const nutritionData = useMemo(() => {
    if (!calendar) return null;

    const today = new Date();
    const currentDay = today.getDate();
    const isCurrentMonth = today.getFullYear() === selectedMonth.year &&
                           today.getMonth() + 1 === selectedMonth.month;

    let daysToInclude: typeof calendar.days = [];

    if (period === "week") {
      // 주간: 최근 7일
      if (isCurrentMonth) {
        const startDay = Math.max(1, currentDay - 6);
        daysToInclude = calendar.days.filter(day => day.date >= startDay && day.date <= currentDay);
      } else {
        // 이전 달이면 마지막 7일
        daysToInclude = calendar.days.slice(-7);
      }
    } else {
      // 월간: 전체
      if (isCurrentMonth) {
        daysToInclude = calendar.days.filter(day => day.date <= currentDay);
      } else {
        daysToInclude = calendar.days;
      }
    }

    // 식사가 있는 날만 필터링
    const daysWithMeals = daysToInclude.filter(day =>
      day.breakfast.length > 0 || day.lunch.length > 0 ||
      day.dinner.length > 0 || day.snack.length > 0
    );

    if (daysWithMeals.length === 0) {
      return { daysCount: 0, totals: null, averages: null, deficiencies: [] };
    }

    // 총합 계산
    const totals: DayNutrition = {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      sodium: 0,
    };

    daysWithMeals.forEach(day => {
      if (day.nutrition) {
        totals.calories += day.nutrition.calories || 0;
        totals.protein += day.nutrition.protein || 0;
        totals.carbohydrates += day.nutrition.carbohydrates || 0;
        totals.fat += day.nutrition.fat || 0;
        totals.sodium += day.nutrition.sodium || 0;
      }
    });

    // 일평균 계산
    const daysCount = daysWithMeals.length;
    const averages = {
      calories: totals.calories / daysCount,
      protein: totals.protein / daysCount,
      carbohydrates: totals.carbohydrates / daysCount,
      fat: totals.fat / daysCount,
    };

    // 권장량 대비 퍼센트
    const percents = {
      calories: (averages.calories / DAILY_TARGETS.calories) * 100,
      protein: (averages.protein / DAILY_TARGETS.protein) * 100,
      carbohydrates: (averages.carbohydrates / DAILY_TARGETS.carbohydrates) * 100,
      fat: (averages.fat / DAILY_TARGETS.fat) * 100,
    };

    // 부족한 영양소 찾기
    const deficiencies: { nutrient: string; percent: number }[] = [];
    if (percents.protein < 70) {
      deficiencies.push({ nutrient: "단백질", percent: percents.protein });
    }
    if (percents.carbohydrates < 70) {
      deficiencies.push({ nutrient: "탄수화물", percent: percents.carbohydrates });
    }
    if (percents.fat < 70) {
      deficiencies.push({ nutrient: "지방", percent: percents.fat });
    }

    return { daysCount, totals, averages, percents, deficiencies };
  }, [calendar, period, selectedMonth]);

  return (
    <div className="bg-white p-5 border border-neutral-200">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">🥗</span>
          <h3 className="font-semibold text-gray-900">영양 분석</h3>
        </div>
        <div className="flex gap-1 bg-neutral-100 p-0.5">
          <button
            onClick={() => setPeriod("week")}
            className={`px-2 py-1 text-xs transition ${
              period === "week"
                ? "bg-white text-neutral-900"
                : "text-neutral-500 hover:text-neutral-700"
            }`}
          >
            주간
          </button>
          <button
            onClick={() => setPeriod("month")}
            className={`px-2 py-1 text-xs transition ${
              period === "month"
                ? "bg-white text-neutral-900"
                : "text-neutral-500 hover:text-neutral-700"
            }`}
          >
            월간
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-24 flex items-center justify-center">
          <div className="animate-pulse text-gray-400">로딩 중...</div>
        </div>
      ) : !nutritionData || nutritionData.daysCount === 0 ? (
        <div className="text-center py-4 text-gray-400">
          <p className="text-2xl mb-1">📊</p>
          <p className="text-sm">등록된 식단이 없어요</p>
          <p className="text-xs mt-1">캘린더에 식단을 추가하면 영양 분석을 보여드려요</p>
        </div>
      ) : (
        <>
          {/* 영양소 프로그레스 바 */}
          <div className="flex gap-3 mb-4">
            <ProgressBar
              label="칼로리"
              percent={nutritionData.percents?.calories || 0}
              color={NUTRIENT_COLORS.calories}
            />
            <ProgressBar
              label="단백질"
              percent={nutritionData.percents?.protein || 0}
              color={NUTRIENT_COLORS.protein}
            />
            <ProgressBar
              label="탄수화물"
              percent={nutritionData.percents?.carbohydrates || 0}
              color={NUTRIENT_COLORS.carbohydrates}
            />
            <ProgressBar
              label="지방"
              percent={nutritionData.percents?.fat || 0}
              color={NUTRIENT_COLORS.fat}
            />
          </div>

          {/* 부족 영양소 메시지 */}
          {nutritionData.deficiencies.length > 0 && (
            <div className="bg-amber-50 p-3">
              <div className="flex items-start gap-2">
                <span className="text-lg">💡</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-amber-800">
                    {nutritionData.deficiencies[0].nutrient}이 부족해요!
                  </p>
                  <p className="text-xs text-amber-600 mt-1">
                    {nutritionData.deficiencies[0].nutrient} 섭취량이 권장량의{" "}
                    {Math.round(nutritionData.deficiencies[0].percent)}%예요
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 충분한 경우 */}
          {nutritionData.deficiencies.length === 0 && (
            <div className="bg-green-50 p-3">
              <div className="flex items-start gap-2">
                <span className="text-lg">✨</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-green-800">
                    영양 균형이 좋아요!
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    {period === "week" ? "이번 주" : "이번 달"} 식단이 균형 잡혀있어요
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
