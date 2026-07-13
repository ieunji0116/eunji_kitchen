"use client";
import { useState, useEffect, useCallback } from "react";
import { Button, Input, Loading, Empty } from "@/components/ui";
import { adminApi } from "@/lib/api";
import { AdminIngredient, AdminIngredientCreate, ShoppingLink, ShoppingLinkCreate, ShopType, SHOP_LABELS, UNIT_OPTIONS } from "@/types";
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
const SHOP_OPTIONS: { value: ShopType; label: string }[] = [
  { value: "coupang", label: "쿠팡" },
  { value: "kurly", label: "마켓컬리" },
  { value: "naver", label: "네이버쇼핑" },
  { value: "offline", label: "오프라인 마트" },
];
const defaultFormData: AdminIngredientCreate = {
  name: "",
  category: "",
  serving_size: "100g",
  calories: null,
  carbohydrates: null,
  protein: null,
  fat: null,
  sodium: null,
  sugar: null,
  fiber: null,
  saturated_fat: null,
  cholesterol: null,
  price_per_unit: null,
  price_unit: "100g",
  default_unit: null,
};
const defaultLinkFormData: Omit<ShoppingLinkCreate, 'ingredient_id'> = {
  shop_type: "coupang",
  shop_name: "쿠팡",
  shop_url: "",
  product_name: "",
  price: undefined,
  quantity: undefined,
  unit: "g",
  is_active: true,
};
export default function AdminIngredientsPage() {
  const [ingredients, setIngredients] = useState<AdminIngredient[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(0);
  const limit = 20;
  // 재료 모달 상태
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminIngredient | null>(null);
  const [formData, setFormData] = useState<AdminIngredientCreate>(defaultFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showNutrition, setShowNutrition] = useState(false);
  // 쇼핑 링크 모달 상태
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkIngredient, setLinkIngredient] = useState<AdminIngredient | null>(null);
  const [shoppingLinks, setShoppingLinks] = useState<ShoppingLink[]>([]);
  const [isLoadingLinks, setIsLoadingLinks] = useState(false);
  const [showAddLinkForm, setShowAddLinkForm] = useState(false);
  const [linkFormData, setLinkFormData] = useState(defaultLinkFormData);
  const [isSubmittingLink, setIsSubmittingLink] = useState(false);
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
    setFormData(defaultFormData);
    setShowNutrition(false);
    setShowModal(true);
  };
  const openEditModal = (item: AdminIngredient) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      category: item.category || "",
      serving_size: item.serving_size || "100g",
      calories: item.calories,
      carbohydrates: item.carbohydrates,
      protein: item.protein,
      fat: item.fat,
      sodium: item.sodium,
      sugar: item.sugar,
      fiber: item.fiber,
      saturated_fat: item.saturated_fat,
      cholesterol: item.cholesterol,
      price_per_unit: item.price_per_unit,
      price_unit: item.price_unit || "100g",
      default_unit: item.default_unit,
    });
    setShowNutrition(!!(item.calories || item.protein || item.carbohydrates || item.fat));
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
  const updateNutrition = (field: keyof AdminIngredientCreate, value: string) => {
    const numValue = value === "" ? null : parseFloat(value);
    setFormData({ ...formData, [field]: numValue });
  };
  const hasNutritionInfo = (item: AdminIngredient) => {
    return !!(item.calories || item.protein || item.carbohydrates || item.fat);
  };
  // 쇼핑 링크 관련 함수들
  const openLinkModal = async (item: AdminIngredient) => {
    setLinkIngredient(item);
    setShowLinkModal(true);
    setShowAddLinkForm(false);
    setLinkFormData(defaultLinkFormData);
    await loadShoppingLinks(item.id);
  };
  const loadShoppingLinks = async (ingredientId: number) => {
    setIsLoadingLinks(true);
    try {
      const links = await adminApi.getIngredientShoppingLinks(ingredientId);
      setShoppingLinks(links);
    } catch (err) {
      console.error("쇼핑 링크 로드 실패:", err);
      setShoppingLinks([]);
    } finally {
      setIsLoadingLinks(false);
    }
  };
  const handleShopTypeChange = (shopType: ShopType) => {
    const shopLabel = SHOP_OPTIONS.find(o => o.value === shopType)?.label || shopType;
    setLinkFormData({
      ...linkFormData,
      shop_type: shopType,
      shop_name: shopLabel,
      shop_url: shopType === "offline" ? "-" : linkFormData.shop_url === "-" ? "" : linkFormData.shop_url,
    });
  };
  const isOfflineShop = linkFormData.shop_type === "offline";
  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkIngredient || (!isOfflineShop && !linkFormData.shop_url.trim())) return;
    setIsSubmittingLink(true);
    try {
      await adminApi.createShoppingLink({
        ingredient_id: linkIngredient.id,
        ...linkFormData,
        shop_url: isOfflineShop ? "-" : linkFormData.shop_url,
      });
      setShowAddLinkForm(false);
      setLinkFormData(defaultLinkFormData);
      await loadShoppingLinks(linkIngredient.id);
    } catch (err: any) {
      alert(err.message || "링크 추가 중 오류가 발생했습니다");
    } finally {
      setIsSubmittingLink(false);
    }
  };
  const handleDeleteLink = async (linkId: number) => {
    if (!confirm("이 쇼핑 링크를 삭제하시겠습니까?")) return;
    try {
      await adminApi.deleteShoppingLink(linkId);
      if (linkIngredient) {
        await loadShoppingLinks(linkIngredient.id);
      }
    } catch (err: any) {
      alert(err.message || "링크 삭제 중 오류가 발생했습니다");
    }
  };
  const totalPages = Math.ceil(total / limit);
  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">재료 관리</h2>
          <p className="text-sm text-neutral-500 mt-1">총 {total}개의 재료</p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
        >
          + 재료 추가
        </button>
      </div>

      {/* 검색 및 필터 */}
      <div className="flex gap-3">
        <form onSubmit={handleSearch} className="flex-1 relative">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="재료명으로 검색..."
            className="w-full px-4 py-2.5 pl-10 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 transition-colors"
          />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </form>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(0);
          }}
          className="px-4 py-2.5 border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:border-neutral-400 bg-white min-w-[140px]"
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
          <div className="border border-neutral-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">재료명</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">카테고리</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">금액</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">칼로리</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">등록일</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-500 uppercase tracking-wider">작업</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((item, index) => (
                  <tr key={item.id} className={`hover:bg-neutral-50 transition-colors ${index !== ingredients.length - 1 ? 'border-b border-neutral-100' : ''}`}>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-neutral-900">{item.name}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      {item.category ? (
                        <span className="inline-flex px-2 py-0.5 text-xs font-medium bg-neutral-100 text-neutral-600">
                          {item.category}
                        </span>
                      ) : (
                        <span className="text-neutral-300">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {item.price_per_unit ? (
                        <span className="text-sm font-medium text-neutral-900">
                          {item.price_per_unit.toLocaleString()}원
                          <span className="text-neutral-400 font-normal">/{item.price_unit || "100g"}</span>
                        </span>
                      ) : (
                        <span className="text-neutral-300">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {hasNutritionInfo(item) ? (
                        <span className="text-sm font-medium text-neutral-900">
                          {item.calories}<span className="text-neutral-400 font-normal text-xs ml-0.5">kcal</span>
                        </span>
                      ) : (
                        <span className="text-neutral-300">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-neutral-500">
                      {new Date(item.created_at).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openLinkModal(item)}
                          className="px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 transition-colors"
                        >
                          링크
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          className="px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 transition-colors"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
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
                {page * limit + 1}-{Math.min((page + 1) * limit, total)} / {total}개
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
      {/* 재료 추가/수정 모달 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-neutral-200 sticky top-0 bg-white flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">
                {editingItem ? "재료 수정" : "새 재료 추가"}
              </h3>
              <button
                type="button"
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
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">재료명</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="예: 양파"
                  required
                  className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">카테고리</label>
                <select
                  value={formData.category || ""}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 bg-white"
                >
                  <option value="">선택안함</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* 영양정보 토글 */}
              <div className="border-t border-neutral-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowNutrition(!showNutrition)}
                  className="flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-neutral-900 transition-colors"
                >
                  <svg className={`w-4 h-4 transition-transform ${showNutrition ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                  영양정보 (100g 기준)
                  <span className="text-xs text-neutral-400 font-normal">선택사항</span>
                </button>
                {showNutrition && (
                  <div className="mt-4 space-y-3 bg-neutral-50 p-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">칼로리 (kcal)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.calories ?? ""}
                          onChange={(e) => updateNutrition("calories", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">탄수화물 (g)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.carbohydrates ?? ""}
                          onChange={(e) => updateNutrition("carbohydrates", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">단백질 (g)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.protein ?? ""}
                          onChange={(e) => updateNutrition("protein", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">지방 (g)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.fat ?? ""}
                          onChange={(e) => updateNutrition("fat", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">나트륨 (mg)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.sodium ?? ""}
                          onChange={(e) => updateNutrition("sodium", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">당류 (g)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.sugar ?? ""}
                          onChange={(e) => updateNutrition("sugar", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">식이섬유 (g)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.fiber ?? ""}
                          onChange={(e) => updateNutrition("fiber", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">포화지방 (g)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.saturated_fat ?? ""}
                          onChange={(e) => updateNutrition("saturated_fat", e.target.value)}
                          className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">콜레스테롤 (mg)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={formData.cholesterol ?? ""}
                        onChange={(e) => updateNutrition("cholesterol", e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                        placeholder="0"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3 pt-5 border-t border-neutral-100">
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
                  {isSubmitting ? "저장 중..." : editingItem ? "수정" : "추가"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* 쇼핑 링크 관리 모달 */}
      {showLinkModal && linkIngredient && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-neutral-200 sticky top-0 bg-white flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">쇼핑 링크 관리</h3>
                <p className="text-sm text-neutral-500 mt-0.5">{linkIngredient.name}</p>
              </div>
              <button
                onClick={() => setShowLinkModal(false)}
                className="text-neutral-400 hover:text-neutral-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5">
              {/* 링크 목록 */}
              {isLoadingLinks ? (
                <Loading text="링크를 불러오는 중..." />
              ) : shoppingLinks.length === 0 && !showAddLinkForm ? (
                <div className="text-center py-10 text-neutral-400">
                  <svg className="w-12 h-12 mx-auto mb-3 text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                  <p className="text-sm">등록된 쇼핑 링크가 없습니다</p>
                </div>
              ) : (
                <div className="space-y-2 mb-5">
                  {shoppingLinks.map((link) => (
                    <div
                      key={link.id}
                      className="flex items-center justify-between p-4 border border-neutral-200 hover:border-neutral-300 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex px-2 py-0.5 text-xs font-medium bg-neutral-900 text-white">
                            {SHOP_LABELS[link.shop_type] || link.shop_name}
                          </span>
                          {link.product_name && (
                            <span className="text-sm font-medium text-neutral-700">{link.product_name}</span>
                          )}
                          {!link.is_active && (
                            <span className="px-2 py-0.5 bg-neutral-100 text-neutral-500 text-xs">비활성</span>
                          )}
                        </div>
                        {link.shop_type !== "offline" && link.shop_url && link.shop_url !== "-" ? (
                          <div className="text-xs text-neutral-400 mt-1.5 truncate">
                            <a href={link.shop_url} target="_blank" rel="noopener noreferrer" className="hover:text-neutral-600 transition-colors">
                              {link.shop_url}
                            </a>
                          </div>
                        ) : link.shop_type === "offline" && (
                          <div className="text-xs text-neutral-400 mt-1.5">오프라인 구매</div>
                        )}
                        {(link.price || link.quantity) && (
                          <div className="text-sm mt-1.5">
                            {link.price && <span className="font-semibold text-neutral-900">{link.price.toLocaleString()}원</span>}
                            {link.quantity && link.unit && (
                              <span className="text-neutral-400 ml-1">/ {link.quantity}{link.unit}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteLink(link.id)}
                        className="ml-4 px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 transition-colors"
                      >
                        삭제
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {/* 링크 추가 폼 */}
              {showAddLinkForm ? (
                <form onSubmit={handleAddLink} className="border-t border-neutral-200 pt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">쇼핑몰</label>
                      <select
                        value={linkFormData.shop_type}
                        onChange={(e) => handleShopTypeChange(e.target.value as ShopType)}
                        className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 bg-white"
                      >
                        {SHOP_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">상품명 <span className="text-neutral-400 font-normal">(선택)</span></label>
                      <input
                        type="text"
                        value={linkFormData.product_name || ""}
                        onChange={(e) => setLinkFormData({ ...linkFormData, product_name: e.target.value })}
                        className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                        placeholder="예: 양파 1kg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                      상품 링크 (URL)
                      {isOfflineShop && <span className="ml-1 text-neutral-400 font-normal">- 오프라인 마트는 링크 불필요</span>}
                    </label>
                    <input
                      type={isOfflineShop ? "text" : "url"}
                      value={isOfflineShop ? "" : linkFormData.shop_url}
                      onChange={(e) => setLinkFormData({ ...linkFormData, shop_url: e.target.value })}
                      className={`w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 ${isOfflineShop ? "bg-neutral-100 text-neutral-400 cursor-not-allowed" : ""}`}
                      placeholder={isOfflineShop ? "오프라인 마트는 링크가 필요없습니다" : "https://..."}
                      disabled={isOfflineShop}
                      required={!isOfflineShop}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">가격 (원)</label>
                      <input
                        type="number"
                        value={linkFormData.price ?? ""}
                        onChange={(e) => setLinkFormData({ ...linkFormData, price: e.target.value ? parseInt(e.target.value) : undefined })}
                        className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">수량</label>
                      <input
                        type="number"
                        step="0.01"
                        value={linkFormData.quantity ?? ""}
                        onChange={(e) => setLinkFormData({ ...linkFormData, quantity: e.target.value ? parseFloat(e.target.value) : undefined })}
                        className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400"
                        placeholder="예: 500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">단위</label>
                      <select
                        value={linkFormData.unit || "g"}
                        onChange={(e) => setLinkFormData({ ...linkFormData, unit: e.target.value })}
                        className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:border-neutral-400 bg-white"
                      >
                        {UNIT_OPTIONS.map((unit) => (
                          <option key={unit} value={unit}>{unit}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddLinkForm(false);
                        setLinkFormData(defaultLinkFormData);
                      }}
                      className="flex-1 px-4 py-2.5 border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingLink}
                      className="flex-1 px-4 py-2.5 bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                    >
                      {isSubmittingLink ? "추가 중..." : "추가"}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setShowAddLinkForm(true)}
                  className="w-full px-4 py-3 border border-dashed border-neutral-300 text-sm font-medium text-neutral-500 hover:border-neutral-400 hover:text-neutral-700 hover:bg-neutral-50 transition-colors"
                >
                  + 쇼핑 링크 추가
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}