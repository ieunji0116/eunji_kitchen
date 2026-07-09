"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Loading, Empty } from "@/components/ui";
import { fridgeApi } from "@/lib/api";
import { FridgeItem, FridgeSummary, RecipeRecommendationTiers } from "@/types";
import { FridgeItemCard } from "@/components/fridge/FridgeItemCard";
import { AddFridgeItemModal } from "@/components/fridge/AddFridgeItemModal";
import { FridgeSummaryCard } from "@/components/fridge/FridgeSummaryCard";

const STORAGE_TABS = ["전체", "냉장", "냉동", "실온"];

export default function FridgePage() {
  const router = useRouter();
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [summary, setSummary] = useState<FridgeSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState("전체");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [recommendTiers, setRecommendTiers] = useState<RecipeRecommendationTiers | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [itemsData, summaryData, tiersData] = await Promise.all([
        selectedTab === "전체"
          ? fridgeApi.getAll()
          : fridgeApi.getAll(selectedTab),
        fridgeApi.getSummary(),
        fridgeApi.recommendRecipesByTiers(),
      ]);
      setItems(itemsData);
      setSummary(summaryData);
      setRecommendTiers(tiersData);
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

  const totalRecommendCount =
    (recommendTiers?.summary.perfect_count || 0) +
    (recommendTiers?.summary.almost_count || 0) +
    (recommendTiers?.summary.partial_count || 0);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">냉장고 관리</h1>
        <div className="flex gap-2">
          <Link href="/fridge/recommend">
            <Button variant="outline">
              🍳 냉장고 털기
              {totalRecommendCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-primary-100 text-primary-700 rounded text-xs">
                  {totalRecommendCount}
                </span>
              )}
            </Button>
          </Link>
          <Button onClick={() => setIsAddModalOpen(true)}>
            + 재료 추가
          </Button>
        </div>
      </div>

      {/* 추천 미리보기 */}
      {recommendTiers && recommendTiers.summary.perfect_count > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-green-800">
                바로 만들 수 있는 요리가 {recommendTiers.summary.perfect_count}개 있어요!
              </h3>
              <p className="text-sm text-green-600 mt-1">
                {recommendTiers.perfect.slice(0, 3).map((r) => r.recipe_title).join(", ")}
                {recommendTiers.perfect.length > 3 && " ..."}
              </p>
            </div>
            <Link href="/fridge/recommend">
              <Button size="sm" variant="outline" className="border-green-500 text-green-700">
                보러가기
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* 요약 카드 */}
      {summary && <FridgeSummaryCard summary={summary} />}

      {/* 탭 */}
      <div className="flex gap-2 mb-6 border-b">
        {STORAGE_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setSelectedTab(tab)}
            className={`px-4 py-2 font-medium transition ${
              selectedTab === tab
                ? "text-primary-600 border-b-2 border-primary-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab}
            {tab !== "전체" && summary?.by_location[tab] !== undefined && (
              <span className="ml-1 text-sm">({summary.by_location[tab] || 0})</span>
            )}
          </button>
        ))}
      </div>

      {/* 재료 목록 */}
      {isLoading ? (
        <Loading text="재료를 불러오는 중..." />
      ) : items.length === 0 ? (
        <Empty
          icon="🧊"
          title="냉장고가 비어있어요"
          description="재료를 추가해보세요!"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <FridgeItemCard
              key={item.id}
              item={item}
              onRemove={() => handleRemoveItem(item.id)}
            />
          ))}
        </div>
      )}

      {/* 재료 추가 모달 */}
      <AddFridgeItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={async (data) => {
          await fridgeApi.add(data);
          loadData();
        }}
      />
    </div>
  );
}
