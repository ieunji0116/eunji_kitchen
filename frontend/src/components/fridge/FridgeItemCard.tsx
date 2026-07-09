"use client";

import { FridgeItem } from "@/types";
import { Card, CardContent } from "@/components/ui";

interface FridgeItemCardProps {
  item: FridgeItem;
  onRemove: () => void;
}

export function FridgeItemCard({ item, onRemove }: FridgeItemCardProps) {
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
    if (isExpired) return "bg-red-100 text-red-700";
    if (isExpiringSoon) return "bg-yellow-100 text-yellow-700";
    return "bg-green-100 text-green-700";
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

  return (
    <Card className="relative">
      <CardContent className="p-4">
        {/* 삭제 버튼 */}
        <button
          onClick={onRemove}
          className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
        >
          ✕
        </button>

        {/* 보관 위치 */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">{getStorageIcon()}</span>
          <span className="text-sm text-gray-500">{item.storage_location || "기타"}</span>
        </div>

        {/* 재료명 */}
        <h3 className="font-semibold text-lg text-gray-800 mb-2">{item.name}</h3>

        {/* 수량 */}
        {(item.quantity || item.unit) && (
          <p className="text-gray-600 mb-2">
            {item.quantity}
            {item.unit && ` ${item.unit}`}
          </p>
        )}

        {/* 유통기한 */}
        {item.expiry_date && (
          <div className={`inline-block px-2 py-1 rounded text-sm ${getExpiryColor()}`}>
            {isExpired
              ? `유통기한 ${Math.abs(daysUntilExpiry!)}일 지남`
              : daysUntilExpiry === 0
              ? "오늘까지"
              : `D-${daysUntilExpiry}`}
          </div>
        )}

        {/* 부족 표시 */}
        {item.is_running_low && (
          <div className="mt-2">
            <span className="text-sm text-orange-600">⚠️ 부족</span>
          </div>
        )}

        {/* 메모 */}
        {item.memo && (
          <p className="mt-2 text-sm text-gray-500 truncate">{item.memo}</p>
        )}
      </CardContent>
    </Card>
  );
}
