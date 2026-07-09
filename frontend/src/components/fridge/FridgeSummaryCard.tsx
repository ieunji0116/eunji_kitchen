"use client";

import { FridgeSummary } from "@/types";

interface FridgeSummaryCardProps {
  summary: FridgeSummary;
}

export function FridgeSummaryCard({ summary }: FridgeSummaryCardProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <p className="text-gray-500 text-sm">전체 재료</p>
        <p className="text-2xl font-bold text-gray-900">{summary.total_items}</p>
      </div>

      <div className="bg-yellow-50 rounded-xl p-4 shadow-sm">
        <p className="text-yellow-600 text-sm">유통기한 임박</p>
        <p className="text-2xl font-bold text-yellow-700">{summary.expiring_soon}</p>
      </div>

      <div className="bg-red-50 rounded-xl p-4 shadow-sm">
        <p className="text-red-600 text-sm">유통기한 지남</p>
        <p className="text-2xl font-bold text-red-700">{summary.expired}</p>
      </div>

      <div className="bg-orange-50 rounded-xl p-4 shadow-sm">
        <p className="text-orange-600 text-sm">부족한 재료</p>
        <p className="text-2xl font-bold text-orange-700">{summary.running_low}</p>
      </div>
    </div>
  );
}
