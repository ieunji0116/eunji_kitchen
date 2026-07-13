"use client";

import { useState, useEffect, useCallback } from "react";
import { Loading, Empty, Button } from "@/components/ui";
import { fridgeApi, cartApi } from "@/lib/api";
import { FridgeItem, FridgeSummary } from "@/types";
import { AddFridgeItemModal } from "@/components/fridge/AddFridgeItemModal";
import { FridgeSummaryCard } from "@/components/fridge/FridgeSummaryCard";

// 유통기한까지 남은 일수 계산
function getDaysUntilExpiry(expiryDate: string | null | undefined): number | null {
  if (!expiryDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  const diff = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diff;
}

const STORAGE_TABS = ["전체", "냉장", "냉동", "실온"];

export default function FridgePage() {
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [summary, setSummary] = useState<FridgeSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState("전체");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [itemsData, summaryData] = await Promise.all([
        selectedTab === "전체"
          ? fridgeApi.getAll()
          : fridgeApi.getAll(selectedTab),
        fridgeApi.getSummary(),
      ]);
      setItems(itemsData);
      setSummary(summaryData);
    } catch (err) {
      console.error("데이터 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedTab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRemoveItem = async (id: number) => {
    if (!confirm("이 재료를 삭제하시겠습니까?")) return;
    try {
      await fridgeApi.remove(id);
      loadData();
    } catch (err) {
      alert("삭제 중 오류가 발생했습니다");
    }
  };

  const handleUseAll = async (id: number) => {
    try {
      await fridgeApi.remove(id);
      loadData();
    } catch (err) {
      alert("처리 중 오류가 발생했습니다");
    }
  };

  const handleUsePartial = async (id: number, newQuantity: string) => {
    try {
      await fridgeApi.update(id, { quantity: newQuantity });
      loadData();
    } catch (err) {
      alert("처리 중 오류가 발생했습니다");
    }
  };

  const handleMarkLow = async (id: number, isLow: boolean) => {
    try {
      await fridgeApi.update(id, { is_running_low: isLow });
      loadData();
    } catch (err) {
      alert("처리 중 오류가 발생했습니다");
    }
  };

  const handleAddToCart = async (ingredientId: number, ingredientName: string) => {
    try {
      await cartApi.addToCart({ ingredient_id: ingredientId });
      alert(`${ingredientName}을(를) 장바구니에 추가했습니다!`);
    } catch (err) {
      alert("장바구니 추가 중 오류가 발생했습니다");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">저장고</h1>
          <p className="text-sm text-neutral-500 mt-1">
            총 {items.length}개의 재료 보유
          </p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          + 재료 추가
        </Button>
      </div>

      {/* 요약 카드 */}
      {summary && <FridgeSummaryCard summary={summary} />}

      {/* 탭 */}
      <div className="flex border border-neutral-200 w-fit">
        {STORAGE_TABS.map((tab, index) => (
          <button
            key={tab}
            onClick={() => setSelectedTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-all ${
              index < STORAGE_TABS.length - 1 ? "border-r border-neutral-200" : ""
            } ${
              selectedTab === tab
                ? "bg-neutral-900 text-white"
                : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50"
            }`}
          >
            {tab}
            {tab !== "전체" && summary?.by_location[tab] !== undefined && (
              <span className="ml-1.5 text-xs opacity-60">
                {summary.by_location[tab] || 0}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 재료 목록 - 테이블 형식 */}
      {isLoading ? (
        <Loading text="재료를 불러오는 중..." />
      ) : items.length === 0 ? (
        <Empty
          icon="F"
          title="저장고가 비어있어요"
          description="재료를 추가해서 저장고를 채워보세요!"
          action={{ label: "재료 추가하기", onClick: () => setIsAddModalOpen(true) }}
        />
      ) : (
        <div className="bg-white border border-neutral-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">재료명</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">보관</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 uppercase tracking-wider">수량</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 uppercase tracking-wider">유통기한</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 uppercase tracking-wider">상태</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-500 uppercase tracking-wider">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {items.map((item) => {
                const daysUntilExpiry = getDaysUntilExpiry(item.expiry_date);
                const isExpired = daysUntilExpiry !== null && daysUntilExpiry < 0;
                const isExpiringSoon = daysUntilExpiry !== null && daysUntilExpiry >= 0 && daysUntilExpiry <= 3;

                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-neutral-50 transition-colors ${
                      isExpired
                        ? "bg-red-50/50"
                        : isExpiringSoon
                        ? "bg-yellow-50/50"
                        : ""
                    }`}
                  >
                    {/* 재료명 */}
                    <td className="px-4 py-3">
                      <div className="font-medium text-neutral-900">{item.name}</div>
                      {item.memo && (
                        <div className="text-xs text-neutral-400 mt-0.5">{item.memo}</div>
                      )}
                    </td>

                    {/* 보관 위치 */}
                    <td className="px-4 py-3">
                      <span className="text-sm text-neutral-600">
                        {item.storage_location || "-"}
                      </span>
                    </td>

                    {/* 수량 */}
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-neutral-900">{item.quantity || "-"}</span>
                      <span className="text-sm text-neutral-500 ml-1">{item.unit || ""}</span>
                    </td>

                    {/* 유통기한 */}
                    <td className="px-4 py-3 text-center">
                      {item.expiry_date ? (
                        <span
                          className={`inline-block px-2 py-1 text-xs font-medium ${
                            isExpired
                              ? "bg-neutral-900 text-white"
                              : isExpiringSoon
                              ? "bg-neutral-200 text-neutral-700"
                              : "text-neutral-600"
                          }`}
                        >
                          {isExpired
                            ? `${Math.abs(daysUntilExpiry!)}일 지남`
                            : daysUntilExpiry === 0
                            ? "오늘까지"
                            : `${daysUntilExpiry}일 남음`}
                        </span>
                      ) : (
                        <span className="text-neutral-300">-</span>
                      )}
                    </td>

                    {/* 상태 */}
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-medium ${
                          item.is_running_low
                            ? "bg-neutral-900 text-white"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {item.is_running_low ? "부족" : "충분"}
                      </span>
                    </td>

                    {/* 작업 */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleUseAll(item.id)}
                          className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition"
                          title="다 사용"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </button>
                        <button
                          onClick={() => {
                            const newQty = prompt("남은 수량을 입력하세요:", item.quantity || "");
                            if (newQty !== null) handleUsePartial(item.id, newQty);
                          }}
                          className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition"
                          title="수량 수정"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleMarkLow(item.id, !item.is_running_low)}
                          className={`p-1.5 transition ${
                            item.is_running_low
                              ? "text-neutral-900 hover:bg-neutral-100"
                              : "text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100"
                          }`}
                          title={item.is_running_low ? "충분으로 변경" : "부족으로 표시"}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                        </button>
                        {item.ingredient_id && (
                          <button
                            onClick={() => handleAddToCart(item.ingredient_id!, item.name)}
                            className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition"
                            title="장바구니 추가"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 transition"
                          title="삭제"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 재료 추가 모달 */}
      <AddFridgeItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={async (data) => {
          console.log("Fridge add request data:", JSON.stringify(data, null, 2));
          await fridgeApi.add(data);
          loadData();
        }}
      />
    </div>
  );
}
