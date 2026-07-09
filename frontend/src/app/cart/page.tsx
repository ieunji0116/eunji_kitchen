"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Loading, Empty } from "@/components/ui";
import { cartApi, ingredientsApi } from "@/lib/api";
import {
  CartItem,
  CartByStatus,
  CartCostPerServing,
  CartItemStatus,
  ShoppingLink,
  SHOP_LABELS,
  ShopType,
  CART_STATUS_LABELS,
  CART_STATUS_COLORS,
} from "@/types";
import { useAuth } from "@/contexts/AuthContext";

type TabType = "cart" | "purchased" | "shipping" | "in_fridge";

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
  const [searchResults, setSearchResults] = useState<{ id: number; name: string; category?: string | null }[]>([]);
  const [selectedIngredient, setSelectedIngredient] = useState<{ id: number; name: string } | null>(null);
  const [availableLinks, setAvailableLinks] = useState<ShoppingLink[]>([]);
  const [selectedLinkId, setSelectedLinkId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  // 상태 변경 모달
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CartItem | null>(null);
  const [newStatus, setNewStatus] = useState<CartItemStatus>("cart");
  const [expiryDate, setExpiryDate] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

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

  // 재료 검색
  useEffect(() => {
    const search = async () => {
      if (searchText.length < 1) {
        setSearchResults([]);
        return;
      }
      try {
        const results = await ingredientsApi.search(searchText);
        setSearchResults(results);
      } catch (err) {
        console.error("검색 실패:", err);
      }
    };

    const debounce = setTimeout(search, 200);
    return () => clearTimeout(debounce);
  }, [searchText]);

  // 재료 선택 시 쇼핑 링크 로드
  const handleSelectIngredient = async (ingredient: { id: number; name: string }) => {
    setSelectedIngredient(ingredient);
    setSearchText(ingredient.name);
    setSearchResults([]);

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
      });
      setShowAddModal(false);
      setSelectedIngredient(null);
      setSearchText("");
      setAvailableLinks([]);
      setSelectedLinkId(null);
      setQuantity(1);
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

  // 상태 변경 모달 열기
  const openStatusModal = (item: CartItem) => {
    setSelectedItem(item);
    setNewStatus(item.status);
    setExpiryDate(item.expiry_date || "");
    setShowStatusModal(true);
  };

  // 상태 변경 처리
  const handleUpdateStatus = async () => {
    if (!selectedItem) return;

    setIsUpdatingStatus(true);
    try {
      await cartApi.updateItemStatus(selectedItem.id, {
        status: newStatus,
        expiry_date: expiryDate || null,
      });
      setShowStatusModal(false);
      setSelectedItem(null);
      loadCart();
    } catch (err: any) {
      alert(err.message || "상태 변경 중 오류가 발생했습니다");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const getShopBadgeColor = (shopType: string) => {
    const colors: Record<string, string> = {
      coupang: "bg-red-500",
      kurly: "bg-purple-500",
      naver: "bg-green-500",
      emart: "bg-yellow-500",
      homeplus: "bg-orange-500",
      other: "bg-gray-500",
      unselected: "bg-gray-300",
    };
    return colors[shopType] || colors.other;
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
    ? cartByStatus.cart.length + cartByStatus.purchased.length + cartByStatus.shipping.length + cartByStatus.in_fridge.length
    : 0;

  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">장바구니</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowAddModal(true)}>+ 재료 추가</Button>
          {totalItems > 0 && (
            <Button variant="secondary" onClick={handleClearCart}>
              비우기
            </Button>
          )}
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl">
        {(["cart", "purchased", "shipping", "in_fridge"] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === tab
                ? "bg-white shadow text-primary-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {CART_STATUS_LABELS[tab]}
            {getTabCount(tab) > 0 && (
              <span className="ml-1 text-xs bg-gray-200 px-2 py-0.5 rounded-full">
                {getTabCount(tab)}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 비용 계산 (장바구니 탭에서만 표시) */}
      {activeTab === "cart" && costPerServing && costPerServing.items_count > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">총 {costPerServing.items_count}개 상품</p>
              <p className="text-2xl font-bold text-primary-600 mt-1">
                {Number(costPerServing.total_price).toLocaleString()}원
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-500">1인분당</p>
                <p className="text-lg font-bold text-primary-600">
                  {Number(costPerServing.price_per_serving).toLocaleString()}원
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-gray-100"
                >
                  -
                </button>
                <span className="w-10 text-center font-medium">{servings}인분</span>
                <button
                  onClick={() => setServings((s) => s + 1)}
                  className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-gray-100"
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
          icon={activeTab === "cart" ? "🛒" : activeTab === "shipping" ? "🚚" : activeTab === "in_fridge" ? "🧊" : "✅"}
          title={`${CART_STATUS_LABELS[activeTab]} 상태의 항목이 없습니다`}
          description={activeTab === "cart" ? "재료를 추가해서 쇼핑 목록을 만들어보세요!" : "다른 탭을 확인해보세요."}
        >
          {activeTab === "cart" && (
            <Button className="mt-4" onClick={() => setShowAddModal(true)}>
              재료 추가하기
            </Button>
          )}
        </Empty>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="divide-y">
            {currentItems.map((item) => (
              <div key={item.id} className="px-4 py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900">{item.ingredient_name}</p>
                      <span className={`px-2 py-0.5 rounded text-xs ${CART_STATUS_COLORS[item.status]}`}>
                        {CART_STATUS_LABELS[item.status]}
                      </span>
                    </div>
                    {item.shopping_link && (
                      <p className="text-sm text-gray-500 mt-0.5">
                        <span className={`px-1.5 py-0.5 rounded text-xs text-white ${getShopBadgeColor(item.shopping_link.shop_type)}`}>
                          {item.shopping_link.shop_name}
                        </span>
                        <span className="ml-2">{item.shopping_link.product_name || "상품명 없음"}</span>
                      </p>
                    )}
                    {item.expiry_date && (
                      <p className="text-xs text-orange-600 mt-1">
                        유통기한: {item.expiry_date}
                      </p>
                    )}
                    {item.purchased_at && (
                      <p className="text-xs text-gray-400 mt-1">
                        구매일: {new Date(item.purchased_at).toLocaleDateString("ko-KR")}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    {/* 수량 (장바구니 탭에서만) */}
                    {activeTab === "cart" && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 rounded-full border flex items-center justify-center hover:bg-gray-100"
                        >
                          -
                        </button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 rounded-full border flex items-center justify-center hover:bg-gray-100"
                        >
                          +
                        </button>
                      </div>
                    )}
                    {activeTab !== "cart" && (
                      <span className="text-sm text-gray-500">x{item.quantity}</span>
                    )}
                    <span className="w-24 text-right font-medium">
                      {item.total_price
                        ? `${Number(item.total_price).toLocaleString()}원`
                        : "-"
                      }
                    </span>
                    <button
                      onClick={() => openStatusModal(item)}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      상태변경
                    </button>
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-gray-400 hover:text-red-500 text-sm"
                    >
                      삭제
                    </button>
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
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b">
              <h3 className="text-lg font-bold">장바구니에 추가</h3>
            </div>
            <div className="p-4 space-y-4">
              {/* 재료 검색 */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  재료 검색
                </label>
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setSelectedIngredient(null);
                  }}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="재료를 검색하세요"
                />
                {selectedIngredient && (
                  <span className="absolute right-3 top-8 text-green-500 text-sm">
                    선택됨
                  </span>
                )}
                {searchResults.length > 0 && !selectedIngredient && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {searchResults.map((ing) => (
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

              {/* 쇼핑 링크 선택 */}
              {selectedIngredient && (
                <>
                  {availableLinks.length > 0 ? (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        쇼핑몰 선택
                      </label>
                      <div className="space-y-2">
                        {availableLinks.map((link) => (
                          <label
                            key={link.id}
                            className={`flex items-center p-3 border rounded-lg cursor-pointer transition ${
                              selectedLinkId === link.id
                                ? "border-primary-500 bg-primary-50"
                                : "hover:bg-gray-50"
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
                                <span className={`px-2 py-0.5 rounded text-xs text-white ${getShopBadgeColor(link.shop_type)}`}>
                                  {link.shop_name}
                                </span>
                                {link.product_name && (
                                  <span className="text-sm text-gray-600 truncate max-w-[200px]">
                                    {link.product_name}
                                  </span>
                                )}
                              </div>
                              {link.price && (
                                <p className="text-sm font-medium text-gray-900 mt-1">
                                  {Number(link.price).toLocaleString()}원
                                  {link.unit && <span className="text-gray-500"> / {link.unit}</span>}
                                </p>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 rounded-lg p-4 text-center text-gray-500">
                      등록된 쇼핑 링크가 없습니다.<br />
                      관리자에게 문의해주세요.
                    </div>
                  )}

                  {/* 수량 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      수량
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-10 h-10 rounded-lg border flex items-center justify-center hover:bg-gray-100"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-20 text-center px-3 py-2 border rounded-lg"
                        min={1}
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="w-10 h-10 rounded-lg border flex items-center justify-center hover:bg-gray-100"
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

      {/* 상태 변경 모달 */}
      {showStatusModal && selectedItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="p-4 border-b">
              <h3 className="text-lg font-bold">상태 변경</h3>
              <p className="text-sm text-gray-500 mt-1">{selectedItem.ingredient_name}</p>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  상태 선택
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["cart", "purchased", "shipping", "in_fridge"] as CartItemStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setNewStatus(status)}
                      className={`px-4 py-3 rounded-lg border text-sm font-medium transition ${
                        newStatus === status
                          ? `${CART_STATUS_COLORS[status]} border-current`
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {CART_STATUS_LABELS[status]}
                    </button>
                  ))}
                </div>
              </div>

              {/* 유통기한 입력 (배송중/냉장고 상태에서만) */}
              {(newStatus === "shipping" || newStatus === "in_fridge") && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    유통기한 (선택)
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowStatusModal(false);
                    setSelectedItem(null);
                  }}
                  className="flex-1"
                >
                  취소
                </Button>
                <Button
                  onClick={handleUpdateStatus}
                  isLoading={isUpdatingStatus}
                  className="flex-1"
                >
                  변경
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
