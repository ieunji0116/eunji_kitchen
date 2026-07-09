"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Calendar, AddMealModal } from "@/components/meal-plan";
import { Button, Loading } from "@/components/ui";
import { mealPlansApi, shoppingApi } from "@/lib/api";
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

  const loadCalendar = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await mealPlansApi.getCalendar(year, month);
      setCalendar(data);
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

  const handleAddMealSubmit = async (data: { recipe_id?: number; custom_meal_name?: string }) => {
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

  const handleGenerateShoppingList = async () => {
    if (!calendar?.meal_plan_id) {
      alert("먼저 식단표에 메뉴를 추가해주세요");
      return;
    }
    try {
      const list = await shoppingApi.generateFromMealPlan(calendar.meal_plan_id);
      router.push(`/shopping/${list.id}`);
    } catch (err) {
      alert("장보기 목록 생성 중 오류가 발생했습니다");
    }
  };

  if (isLoading) {
    return <Loading text="식단표를 불러오는 중..." />;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">식단표</h1>
        <Button onClick={handleGenerateShoppingList} variant="outline">
          🛒 장보기 목록 생성
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">{error}</div>
      )}

      <Calendar
        year={year}
        month={month}
        days={calendar?.days || []}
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
