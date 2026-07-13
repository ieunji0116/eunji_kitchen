"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loading, Empty } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { cookingApi } from "@/lib/api";
import { CookingRecord, GRADE_LABELS } from "@/types";

type TabType = "profile" | "diary" | "stats";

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

  const [selectedRecord, setSelectedRecord] = useState<CookingRecord | null>(null);

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loading text="로딩 중..." />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* 프로필 헤더 */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center text-4xl font-bold text-gray-400">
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
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-2xl font-bold text-gray-900">{user.username}</h1>
            <p className="text-gray-500">{user.email}</p>
            <div className="flex items-center justify-center sm:justify-start gap-2 mt-3">
              <span className="badge badge-gray">{GRADE_LABELS[user.grade]}</span>
              <span className="text-sm text-gray-500">
                요리 {user.total_cooking_count}회
              </span>
            </div>
          </div>
          <button onClick={handleLogout} className="btn btn-secondary">
            로그아웃
          </button>
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1 p-1 bg-gray-100">
        {([
          { key: "profile", label: "프로필", icon: "👤" },
          { key: "diary", label: "다이어리", icon: "📸" },
          { key: "stats", label: "통계", icon: "📊" },
        ] as { key: TabType; label: string; icon: string }[]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 px-4 py-2.5 text-sm font-medium transition-all ${
              activeTab === tab.key
                ? "bg-white shadow-sm text-gray-900"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <span className="hidden sm:inline mr-1.5">{tab.icon}</span>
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
            <div className="card p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-6">내 정보</h2>
              <div className="divide-y divide-gray-100">
                {[
                  { label: "사용자명", value: user.username },
                  { label: "이메일", value: user.email },
                  { label: "이름", value: user.full_name || "-" },
                  { label: "등급", value: GRADE_LABELS[user.grade] },
                  { label: "총 요리 횟수", value: `${user.total_cooking_count}회` },
                  { label: "등록한 레시피", value: `${user.total_recipes}개` },
                  { label: "가입일", value: new Date(user.created_at).toLocaleDateString("ko-KR") },
                ].map((item, i) => (
                  <div key={i} className="flex justify-between py-4">
                    <span className="text-gray-500">{item.label}</span>
                    <span className="font-medium text-gray-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 다이어리 탭 */}
          {activeTab === "diary" && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">나의 요리 다이어리</h2>
                <span className="text-sm text-gray-500">{records.length}개의 요리</span>
              </div>

              {records.length === 0 ? (
                <Empty
                  icon="📸"
                  title="아직 요리 기록이 없어요"
                  description="요리 모드로 요리를 시작해보세요!"
                />
              ) : (
                <div className="space-y-4">
                  {records.map((record) => (
                    <div
                      key={record.id}
                      className="card card-hover p-4 cursor-pointer"
                      onClick={() => setSelectedRecord(record)}
                    >
                      <div className="flex gap-4">
                        {record.photo_url ? (
                          <img
                            src={record.photo_url}
                            alt={record.recipe.title}
                            className="w-24 h-24 object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-24 h-24 bg-gray-100 flex items-center justify-center text-3xl flex-shrink-0">
                            🍽️
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 truncate">{record.recipe.title}</h3>
                          <p className="text-sm text-gray-500 mt-1">
                            {new Date(record.cooked_at).toLocaleDateString("ko-KR", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                              weekday: "short",
                            })}
                          </p>
                          {record.rating && (
                            <div className="flex items-center gap-0.5 mt-2">
                              {[...Array(5)].map((_, i) => (
                                <span
                                  key={i}
                                  className={`text-sm ${i < record.rating! ? "text-yellow-400" : "text-gray-200"}`}
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                          )}
                          {record.taste_memo && (
                            <p className="text-sm text-gray-600 mt-2 line-clamp-2">{record.taste_memo}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 기록 상세 모달 */}
              {selectedRecord && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto">
                    {/* 이미지 */}
                    {selectedRecord.photo_url ? (
                      <img
                        src={selectedRecord.photo_url}
                        alt={selectedRecord.recipe.title}
                        className="w-full aspect-video object-cover"
                      />
                    ) : (
                      <div className="w-full aspect-video bg-gray-100 flex items-center justify-center text-6xl">
                        🍽️
                      </div>
                    )}

                    <div className="p-6 space-y-4">
                      {/* 제목 및 날짜 */}
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{selectedRecord.recipe.title}</h3>
                        <p className="text-gray-500 mt-1">
                          {new Date(selectedRecord.cooked_at).toLocaleDateString("ko-KR", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                            weekday: "long",
                          })}
                        </p>
                      </div>

                      {/* 별점 */}
                      {selectedRecord.rating && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-1">맛 평가</p>
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <span
                                key={i}
                                className={`text-2xl ${i < selectedRecord.rating! ? "text-yellow-400" : "text-gray-200"}`}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 메모 */}
                      {selectedRecord.taste_memo && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-1">맛 메모</p>
                          <p className="text-gray-600">{selectedRecord.taste_memo}</p>
                        </div>
                      )}

                      {selectedRecord.improvement_memo && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-1">개선할 점</p>
                          <p className="text-gray-600">{selectedRecord.improvement_memo}</p>
                        </div>
                      )}

                      {selectedRecord.family_feedback && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-1">가족 피드백</p>
                          <p className="text-gray-600">{selectedRecord.family_feedback}</p>
                        </div>
                      )}

                      {/* 버튼 */}
                      <div className="flex gap-3 pt-4">
                        <button
                          onClick={() => router.push(`/recipes/${selectedRecord.recipe_id}`)}
                          className="flex-1 btn btn-secondary"
                        >
                          레시피 보기
                        </button>
                        <button
                          onClick={() => setSelectedRecord(null)}
                          className="flex-1 btn btn-primary"
                        >
                          닫기
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 통계 탭 */}
          {activeTab === "stats" && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { value: stats.total_cooked, label: "총 요리 횟수" },
                  { value: stats.average_rating ? stats.average_rating.toFixed(1) : "-", label: "평균 별점" },
                  { value: records.filter(r => r.photo_url).length, label: "다이어리 사진" },
                  { value: stats.most_cooked_count, label: "최다 요리 횟수" },
                ].map((item, i) => (
                  <div key={i} className="card p-6 text-center">
                    <p className="text-3xl font-bold text-gray-900">{item.value}</p>
                    <p className="text-sm text-gray-500 mt-1">{item.label}</p>
                  </div>
                ))}
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-gray-900 mb-4">요리 활동 요약</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-xl">
                      🍳
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">총 {stats.total_cooked}번의 요리를 완성했어요!</p>
                      <p className="text-sm text-gray-500">꾸준히 요리하고 계시네요</p>
                    </div>
                  </div>
                  {stats.average_rating && (
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-xl">
                        ⭐
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">평균 별점 {stats.average_rating.toFixed(1)}점</p>
                        <p className="text-sm text-gray-500">
                          {stats.average_rating >= 4.5 ? "최고의 요리사시네요!" :
                           stats.average_rating >= 4 ? "맛있는 요리를 만들고 계세요!" :
                           stats.average_rating >= 3 ? "점점 실력이 늘고 있어요!" :
                           "더 노력해봐요!"}
                        </p>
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
