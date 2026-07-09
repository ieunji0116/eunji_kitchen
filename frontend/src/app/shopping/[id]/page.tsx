"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { Button, Loading } from "@/components/ui";
import { shoppingApi } from "@/lib/api";
import { ShoppingItemsByCategory } from "@/types";

interface ShoppingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function ShoppingDetailPage({ params }: ShoppingDetailPageProps) {
  const { id } = use(params);
  const [data, setData] = useState<{
    id: number;
    name: string;
    is_completed: boolean;
    categories: ShoppingItemsByCategory[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const result = await shoppingApi.getGrouped(Number(id));
      setData(result);
    } catch (err) {
      console.error("데이터 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleItem = async (itemId: number) => {
    try {
      await shoppingApi.toggleItem(itemId);
      loadData();
    } catch (err) {
      console.error("토글 실패:", err);
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      "채소코너": "🥬",
      "정육코너": "🥩",
      "수산코너": "🐟",
      "유제품": "🥛",
      "양념/소스": "🧂",
      "면/곡류": "🍚",
      "냉동식품": "🧊",
      "음료": "🥤",
      "기타": "📦",
    };
    return icons[category] || "📦";
  };

  if (isLoading) {
    return <Loading text="장보기 목록을 불러오는 중..." />;
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">목록을 찾을 수 없습니다</p>
        <Link href="/shopping">
          <Button variant="outline" className="mt-4">
            목록으로 돌아가기
          </Button>
        </Link>
      </div>
    );
  }

  const totalItems = data.categories.reduce((acc, cat) => acc + cat.items.length, 0);
  const checkedItems = data.categories.reduce(
    (acc, cat) => acc + cat.items.filter((i) => i.is_checked).length,
    0
  );

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/shopping">
          <Button variant="ghost" size="sm">
            ← 목록
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{data.name}</h1>
          <p className="text-gray-500">
            {checkedItems} / {totalItems} 완료
          </p>
        </div>
      </div>

      {/* 진행률 */}
      <div className="h-3 bg-gray-200 rounded-full mb-8">
        <div
          className="h-full bg-primary-500 rounded-full transition-all duration-300"
          style={{ width: `${(checkedItems / totalItems) * 100 || 0}%` }}
        />
      </div>

      {/* 카테고리별 목록 */}
      <div className="space-y-6">
        {data.categories.map((category) => (
          <div key={category.category} className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <h2 className="font-semibold text-gray-800">
                {getCategoryIcon(category.category)} {category.category}
              </h2>
            </div>
            <ul className="divide-y">
              {category.items.map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.is_checked}
                      onChange={() => handleToggleItem(item.id)}
                      className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span
                      className={`flex-1 ${
                        item.is_checked ? "line-through text-gray-400" : "text-gray-800"
                      }`}
                    >
                      {item.name}
                    </span>
                    {(item.quantity || item.unit) && (
                      <span className="text-gray-500 text-sm">
                        {item.quantity}
                        {item.unit && ` ${item.unit}`}
                      </span>
                    )}
                    {item.is_in_fridge && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                        냉장고에 있음
                      </span>
                    )}
                  </label>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
