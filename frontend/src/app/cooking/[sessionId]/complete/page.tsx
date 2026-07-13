"use client";

import { use, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Loading } from "@/components/ui";
import { cookingApi } from "@/lib/api";

interface CookingCompletePageProps {
  params: { sessionId: string } | Promise<{ sessionId: string }>;
}

interface TimeStats {
  session_id: number;
  recipe_id: number;
  recipe_title: string | null;
  steps: Array<{
    step_id: number;
    step_number: number;
    description: string;
    step_started_at: string | null;
    step_ended_at: string | null;
    duration_seconds: number | null;
    duration_formatted: string | null;
  }>;
  total_duration_seconds: number;
  total_duration_formatted: string;
}

export default function CookingCompletePage({ params }: CookingCompletePageProps) {
  const router = useRouter();
  const resolvedParams = params instanceof Promise ? use(params) : params;
  const sessionId = Number(resolvedParams.sessionId);

  const [timeStats, setTimeStats] = useState<TimeStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showRecord, setShowRecord] = useState(true);
  const [rating, setRating] = useState<number>(0);
  const [memo, setMemo] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadTimeStats();
  }, [sessionId]);

  const loadTimeStats = async () => {
    try {
      const data = await cookingApi.getSessionTimeStats(sessionId);
      setTimeStats(data);
    } catch (err) {
      console.error("시간 통계 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 파일 크기 제한 (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert("이미지 크기는 5MB 이하여야 합니다.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveRecord = async () => {
    if (!timeStats) return;
    setIsSaving(true);
    try {
      await cookingApi.createRecord({
        recipe_id: timeStats.recipe_id,
        session_id: sessionId,
        rating: rating > 0 ? rating : undefined,
        taste_memo: memo || undefined,
        photo_url: photoUrl || undefined,
      });
      router.push(`/recipes/${timeStats.recipe_id}`);
    } catch (err) {
      console.error("기록 저장 실패:", err);
      alert("기록 저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}초`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins}분 ${secs}초` : `${mins}분`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Loading text="결과를 불러오는 중..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-500 to-green-700 p-6">
      <div className="max-w-2xl mx-auto">
        {/* 축하 헤더 */}
        <div className="text-center text-white mb-8">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-3xl font-bold mb-2">요리 완료!</h1>
          {timeStats && (
            <p className="text-green-100">
              {timeStats.recipe_title || "맛있는 요리"}를 완성했어요
            </p>
          )}
        </div>

        {/* 시간 통계 카드 */}
        {timeStats && (
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span>⏱️</span>
              <span>조리 시간 기록</span>
            </h2>

            {/* 총 소요 시간 */}
            <div className="bg-green-50 rounded-xl p-4 mb-4 text-center">
              <p className="text-sm text-gray-600 mb-1">총 소요 시간</p>
              <p className="text-3xl font-bold text-green-600">
                {timeStats.total_duration_formatted || formatDuration(timeStats.total_duration_seconds)}
              </p>
            </div>

            {/* 단계별 시간 */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-600 mb-2">단계별 소요 시간</p>
              {timeStats.steps.map((step) => (
                <div
                  key={step.step_id}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-sm font-medium text-gray-600">
                      {step.step_number}
                    </span>
                    <span className="text-gray-700 text-sm line-clamp-1 max-w-[200px]">
                      {step.description}
                    </span>
                  </div>
                  <span className={`text-sm font-medium ${step.duration_seconds ? "text-gray-800" : "text-gray-400"}`}>
                    {step.duration_seconds
                      ? step.duration_formatted || formatDuration(step.duration_seconds)
                      : "측정 안함"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 요리 기록 입력 */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <button
            onClick={() => setShowRecord(!showRecord)}
            className="w-full flex items-center justify-between text-lg font-bold text-gray-800"
          >
            <span className="flex items-center gap-2">
              <span>📝</span>
              <span>요리 기록 남기기</span>
            </span>
            <span className="text-gray-400">{showRecord ? "▲" : "▼"}</span>
          </button>

          {showRecord && (
            <div className="mt-4 space-y-4">
              {/* 사진 업로드 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  요리 사진 (선택)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                {photoUrl ? (
                  <div className="relative">
                    <img
                      src={photoUrl}
                      alt="요리 사진"
                      className="w-full aspect-video object-cover rounded-lg"
                    />
                    <button
                      onClick={() => setPhotoUrl("")}
                      className="absolute top-2 right-2 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-black/70"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-video border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center gap-2 text-gray-500 hover:border-green-500 hover:text-green-600 transition"
                  >
                    <span className="text-4xl">📷</span>
                    <span className="text-sm">클릭하여 사진 추가</span>
                  </button>
                )}
              </div>

              {/* 별점 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  오늘의 맛은 어땠나요?
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      className={`text-3xl transition ${
                        star <= rating ? "text-yellow-400" : "text-gray-300"
                      } hover:scale-110`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              {/* 메모 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  요리 메모 (선택)
                </label>
                <textarea
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="오늘의 요리는 어땠나요? 다음에 개선할 점이 있나요?"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                  rows={3}
                />
              </div>

              <Button
                onClick={handleSaveRecord}
                isLoading={isSaving}
                className="w-full bg-green-500 hover:bg-green-600"
              >
                기록 저장하기
              </Button>
            </div>
          )}
        </div>

        {/* 버튼들 */}
        <div className="flex gap-3">
          {timeStats && (
            <Link href={`/recipes/${timeStats.recipe_id}`} className="flex-1">
              <Button variant="outline" className="w-full bg-white/90 hover:bg-white">
                레시피 보기
              </Button>
            </Link>
          )}
          <Link href="/" className="flex-1">
            <Button className="w-full bg-white/20 hover:bg-white/30 text-white border-white/50">
              홈으로
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
