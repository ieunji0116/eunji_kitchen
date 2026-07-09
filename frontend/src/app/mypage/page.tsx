"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Loading, Empty } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { cookingApi } from "@/lib/api";
import { CookingRecord, GRADE_LABELS } from "@/types";

type TabType = "profile" | "diary" | "records" | "stats";

export default function MyPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("profile");
  const [records, setRecords] = useState<CookingRecord[]>([]);
  const [stats, setStats] = useState<{
    total_cooked: number;
    average_rating: number | null;
    most_cooked_recipe_id: number | null;
    most_cooked_count: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/mypage");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      setIsLoading(true);
      try {
        const [recordsData, statsData] = await Promise.all([
          cookingApi.getRecords(50),
          cookingApi.getStats(),
        ]);
        setRecords(recordsData);
        setStats(statsData);
      } catch (err) {
        console.error("데이터 로드 실패:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [user]);

  const handleLogout = async () => {
    if (confirm("로그아웃 하시겠습니까?")) {
      await logout();
      router.push("/");
    }
  };

  // 다이어리용 이미지가 있는 기록만 필터링
  const diaryRecords = records.filter((r) => r.photo_url);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading text="로딩 중..." />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      {/* 프로필 헤더 */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center text-4xl">
            {user.profile_image ? (
              <img
                src={user.profile_image}
                alt={user.username}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              user.username.charAt(0).toUpperCase()
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{user.username}</h1>
            <p className="text-gray-500">{user.email}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                user.grade === "diamond" ? "bg-purple-100 text-purple-700" :
                user.grade === "platinum" ? "bg-blue-100 text-blue-700" :
                user.grade === "gold" ? "bg-yellow-100 text-yellow-700" :
                user.grade === "silver" ? "bg-gray-100 text-gray-700" :
                "bg-orange-100 text-orange-700"
              }`}>
                {GRADE_LABELS[user.grade]}
              </span>
              <span className="text-sm text-gray-500">
                요리 {user.total_cooking_count}회
              </span>
            </div>
          </div>
          <Button variant="secondary" onClick={handleLogout}>
            로그아웃
          </Button>
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl">
        {([
          { key: "profile", label: "프로필" },
          { key: "diary", label: "다이어리" },
          { key: "records", label: "요리 기록" },
          { key: "stats", label: "통계" },
        ] as { key: TabType; label: string }[]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === tab.key
                ? "bg-white shadow text-primary-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 탭 컨텐츠 */}
      {isLoading ? (
        <Loading text="로딩 중..." />
      ) : (
        <>
          {/* 프로필 탭 */}
          {activeTab === "profile" && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-bold mb-4">내 정보</h2>
              <div className="space-y-4">
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-500">이름</span>
                  <span className="font-medium">{user.full_name || "-"}</span>
                </div>
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-500">이메일</span>
                  <span className="font-medium">{user.email}</span>
                </div>
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-500">닉네임</span>
                  <span className="font-medium">{user.username}</span>
                </div>
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-500">등급</span>
                  <span className="font-medium">{GRADE_LABELS[user.grade]}</span>
                </div>
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-500">총 요리 횟수</span>
                  <span className="font-medium">{user.total_cooking_count}회</span>
                </div>
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-500">등록한 레시피</span>
                  <span className="font-medium">{user.total_recipes}개</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-gray-500">가입일</span>
                  <span className="font-medium">
                    {new Date(user.created_at).toLocaleDateString("ko-KR")}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 다이어리 탭 */}
          {activeTab === "diary" && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold">나의 요리 다이어리</h2>
                <p className="text-sm text-gray-500">{diaryRecords.length}개의 요리</p>
              </div>

              {diaryRecords.length === 0 ? (
                <Empty
                  icon="📸"
                  title="아직 요리 사진이 없어요"
                  description="요리를 완성하고 사진을 촬영해보세요!"
                />
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {diaryRecords.map((record) => (
                    <div
                      key={record.id}
                      className="relative aspect-square rounded-xl overflow-hidden group cursor-pointer"
                      onClick={() => router.push(`/recipes/${record.recipe_id}`)}
                    >
                      <img
                        src={record.photo_url!}
                        alt={record.recipe.title}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <p className="text-white font-medium truncate">
                            {record.recipe.title}
                          </p>
                          <p className="text-white/70 text-sm">
                            {new Date(record.cooked_at).toLocaleDateString("ko-KR")}
                          </p>
                          {record.rating && (
                            <div className="flex items-center gap-1 mt-1">
                              {[...Array(5)].map((_, i) => (
                                <span
                                  key={i}
                                  className={i < record.rating! ? "text-yellow-400" : "text-gray-400"}
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 요리 기록 탭 */}
          {activeTab === "records" && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold">요리 기록</h2>
                <p className="text-sm text-gray-500">{records.length}개의 기록</p>
              </div>

              {records.length === 0 ? (
                <Empty
                  icon="🍳"
                  title="아직 요리 기록이 없어요"
                  description="요리 모드로 요리를 시작해보세요!"
                />
              ) : (
                <div className="space-y-4">
                  {records.map((record) => (
                    <div
                      key={record.id}
                      className="bg-white rounded-xl shadow-sm p-4 flex gap-4 cursor-pointer hover:shadow-md transition"
                      onClick={() => router.push(`/recipes/${record.recipe_id}`)}
                    >
                      {record.photo_url ? (
                        <img
                          src={record.photo_url}
                          alt={record.recipe.title}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-lg bg-gray-100 flex items-center justify-center text-2xl">
                          🍽️
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{record.recipe.title}</h3>
                        <p className="text-sm text-gray-500">
                          {new Date(record.cooked_at).toLocaleDateString("ko-KR")}
                          {record.servings && ` · ${record.servings}인분`}
                        </p>
                        {record.rating && (
                          <div className="flex items-center gap-1 mt-1">
                            {[...Array(5)].map((_, i) => (
                              <span
                                key={i}
                                className={`text-sm ${i < record.rating! ? "text-yellow-400" : "text-gray-300"}`}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        )}
                        {record.taste_memo && (
                          <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                            {record.taste_memo}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 통계 탭 */}
          {activeTab === "stats" && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl shadow-sm p-6 text-center">
                  <p className="text-3xl font-bold text-primary-600">{stats.total_cooked}</p>
                  <p className="text-sm text-gray-500 mt-1">총 요리 횟수</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 text-center">
                  <p className="text-3xl font-bold text-primary-600">
                    {stats.average_rating ? stats.average_rating.toFixed(1) : "-"}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">평균 별점</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 text-center">
                  <p className="text-3xl font-bold text-primary-600">{diaryRecords.length}</p>
                  <p className="text-sm text-gray-500 mt-1">다이어리 사진</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 text-center">
                  <p className="text-3xl font-bold text-primary-600">{stats.most_cooked_count}</p>
                  <p className="text-sm text-gray-500 mt-1">최다 요리 횟수</p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="font-bold mb-4">요리 활동 요약</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🍳</span>
                    <div>
                      <p className="font-medium">총 {stats.total_cooked}번의 요리를 완성했어요!</p>
                      <p className="text-sm text-gray-500">꾸준히 요리하고 계시네요</p>
                    </div>
                  </div>
                  {stats.average_rating && (
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">⭐</span>
                      <div>
                        <p className="font-medium">평균 별점 {stats.average_rating.toFixed(1)}점</p>
                        <p className="text-sm text-gray-500">
                          {stats.average_rating >= 4.5 ? "최고의 요리사시네요!" :
                           stats.average_rating >= 4 ? "맛있는 요리를 만들고 계세요!" :
                           stats.average_rating >= 3 ? "점점 실력이 늘고 있어요!" :
                           "더 노력해봐요!"}
                        </p>
                      </div>
                    </div>
                  )}
                  {diaryRecords.length > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📸</span>
                      <div>
                        <p className="font-medium">{diaryRecords.length}개의 요리 사진</p>
                        <p className="text-sm text-gray-500">멋진 요리 다이어리를 만들고 있어요</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}