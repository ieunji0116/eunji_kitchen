"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/contexts";

const PUBLIC_PATHS = ["/login", "/register"];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isLoggedIn, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isPublicPath = PUBLIC_PATHS.includes(pathname);

  useEffect(() => {
    if (!isLoading) {
      if (!isLoggedIn && !isPublicPath) {
        router.replace("/login");
      } else if (isLoggedIn && isPublicPath) {
        router.replace("/");
      }
    }
  }, [isLoggedIn, isLoading, isPublicPath, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-300 border-t-gray-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn && !isPublicPath) {
    return null;
  }

  if (isLoggedIn && isPublicPath) {
    return null;
  }

  return <>{children}</>;
}
