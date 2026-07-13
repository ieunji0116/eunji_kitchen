"use client";

import { useState, useEffect } from "react";
import { mealPlansApi } from "@/lib/api";
import type { MonthCalendar } from "@/types";

export function ExpenseCard() {
  const [calendar, setCalendar] = useState<MonthCalendar | null>(null);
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

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("ko-KR").format(Math.round(price));
  };

  // 캘린더의 총 비용 계산
  const calculateTotalCost = () => {
    if (!calendar) return { total: 0, mealCount: 0 };

    let total = 0;
    let mealCount = 0;

    calendar.days.forEach((day) => {
      if (day.cost) {
        total += day.cost;
      }
      // 식사 개수 카운트
      mealCount += day.breakfast.length + day.lunch.length + day.dinner.length + day.snack.length;
    });

    return { total, mealCount };
  };

  const { total, mealCount } = calculateTotalCost();

  return (
    <div className="bg-white p-5 border border-neutral-200">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">💰</span>
          <h3 className="font-semibold text-gray-900">이번 달 식단 비용</h3>
        </div>
        <div className="text-xs text-gray-500">
          {selectedMonth.year}년 {selectedMonth.month}월
        </div>
      </div>

      {isLoading ? (
        <div className="h-24 flex items-center justify-center">
          <div className="animate-pulse text-gray-400">로딩 중...</div>
        </div>
      ) : mealCount === 0 ? (
        <div className="text-center py-4 text-gray-400">
          <p className="text-2xl mb-1">📅</p>
          <p className="text-sm">등록된 식단이 없어요</p>
          <p className="text-xs mt-1">캘린더에 식단을 추가하면 비용이 계산돼요</p>
        </div>
      ) : (
        <>
          {/* 총 비용 */}
          <div className="text-center mb-4">
            <p className="text-3xl font-bold text-gray-900">
              {formatPrice(total)}원
            </p>
            <p className="text-sm text-gray-500 mt-1">
              총 {mealCount}끼 식사
            </p>
          </div>

          {/* 평균 비용 */}
          {mealCount > 0 && (
            <div className="bg-neutral-50 p-3 text-center">
              <p className="text-xs text-gray-500 mb-1">1끼당 평균</p>
              <p className="text-lg font-semibold text-gray-700">
                {formatPrice(total / mealCount)}원
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
