"use client";

import { useState } from "react";
import { DayMeals, MealPlanItem, MEAL_TYPE_LABELS, MealType } from "@/types";
import { Button } from "@/components/ui";
import { MealCell } from "./MealCell";

interface CalendarProps {
  year: number;
  month: number;
  days: DayMeals[];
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
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* 헤더 */}
      <div className="bg-primary-500 text-white p-4 flex items-center justify-between">
        <Button variant="ghost" onClick={onPrevMonth} className="text-white hover:bg-primary-600">
          ← 이전
        </Button>
        <h2 className="text-xl font-bold">
          {year}년 {month}월
        </h2>
        <Button variant="ghost" onClick={onNextMonth} className="text-white hover:bg-primary-600">
          다음 →
        </Button>
      </div>

      {/* 요일 헤더 */}
      <div className="grid grid-cols-7 border-b">
        {WEEKDAYS.map((day, i) => (
          <div
            key={day}
            className={`p-2 text-center font-medium text-sm ${
              i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-gray-600"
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
            return <div key={`empty-${index}`} className="min-h-32 bg-gray-50 border-r border-b" />;
          }

          const dateStr = formatDate(day);
          const dayData = dayMap.get(dateStr);
          const isToday =
            new Date().toISOString().split("T")[0] === dateStr;
          const dayOfWeek = (firstDayOfMonth + day - 1) % 7;

          return (
            <div
              key={day}
              className={`min-h-32 border-r border-b p-1 ${
                isToday ? "bg-primary-50" : ""
              }`}
            >
              <div
                className={`text-sm font-medium mb-1 ${
                  dayOfWeek === 0 ? "text-red-500" : dayOfWeek === 6 ? "text-blue-500" : "text-gray-700"
                } ${isToday ? "bg-primary-500 text-white rounded-full w-6 h-6 flex items-center justify-center" : ""}`}
              >
                {day}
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
