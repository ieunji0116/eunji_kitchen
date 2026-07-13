"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts";
import { GRADE_LABELS, NotificationSummary, Notification } from "@/types";
import { notificationsApi } from "@/lib/api";

// SVG 아이콘 컴포넌트들
const HomeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const FridgeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3h14a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1zm0 8h14M9 7v0m0 8v0" />
  </svg>
);

const ShoppingBagIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
  </svg>
);

const CartIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const DocumentIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const BellIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const MenuIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const CloseIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const BookOpenIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const NAV_ITEMS = [
  { href: "/", label: "홈", icon: HomeIcon },
  { href: "/meal-plans", label: "식단표", icon: CalendarIcon },
  { href: "/recipes", label: "레시피", icon: BookOpenIcon },
  { href: "/fridge", label: "저장고", icon: FridgeIcon },
  { href: "/cart", label: "장바구니", icon: CartIcon },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoggedIn, logout, isLoading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationSummary | null>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isLoggedIn) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target as Node)) {
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await notificationsApi.getAll();
      setNotifications(data);
    } catch (err) {
      console.error("알림 로드 실패:", err);
    }
  };

  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "expired":
        return (
          <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case "expiring":
        return (
          <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case "low_stock":
        return (
          <svg className="w-5 h-5 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        );
      default:
        return <BellIcon />;
    }
  };

  const getNotificationColor = (type: Notification["type"]) => {
    switch (type) {
      case "expired":
        return "bg-red-50 border-l-red-600";
      case "expiring":
        return "bg-amber-50 border-l-amber-600";
      case "low_stock":
        return "bg-neutral-50 border-l-neutral-400";
      default:
        return "bg-neutral-50 border-l-neutral-400";
    }
  };

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
    router.push("/");
  };

  return (
    <header className="bg-white sticky top-0 z-50 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-14">
          {/* 로고 */}
          <Link href="/" className="text-lg font-bold text-neutral-900 tracking-tight">
            요리하려고만든앱
          </Link>

          {/* 데스크탑 네비게이션 */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-2 transition-all duration-150 text-sm font-medium whitespace-nowrap ${
                  pathname === item.href
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <item.icon />
                {item.label}
              </Link>
            ))}
          </nav>

          {/* 사용자 영역 */}
          <div className="hidden md:flex items-center gap-3">
            {isLoading ? (
              <div className="w-8 h-8 bg-neutral-200 animate-pulse" />
            ) : isLoggedIn && user ? (
              <>
                {/* 알림 아이콘 */}
                <div className="relative" ref={notificationRef}>
                  <button
                    onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                    className="relative p-2 text-neutral-600 hover:bg-neutral-100 transition-all duration-150"
                  >
                    <BellIcon />
                    {notifications && notifications.total > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-neutral-900 text-white text-xs font-bold flex items-center justify-center">
                        {notifications.total > 99 ? "99+" : notifications.total}
                      </span>
                    )}
                  </button>

                  {/* 알림 드롭다운 */}
                  {isNotificationOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white shadow-soft-lg border border-neutral-200 max-h-96 overflow-hidden z-50">
                      <div className="p-4 border-b border-neutral-200">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-neutral-900">알림</h3>
                          {notifications && notifications.total > 0 && (
                            <span className="text-sm text-neutral-600 bg-neutral-100 px-2 py-0.5 font-medium">
                              {notifications.total}개
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="overflow-y-auto max-h-72">
                        {!notifications || notifications.notifications.length === 0 ? (
                          <div className="p-8 text-center text-neutral-500">
                            <div className="w-12 h-12 mx-auto mb-3 bg-neutral-100 flex items-center justify-center">
                              <svg className="w-6 h-6 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                            <p className="font-medium">알림이 없어요</p>
                          </div>
                        ) : (
                          <div className="divide-y divide-neutral-100">
                            {notifications.notifications.map((notification) => (
                              <Link
                                key={notification.id}
                                href="/fridge"
                                onClick={() => setIsNotificationOpen(false)}
                                className={`block p-4 hover:bg-neutral-50 transition-all duration-150 border-l-4 ${getNotificationColor(notification.type)}`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="flex-shrink-0 mt-0.5">
                                    {getNotificationIcon(notification.type)}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-neutral-900 text-sm">
                                      {notification.title}
                                    </p>
                                    <p className="text-neutral-500 text-sm truncate mt-0.5">
                                      {notification.message}
                                    </p>
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>

                      {notifications && notifications.total > 0 && (
                        <Link
                          href="/fridge"
                          onClick={() => setIsNotificationOpen(false)}
                          className="block p-3 text-center text-sm text-neutral-700 hover:bg-neutral-50 border-t border-neutral-200 font-medium transition-colors"
                        >
                          저장고에서 확인하기
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                {/* 사용자 메뉴 */}
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-neutral-100 transition-all duration-150"
                  >
                    <div className="w-8 h-8 bg-neutral-900 text-white flex items-center justify-center font-semibold text-sm">
                      {user.username[0].toUpperCase()}
                    </div>
                    <span className="text-neutral-700 font-medium">{user.username}</span>
                    <span className="text-xs px-2 py-0.5 bg-neutral-100 text-neutral-600 font-medium">
                      {GRADE_LABELS[user.grade]}
                    </span>
                  </button>

                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white shadow-soft-lg border border-neutral-200 py-1 overflow-hidden">
                      <Link
                        href="/mypage"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block px-4 py-2.5 text-neutral-700 hover:bg-neutral-50 transition-colors"
                      >
                        마이페이지
                      </Link>
                      <Link
                        href="/mypage"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block px-4 py-2.5 text-neutral-700 hover:bg-neutral-50 transition-colors"
                      >
                        요리 다이어리
                      </Link>
                      {user.role === "admin" && (
                        <Link
                          href="/admin"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="block px-4 py-2.5 text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          관리자
                        </Link>
                      )}
                      <hr className="my-1 border-neutral-200" />
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2.5 text-red-600 hover:bg-red-50 transition-colors"
                      >
                        로그아웃
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-neutral-600 hover:text-neutral-900 font-medium transition-colors"
                >
                  로그인
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 bg-neutral-900 text-white hover:bg-neutral-800 transition-all duration-150 font-medium"
                >
                  회원가입
                </Link>
              </>
            )}
          </div>

          {/* 모바일 메뉴 버튼 */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-neutral-600 hover:bg-neutral-100 transition-colors"
          >
            {isMobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>

        {/* 모바일 네비게이션 */}
        {isMobileMenuOpen && (
          <nav className="md:hidden py-4 border-t border-neutral-200">
            <div className="flex flex-col gap-1">
              {/* 사용자 정보 (모바일) */}
              {isLoggedIn && user ? (
                <>
                  <div className="flex items-center justify-between px-4 py-3 bg-neutral-50 mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-neutral-900 text-white flex items-center justify-center font-semibold">
                        {user.username[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-neutral-900">{user.username}</p>
                        <p className="text-xs text-neutral-500 font-medium">{GRADE_LABELS[user.grade]}</p>
                      </div>
                    </div>
                    {notifications && notifications.total > 0 && (
                      <Link
                        href="/fridge"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="relative p-2"
                      >
                        <BellIcon />
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-neutral-900 text-white text-xs font-bold flex items-center justify-center">
                          {notifications.total > 99 ? "99+" : notifications.total}
                        </span>
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex gap-2 mb-2">
                  <Link
                    href="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 border border-neutral-300 text-neutral-600 font-medium hover:bg-neutral-50 transition-colors"
                  >
                    로그인
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 bg-neutral-900 text-white font-medium"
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
                  className={`flex items-center gap-3 px-4 py-3 transition-all duration-150 ${
                    pathname === item.href
                      ? "bg-neutral-900 text-white"
                      : "text-neutral-600 hover:bg-neutral-100"
                  }`}
                >
                  <item.icon />
                  <span className="font-medium">{item.label}</span>
                </Link>
              ))}

              {isLoggedIn && (
                <>
                  <Link
                    href="/mypage"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 transition-colors text-neutral-600 hover:bg-neutral-100"
                  >
                    <UserIcon />
                    <span className="font-medium">마이페이지</span>
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="mt-2 px-4 py-3 text-red-600 border border-red-300 text-center font-medium hover:bg-red-50 transition-colors"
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
