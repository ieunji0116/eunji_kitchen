"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button, Loading, Empty } from "@/components/ui";
import { cartApi, ingredientsApi } from "@/lib/api";
import {
  CartItem,
  CartByStatus,
  CartCostPerServing,
  CartItemStatus,
  ShoppingLink,
  CART_STATUS_LABELS,
} from "@/types";
import { useAuth } from "@/contexts/AuthContext";

type TabType = "cart" | "shipping" | "purchased";

const TAB_LABELS: Record<TabType, string> = {
  cart: "장바구니",
  shipping: "배송중",
  purchased: "요리완료",
};

const STATUS_STYLES: Record<CartItemStatus, string> = {
  cart: "bg-neutral-100 text-neutral-700",
  shipping: "bg-neutral-200 text-neutral-700",
  purchased: "bg-neutral-900 text-white",
};

export default function CartPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [cartByStatus, setCartByStatus] = useState<CartByStatus | null>(null);
  const [costPerServing, setCostPerServing] = useState<CartCostPerServing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("cart");
  const [servings, setServings] = useState(1);

  // 재료 추가 모달
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [allIngredients, setAllIngredients] = useState<{ id: number; name: string; category?: string | null }[]>([]);
  const [filteredIngredients, setFilteredIngredients] = useState<{ id: number; name: string; category?: string | null }[]>([]);
  const [selectedIngredient, setSelectedIngredient] = useState<{ id: number; name: string } | null>(null);
  const [availableLinks, setAvailableLinks] = useState<ShoppingLink[]>([]);
  const [selectedLinkId, setSelectedLinkId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [purchasedAt, setPurchasedAt] = useState("");
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isLoadingIngredients, setIsLoadingIngredients] = useState(false);

  // 체크박스 선택 상태
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isBatchUpdating, setIsBatchUpdating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/cart");
    }
  }, [authLoading, user, router]);

  const loadCart = useCallback(async () => {
    if (!user) return;
    try {
      const [statusData, costData] = await Promise.all([
        cartApi.getCartByStatus(),
        cartApi.getCostPerServing(servings),
      ]);
      setCartByStatus(statusData);
      setCostPerServing(costData);
    } catch (err) {
      console.error("장바구니 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user, servings]);

  useEffect(() => {
    if (user) {
      loadCart();
    }
  }, [user, loadCart]);

  // 인분당 비용 재계산
  useEffect(() => {
    const recalc = async () => {
      if (!user) return;
      try {
        const costData = await cartApi.getCostPerServing(servings);
        setCostPerServing(costData);
      } catch (err) {
        console.error("비용 계산 실패:", err);
      }
    };
    recalc();
  }, [servings, user]);

  // 모달 열릴 때 전체 재료 로드
  useEffect(() => {
    const loadIngredients = async () => {
      if (!showAddModal) return;
      setIsLoadingIngredients(true);
      try {
        const results = await ingredientsApi.getAll(0, 500);
        const mapped = results.map(r => ({ id: r.id, name: r.name, category: r.category || null }));
        setAllIngredients(mapped);
        setFilteredIngredients(mapped);
      } catch (err) {
        console.error("재료 목록 로드 실패:", err);
      } finally {
        setIsLoadingIngredients(false);
      }
    };
    loadIngredients();
  }, [showAddModal]);

  // 검색어로 필터링
  useEffect(() => {
    if (!searchText.trim()) {
      setFilteredIngredients(allIngredients);
    } else {
      const filtered = allIngredients.filter(ing =>
        ing.name.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredIngredients(filtered);
    }
  }, [searchText, allIngredients]);

  // 재료 선택 시 쇼핑 링크 로드
  const handleSelectIngredient = async (ingredient: { id: number; name: string }) => {
    setSelectedIngredient(ingredient);
    setSearchText("");

    try {
      const links = await cartApi.getIngredientLinks(ingredient.id);
      setAvailableLinks(links);
      if (links.length > 0) {
        setSelectedLinkId(links[0].id);
      } else {
        setSelectedLinkId(null);
      }
    } catch (err) {
      console.error("쇼핑 링크 로드 실패:", err);
      setAvailableLinks([]);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedIngredient) return;

    setIsAddingToCart(true);
    try {
      await cartApi.addToCart({
        ingredient_id: selectedIngredient.id,
        shopping_link_id: selectedLinkId || undefined,
        quantity,
        purchased_at: purchasedAt || undefined,
      });
      setShowAddModal(false);
      setSelectedIngredient(null);
      setSearchText("");
      setAvailableLinks([]);
      setSelectedLinkId(null);
      setQuantity(1);
      setPurchasedAt("");
      loadCart();
    } catch (err: any) {
      alert(err.message || "추가 중 오류가 발생했습니다");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleRemoveItem = async (itemId: number) => {
    try {
      await cartApi.removeFromCart(itemId);
      loadCart();
    } catch (err) {
      console.error("삭제 실패:", err);
    }
  };

  const handleClearCart = async () => {
    if (!confirm("장바구니를 비우시겠습니까?")) return;
    try {
      await cartApi.clearCart();
      loadCart();
    } catch (err) {
      console.error("비우기 실패:", err);
    }
  };

  const handleUpdateQuantity = async (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    try {
      await cartApi.updateCartItem(itemId, { quantity: newQuantity });
      loadCart();
    } catch (err) {
      console.error("수량 변경 실패:", err);
    }
  };

  // 체크박스 토글
  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // 전체 선택/해제
  const toggleSelectAll = () => {
    const currentItems = getCurrentItems();
    if (selectedIds.size === currentItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(currentItems.map((item) => item.id)));
    }
  };

  // 탭 변경 시 선택 초기화
  useEffect(() => {
    setSelectedIds(new Set());
  }, [activeTab]);

  // 일괄 상태 변경
  const handleBatchStatusChange = async (newStatus: CartItemStatus) => {
    if (selectedIds.size === 0) return;

    setIsBatchUpdating(true);
    try {
      await Promise.all(
        Array.from(selectedIds).map((id) =>
          cartApi.updateItemStatus(id, { status: newStatus })
        )
      );
      setSelectedIds(new Set());
      loadCart();
    } catch (err: any) {
      alert(err.message || "상태 변경 중 오류가 발생했습니다");
    } finally {
      setIsBatchUpdating(false);
    }
  };

  const getShopBadgeStyle = (shopType: string) => {
    const styles: Record<string, string> = {
      coupang: "bg-neutral-900 text-white",
      kurly: "bg-neutral-700 text-white",
      naver: "bg-neutral-500 text-white",
      offline: "bg-neutral-300 text-neutral-700",
      unselected: "bg-neutral-100 text-neutral-500",
    };
    return styles[shopType] || "bg-neutral-200 text-neutral-600";
  };

  // 현재 탭의 아이템 가져오기
  const getCurrentItems = (): CartItem[] => {
    if (!cartByStatus) return [];
    return cartByStatus[activeTab] || [];
  };

  // 탭별 아이템 수
  const getTabCount = (tab: TabType): number => {
    if (!cartByStatus) return 0;
    return cartByStatus[tab]?.length || 0;
  };

  // 탭별 총 금액 계산
  const getTabTotalPrice = (tab: TabType): number => {
    if (!cartByStatus) return 0;
    const items = cartByStatus[tab] || [];
    return items.reduce((sum, item) => sum + (item.total_price ? Number(item.total_price) : 0), 0);
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading text="로딩 중..." />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const currentItems = getCurrentItems();
  const totalItems = cartByStatus
    ? cartByStatus.cart.length + cartByStatus.purchased.length + cartByStatus.shipping.length
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">장바구니</h1>
          <p className="text-sm text-neutral-500 mt-1">총 {totalItems}개의 항목</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowAddModal(true)}>+ 재료 추가</Button>
          {totalItems > 0 && (
            <Button variant="secondary" onClick={handleClearCart}>
              비우기
            </Button>
          )}
        </div>
      </div>

      {/* 탭 네비게이션 + 금액 통계 */}
      <div className="flex items-center justify-between">
        <div className="flex border border-neutral-200 w-fit">
          {(["cart", "shipping", "purchased"] as TabType[]).map((tab, index) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium transition-all ${
                index < 2 ? "border-r border-neutral-200" : ""
              } ${
                activeTab === tab
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50"
              }`}
            >
              {TAB_LABELS[tab]}
              {getTabCount(tab) > 0 && (
                <span className="ml-1.5 text-xs opacity-60">
                  {getTabCount(tab)}
                </span>
              )}
            </button>
          ))}
        </div>
        {/* 탭별 총 금액 */}
        {getTabTotalPrice(activeTab) > 0 && (
          <div className="text-right">
            <p className="text-xs text-neutral-500 uppercase tracking-wider">{TAB_LABELS[activeTab]} 총액</p>
            <p className="text-xl font-bold text-neutral-900">
              {getTabTotalPrice(activeTab).toLocaleString()}원
            </p>
          </div>
        )}
      </div>

      {/* 비용 계산 (장바구니 탭에서만 표시) */}
      {activeTab === "cart" && costPerServing && costPerServing.items_count > 0 && (
        <div className="bg-white border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-500 uppercase tracking-wider">총 {costPerServing.items_count}개 상품</p>
              <p className="text-2xl font-bold text-neutral-900 mt-1">
                {Number(costPerServing.total_price).toLocaleString()}원
              </p>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-xs text-neutral-500 uppercase tracking-wider">1인분당</p>
                <p className="text-xl font-bold text-neutral-900">
                  {Number(costPerServing.price_per_serving).toLocaleString()}원
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  className="w-8 h-8 border border-neutral-200 flex items-center justify-center hover:bg-neutral-100 transition"
                >
                  -
                </button>
                <span className="w-12 text-center font-medium">{servings}인분</span>
                <button
                  onClick={() => setServings((s) => s + 1)}
                  className="w-8 h-8 border border-neutral-200 flex items-center justify-center hover:bg-neutral-100 transition"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 아이템 목록 */}
      {currentItems.length === 0 ? (
        <Empty
          icon={activeTab === "cart" ? "C" : activeTab === "shipping" ? "S" : "P"}
          title={`${TAB_LABELS[activeTab]} 항목이 없습니다`}
          description={activeTab === "cart" ? "재료를 추가해서 쇼핑 목록을 만들어보세요!" : "다른 탭을 확인해보세요."}
          action={activeTab === "cart" ? { label: "재료 추가하기", onClick: () => setShowAddModal(true) } : undefined}
        />
      ) : (
        <div className="bg-white border border-neutral-200 overflow-hidden">
          {/* 일괄 선택 헤더 */}
          <div className="px-4 py-3 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedIds.size === currentItems.length && currentItems.length > 0}
                onChange={toggleSelectAll}
                className="w-4 h-4 border-neutral-300"
              />
              <span className="text-sm text-neutral-600">
                전체 선택 {selectedIds.size > 0 && `(${selectedIds.size}개)`}
              </span>
            </label>
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-500 uppercase tracking-wider mr-2">상태 변경:</span>
                {(["cart", "purchased", "shipping"] as CartItemStatus[])
                  .filter((status) => status !== activeTab)
                  .map((status) => (
                    <button
                      key={status}
                      onClick={() => handleBatchStatusChange(status)}
                      disabled={isBatchUpdating}
                      className={`px-3 py-1.5 text-xs font-medium transition ${STATUS_STYLES[status]} hover:opacity-80 disabled:opacity-50`}
                    >
                      {CART_STATUS_LABELS[status]}
                    </button>
                  ))}
              </div>
            )}
          </div>
          <div className="divide-y divide-neutral-100">
            {currentItems.map((item) => (
              <div key={item.id} className="px-4 py-4 hover:bg-neutral-50 transition-colors">
                <div className="flex items-start gap-3">
                  {/* 체크박스 */}
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleSelect(item.id)}
                    className="w-4 h-4 mt-1 border-neutral-300"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-neutral-900">{item.ingredient_name}</p>
                      <span className={`px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[item.status]}`}>
                        {CART_STATUS_LABELS[item.status]}
                      </span>
                    </div>
                    {item.shopping_link && (
                      <div className="flex items-center gap-4 mt-2">
                        <p className="text-sm text-neutral-500">
                          <span className={`px-1.5 py-0.5 text-xs font-medium ${getShopBadgeStyle(item.shopping_link.shop_type)}`}>
                            {item.shopping_link.shop_name}
                          </span>
                          <span className="ml-2">{item.shopping_link.product_name || "상품명 없음"}</span>
                        </p>
                        {item.shopping_link.shop_url && (
                          <a
                            href={item.shopping_link.shop_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium transition"
                          >
                            구매하기
                          </a>
                        )}
                      </div>
                    )}
                    {item.purchased_at && (
                      <p className="text-xs text-neutral-500 mt-1">
                        구매일: {new Date(item.purchased_at).toLocaleDateString("ko-KR")}
                      </p>
                    )}
                    {item.expiry_date && (
                      <p className="text-xs text-neutral-500 mt-1">
                        유통기한: {item.expiry_date}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    {/* 수량 (장바구니 탭에서만) */}
                    {activeTab === "cart" && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 border border-neutral-200 flex items-center justify-center hover:bg-neutral-100 transition"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 border border-neutral-200 flex items-center justify-center hover:bg-neutral-100 transition"
                        >
                          +
                        </button>
                      </div>
                    )}
                    {activeTab !== "cart" && (
                      <span className="text-sm text-neutral-500">x{item.quantity}</span>
                    )}
                    <span className="w-24 text-right font-semibold text-neutral-900">
                      {item.total_price
                        ? `${Number(item.total_price).toLocaleString()}원`
                        : "-"
                      }
                    </span>
                    {/* 사용완료 상태에서는 삭제 불가 (식비 기록 보존) */}
                    {item.status !== "purchased" && (
                      <button
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-neutral-400 hover:text-red-500 text-sm transition"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 재료 추가 모달 */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-lg mx-4 max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-neutral-200">
              <h3 className="text-lg font-bold text-neutral-900">장바구니에 추가</h3>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              {/* 재료 검색 */}
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                  재료 검색
                </label>
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-200 focus:outline-none focus:border-neutral-400"
                  placeholder="재료를 검색하세요"
                />
              </div>

              {/* 선택된 재료 표시 */}
              {selectedIngredient && (
                <div className="flex items-center justify-between bg-neutral-100 border border-neutral-200 px-3 py-2">
                  <span className="font-medium text-neutral-900">{selectedIngredient.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIngredient(null)}
                    className="text-sm text-neutral-500 hover:text-neutral-900"
                  >
                    변경
                  </button>
                </div>
              )}

              {/* 재료 목록 */}
              {!selectedIngredient && (
                <div className="border border-neutral-200 max-h-48 overflow-y-auto">
                  {isLoadingIngredients ? (
                    <div className="p-4 text-center text-neutral-500">로딩 중...</div>
                  ) : filteredIngredients.length === 0 ? (
                    <div className="p-4 text-center text-neutral-500">
                      {searchText ? "검색 결과가 없습니다" : "등록된 재료가 없습니다"}
                    </div>
                  ) : (
                    filteredIngredients.map((ing) => (
                      <button
                        key={ing.id}
                        type="button"
                        onClick={() => handleSelectIngredient(ing)}
                        className="w-full text-left px-3 py-2 hover:bg-neutral-100 border-b border-neutral-100 last:border-b-0 transition"
                      >
                        {ing.name}
                        {ing.category && (
                          <span className="text-xs text-neutral-400 ml-2">{ing.category}</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* 쇼핑 링크 선택 */}
              {selectedIngredient && (
                <>
                  {availableLinks.length > 0 ? (
                    <div>
                      <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">
                        쇼핑몰 선택
                      </label>
                      <div className="space-y-2">
                        {availableLinks.map((link) => (
                          <label
                            key={link.id}
                            className={`flex items-center p-3 border cursor-pointer transition ${
                              selectedLinkId === link.id
                                ? "border-neutral-900 bg-neutral-50"
                                : "border-neutral-200 hover:bg-neutral-50"
                            }`}
                          >
                            <input
                              type="radio"
                              name="shopping_link"
                              value={link.id}
                              checked={selectedLinkId === link.id}
                              onChange={() => setSelectedLinkId(link.id)}
                              className="mr-3"
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 text-xs font-medium ${getShopBadgeStyle(link.shop_type)}`}>
                                  {link.shop_name}
                                </span>
                                {link.product_name && (
                                  <span className="text-sm text-neutral-600 truncate max-w-[200px]">
                                    {link.product_name}
                                  </span>
                                )}
                              </div>
                              {link.price && (
                                <p className="text-sm font-medium text-neutral-900 mt-1">
                                  {Number(link.price).toLocaleString()}원
                                  {link.unit && <span className="text-neutral-500"> / {link.unit}</span>}
                                </p>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-neutral-50 border border-neutral-200 p-4 text-center text-neutral-500">
                      등록된 쇼핑 링크가 없습니다.<br />
                      관리자에게 문의해주세요.
                    </div>
                  )}

                  {/* 구매날짜 */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                      구매날짜 (선택)
                    </label>
                    <input
                      type="date"
                      value={purchasedAt}
                      onChange={(e) => setPurchasedAt(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-200 focus:outline-none focus:border-neutral-400"
                    />
                  </div>

                  {/* 수량 */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                      수량
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-10 h-10 border border-neutral-200 flex items-center justify-center hover:bg-neutral-100 transition"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-20 text-center px-3 py-2 border border-neutral-200 focus:outline-none focus:border-neutral-400"
                        min={1}
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="w-10 h-10 border border-neutral-200 flex items-center justify-center hover:bg-neutral-100 transition"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowAddModal(false);
                    setSearchText("");
                    setSelectedIngredient(null);
                    setAvailableLinks([]);
                    setSelectedLinkId(null);
                    setQuantity(1);
                    setPurchasedAt("");
                    setAllIngredients([]);
                    setFilteredIngredients([]);
                  }}
                  className="flex-1"
                >
                  취소
                </Button>
                <Button
                  onClick={handleAddToCart}
                  isLoading={isAddingToCart}
                  disabled={!selectedIngredient}
                  className="flex-1"
                >
                  추가
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
