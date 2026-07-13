"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("비밀번호가 일치하지 않습니다");
      return;
    }

    if (formData.password.length < 8) {
      setError("비밀번호는 8자 이상이어야 합니다");
      return;
    }

    if (formData.username.length < 3) {
      setError("사용자명은 3자 이상이어야 합니다");
      return;
    }

    setIsLoading(true);

    try {
      await register({
        email: formData.email,
        username: formData.username,
        password: formData.password,
      });
      router.push("/");
    } catch (err: any) {
      setError(err.message || "회원가입에 실패했습니다");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* 왼쪽: 로그인/회원가입 폼 */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">
              요리하려고만든앱
            </h1>
            <p className="text-neutral-500">나만의 레시피를 관리하세요</p>
          </div>

          {/* 탭 */}
          <div className="flex border-b border-neutral-200 mb-8">
            <Link
              href="/login"
              className="px-4 py-2 text-neutral-500 hover:text-neutral-700"
            >
              로그인
            </Link>
            <div className="px-4 py-2 border-b-2 border-neutral-900 font-medium text-neutral-900">
              회원가입
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-700 p-3 text-sm border border-red-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                이메일 <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent transition"
                placeholder="example@email.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                사용자명 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent transition"
                placeholder="3자 이상 입력"
                required
                minLength={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                비밀번호 <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent transition"
                placeholder="8자 이상"
                required
                minLength={8}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                비밀번호 확인 <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent transition"
                placeholder="비밀번호를 다시 입력"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-neutral-900 text-white font-medium hover:bg-neutral-800 disabled:bg-neutral-400 disabled:cursor-not-allowed transition"
            >
              {isLoading ? "가입 중..." : "회원가입"}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-neutral-500">
            이미 계정이 있으신가요?{" "}
            <Link href="/login" className="text-neutral-900 font-medium hover:underline">
              로그인
            </Link>
          </div>
        </div>
      </div>

      {/* 오른쪽: 영상 영역 */}
      <div className="hidden lg:flex lg:w-1/2 bg-neutral-100 items-center justify-center p-8">
        <div className="w-full max-w-2xl aspect-video bg-neutral-200 flex items-center justify-center border-2 border-dashed border-neutral-300">
          <div className="text-center text-neutral-400">
            <div className="text-6xl mb-4">🎬</div>
            <p className="text-lg">영상 영역</p>
            <p className="text-sm mt-2">video 태그나 iframe으로 교체</p>
          </div>
        </div>
      </div>
    </div>
  );
}
