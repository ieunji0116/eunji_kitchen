"use client";

import { useState, useEffect, useCallback } from "react";
import { Button, Input, Loading, Empty } from "@/components/ui";
import { adminApi } from "@/lib/api";
import { AdminIngredient } from "@/types";

const CATEGORIES = [
  "채소",
  "육류",
  "해산물",
  "유제품",
  "양념",
  "곡류/면",
  "과일",
  "두부/콩",
  "기타",
];

export default function AdminIngredientsPage() {
  const [ingredients, setIngredients] = useState<AdminIngredient[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(0);
  const limit = 20;

  // 모달 상태
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminIngredient | null>(null);
  const [formData, setFormData] = useState({ name: "", category: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await adminApi.getIngredients({
        skip: page * limit,
        limit,
        search: search || undefined,
        category: categoryFilter || undefined,
      });
      setIngredients(result.items);
      setTotal(result.total);
    } catch (err) {
      console.error("재료 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  }, [page, search, categoryFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadData();
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({ name: "", category: "" });
    setShowModal(true);
  };

  const openEditModal = (item: AdminIngredient) => {
    setEditingItem(item);
    setFormData({ name: item.name, category: item.category || "" });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingItem) {
        await adminApi.updateIngredient(editingItem.id, formData);
      } else {
        await adminApi.createIngredient(formData);
      }
      setShowModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || "저장 중 오류가 발생했습니다");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: AdminIngredient) => {
    if (!confirm(`"${item.name}" 재료를 삭제하시겠습니까?\n연결된 데이터가 있으면 삭제되지 않을 수 있습니다.`)) {
      return;
    }

    try {
      await adminApi.deleteIngredient(item.id);
      loadData();
    } catch (err: any) {
      alert(err.message || "삭제 중 오류가 발생했습니다");
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">재료 관리</h2>
        <Button onClick={openCreateModal}>+ 재료 추가</Button>
      </div>

      {/* 검색 및 필터 */}
      <div className="flex gap-4 mb-6">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="재료명 검색..."
            className="flex-1"
          />
          <Button type="submit" variant="secondary">검색</Button>
        </form>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 border rounded-lg"
        >
          <option value="">전체 카테고리</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* 테이블 */}
      {isLoading ? (
        <Loading text="재료를 불러오는 중..." />
      ) : ingredients.length === 0 ? (
        <Empty
          icon="🥬"
          title="등록된 재료가 없습니다"
          description="재료를 추가해보세요"
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">ID</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">재료명</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">카테고리</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">등록일</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">작업</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ingredients.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-500">{item.id}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{item.name}</td>
                    <td className="px-4 py-3 text-sm">
                      {item.category && (
                        <span className="px-2 py-1 bg-gray-100 rounded text-gray-600">
                          {item.category}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(item.created_at).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => openEditModal(item)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 페이지네이션 */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                이전
              </Button>
              <span className="px-4 py-2 text-sm text-gray-600">
                {page + 1} / {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
              >
                다음
              </Button>
            </div>
          )}
        </>
      )}

      {/* 모달 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="p-4 border-b">
              <h3 className="text-lg font-bold">
                {editingItem ? "재료 수정" : "재료 추가"}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <Input
                label="재료명"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="예: 양파"
                required
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  카테고리
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">선택안함</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowModal(false)}
                  className="flex-1"
                >
                  취소
                </Button>
                <Button type="submit" isLoading={isSubmitting} className="flex-1">
                  {editingItem ? "수정" : "추가"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
