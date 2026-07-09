"use client";

import { useState, useEffect, useCallback } from "react";
import { Button, Input, Loading, Empty } from "@/components/ui";
import { adminApi } from "@/lib/api";
import { User, GRADE_LABELS, ROLE_LABELS, UserGrade, UserRole } from "@/types";

const GRADES: UserGrade[] = ["bronze", "silver", "gold", "platinum", "diamond"];
const ROLES: UserRole[] = ["user", "admin"];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [page, setPage] = useState(0);
  const limit = 20;

  // 모달 상태
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    role: "user",
    grade: "bronze",
    is_active: true,
    is_verified: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await adminApi.getUsers({
        skip: page * limit,
        limit,
        search: search || undefined,
        role: roleFilter || undefined,
        grade: gradeFilter || undefined,
      });
      setUsers(result.items);
      setTotal(result.total);
    } catch (err) {
      console.error("회원 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  }, [page, search, roleFilter, gradeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadData();
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormData({
      role: user.role,
      grade: user.grade,
      is_active: user.is_active,
      is_verified: user.is_verified,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setIsSubmitting(true);
    try {
      await adminApi.updateUser(editingUser.id, formData);
      setShowModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || "저장 중 오류가 발생했습니다");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (user: User) => {
    if (!confirm(`"${user.username}" 회원을 삭제하시겠습니까?\n관련된 모든 데이터가 삭제됩니다.`)) {
      return;
    }

    try {
      await adminApi.deleteUser(user.id);
      loadData();
    } catch (err: any) {
      alert(err.message || "삭제 중 오류가 발생했습니다");
    }
  };

  const totalPages = Math.ceil(total / limit);

  const getGradeBadgeColor = (grade: UserGrade) => {
    const colors: Record<UserGrade, string> = {
      bronze: "bg-amber-100 text-amber-700",
      silver: "bg-gray-200 text-gray-700",
      gold: "bg-yellow-100 text-yellow-700",
      platinum: "bg-cyan-100 text-cyan-700",
      diamond: "bg-purple-100 text-purple-700",
    };
    return colors[grade];
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">회원 관리</h2>
        <span className="text-sm text-gray-500">총 {total}명</span>
      </div>

      {/* 검색 및 필터 */}
      <div className="flex gap-4 mb-6 flex-wrap">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-[200px]">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이메일/사용자명 검색..."
            className="flex-1"
          />
          <Button type="submit" variant="secondary">검색</Button>
        </form>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 border rounded-lg"
        >
          <option value="">전체 역할</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>{ROLE_LABELS[role]}</option>
          ))}
        </select>
        <select
          value={gradeFilter}
          onChange={(e) => {
            setGradeFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 border rounded-lg"
        >
          <option value="">전체 등급</option>
          {GRADES.map((grade) => (
            <option key={grade} value={grade}>{GRADE_LABELS[grade]}</option>
          ))}
        </select>
      </div>

      {/* 테이블 */}
      {isLoading ? (
        <Loading text="회원을 불러오는 중..." />
      ) : users.length === 0 ? (
        <Empty
          icon="👥"
          title="회원이 없습니다"
          description="검색 조건을 변경해보세요"
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">ID</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">사용자명</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">이메일</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">역할</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">등급</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">상태</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">가입일</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">작업</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-500">{user.id}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {user.profile_image ? (
                          <img
                            src={user.profile_image}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-500">
                            {user.username[0].toUpperCase()}
                          </div>
                        )}
                        <span className="font-medium text-gray-900">{user.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded text-xs ${
                        user.role === "admin"
                          ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-600"
                      }`}>
                        {ROLE_LABELS[user.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded text-xs ${getGradeBadgeColor(user.grade)}`}>
                        {GRADE_LABELS[user.grade]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {user.is_active ? (
                        <span className="text-green-600">활성</span>
                      ) : (
                        <span className="text-red-600">비활성</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(user.created_at).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => openEditModal(user)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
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

      {/* 수정 모달 */}
      {showModal && editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="p-4 border-b">
              <h3 className="text-lg font-bold">회원 정보 수정</h3>
              <p className="text-sm text-gray-500 mt-1">{editingUser.username} ({editingUser.email})</p>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">역할</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">등급</label>
                <select
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {GRADES.map((grade) => (
                    <option key={grade} value={grade}>{GRADE_LABELS[grade]}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">활성 상태</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_verified}
                    onChange={(e) => setFormData({ ...formData, is_verified: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">인증됨</span>
                </label>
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
                  수정
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
