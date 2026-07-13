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
  category?: string | null;
  calories?: number | string | null;
  price_per_unit?: number | string | null;
  price_unit?: string | null;
  default_unit?: string | null;
}

export interface RecipeIngredient {
  id: number;
  ingredient: Ingredient;
  amount?: string | null;
  unit?: string | null;
  is_optional: boolean;
}

export type IngredientShopType = "coupang" | "naver" | "baemin" | "offline" | "";

export interface RecipeIngredientCreate {
  ingredient_id?: number | null;
  name?: string | null;
  amount?: string | null;
  unit?: string | null;
  is_optional?: boolean;
  shop_type?: IngredientShopType;
  shop_link?: string | null;
}

// Cooking Step Types
export interface CookingStep {
  id: number;
  step_number: number;
  title?: string | null;
  description: string;
  image_url?: string | null;
  tip?: string | null;
}

export interface CookingStepCreate {
  step_number: number;
  title?: string | null;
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
  total_calories?: number | null;  // 총 칼로리 (kcal)
  total_cost?: number | null;  // 총 비용 (원)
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
  user_id?: number | null;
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
  [key: string]: string | number | boolean | undefined;
  keyword?: string;
  category_id?: number;
  difficulty?: DifficultyType;
  max_cooking_time?: number;
}

// API Response Types
export interface PaginationParams {
  [key: string]: string | number | boolean | undefined;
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

export interface DayNutrition {
  calories: number;
  protein: number;
  fat: number;
  carbohydrates: number;
  sodium: number;
}

export type NutritionRating = "good" | "okay" | "bad";

export interface DayMeals {
  date: string;
  breakfast: MealPlanItem[];
  lunch: MealPlanItem[];
  dinner: MealPlanItem[];
  snack: MealPlanItem[];
  nutrition?: DayNutrition;
  cost?: number;  // 일별 예상 비용 (원)
  rating?: NutritionRating | null;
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
export type ShopType = "coupang" | "kurly" | "naver" | "offline";

export const SHOP_LABELS: Record<ShopType, string> = {
  coupang: "쿠팡",
  kurly: "마켓컬리",
  naver: "네이버쇼핑",
  offline: "오프라인 마트",
};

export const SHOP_COLORS: Record<ShopType, string> = {
  coupang: "bg-red-500",
  kurly: "bg-purple-500",
  naver: "bg-green-500",
  offline: "bg-gray-500",
};

// 단위 타입
export const UNIT_OPTIONS = ["g", "kg", "ml", "L", "개", "팩", "박스", "단"] as const;
export type UnitType = typeof UNIT_OPTIONS[number];

export interface ShoppingLink {
  id: number;
  ingredient_id: number;
  ingredient_name?: string | null;
  shop_type: ShopType;
  shop_name: string;
  shop_url: string;
  product_name?: string | null;
  price?: number | null;
  quantity?: number | null;  // 수량 (숫자)
  unit?: string | null;      // 단위 (g, kg, ml, L, 개, 팩 등)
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
  quantity?: number | null;
  unit?: string | null;
  is_active?: boolean;
}

// Cart Item Status
export type CartItemStatus = "cart" | "purchased" | "shipping" | "in_fridge";

export const CART_STATUS_LABELS: Record<CartItemStatus, string> = {
  cart: "장바구니",
  purchased: "사용완료",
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
  purchased_at?: string | null;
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
  // 영양정보 (100g 기준)
  serving_size?: string | null;
  calories?: number | null;
  carbohydrates?: number | null;
  protein?: number | null;
  fat?: number | null;
  sodium?: number | null;
  sugar?: number | null;
  fiber?: number | null;
  saturated_fat?: number | null;
  cholesterol?: number | null;
  // 가격 정보
  price_per_unit?: number | null;
  price_unit?: string | null;
  // 기본 단위 (레시피에서 자동 적용)
  default_unit?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface AdminIngredientCreate {
  name: string;
  category?: string | null;
  serving_size?: string | null;
  calories?: number | null;
  carbohydrates?: number | null;
  protein?: number | null;
  fat?: number | null;
  sodium?: number | null;
  sugar?: number | null;
  fiber?: number | null;
  saturated_fat?: number | null;
  cholesterol?: number | null;
  // 가격 정보
  price_per_unit?: number | null;
  price_unit?: string | null;
  // 기본 단위 (레시피에서 자동 적용)
  default_unit?: string | null;
}

export interface AdminIngredientUpdate extends Partial<AdminIngredientCreate> {}

export interface AdminUserList {
  users: User[];
  total: number;
  page: number;
  per_page: number;
}

// ===== Notification Types =====
export type NotificationType = "expiring" | "expired" | "low_stock";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  fridgeItemId?: number;
  ingredientName: string;
  daysUntilExpiry?: number;
  createdAt: string;
  isRead: boolean;
}

export interface NotificationSummary {
  total: number;
  expiring: number;
  expired: number;
  lowStock: number;
  notifications: Notification[];
}

// ===== Nutrition Dashboard Types =====
export interface DailyNutrition {
  date: string;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  recipes_count: number;
}

export interface NutritionSummary {
  period: "week" | "month";
  start_date: string;
  end_date: string;
  days_count: number;
  total_calories: number;
  total_protein: number;
  total_carbohydrates: number;
  total_fat: number;
  avg_calories: number;
  avg_protein: number;
  avg_carbohydrates: number;
  avg_fat: number;
  calories_percent: number;
  protein_percent: number;
  carbohydrates_percent: number;
  fat_percent: number;
  deficient_nutrients: string[];
  daily_data: DailyNutrition[];
}

export interface RecommendedRecipe {
  id: number;
  title: string;
  image_url?: string | null;
  nutrient_amount: number;
}

export interface NutritionRecommendation {
  message: string;
  nutrient: string;
  deficit_percent: number;
  recommended_recipes: RecommendedRecipe[];
}

// ===== Expense Dashboard Types =====
export interface CategoryExpense {
  category: string;
  total: number;
  percentage: number;
  items_count: number;
}

export interface MonthlyExpense {
  year: number;
  month: number;
  total: number;
  items_count: number;
}

export interface TopPurchase {
  ingredient_name: string;
  price: number;
  quantity: number;
  purchased_at: string;
}

export interface ExpenseSummary {
  current_month: MonthlyExpense;
  previous_month: MonthlyExpense | null;
  change_amount: number;
  change_percentage: number;
  by_category: CategoryExpense[];
  top_purchases: TopPurchase[];
}

export interface RecipeExpense {
  recipe_id: number;
  recipe_title: string;
  recipe_image?: string | null;
  total_cost: number;
  times_cooked: number;
  avg_cost_per_cook: number;
}
