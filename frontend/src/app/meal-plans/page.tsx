"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Calendar, AddMealModal } from "@/components/meal-plan";
import { Loading } from "@/components/ui";
import { mealPlansApi } from "@/lib/api";
import { MonthCalendar, MealType, MealPlanItem } from "@/types";

export default function MealPlansPage() {
  const router = useRouter();
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [calendar, setCalendar] = useState<MonthCalendar | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 모달 상태
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedMealType, setSelectedMealType] = useState<MealType>("lunch");

  // 식단표의 총 식비 계산 (각 날짜의 cost 합계)
  const monthlyExpense = useMemo(() => {
    if (!calendar?.days) return 0;
    return calendar.days.reduce((sum, day) => sum + (day.cost || 0), 0);
  }, [calendar?.days]);

  const loadCalendar = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const calendarData = await mealPlansApi.getCalendar(year, month);
      setCalendar(calendarData);
    } catch (err) {
      setError("식단표를 불러오는 중 오류가 발생했습니다");
    } finally {
      setIsLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setYear(year - 1);
      setMonth(12);
    } else {
      setMonth(month - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setYear(year + 1);
      setMonth(1);
    } else {
      setMonth(month + 1);
    }
  };

  const handleAddMeal = (date: string, mealType: MealType) => {
    setSelectedDate(date);
    setSelectedMealType(mealType);
    setIsAddModalOpen(true);
  };

  const handleMealClick = (meal: MealPlanItem) => {
    if (meal.recipe_id) {
      router.push(`/recipes/${meal.recipe_id}`);
    }
  };

  const handleRemoveMeal = async (mealId: number) => {
    if (!confirm("이 식사를 삭제하시겠습니까?")) return;
    try {
      await mealPlansApi.removeMeal(mealId);
      loadCalendar();
    } catch (err) {
      alert("삭제 중 오류가 발생했습니다");
    }
  };

  const handleAddMealSubmit = async (data: { recipe_id?: number; custom_meal_name?: string; custom_meal_cost?: number }) => {
    if (!calendar?.meal_plan_id) {
      // 식단표가 없으면 생성
      try {
        const newPlan = await mealPlansApi.create({
          name: `${year}년 ${month}월 식단표`,
          year,
          month,
        });
        await mealPlansApi.addMeal(newPlan.id, {
          meal_date: selectedDate,
          meal_type: selectedMealType,
          ...data,
        });
      } catch (err) {
        alert("식사 추가 중 오류가 발생했습니다");
        return;
      }
    } else {
      try {
        await mealPlansApi.addMeal(calendar.meal_plan_id, {
          meal_date: selectedDate,
          meal_type: selectedMealType,
          ...data,
        });
      } catch (err) {
        alert("식사 추가 중 오류가 발생했습니다");
        return;
      }
    }
    loadCalendar();
  };

  if (isLoading) {
    return <Loading text="식단표를 불러오는 중..." />;
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">식단표</h1>
          <p className="text-sm text-neutral-500 mt-1">월별 식사 계획을 관리하세요</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-neutral-500 uppercase tracking-wider">이달의 총 식비</p>
            <p className="text-xl font-bold text-neutral-900">{monthlyExpense.toLocaleString()}원</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4">{error}</div>
      )}

      <Calendar
        year={year}
        month={month}
        days={calendar?.days || []}
        monthlyExpense={monthlyExpense}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onAddMeal={handleAddMeal}
        onMealClick={handleMealClick}
        onRemoveMeal={handleRemoveMeal}
      />

      <AddMealModal
        isOpen={isAddModalOpen}
        date={selectedDate}
        mealType={selectedMealType}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddMealSubmit}
      />
    </div>
  );
}
