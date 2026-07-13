"use client";

import { useState } from "react";
import { FridgeItem } from "@/types";
import { Card, CardContent } from "@/components/ui";

interface FridgeItemCardProps {
  item: FridgeItem;
  onRemove: () => void;
  onUsePartial?: (id: number, newQuantity: string) => void;
  onUseAll?: (id: number) => void;
  onMarkLow?: (id: number, isLow: boolean) => void;
  onAddToCart?: (ingredientId: number, ingredientName: string) => void;
}

export function FridgeItemCard({
  item,
  onRemove,
  onUsePartial,
  onUseAll,
  onMarkLow,
  onAddToCart,
}: FridgeItemCardProps) {
  const [showUseModal, setShowUseModal] = useState(false);
  const [useAmount, setUseAmount] = useState("");

  // 유통기한 계산
  const getDaysUntilExpiry = () => {
    if (!item.expiry_date) return null;
    const today = new Date();
    const expiry = new Date(item.expiry_date);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const daysUntilExpiry = getDaysUntilExpiry();
  const isExpired = daysUntilExpiry !== null && daysUntilExpiry < 0;
  const isExpiringSoon = daysUntilExpiry !== null && daysUntilExpiry >= 0 && daysUntilExpiry <= 3;

  const getExpiryColor = () => {
    if (isExpired) return "bg-red-100 text-red-800";
    if (isExpiringSoon) return "bg-amber-100 text-amber-800";
    return "bg-emerald-100 text-emerald-800";
  };

  const getStorageIcon = () => {
    switch (item.storage_location) {
      case "냉장":
        return "🧊";
      case "냉동":
        return "❄️";
      case "실온":
        return "🏠";
      default:
        return "📦";
    }
  };

  const handleUseAll = () => {
    if (onUseAll) {
      onUseAll(item.id);
    } else {
      onRemove();
    }
  };

  const handleUsePartial = () => {
    if (!useAmount || !item.quantity) return;

    const currentQty = parseFloat(item.quantity);
    const usedQty = parseFloat(useAmount);

    if (isNaN(currentQty) || isNaN(usedQty)) return;

    const remaining = currentQty - usedQty;

    if (remaining <= 0) {
      handleUseAll();
    } else if (onUsePartial) {
      onUsePartial(item.id, remaining.toString());
    }

    setShowUseModal(false);
    setUseAmount("");
  };

  const handleToggleLow = () => {
    if (onMarkLow) {
      onMarkLow(item.id, !item.is_running_low);
    }
  };

  const handleAddToCart = () => {
    if (onAddToCart && item.ingredient_id) {
      onAddToCart(item.ingredient_id, item.name);
    }
  };

  return (
    <Card className="relative group">
      <CardContent className="p-4">
        {/* 삭제 버튼 */}
        <button
          onClick={onRemove}
          className="absolute top-2 right-2 text-neutral-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          ✕
        </button>

        {/* 보관 위치 */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">{getStorageIcon()}</span>
          <span className="text-sm text-neutral-500">{item.storage_location || "기타"}</span>
        </div>

        {/* 재료명 */}
        <h3 className="font-semibold text-lg text-neutral-800 mb-2">{item.name}</h3>

        {/* 수량 */}
        {(item.quantity || item.unit) && (
          <p className="text-neutral-600 mb-2">
            {item.quantity}
            {item.unit && ` ${item.unit}`}
          </p>
        )}

        {/* 유통기한 */}
        {item.expiry_date && (
          <div className={`inline-block px-2 py-0.5 text-sm font-medium ${getExpiryColor()}`}>
            {isExpired
              ? `유통기한 ${Math.abs(daysUntilExpiry!)}일 지남`
              : daysUntilExpiry === 0
              ? "오늘까지"
              : `D-${daysUntilExpiry}`}
          </div>
        )}

        {/* 부족 표시 & 장보기 추가 */}
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={handleToggleLow}
            className={`text-sm px-2 py-1 transition ${
              item.is_running_low
                ? "bg-amber-100 text-amber-700"
                : "bg-neutral-100 text-neutral-500 hover:bg-neutral-200"
            }`}
          >
            {item.is_running_low ? "⚠️ 부족" : "📦 부족 표시"}
          </button>

          {item.is_running_low && item.ingredient_id && onAddToCart && (
            <button
              onClick={handleAddToCart}
              className="text-sm px-2 py-1 bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition"
            >
              🛒 장보기 추가
            </button>
          )}
        </div>

        {/* 메모 */}
        {item.memo && (
          <p className="mt-2 text-sm text-neutral-500 truncate">{item.memo}</p>
        )}

        {/* 빠른 소비 버튼 */}
        <div className="flex gap-2 mt-3 pt-3 border-t border-neutral-200">
          <button
            onClick={handleUseAll}
            className="flex-1 px-3 py-1.5 bg-red-50 text-red-700 text-sm hover:bg-red-100 transition"
          >
            다 씀
          </button>
          <button
            onClick={() => setShowUseModal(true)}
            className="flex-1 px-3 py-1.5 bg-neutral-100 text-neutral-700 text-sm hover:bg-neutral-200 transition"
          >
            일부 사용
          </button>
        </div>

        {/* 일부 사용 모달 */}
        {showUseModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowUseModal(false)}>
            <div className="bg-white p-4 w-72 mx-4 border border-neutral-200 shadow-soft-lg" onClick={(e) => e.stopPropagation()}>
              <h4 className="font-semibold text-neutral-800 mb-3">
                {item.name} 사용량 입력
              </h4>
              <p className="text-sm text-neutral-500 mb-3">
                현재: {item.quantity} {item.unit}
              </p>
              <div className="flex gap-2 mb-4">
                <input
                  type="number"
                  value={useAmount}
                  onChange={(e) => setUseAmount(e.target.value)}
                  placeholder="사용량"
                  className="flex-1 px-3 py-2 border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-neutral-900"
                  autoFocus
                />
                <span className="flex items-center text-neutral-500">{item.unit}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowUseModal(false)}
                  className="flex-1 px-3 py-2 border border-neutral-300 text-neutral-600 hover:bg-neutral-50"
                >
                  취소
                </button>
                <button
                  onClick={handleUsePartial}
                  disabled={!useAmount}
                  className="flex-1 px-3 py-2 bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  확인
                </button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
