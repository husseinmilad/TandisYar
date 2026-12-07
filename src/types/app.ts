export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type FoodCategory =
  | 'iranian'
  | 'grains'
  | 'protein'
  | 'dairy'
  | 'fruits_veg'
  | 'drinks'
  | 'international';

export type ActivityCategory =
  | 'running_walking'
  | 'cycling'
  | 'gym_strength'
  | 'sports'
  | 'swimming'
  | 'mind_body'
  | 'daily_life';

export type GoalType = 'lose' | 'maintain' | 'gain';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export type DietPlanId = 'balanced_iranian' | 'weight_loss' | 'high_protein' | 'keto' | 'mediterranean';

export type AppTab = 'today' | 'database' | 'tracker' | 'diet' | 'admin';

export interface FoodServingUnit {
  label: string;
  grams: number;
}

export interface FoodItem {
  id: string;
  nameFa: string;
  nameEn: string;
  category: FoodCategory;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number | null;
  servings: FoodServingUnit[];
  sourceRepo: string;
  isCustom?: boolean;
}

export interface ActivityItem {
  id: string;
  code: string;
  nameFa: string;
  nameEn: string;
  category: ActivityCategory;
  met: number;
  intensity: 'کم' | 'متوسط' | 'زیاد';
  descriptionFa: string;
  sourceRepo: string;
  isCustom?: boolean;
}

export interface LoggedMeal {
  id: string;
  foodId: string;
  foodName: string;
  mealType: MealType;
  unitLabel: string;
  quantity: number;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  timestamp: string;
}

export interface LoggedActivity {
  id: string;
  activityId: string;
  activityName: string;
  met: number;
  durationMinutes: number;
  caloriesBurned: number;
  source: 'manual' | 'auto_sensor' | 'auto_timer' | 'auto_routine';
  steps?: number;
  timestamp: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  meals: LoggedMeal[];
  activities: LoggedActivity[];
  waterGlasses: number;
  steps: number;
  weightKg?: number;
}

export interface ReminderItem {
  id: string;
  title: string;
  type: 'meal' | 'water' | 'workout' | 'weigh_in';
  time: string; // HH:mm
  enabled: boolean;
  daysLabel: string;
  lastTriggeredDate?: string;
}

export interface AutoRoutineRule {
  id: string;
  title: string;
  activityId: string;
  durationMinutes: number;
  scheduledTime: string;
  enabled: boolean;
  lastLoggedDate?: string;
}

export interface DietPlanTemplate {
  id: DietPlanId;
  nameFa: string;
  tagline: string;
  description: string;
  macroSplit: {
    proteinPct: number;
    carbsPct: number;
    fatPct: number;
  };
  calorieAdjustment: number; // relative to TDEE
  waterTargetGlasses: number;
  sampleSchedule: {
    mealType: MealType;
    time: string;
    suggestion: string;
    approxCalories: number;
  }[];
}

export interface UserProfile {
  id: string;
  name: string;
  city: string;
  age: number;
  gender: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  dietPlanId: DietPlanId;
  dailyStepGoal: number;
  waterGoalGlasses: number;
  status: 'active' | 'attention' | 'paused';
  joinedDate: string;
  logs: Record<string, DailyLog>;
  reminders: ReminderItem[];
  autoRoutines: AutoRoutineRule[];
}

export interface AppToast {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning';
}
