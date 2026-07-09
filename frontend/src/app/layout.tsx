import type { Metadata } from "next";
import { Header } from "@/components/layout";
import { AuthProvider } from "@/contexts";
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
        <AuthProvider>
          <Header />
          <main className="container mx-auto px-4 py-8">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
