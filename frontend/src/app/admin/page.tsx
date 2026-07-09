"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api";

interface DashboardStats {
  totalUsers: number;
  totalIngredients: number;
  totalShoppingLinks: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalIngredients: 0,
    totalShoppingLinks: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [usersData, ingredientsData, linksData] = await Promise.all([
        adminApi.getUsers({ limit: 1 }),
        adminApi.getIngredients({ limit: 1 }),
        adminApi.getShoppingLinks({ limit: 1 }),
      ]);

      setStats({
        totalUsers: usersData.total,
        totalIngredients: ingredientsData.total,
        totalShoppingLinks: linksData.total,
      });
    } catch (err) {
      console.error("통계 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = [
    {
      label: "전체 회원",
      value: stats.totalUsers,
      href: "/admin/users",
      icon: "👥",
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "등록된 재료",
      value: stats.totalIngredients,
      href: "/admin/ingredients",
      icon: "🥬",
      color: "bg-green-50 text-green-700",
    },
    {
      label: "쇼핑 링크",
      value: stats.totalShoppingLinks,
      href: "/admin/shopping-links",
      icon: "🛒",
      color: "bg-purple-50 text-purple-700",
    },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">대시보드</h2>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">로딩 중...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {statCards.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className={`${card.color} rounded-xl p-6 hover:shadow-md transition`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-80">{card.label}</p>
                    <p className="text-3xl font-bold mt-1">{card.value}</p>
                  </div>
                  <span className="text-4xl">{card.icon}</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">빠른 작업</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link
                href="/admin/ingredients"
                className="flex flex-col items-center p-4 border rounded-lg hover:bg-gray-50 transition"
              >
                <span className="text-2xl mb-2">➕</span>
                <span className="text-sm text-gray-600">재료 추가</span>
              </Link>
              <Link
                href="/admin/shopping-links"
                className="flex flex-col items-center p-4 border rounded-lg hover:bg-gray-50 transition"
              >
                <span className="text-2xl mb-2">🔗</span>
                <span className="text-sm text-gray-600">쇼핑 링크 추가</span>
              </Link>
              <Link
                href="/admin/users"
                className="flex flex-col items-center p-4 border rounded-lg hover:bg-gray-50 transition"
              >
                <span className="text-2xl mb-2">👤</span>
                <span className="text-sm text-gray-600">회원 관리</span>
              </Link>
              <Link
                href="/"
                className="flex flex-col items-center p-4 border rounded-lg hover:bg-gray-50 transition"
              >
                <span className="text-2xl mb-2">🏠</span>
                <span className="text-sm text-gray-600">메인으로</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
