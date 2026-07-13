"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { fridgeApi, cartApi, cookingApi } from "@/lib/api";
import { FridgeItem, CookingRecord, CartItemList } from "@/types";
import { useAuth } from "@/contexts";
import { NutritionCard, ExpenseCard } from "@/components/dashboard";

interface HomeData {
  recentCooking: CookingRecord[];
  fridgeItems: FridgeItem[];
  cartItems: CartItemList | null;
  expiringItems: FridgeItem[];
}

const QUICK_MENUS = [
  { href: "/meal-plans", label: "식단표", icon: "📅" },
  { href: "/recipes", label: "레시피", icon: "📖" },
  { href: "/fridge", label: "저장고", icon: "🧊" },
  { href: "/cart", label: "장바구니", icon: "🛒" },
];

// 아이콘
const ExternalLinkIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
  </svg>
);

export default function HomePage() {
  const { user } = useAuth();
  const [data, setData] = useState<HomeData>({
    recentCooking: [],
    fridgeItems: [],
    cartItems: null,
    expiringItems: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        const [cookingRecords, fridgeItems, cartData, expiringItems] = await Promise.all([
          cookingApi.getRecords(5).catch(() => []),
          fridgeApi.getAll().catch(() => []),
          cartApi.getCart().catch(() => null),
          fridgeApi.getExpiring(7).catch(() => []),
        ]);
        setData({
          recentCooking: cookingRecords || [],
          fridgeItems: fridgeItems || [],
          cartItems: cartData,
          expiringItems: expiringItems || [],
        });
      } catch (err) {
        console.error("데이터 로드 실패:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "오늘";
    if (days === 1) return "어제";
    if (days < 7) return `${days}일 전`;
    return date.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
  };

  const getDaysUntilExpiry = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="max-w-7xl mx-auto px-4">
      {/* 히어로 섹션 */}
      <div className="bg-neutral-900 text-white px-6 pt-12 pb-20 my-4">
        <div className="max-w-5xl mx-auto">
          {/* 타이틀 */}
          <h1 className="text-xl font-medium text-center mb-2 text-neutral-400">
            요리하려고만든앱
          </h1>

          {/* 검색바 */}
          <div className="relative max-w-xl mx-auto mb-10">
            <input
              type="text"
              placeholder="통합검색"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-800 border border-neutral-700 px-5 py-3 pl-12 text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500"
            />
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-neutral-600 bg-neutral-800 px-2 py-1">
              Ctrl K
            </span>
          </div>

          {/* 퀵 메뉴 아이콘들 */}
          <div className="flex justify-center gap-6 flex-wrap">
            {QUICK_MENUS.map((menu) => (
              <Link
                key={menu.href}
                href={menu.href}
                className="flex flex-col items-center gap-2 group"
              >
                <div className="w-14 h-14 bg-white border border-neutral-300 flex items-center justify-center text-2xl group-hover:bg-neutral-100 group-hover:border-neutral-400 transition-colors">
                  {menu.icon}
                </div>
                <span className="text-xs text-neutral-500 group-hover:text-neutral-300 transition-colors">{menu.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* 대시보드 카드 그리드 */}
      <div className="py-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* 소비기한 임박 카드 */}
            <div className="bg-white p-5 border border-neutral-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">⚠️</span>
                  <h3 className="font-semibold text-neutral-900">소비기한 임박</h3>
                  <span className="text-sm text-neutral-500">{data.expiringItems.length}개</span>
                </div>
                <Link href="/fridge" className="text-neutral-400 hover:text-neutral-600">
                  <ExternalLinkIcon />
                </Link>
              </div>

              {isLoading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-10 bg-neutral-100" />
                  <div className="h-10 bg-neutral-100" />
                </div>
              ) : data.expiringItems.length === 0 ? (
                <div className="text-center py-6 text-neutral-400">
                  <p className="text-sm">임박한 재료가 없어요</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {data.expiringItems.slice(0, 4).map((item) => {
                    const days = getDaysUntilExpiry(item.expiry_date || "");
                    return (
                      <div key={item.id} className="flex items-center justify-between p-2.5 bg-neutral-50">
                        <span className="text-sm text-neutral-700">{item.ingredient?.name || item.custom_name}</span>
                        <span className={`text-xs font-bold px-2 py-1 ${
                          days <= 1 ? "bg-neutral-900 text-white" : "bg-neutral-300 text-neutral-700"
                        }`}>
                          D{days > 0 ? `-${days}` : days === 0 ? "-Day" : `+${Math.abs(days)}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 저장고 현황 카드 */}
            <div className="bg-white p-5 border border-neutral-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🧊</span>
                  <h3 className="font-semibold text-neutral-900">저장고 현황</h3>
                </div>
                <Link href="/fridge" className="text-neutral-400 hover:text-neutral-600">
                  <ExternalLinkIcon />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="text-center p-3 bg-neutral-50 border border-neutral-200">
                  <p className="text-2xl font-bold text-neutral-900">{data.fridgeItems.length}</p>
                  <p className="text-xs text-neutral-500">전체 재료</p>
                </div>
                <div className="text-center p-3 bg-neutral-50 border border-neutral-200">
                  <p className="text-2xl font-bold text-neutral-900">{data.expiringItems.length}</p>
                  <p className="text-xs text-neutral-500">임박 재료</p>
                </div>
              </div>

              {data.fridgeItems.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {data.fridgeItems.slice(0, 5).map((item) => (
                    <span key={item.id} className="px-2 py-1 bg-neutral-100 text-xs text-neutral-600">
                      {item.ingredient?.name || item.custom_name}
                    </span>
                  ))}
                  {data.fridgeItems.length > 5 && (
                    <span className="px-2 py-1 text-xs text-neutral-400">+{data.fridgeItems.length - 5}</span>
                  )}
                </div>
              )}
            </div>

            {/* 최근 요리 카드 */}
            <div className="bg-white p-5 border border-neutral-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🍳</span>
                  <h3 className="font-semibold text-neutral-900">최근 요리</h3>
                </div>
                <Link href="/records" className="text-neutral-400 hover:text-neutral-600">
                  <ExternalLinkIcon />
                </Link>
              </div>

              {isLoading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-14 bg-neutral-100" />
                  <div className="h-14 bg-neutral-100" />
                </div>
              ) : data.recentCooking.length === 0 ? (
                <div className="text-center py-6 text-neutral-400">
                  <p className="text-2xl mb-1">🍽️</p>
                  <p className="text-sm">아직 기록이 없어요</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {data.recentCooking.slice(0, 3).map((record) => (
                    <Link
                      key={record.id}
                      href={`/recipes/${record.recipe_id}`}
                      className="flex items-center gap-3 p-2 hover:bg-neutral-50 transition-colors"
                    >
                      <div className="w-10 h-10 bg-neutral-100 flex items-center justify-center text-lg overflow-hidden flex-shrink-0">
                        {record.recipe?.image_url ? (
                          <img src={record.recipe.image_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          "🍽️"
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-900 truncate">{record.recipe?.title}</p>
                        <p className="text-xs text-neutral-500">{formatDate(record.cooked_at)}</p>
                      </div>
                      {record.rating && (
                        <span className="text-xs text-neutral-400">{"★".repeat(record.rating)}</span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* 장바구니 카드 */}
            <div className="bg-white p-5 border border-neutral-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🛒</span>
                  <h3 className="font-semibold text-neutral-900">장바구니</h3>
                  <span className="text-xs bg-neutral-900 text-white px-2 py-0.5 font-medium">
                    {data.cartItems?.items?.length || 0}개
                  </span>
                </div>
                <Link href="/cart" className="text-neutral-400 hover:text-neutral-600">
                  <ExternalLinkIcon />
                </Link>
              </div>

              {isLoading ? (
                <div className="flex flex-wrap gap-2 animate-pulse">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-7 w-16 bg-neutral-100" />
                  ))}
                </div>
              ) : !data.cartItems?.items?.length ? (
                <div className="text-center py-6 text-neutral-400">
                  <p className="text-2xl mb-1">🛒</p>
                  <p className="text-sm">장바구니가 비어있어요</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {data.cartItems.items.slice(0, 6).map((item) => (
                    <span
                      key={item.id}
                      className="px-3 py-1.5 bg-neutral-100 text-neutral-700 text-sm"
                    >
                      {item.ingredient_name}
                    </span>
                  ))}
                  {data.cartItems.items.length > 6 && (
                    <span className="px-3 py-1.5 text-sm text-neutral-400">
                      +{data.cartItems.items.length - 6}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* 영양 분석 카드 */}
            <NutritionCard />

            {/* 이번 달 식비 카드 */}
            <ExpenseCard />

          </div>
        </div>
      </div>

      {/* 하단 여백 */}
      <div className="h-8" />
    </div>
  );
}
