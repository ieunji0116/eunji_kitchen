"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts";
import { GRADE_LABELS } from "@/types";

const NAV_ITEMS = [
  { href: "/", label: "홈", icon: "🏠" },
  { href: "/meal-plans", label: "식단표", icon: "📅" },
  { href: "/fridge", label: "냉장고", icon: "🧊" },
  { href: "/shopping", label: "장보기", icon: "🛍️" },
  { href: "/cart", label: "장바구니", icon: "🛒" },
  { href: "/records", label: "기록", icon: "📝" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoggedIn, logout, isLoading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
    router.push("/");
  };

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* 로고 */}
          <Link href="/" className="text-xl font-bold text-primary-600">
            요리하려고만든앱
          </Link>

          {/* 데스크탑 네비게이션 */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-4 py-2 rounded-lg transition ${
                  pathname === item.href
                    ? "bg-primary-50 text-primary-600"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <span className="mr-1">{item.icon}</span>
                {item.label}
              </Link>
            ))}
            {isLoggedIn && (
              <Link
                href="/recipes/new"
                className="ml-2 bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition"
              >
                + 새 레시피
              </Link>
            )}
          </nav>

          {/* 사용자 영역 */}
          <div className="hidden md:flex items-center gap-2">
            {isLoading ? (
              <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse" />
            ) : isLoggedIn && user ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition"
                >
                  <div className="w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-semibold text-sm">
                    {user.username[0].toUpperCase()}
                  </div>
                  <span className="text-gray-700">{user.username}</span>
                  <span className="text-xs px-2 py-0.5 bg-primary-100 text-primary-700 rounded">
                    {GRADE_LABELS[user.grade]}
                  </span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border py-2">
                    <Link
                      href="/mypage"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="block px-4 py-2 text-gray-700 hover:bg-gray-100"
                    >
                      마이페이지
                    </Link>
                    <Link
                      href="/mypage"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="block px-4 py-2 text-gray-700 hover:bg-gray-100"
                    >
                      📸 요리 다이어리
                    </Link>
                    {user.role === "admin" && (
                      <Link
                        href="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block px-4 py-2 text-gray-700 hover:bg-gray-100"
                      >
                        관리자
                      </Link>
                    )}
                    <hr className="my-2" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50"
                    >
                      로그아웃
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  로그인
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
                >
                  회원가입
                </Link>
              </>
            )}
          </div>

          {/* 모바일 메뉴 버튼 */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-gray-600"
          >
            {isMobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>

        {/* 모바일 네비게이션 */}
        {isMobileMenuOpen && (
          <nav className="md:hidden py-4 border-t">
            <div className="flex flex-col gap-2">
              {/* 사용자 정보 (모바일) */}
              {isLoggedIn && user ? (
                <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg mb-2">
                  <div className="w-10 h-10 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-semibold">
                    {user.username[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{user.username}</p>
                    <p className="text-xs text-gray-500">{GRADE_LABELS[user.grade]}</p>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2 mb-2">
                  <Link
                    href="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex-1 text-center px-4 py-2 border rounded-lg text-gray-600"
                  >
                    로그인
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex-1 text-center px-4 py-2 bg-primary-500 text-white rounded-lg"
                  >
                    회원가입
                  </Link>
                </div>
              )}

              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-lg transition ${
                    pathname === item.href
                      ? "bg-primary-50 text-primary-600"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </Link>
              ))}

              {isLoggedIn && (
                <>
                  <Link
                    href="/mypage"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="px-4 py-3 rounded-lg transition text-gray-600 hover:bg-gray-100"
                  >
                    <span className="mr-2">👤</span>
                    마이페이지
                  </Link>
                  <Link
                    href="/recipes/new"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="mt-2 bg-primary-500 text-white px-4 py-3 rounded-lg text-center hover:bg-primary-600 transition"
                  >
                    + 새 레시피
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="mt-2 px-4 py-3 text-red-600 border border-red-200 rounded-lg text-center hover:bg-red-50 transition"
                  >
                    로그아웃
                  </button>
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
