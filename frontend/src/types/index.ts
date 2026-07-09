// ===== User & Auth Types =====
export type UserRole = "admin" | "user";
export type UserGrade = "bronze" | "silver" | "gold" | "platinum" | "diamond";

export interface User {
  id: number;
  email: string;
  username: string;
  full_name?: string | null;
  profile_image?: string | null;
  role: UserRole;
  grade: UserGrade;
  is_active: boolean;
  is_verified: boolean;
  total_recipes: number;
  total_cooking_count: number;
  created_at: string;
  updated_at?: string | null;
}

export interface UserSummary {
  id: number;
  username: string;
  profile_image?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  full_name?: string | null;
}

export interface Token {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export const GRADE_LABELS: Record<UserGrade, string> = {
  bronze: "브론즈",
  silver: "실버",
  gold: "골드",
  platinum: "플래티넘",
  diamond: "다이아몬드",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "관리자",
  user: "사용자",
};

// Category Types
export interface Category {
  id: number;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface CategoryList {
  id: number;
  name: string;
}

export interface CategoryCreate {
  name: string;
  description?: string | null;
}

// Ingredient Types
export interface Ingredient {
  id: number;
  name: string;
}

export interface RecipeIngredient {
  id: number;
  ingredient: Ingredient;
  amount?: string | null;
  unit?: string | null;
  is_optional: boolean;
}

export interface RecipeIngredientCreate {
  ingredient_id?: number | null;
  name?: string | null;
  amount?: string | null;
  unit?: string | null;
  is_optional?: boolean;
}

// Cooking Step Types
export interface CookingStep {
  id: number;
  step_number: number;
  description: string;
  image_url?: string | null;
  tip?: string | null;
}

export interface CookingStepCreate {
  step_number: number;
  description: string;
  image_url?: string | null;
  tip?: string | null;
}

// Recipe Types
export type DifficultyType = "쉬움" | "보통" | "어려움";

export interface RecipeList {
  id: number;
  title: string;
  cooking_time?: number | null;
  difficulty?: DifficultyType | null;
  image_url?: string | null;
  category?: CategoryList | null;
}

export interface Recipe {
  id: number;
  title: string;
  description?: string | null;
  cooking_time?: number | null;
  servings: number;
  difficulty?: DifficultyType | null;
  image_url?: string | null;
  category_id?: number | null;
  category?: CategoryList | null;
  steps: CookingStep[];
  recipe_ingredients: RecipeIngredient[];
  created_at: string;
  updated_at?: string | null;
}

export interface RecipeCreate {
  title: string;
  description?: string | null;
  cooking_time?: number | null;
  servings?: number;
  difficulty?: DifficultyType | null;
  image_url?: string | null;
  category_id?: number | null;
  ingredients?: RecipeIngredientCreate[];
  steps?: CookingStepCreate[];
}

export interface RecipeUpdate extends Partial<RecipeCreate> {}

// Search Params
export interface RecipeSearchParams {
  keyword?: string;
  category_id?: number;
  difficulty?: DifficultyType;
  max_cooking_time?: number;
}

// API Response Types
export interface PaginationParams {
  skip?: number;
  limit?: number;
}

// ===== Meal Plan Types =====
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: "아침",
  lunch: "점심",
  dinner: "저녁",
  snack: "간식",
};

export interface MealPlanItem {
  id: number;
  meal_date: string;
  meal_type: MealType;
  recipe_id?: number | null;
  custom_meal_name?: string | null;
  memo?: string | null;
  recipe?: RecipeList | null;
}

export interface MealPlanItemCreate {
  meal_date: string;
  meal_type: MealType;
  recipe_id?: number | null;
  custom_meal_name?: string | null;
  memo?: string | null;
}

export interface MealPlan {
  id: number;
  name: string;
  year: number;
  month: number;
  description?: string | null;
  meals: MealPlanItem[];
  created_at: string;
  updated_at?: string | null;
}

export interface MealPlanCreate {
  name: string;
  year: number;
  month: number;
  description?: string | null;
  meals?: MealPlanItemCreate[];
}

export interface DayMeals {
  date: string;
  breakfast: MealPlanItem[];
  lunch: MealPlanItem[];
  dinner: MealPlanItem[];
  snack: MealPlanItem[];
}

export interface MonthCalendar {
  year: number;
  month: number;
  meal_plan_id?: number;
  days: DayMeals[];
}

// ===== Fridge Types =====
export type FridgeItemStatus = "in_fridge" | "shipping";

export const FRIDGE_STATUS_LABELS: Record<FridgeItemStatus, string> = {
  in_fridge: "냉장고",
  shipping: "배송중",
};

export const FRIDGE_STATUS_COLORS: Record<FridgeItemStatus, string> = {
  in_fridge: "bg-green-100 text-green-700",
  shipping: "bg-yellow-100 text-yellow-700",
};

export interface FridgeItem {
  id: number;
  name: string;
  ingredient_id?: number | null;
  custom_name?: string | null;
  quantity?: string | null;
  unit?: string | null;
  purchase_date?: string | null;
  expiry_date?: string | null;
  storage_location?: string | null;
  memo?: string | null;
  is_running_low: boolean;
  item_status: FridgeItemStatus;
  ingredient?: Ingredient | null;
}

export interface FridgeItemCreate {
  ingredient_id?: number | null;
  custom_name?: string | null;
  quantity?: string | null;
  unit?: string | null;
  purchase_date?: string | null;
  expiry_date?: string | null;
  storage_location?: string | null;
  memo?: string | null;
  is_running_low?: boolean;
}

export interface FridgeSummary {
  total_items: number;
  expiring_soon: number;
  expired: number;
  running_low: number;
  by_location: Record<string, number>;
  by_status: Record<FridgeItemStatus, number>;
}

export interface FridgeByStatus {
  in_fridge: FridgeItem[];
  shipping: FridgeItem[];
}

export interface SubstituteIngredient {
  id: number;
  original_ingredient_id: number;
  substitute_ingredient_id?: number | null;
  substitute_name?: string | null;
  ratio?: string | null;
  note?: string | null;
  original: Ingredient;
  substitute?: Ingredient | null;
}

// ===== Recipe Recommendation Types =====
export interface MissingIngredient {
  id: number;
  name: string;
  amount?: string | null;
  unit?: string | null;
}

export interface RecipeRecommendation {
  recipe_id: number;
  recipe_title: string;
  recipe_image?: string | null;
  cooking_time?: number | null;
  difficulty?: DifficultyType | null;
  match_ratio: number;  // 0-100
  matched_count: number;
  total_ingredients: number;
  missing_ingredients: MissingIngredient[];
}

export interface RecipeRecommendationTiers {
  perfect: RecipeRecommendation[];   // 100% 보유
  almost: RecipeRecommendation[];    // 80-99% 보유
  partial: RecipeRecommendation[];   // 60-79% 보유
  summary: {
    perfect_count: number;
    almost_count: number;
    partial_count: number;
  };
}

// ===== Shopping Types =====
export interface ShoppingItem {
  id: number;
  name: string;
  ingredient_id?: number | null;
  custom_name?: string | null;
  quantity?: string | null;
  unit?: string | null;
  category?: string | null;
  is_checked: boolean;
  is_in_fridge: boolean;
  memo?: string | null;
  ingredient?: Ingredient | null;
}

export interface ShoppingItemCreate {
  ingredient_id?: number | null;
  custom_name?: string | null;
  quantity?: string | null;
  unit?: string | null;
  category?: string | null;
  memo?: string | null;
}

export interface ShoppingList {
  id: number;
  name: string;
  meal_plan_id?: number | null;
  is_completed: boolean;
  items: ShoppingItem[];
  created_at: string;
  updated_at?: string | null;
}

export interface ShoppingListCreate {
  name: string;
  meal_plan_id?: number | null;
  items?: ShoppingItemCreate[];
}

export interface ShoppingListSummary {
  id: number;
  name: string;
  is_completed: boolean;
  total_items: number;
  checked_items: number;
}

export interface ShoppingItemsByCategory {
  category: string;
  items: ShoppingItem[];
}

// ===== Cooking Types =====
export interface CookingSession {
  id: number;
  recipe_id: number;
  recipe: RecipeList;
  servings_multiplier: number;
  started_at: string;
  completed_at?: string | null;
  is_completed: boolean;
  current_step: number;
}

export interface CookingSessionCreate {
  recipe_id: number;
  servings_multiplier?: number;
}

export interface StepProgress {
  id: number;
  step_id: number;
  step: CookingStep;
  is_completed: boolean;
  completed_at?: string | null;
  timer_started_at?: string | null;
  step_started_at?: string | null;
  step_ended_at?: string | null;
  duration_seconds?: number | null;
}

export interface AdjustedIngredient {
  name: string;
  original_amount?: string | null;
  unit?: string | null;
  adjusted_amount?: string | null;
  is_optional: boolean;
}

export interface CookingModeData {
  session: CookingSession;
  steps: StepProgress[];
  total_steps: number;
  completed_steps: number;
  adjusted_ingredients: AdjustedIngredient[];
}

export interface CookingRecord {
  id: number;
  recipe_id: number;
  recipe: RecipeList;
  session_id?: number | null;
  cooked_at: string;
  servings?: number | null;
  rating?: number | null;
  photo_url?: string | null;
  taste_memo?: string | null;
  improvement_memo?: string | null;
  family_feedback?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface CookingRecordCreate {
  recipe_id: number;
  session_id?: number | null;
  servings?: number | null;
  rating?: number | null;
  photo_url?: string | null;
  taste_memo?: string | null;
  improvement_memo?: string | null;
  family_feedback?: string | null;
}

export interface TimerInfo {
  step_id: number;
  duration_minutes?: number | null;
  timer_started_at?: string | null;
}

// ===== Nutrition Types =====
export interface Nutrition {
  calories?: number | null;
  protein?: number | null;
  carbohydrates?: number | null;
  fat?: number | null;
  fiber?: number | null;
  sodium?: number | null;
  sugar?: number | null;
}

export interface RecipeNutrition extends Nutrition {
  id: number;
  recipe_id: number;
}

// ===== Cart Types =====
export type ShopType = "coupang" | "kurly" | "naver" | "emart" | "homeplus" | "other";

export const SHOP_LABELS: Record<ShopType, string> = {
  coupang: "쿠팡",
  kurly: "마켓컬리",
  naver: "네이버쇼핑",
  emart: "이마트몰",
  homeplus: "홈플러스",
  other: "기타",
};

export const SHOP_COLORS: Record<ShopType, string> = {
  coupang: "bg-red-500",
  kurly: "bg-purple-500",
  naver: "bg-green-500",
  emart: "bg-yellow-500",
  homeplus: "bg-orange-500",
  other: "bg-gray-500",
};

export interface ShoppingLink {
  id: number;
  ingredient_id: number;
  ingredient_name?: string | null;
  shop_type: ShopType;
  shop_name: string;
  shop_url: string;
  product_name?: string | null;
  price?: number | null;
  unit?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string | null;
}

export interface ShoppingLinkCreate {
  ingredient_id: number;
  shop_type: ShopType;
  shop_name: string;
  shop_url: string;
  product_name?: string | null;
  price?: number | null;
  unit?: string | null;
  is_active?: boolean;
}

// Cart Item Status
export type CartItemStatus = "cart" | "purchased" | "shipping" | "in_fridge";

export const CART_STATUS_LABELS: Record<CartItemStatus, string> = {
  cart: "장바구니",
  purchased: "구매완료",
  shipping: "배송중",
  in_fridge: "냉장고",
};

export const CART_STATUS_COLORS: Record<CartItemStatus, string> = {
  cart: "bg-gray-100 text-gray-700",
  purchased: "bg-blue-100 text-blue-700",
  shipping: "bg-yellow-100 text-yellow-700",
  in_fridge: "bg-green-100 text-green-700",
};

export interface CartItem {
  id: number;
  user_id: number;
  ingredient_id: number;
  ingredient_name: string;
  ingredient_category?: string | null;
  shopping_link_id?: number | null;
  shopping_link?: ShoppingLink | null;
  quantity: number;
  memo?: string | null;
  total_price?: number | null;
  status: CartItemStatus;
  purchased_at?: string | null;
  expiry_date?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface CartItemCreate {
  ingredient_id: number;
  shopping_link_id?: number | null;
  quantity?: number;
  memo?: string | null;
}

export interface CartItemList {
  items: CartItem[];
  total: number;
  total_price: number;
}

export interface CartSummary {
  total_items: number;
  total_price: number;
  items_by_shop: Record<string, CartItem[]>;
}

export interface CartItemStatusUpdate {
  status: CartItemStatus;
  expiry_date?: string | null;
}

export interface CartByStatus {
  cart: CartItem[];
  purchased: CartItem[];
  shipping: CartItem[];
  in_fridge: CartItem[];
}

export interface CartCostPerServing {
  total_price: number;
  servings: number;
  price_per_serving: number;
  items_count: number;
}

// ===== Admin Types =====
export interface AdminIngredient {
  id: number;
  name: string;
  category?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface AdminUserList {
  items: User[];
  total: number;
}
