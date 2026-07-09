"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button, Input, Loading, Empty } from "@/components/ui";
import { adminApi, ingredientsApi } from "@/lib/api";
import { ShoppingLink, ShopType, SHOP_LABELS } from "@/types";

const SHOP_TYPES: ShopType[] = ["coupang", "kurly", "naver", "emart", "homeplus", "other"];

interface IngredientOption {
  id: number;
  name: string;
  category?: string | null;
}

export default function AdminShoppingLinksPage() {
  const [links, setLinks] = useState<ShoppingLink[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const limit = 20;

  // 모달 상태
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingLink | null>(null);
  const [formData, setFormData] = useState({
    ingredient_id: 0,
    shop_type: "coupang" as ShopType,
    shop_name: "쿠팡",
    shop_url: "",
    product_name: "",
    price: "",
    unit: "",
    is_active: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 재료 검색 관련
  const [ingredientSearch, setIngredientSearch] = useState("");
  const [ingredientSuggestions, setIngredientSuggestions] = useState<IngredientOption[]>([]);
  const [showIngredientDropdown, setShowIngredientDropdown] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<IngredientOption | null>(null);
  const ingredientInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await adminApi.getShoppingLinks({
        skip: page * limit,
        limit,
        search: search || undefined,
      });
      setLinks(result.items);
      setTotal(result.total);
    } catch (err) {
      console.error("쇼핑 링크 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 재료 검색
  useEffect(() => {
    const searchIngredients = async () => {
      if (ingredientSearch.length < 1) {
        setIngredientSuggestions([]);
        return;
      }
      try {
        const results = await ingredientsApi.search(ingredientSearch);
        setIngredientSuggestions(results);
      } catch (err) {
        console.error("재료 검색 실패:", err);
      }
    };

    const debounce = setTimeout(searchIngredients, 200);
    return () => clearTimeout(debounce);
  }, [ingredientSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadData();
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      ingredient_id: 0,
      shop_type: "coupang",
      shop_name: "쿠팡",
      shop_url: "",
      product_name: "",
      price: "",
      unit: "",
      is_active: true,
    });
    setIngredientSearch("");
    setSelectedIngredient(null);
    setShowModal(true);
  };

  const openEditModal = (item: ShoppingLink) => {
    setEditingItem(item);
    setFormData({
      ingredient_id: item.ingredient_id,
      shop_type: item.shop_type,
      shop_name: item.shop_name,
      shop_url: item.shop_url,
      product_name: item.product_name || "",
      price: item.price?.toString() || "",
      unit: item.unit || "",
      is_active: item.is_active,
    });
    setIngredientSearch(item.ingredient_name || "");
    setSelectedIngredient({ id: item.ingredient_id, name: item.ingredient_name || "" });
    setShowModal(true);
  };

  const handleSelectIngredient = (ingredient: IngredientOption) => {
    setSelectedIngredient(ingredient);
    setIngredientSearch(ingredient.name);
    setFormData({ ...formData, ingredient_id: ingredient.id });
    setShowIngredientDropdown(false);
  };

  const handleShopTypeChange = (shopType: ShopType) => {
    setFormData({
      ...formData,
      shop_type: shopType,
      shop_name: SHOP_LABELS[shopType],
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ingredient_id || !formData.shop_url) {
      alert("재료와 URL은 필수입니다");
      return;
    }

    setIsSubmitting(true);
    try {
      const submitData = {
        ...formData,
        price: formData.price ? parseFloat(formData.price) : undefined,
      };

      if (editingItem) {
        await adminApi.updateShoppingLink(editingItem.id, submitData);
      } else {
        await adminApi.createShoppingLink(submitData as any);
      }
      setShowModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || "저장 중 오류가 발생했습니다");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: ShoppingLink) => {
    if (!confirm(`이 쇼핑 링크를 삭제하시겠습니까?`)) {
      return;
    }

    try {
      await adminApi.deleteShoppingLink(item.id);
      loadData();
    } catch (err: any) {
      alert(err.message || "삭제 중 오류가 발생했습니다");
    }
  };

  const totalPages = Math.ceil(total / limit);

  const getShopBadgeColor = (shopType: ShopType) => {
    const colors: Record<ShopType, string> = {
      coupang: "bg-red-100 text-red-700",
      kurly: "bg-purple-100 text-purple-700",
      naver: "bg-green-100 text-green-700",
      emart: "bg-yellow-100 text-yellow-700",
      homeplus: "bg-orange-100 text-orange-700",
      other: "bg-gray-100 text-gray-700",
    };
    return colors[shopType] || colors.other;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">쇼핑 링크 관리</h2>
        <Button onClick={openCreateModal}>+ 링크 추가</Button>
      </div>

      {/* 검색 */}
      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="재료명으로 검색..."
          className="flex-1 max-w-md"
        />
        <Button type="submit" variant="secondary">검색</Button>
      </form>

      {/* 테이블 */}
      {isLoading ? (
        <Loading text="쇼핑 링크를 불러오는 중..." />
      ) : links.length === 0 ? (
        <Empty
          icon="🛒"
          title="등록된 쇼핑 링크가 없습니다"
          description="쇼핑 링크를 추가해보세요"
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">재료</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">쇼핑몰</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">상품명</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">가격</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">상태</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">작업</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {links.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {item.ingredient_name || `ID: ${item.ingredient_id}`}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${getShopBadgeColor(item.shop_type)}`}>
                        {item.shop_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">
                      {item.product_name || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {item.price ? (
                        <span className="font-medium">
                          {Number(item.price).toLocaleString()}원
                          {item.unit && <span className="text-gray-500 ml-1">/ {item.unit}</span>}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {item.is_active ? (
                        <span className="text-green-600">활성</span>
                      ) : (
                        <span className="text-red-600">비활성</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-2">
                        <a
                          href={item.shop_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-500 hover:text-gray-700 text-sm"
                        >
                          링크
                        </a>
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
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b">
              <h3 className="text-lg font-bold">
                {editingItem ? "쇼핑 링크 수정" : "쇼핑 링크 추가"}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {/* 재료 검색 */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  재료 *
                </label>
                <input
                  ref={ingredientInputRef}
                  type="text"
                  value={ingredientSearch}
                  onChange={(e) => {
                    setIngredientSearch(e.target.value);
                    setSelectedIngredient(null);
                    setFormData({ ...formData, ingredient_id: 0 });
                  }}
                  onFocus={() => setShowIngredientDropdown(true)}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="재료를 검색하세요"
                  required
                />
                {selectedIngredient && (
                  <span className="absolute right-3 top-8 text-green-500 text-sm">
                    ID: {selectedIngredient.id}
                  </span>
                )}
                {showIngredientDropdown && ingredientSuggestions.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {ingredientSuggestions.map((ing) => (
                      <button
                        key={ing.id}
                        type="button"
                        onClick={() => handleSelectIngredient(ing)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-100"
                      >
                        {ing.name}
                        {ing.category && (
                          <span className="text-xs text-gray-400 ml-2">{ing.category}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 쇼핑몰 선택 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  쇼핑몰 *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SHOP_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleShopTypeChange(type)}
                      className={`px-3 py-2 rounded-lg border text-sm transition ${
                        formData.shop_type === type
                          ? `${getShopBadgeColor(type)} border-current`
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {SHOP_LABELS[type]}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="상품 URL *"
                value={formData.shop_url}
                onChange={(e) => setFormData({ ...formData, shop_url: e.target.value })}
                placeholder="https://..."
                required
              />

              <Input
                label="상품명"
                value={formData.product_name}
                onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                placeholder="예: [생 양파] 국내산 양파 3kg"
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="가격 (원)"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="예: 5900"
                />
                <Input
                  label="단위"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="예: 1kg"
                />
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">활성화</span>
              </label>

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
