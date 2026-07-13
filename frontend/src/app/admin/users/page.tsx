"use client";

import { useState, useEffect, useCallback } from "react";
import { Loading, Empty } from "@/components/ui";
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
      setUsers(result.users);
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

  const getGradeBadgeStyle = (grade: UserGrade) => {
    const styles: Record<UserGrade, string> = {
      bronze: "bg-amber-100 text-amber-800",
      silver: "bg-neutral-200 text-neutral-700",
      gold: "bg-yellow-100 text-yellow-800",
      platinum: "bg-cyan-100 text-cyan-800",
      diamond: "bg-purple-100 text-purple-800",
    };
    return styles[grade];
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">회원 관리</h2>
          <p className="text-sm text-neutral-500 mt-1">총 {total}명의 회원</p>
        </div>
      </div>

      {/* 검색 및 필터 */}
      <div className="flex gap-3 flex-wrap">
        <form onSubmit={handleSearch} className="flex-1 min-w-[200px] relative">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이메일 또는 사용자명 검색..."
            className="w-full px-4 py-2.5 pl-10 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 transition-colors"
          />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </form>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(0);
          }}
          className="px-4 py-2.5 border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:border-neutral-400 bg-white min-w-[120px]"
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
          className="px-4 py-2.5 border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:border-neutral-400 bg-white min-w-[120px]"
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
          <div className="border border-neutral-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">회원</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">이메일</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">역할</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">등급</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">상태</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">가입일</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 uppercase tracking-wider">작업</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, index) => (
                  <tr key={user.id} className={`hover:bg-neutral-50 transition-colors ${index !== users.length - 1 ? 'border-b border-neutral-100' : ''}`}>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {user.profile_image ? (
                          <img
                            src={user.profile_image}
                            alt=""
                            className="w-9 h-9 object-cover"
                          />
                        ) : (
                          <div className="w-9 h-9 bg-neutral-100 flex items-center justify-center text-sm font-medium text-neutral-600">
                            {user.username[0].toUpperCase()}
                          </div>
                        )}
                        <span className="font-medium text-neutral-900">{user.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-neutral-600">{user.email}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-medium ${
                        user.role === "admin"
                          ? "bg-neutral-900 text-white"
                          : "bg-neutral-100 text-neutral-600"
                      }`}>
                        {ROLE_LABELS[user.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-medium ${getGradeBadgeStyle(user.grade)}`}>
                        {GRADE_LABELS[user.grade]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 ${user.is_active ? 'bg-green-500' : 'bg-neutral-300'}`}></span>
                        <span className={`text-sm ${user.is_active ? 'text-green-600' : 'text-neutral-400'}`}>
                          {user.is_active ? "활성" : "비활성"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-neutral-500">
                      {new Date(user.created_at).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openEditModal(user)}
                          className="px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 transition-colors"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          className="px-2.5 py-1 text-xs font-medium text-red-500 hover:bg-red-50 transition-colors"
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
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-neutral-500">
                {page * limit + 1}-{Math.min((page + 1) * limit, total)} / {total}명
              </p>
              <div className="flex gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="px-3 py-1.5 text-sm border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:hover:bg-white transition-colors"
                >
                  이전
                </button>
                <div className="flex">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i;
                    } else if (page < 3) {
                      pageNum = i;
                    } else if (page > totalPages - 4) {
                      pageNum = totalPages - 5 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-8 py-1.5 text-sm border-y border-r first:border-l border-neutral-200 transition-colors ${
                          page === pageNum
                            ? 'bg-neutral-900 text-white border-neutral-900'
                            : 'text-neutral-600 hover:bg-neutral-50'
                        }`}
                      >
                        {pageNum + 1}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="px-3 py-1.5 text-sm border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:hover:bg-white transition-colors"
                >
                  다음
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* 수정 모달 */}
      {showModal && editingUser && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md mx-4">
            <div className="p-5 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">회원 정보 수정</h3>
                <p className="text-sm text-neutral-500 mt-0.5">{editingUser.username} ({editingUser.email})</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-neutral-400 hover:text-neutral-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-5">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">역할</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 bg-white"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">등급</label>
                <select
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 bg-white"
                >
                  {GRADES.map((grade) => (
                    <option key={grade} value={grade}>{GRADE_LABELS[grade]}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 accent-neutral-900"
                  />
                  <span className="text-sm text-neutral-700">활성 상태</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_verified}
                    onChange={(e) => setFormData({ ...formData, is_verified: e.target.checked })}
                    className="w-4 h-4 accent-neutral-900"
                  />
                  <span className="text-sm text-neutral-700">인증됨</span>
                </label>
              </div>
              <div className="flex gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2.5 border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2.5 bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                >
                  {isSubmitting ? "저장 중..." : "수정"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
