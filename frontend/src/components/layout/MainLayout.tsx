"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";

const AUTH_PAGES = ["/login", "/register"];

export function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = AUTH_PAGES.includes(pathname);
  const isAdminPage = pathname.startsWith("/admin");
  const isHomePage = pathname === "/";

  // 로그인/회원가입 페이지는 레이아웃 없이 렌더링
  if (isAuthPage) {
    return <>{children}</>;
  }

  // 관리자 페이지는 자체 레이아웃 사용 (MainLayout 건너뜀)
  if (isAdminPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />
      <main className={isHomePage ? "" : "max-w-7xl mx-auto px-6 py-10"}>
        {children}
      </main>
    </div>
  );
}
