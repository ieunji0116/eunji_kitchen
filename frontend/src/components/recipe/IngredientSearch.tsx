"use client";

import { useState, useRef, useEffect } from "react";
import { ingredientsApi, IngredientSearchResult } from "@/lib/api/ingredients";

interface IngredientSearchProps {
  value: string;
  onChange: (name: string, ingredient?: IngredientSearchResult) => void;
  placeholder?: string;
}

export function IngredientSearch({ value, onChange, placeholder = "재료명" }: IngredientSearchProps) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<IngredientSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadPopular = async () => {
    if (results.length > 0) {
      setIsOpen(true);
      return;
    }
    setIsLoading(true);
    try {
      const data = await ingredientsApi.getPopular(10);
      setResults(data);
      setIsOpen(true);
    } catch (err) {
      console.error("인기 재료 로드 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (searchQuery: string) => {
    setQuery(searchQuery);
    onChange(searchQuery);

    if (searchQuery.length < 1) {
      loadPopular();
      return;
    }

    setIsLoading(true);
    try {
      const data = await ingredientsApi.search(searchQuery);
      setResults(data.slice(0, 8));
      setIsOpen(true);
    } catch (err) {
      console.error("재료 검색 실패:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (ingredient: IngredientSearchResult) => {
    setQuery(ingredient.name);
    onChange(ingredient.name, ingredient);
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative flex-1 min-w-[200px]">
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => loadPopular()}
          placeholder={placeholder}
          className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 shadow-lg max-h-80 overflow-y-auto">
          {isLoading ? (
            <div className="px-4 py-3 text-sm text-gray-500">검색 중...</div>
          ) : results.length > 0 ? (
            <ul>
              {results.map((ingredient) => (
                <li
                  key={ingredient.id}
                  onClick={() => handleSelect(ingredient)}
                  className="px-4 py-2.5 hover:bg-gray-50 cursor-pointer flex items-center justify-between border-b border-gray-50 last:border-0"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{getCategoryIcon(ingredient.category)}</span>
                    <div>
                      <div className="font-medium text-gray-800">{ingredient.name}</div>
                      {ingredient.category && (
                        <div className="text-xs text-gray-400">{ingredient.category}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    {ingredient.calories != null && Number(ingredient.calories) > 0 && (
                      <span className="bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded">
                        {Number(ingredient.calories)}kcal
                      </span>
                    )}
                    {ingredient.price_per_unit != null && Number(ingredient.price_per_unit) > 0 && (
                      <span className="bg-green-50 text-green-600 px-1.5 py-0.5 rounded">
                        {Number(ingredient.price_per_unit).toLocaleString()}원
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : query ? (
            <div className="px-4 py-3 text-sm text-gray-500">
              "{query}" 검색 결과가 없습니다. 직접 입력하세요.
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function getCategoryIcon(category?: string | null): string {
  if (!category) return "🥗";
  const icons: Record<string, string> = {
    "채소": "🥬",
    "과일": "🍎",
    "육류": "🥩",
    "해산물": "🐟",
    "유제품": "🧀",
    "양념": "🧂",
    "곡물": "🌾",
    "면류": "🍜",
  };
  return icons[category] || "🥗";
}
