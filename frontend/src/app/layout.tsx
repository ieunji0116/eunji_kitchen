import type { Metadata } from "next";
import { AuthProvider } from "@/contexts";
import { AuthGuard } from "@/components/auth";
import { MainLayout } from "@/components/layout/MainLayout";
import { ServiceWorkerUnregister } from "@/components/ServiceWorkerUnregister";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "요리하려고만든앱",
    template: "%s | 요리하려고만든앱",
  },
  description: "나만의 레시피 관리 앱",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="bg-gray-50 min-h-screen">
        <ServiceWorkerUnregister />
        <AuthProvider>
          <AuthGuard>
            <MainLayout>{children}</MainLayout>
          </AuthGuard>
        </AuthProvider>
      </body>
    </html>
  );
}
