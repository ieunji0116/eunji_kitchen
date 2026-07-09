"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button, Loading, Empty, Card, CardContent } from "@/components/ui";
import { cookingApi } from "@/lib/api";
import { CookingRecord } from "@/types";

export default function RecordsPage() {
  const [records, setRecords] = useState<CookingRecord[]>([]);
  const [stats, setStats] = useState<{
    total_cooked: number;
    average_rating: number | null;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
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

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}월 ${date.getDate()}일`;
  };

  const renderStars = (rating: number | null) => {
    if (!rating) return null;
    return "⭐".repeat(rating);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">요리 기록</h1>

      {/* 통계 */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm text-center">
            <p className="text-gray-500 text-sm mb-1">총 요리 횟수</p>
            <p className="text-3xl font-bold text-primary-600">{stats.total_cooked}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm text-center">
            <p className="text-gray-500 text-sm mb-1">평균 평점</p>
            <p className="text-3xl font-bold text-primary-600">
              {stats.average_rating ? `${stats.average_rating} ⭐` : "-"}
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <Loading text="요리 기록을 불러오는 중..." />
      ) : records.length === 0 ? (
        <Empty
          icon="📝"
          title="아직 요리 기록이 없어요"
          description="요리 모드에서 요리를 완료하면 기록이 남아요!"
        />
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <Card key={record.id}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  {/* 사진 */}
                  <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
                    {record.photo_url ? (
                      <img
                        src={record.photo_url}
                        alt={record.recipe.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl">🍳</span>
                    )}
                  </div>

                  {/* 정보 */}
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <Link
                          href={`/recipes/${record.recipe_id}`}
                          className="font-semibold text-gray-800 hover:text-primary-600"
                        >
                          {record.recipe.title}
                        </Link>
                        <p className="text-sm text-gray-500">{formatDate(record.cooked_at)}</p>
                      </div>
                      {record.rating && (
                        <span className="text-sm">{renderStars(record.rating)}</span>
                      )}
                    </div>

                    {/* 메모 */}
                    {record.taste_memo && (
                      <p className="mt-2 text-sm text-gray-600">
                        💬 {record.taste_memo}
                      </p>
                    )}

                    {record.improvement_memo && (
                      <p className="mt-1 text-sm text-primary-600">
                        💡 {record.improvement_memo}
                      </p>
                    )}

                    {record.family_feedback && (
                      <p className="mt-1 text-sm text-green-600">
                        👨‍👩‍👧 {record.family_feedback}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
