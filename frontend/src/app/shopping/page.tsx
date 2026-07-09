"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button, Loading, Empty, Card, CardContent } from "@/components/ui";
import { shoppingApi } from "@/lib/api";
import { ShoppingListSummary } from "@/types";

export default function ShoppingListsPage() {
  const [lists, setLists] = useState<ShoppingListSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadLists();
  }, []);

  const loadLists = async () => {
    try {
      const data = await shoppingApi.getAll();
      setLists(data);
    } catch (err) {
      console.error("목록 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("이 장보기 목록을 삭제하시겠습니까?")) return;
    try {
      await shoppingApi.delete(id);
      loadLists();
    } catch (err) {
      alert("삭제 중 오류가 발생했습니다");
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">장보기 목록</h1>
        <Link href="/meal-plans">
          <Button variant="outline">📅 식단표에서 생성</Button>
        </Link>
      </div>

      {isLoading ? (
        <Loading text="목록을 불러오는 중..." />
      ) : lists.length === 0 ? (
        <Empty
          icon="🛒"
          title="장보기 목록이 없어요"
          description="식단표에서 장보기 목록을 생성해보세요!"
        />
      ) : (
        <div className="space-y-4">
          {lists.map((list) => (
            <Card key={list.id} hover>
              <CardContent className="p-4">
                <div className="flex justify-between items-center">
                  <Link href={`/shopping/${list.id}`} className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">
                        {list.is_completed ? "✅" : "🛒"}
                      </span>
                      <div>
                        <h3 className="font-semibold text-gray-800">{list.name}</h3>
                        <p className="text-sm text-gray-500">
                          {list.checked_items} / {list.total_items} 완료
                        </p>
                      </div>
                    </div>
                  </Link>

                  {/* 진행률 바 */}
                  <div className="w-24 mx-4">
                    <div className="h-2 bg-gray-200 rounded-full">
                      <div
                        className={`h-full rounded-full ${
                          list.is_completed ? "bg-green-500" : "bg-primary-500"
                        }`}
                        style={{
                          width: `${(list.checked_items / list.total_items) * 100 || 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(list.id)}
                    className="text-gray-400 hover:text-red-500 p-2"
                  >
                    🗑️
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
