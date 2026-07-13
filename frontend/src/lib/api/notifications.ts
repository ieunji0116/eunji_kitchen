import { fridgeApi } from "./fridge";
import type { FridgeItem, Notification, NotificationSummary } from "@/types";

// 유통기한까지 남은 일수 계산
function getDaysUntilExpiry(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// FridgeItem을 Notification으로 변환
function fridgeItemToNotification(
  item: FridgeItem,
  type: "expiring" | "expired"
): Notification {
  const daysUntilExpiry = item.expiry_date
    ? getDaysUntilExpiry(item.expiry_date)
    : undefined;

  let title: string;
  let message: string;

  if (type === "expired") {
    title = "유통기한 만료";
    message = `${item.name}의 유통기한이 ${Math.abs(daysUntilExpiry || 0)}일 지났어요!`;
  } else {
    if (daysUntilExpiry === 0) {
      title = "오늘까지!";
      message = `${item.name}을(를) 오늘 안에 사용하세요!`;
    } else if (daysUntilExpiry === 1) {
      title = "내일 만료";
      message = `${item.name}이(가) 내일 유통기한이에요!`;
    } else {
      title = "유통기한 임박";
      message = `${item.name}이(가) ${daysUntilExpiry}일 후 만료돼요!`;
    }
  }

  return {
    id: `${type}-${item.id}`,
    type,
    title,
    message,
    fridgeItemId: item.id,
    ingredientName: item.name,
    daysUntilExpiry,
    createdAt: new Date().toISOString(),
    isRead: false,
  };
}

// 부족 재료를 Notification으로 변환
function lowStockItemToNotification(item: FridgeItem): Notification {
  return {
    id: `low_stock-${item.id}`,
    type: "low_stock",
    title: "재료 부족",
    message: `${item.name}이(가) 부족해요! 장보기 목록에 추가할까요?`,
    fridgeItemId: item.id,
    ingredientName: item.name,
    createdAt: new Date().toISOString(),
    isRead: false,
  };
}

export const notificationsApi = {
  // 전체 알림 가져오기
  getAll: async (): Promise<NotificationSummary> => {
    const [expiringItems, expiredItems, allItems] = await Promise.all([
      fridgeApi.getExpiring(3),
      fridgeApi.getExpired(),
      fridgeApi.getAll(),
    ]);

    // 부족 재료 필터링
    const lowStockItems = allItems.filter((item) => item.is_running_low);

    // 알림 생성
    const expiringNotifications = expiringItems.map((item) =>
      fridgeItemToNotification(item, "expiring")
    );
    const expiredNotifications = expiredItems.map((item) =>
      fridgeItemToNotification(item, "expired")
    );
    const lowStockNotifications = lowStockItems.map(lowStockItemToNotification);

    // 만료된 것 > 임박한 것 > 부족한 것 순으로 정렬
    const allNotifications = [
      ...expiredNotifications,
      ...expiringNotifications,
      ...lowStockNotifications,
    ];

    return {
      total: allNotifications.length,
      expiring: expiringItems.length,
      expired: expiredItems.length,
      lowStock: lowStockItems.length,
      notifications: allNotifications,
    };
  },
};