"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api";

interface DashboardStats {
  totalUsers: number;
  totalIngredients: number;
  totalShoppingLinks: number;
}

interface RecentUser {
  id: number;
  username: string;
  email: string;
  created_at: string;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalIngredients: 0,
    totalShoppingLinks: 0,
  });
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [usersData, ingredientsData, linksData] = await Promise.all([
        adminApi.getUsers({ limit: 5 }),
        adminApi.getIngredients({ limit: 1 }),
        adminApi.getShoppingLinks({ limit: 1 }),
      ]);

      setStats({
        totalUsers: usersData.total,
        totalIngredients: ingredientsData.total,
        totalShoppingLinks: linksData.total,
      });
      setRecentUsers(usersData.users.slice(0, 5));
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
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      label: "등록된 재료",
      value: stats.totalIngredients,
      href: "/admin/ingredients",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
    },
    {
      label: "쇼핑 링크",
      value: stats.totalShoppingLinks,
      href: "/admin/ingredients",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      ),
    },
  ];

  const quickActions = [
    { label: "재료 추가", href: "/admin/ingredients", icon: "+" },
    { label: "회원 관리", href: "/admin/users", icon: "→" },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-neutral-400">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 헤더 */}
      <div>
        <h2 className="text-2xl font-bold text-neutral-900">대시보드</h2>
        <p className="text-sm text-neutral-500 mt-1">관리자 통계 및 빠른 작업</p>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <Link
            key={card.href + card.label}
            href={card.href}
            className="group p-6 bg-white border border-neutral-200 hover:border-neutral-300 transition-all"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">{card.label}</p>
                <p className="text-3xl font-bold text-neutral-900 mt-2">{card.value.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-neutral-100 text-neutral-600 group-hover:bg-neutral-900 group-hover:text-white transition-colors">
                {card.icon}
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-neutral-400 group-hover:text-neutral-600 transition-colors">
              <span>자세히 보기</span>
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        ))}
      </div>

      {/* 하단 그리드 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 최근 가입 회원 */}
        <div className="bg-white border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-900">최근 가입 회원</h3>
            <Link href="/admin/users" className="text-sm text-neutral-500 hover:text-neutral-700 transition-colors">
              전체 보기 →
            </Link>
          </div>
          {recentUsers.length === 0 ? (
            <div className="text-center py-8 text-neutral-400">
              <p className="text-sm">가입된 회원이 없습니다</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between py-2 border-b border-neutral-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-neutral-100 flex items-center justify-center text-sm font-medium text-neutral-600">
                      {user.username[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-900">{user.username}</p>
                      <p className="text-xs text-neutral-400">{user.email}</p>
                    </div>
                  </div>
                  <span className="text-xs text-neutral-400">
                    {new Date(user.created_at).toLocaleDateString("ko-KR")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 빠른 작업 */}
        <div className="bg-white border border-neutral-200 p-6">
          <h3 className="font-semibold text-neutral-900 mb-4">빠른 작업</h3>
          <div className="space-y-3">
            <Link
              href="/admin/ingredients"
              className="flex items-center justify-between p-4 border border-dashed border-neutral-300 hover:border-neutral-400 hover:bg-neutral-50 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-neutral-900 text-white flex items-center justify-center text-xl">
                  +
                </div>
                <div>
                  <p className="font-medium text-neutral-900">새 재료 추가</p>
                  <p className="text-xs text-neutral-500">재료 데이터베이스에 추가</p>
                </div>
              </div>
              <svg className="w-5 h-5 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/admin/users"
              className="flex items-center justify-between p-4 border border-dashed border-neutral-300 hover:border-neutral-400 hover:bg-neutral-50 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-neutral-100 text-neutral-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-neutral-900">회원 관리</p>
                  <p className="text-xs text-neutral-500">회원 정보 조회 및 수정</p>
                </div>
              </div>
              <svg className="w-5 h-5 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* 시스템 정보 */}
          <div className="mt-6 pt-6 border-t border-neutral-100">
            <h4 className="text-sm font-medium text-neutral-700 mb-3">시스템 정보</h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 bg-neutral-50">
                <p className="text-neutral-500 text-xs">버전</p>
                <p className="font-medium text-neutral-900">1.0.0</p>
              </div>
              <div className="p-3 bg-neutral-50">
                <p className="text-neutral-500 text-xs">마지막 업데이트</p>
                <p className="font-medium text-neutral-900">{new Date().toLocaleDateString("ko-KR")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
