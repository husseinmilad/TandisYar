import React, { useState } from 'react';
import {
  Activity,
  Droplets,
  Flame,
  Footprints,
  Plus,
  Pencil,
  Scale,
  Trash2,
  Utensils,
} from 'lucide-react';
import { AppStore } from '../store/useAppStore';
import { LoggedActivity, LoggedMeal } from '../types/app';
import { DIET_PLANS } from '../data/dietPlans';
import {
  calculateBMI,
  calculateBMR,
  calculateDailyCalorieTarget,
  calculateTDEE,
  getLastNDates,
} from '../data/seedUsers';
import {
  formatDecimalFa,
  formatNumFa,
  formatPersianDateShort,
  formatPersianFullDate,
  getDailyTotals,
  MEAL_TYPE_LABELS,
  toFa,
} from '../utils/format';
import { MealType } from '../types/app';

const HERO_NUTRITION_IMG = '/src/assets/images/hero_persian_nutrition_1796626590215.jpg';

interface TodayViewProps {
  store: AppStore;
  onOpenQuickMeal: (mealType?: MealType) => void;
  onOpenQuickActivity: () => void;
  onGoToAutoTracker: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  store,
  onOpenQuickMeal,
  onOpenQuickActivity,
  onGoToAutoTracker,
}) => {
  const { activeUser, activeLog, selectedDate, setSelectedDate, updateWater, updateDailyWeight, updateDailySteps, updateMealEntry, updateActivityEntry, deleteMeal, deleteActivity } = store;
  const [imgFailed, setImgFailed] = useState(false);
  const [weightInput, setWeightInput] = useState(String(activeLog.weightKg ?? activeUser.weightKg));
  const [editingWeight, setEditingWeight] = useState(false);
  const [editingSteps, setEditingSteps] = useState(false);
  const [stepsInput, setStepsInput] = useState(String(activeLog.steps));
  const [editingMeal, setEditingMeal] = useState<LoggedMeal | null>(null);
  const [mealEditType, setMealEditType] = useState<MealType>('lunch');
  const [mealEditGrams, setMealEditGrams] = useState('100');
  const [mealEditQuantity, setMealEditQuantity] = useState('1');
  const [mealEditUnit, setMealEditUnit] = useState('۱۰۰ گرم');
  const [mealEditTime, setMealEditTime] = useState('12:00');
  const [editingActivity, setEditingActivity] = useState<LoggedActivity | null>(null);
  const [activityEditMinutes, setActivityEditMinutes] = useState('30');
  const [activityEditSteps, setActivityEditSteps] = useState('0');


  const recentDates = getLastNDates(7);
  const totals = getDailyTotals(activeLog);
  const dailyTarget = calculateDailyCalorieTarget(activeUser);
  const bmr = calculateBMR(activeUser);
  const tdee = calculateTDEE(activeUser);
  const bmi = calculateBMI(activeUser.weightKg, activeUser.heightCm);
  const remaining = dailyTarget - totals.netCalories;
  const progressRatio = Math.min(1, totals.netCalories / Math.max(1, dailyTarget));

  const currentDiet = DIET_PLANS.find((d) => d.id === activeUser.dietPlanId) ?? DIET_PLANS[0];
  const targetProteinG = Math.round((dailyTarget * (currentDiet.macroSplit.proteinPct / 100)) / 4);
  const targetCarbsG = Math.round((dailyTarget * (currentDiet.macroSplit.carbsPct / 100)) / 4);
  const targetFatG = Math.round((dailyTarget * (currentDiet.macroSplit.fatPct / 100)) / 9);

  const ringRadius = 62;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const mealsByType: Record<MealType, typeof activeLog.meals> = {
    breakfast: activeLog.meals.filter((m) => m.mealType === 'breakfast'),
    lunch: activeLog.meals.filter((m) => m.mealType === 'lunch'),
    dinner: activeLog.meals.filter((m) => m.mealType === 'dinner'),
    snack: activeLog.meals.filter((m) => m.mealType === 'snack'),
  };

  const beginEditMeal = (meal: LoggedMeal) => {
    setEditingMeal(meal);
    setMealEditType(meal.mealType);
    setMealEditGrams(String(meal.grams));
    setMealEditQuantity(String(meal.quantity));
    setMealEditUnit(meal.unitLabel);
    setMealEditTime(meal.timestamp);
  };

  const saveMealEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeal) return;
    updateMealEntry(editingMeal.id, {
      mealType: mealEditType,
      grams: Math.max(1, Number(mealEditGrams) || editingMeal.grams),
      quantity: Math.max(0.1, Number(mealEditQuantity) || 1),
      unitLabel: mealEditUnit.trim() || 'مقدار دلخواه',
      timestamp: mealEditTime,
    });
    setEditingMeal(null);
  };

  const beginEditActivity = (activity: LoggedActivity) => {
    setEditingActivity(activity);
    setActivityEditMinutes(String(activity.durationMinutes));
    setActivityEditSteps(String(activity.steps ?? 0));
  };

  const saveActivityEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingActivity) return;
    updateActivityEntry(editingActivity.id, {
      durationMinutes: Math.max(1, Number(activityEditMinutes) || 1),
      steps: Math.max(0, Number(activityEditSteps) || 0),
    });
    setEditingActivity(null);
  };

  const saveStepsEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateDailySteps(Math.max(0, Number(stepsInput) || 0));
    setEditingSteps(false);
  };

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(weightInput);
    if (!Number.isNaN(num)) {
      updateDailyWeight(num);
      setEditingWeight(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Horizontal 7-Day Date Selector */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-2xl whitespace-normal break-words leading-relaxed">
            سلام، {activeUser.name}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            {formatPersianFullDate(selectedDate)} · {currentDiet.nameFa} · شاخص توده بدنی {formatDecimalFa(bmi)}
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {recentDates.map((iso) => {
            const { weekday, dayMonth } = formatPersianDateShort(iso);
            const active = iso === selectedDate;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDate(iso)}
                className={`flex min-w-[68px] flex-col items-center justify-center rounded-xl px-2.5 py-2 text-xs transition-colors shrink-0 min-h-[52px] ${
                  active
                    ? 'bg-[#0F766E] text-white font-bold'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <span className="text-[11px] opacity-85">{weekday}</span>
                <span className="mt-0.5 tabular-nums whitespace-nowrap">{dayMonth}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary Hero Calorie Balance Split */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                <svg className="h-36 w-36 -rotate-90" viewBox="0 0 148 148">
                  <circle
                    cx="74"
                    cy="74"
                    r={ringRadius}
                    fill="none"
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeWidth="11"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={ringRadius}
                    fill="none"
                    stroke={remaining < 0 ? '#DC2626' : '#0F766E'}
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span
                    className={`text-2xl font-extrabold tabular-nums ${
                      remaining < 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatNumFa(Math.abs(remaining))}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {remaining < 0 ? 'مازاد کالری' : 'کالری باقیمانده'}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">هدف کالری روزانه (بر پایه TDEE)</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatNumFa(dailyTarget)} <span className="text-xs font-medium text-slate-500 dark:text-slate-400">کیلوکالری</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>دریافتی: <strong className="text-[#0F766E] dark:text-teal-400">{formatNumFa(totals.caloriesIn)}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>سوزانده‌شده: <strong className="text-[#EA580C] dark:text-orange-400">{formatNumFa(totals.caloriesBurned)}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>خالص: <strong className="text-slate-900 dark:text-slate-100">{formatNumFa(totals.netCalories)}</strong></span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                  متابولیسم پایه (BMR): {formatNumFa(bmr)} · مصرف کل روزانه (TDEE): {formatNumFa(tdee)} کیلوکالری
                </p>
              </div>
            </div>
          </div>

          {/* Macros Progress Bars */}
          <div className="grid grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
            {[
              { label: 'پروتئین', current: totals.protein, target: targetProteinG, bar: 'bg-[#0F766E]' },
              { label: 'کربوهیدرات', current: totals.carbs, target: targetCarbsG, bar: 'bg-sky-600' },
              { label: 'چربی سالم', current: totals.fat, target: targetFatG, bar: 'bg-amber-500' },
            ].map((macro) => {
              const pct = Math.min(100, Math.round((macro.current / Math.max(1, macro.target)) * 100));
              return (
                <div key={macro.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs gap-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{macro.label}</span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatDecimalFa(macro.current, 0)} / {formatNumFa(macro.target)} گرم
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={`h-full rounded-full ${macro.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenQuickMeal('lunch')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>ثبت غذا</span>
            </button>
            <button
              type="button"
              onClick={onOpenQuickActivity}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Flame className="h-4 w-4 text-[#EA580C] dark:text-orange-400" />
              <span>ثبت ورزش</span>
            </button>
            <button
              type="button"
              onClick={onGoToAutoTracker}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Activity className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
              <span>ردیابی خودکار</span>
            </button>
          </div>
        </div>

        {/* Right Editorial Feature Card */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[240px]">
          {!imgFailed ? (
            <img
              src={HERO_NUTRITION_IMG}
              alt="بشقاب تغذیه سالم ایرانی شامل جوجه‌کباب زعفرانی، سبزی‌پلو و ماست و خیار"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#0F766E] to-[#115E59]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent flex flex-col justify-end p-6 text-white">
            <p className="text-xs font-medium text-emerald-200">
              پیشنهاد هوشمند تغذیه · {currentDiet.nameFa}
            </p>
            <h2 className="mt-1 text-lg font-bold leading-snug text-balance">
              توازن کالری امروز با غذاهای اصیل ایرانی و ردیابی علمی MET
            </h2>
            <p className="mt-1.5 text-xs leading-5 text-slate-200">
              فیبر دریافتی امروز: {formatDecimalFa(totals.fiber)} گرم · فعالیت ثبت‌شده: {formatNumFa(totals.activeMinutes)} دقیقه
            </p>
          </div>
        </div>
      </section>

      {/* 3-Column Utility Strip: Water, Steps, Weight */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Water Tracker */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
              <Droplets className="h-4 w-4" />
              <span>مصرف آب روزانه</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatNumFa(totals.waterGlasses)}{' '}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">از {formatNumFa(activeUser.waterGoalGlasses)} لیوان</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              معادل {formatDecimalFa(totals.waterGlasses * 0.25, 2)} لیتر آب
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateWater(-1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-lg font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              aria-label="کاهش یک لیوان آب"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => updateWater(1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-lg font-bold text-white hover:bg-sky-700"
              aria-label="افزودن یک لیوان آب"
            >
              +
            </button>
          </div>
        </div>

        {/* Daily Steps */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E] dark:text-teal-400">
              <Footprints className="h-4 w-4" />
              <span>گام‌های ثبت‌شده</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatNumFa(totals.steps)}{' '}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">از {formatNumFa(activeUser.dailyStepGoal)} گام</span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#0F766E]"
                style={{ width: `${Math.min(100, Math.round((totals.steps / Math.max(1, activeUser.dailyStepGoal)) * 100))}%` }}
              />
            </div>
          </div>
          {editingSteps ? (
            <form onSubmit={saveStepsEdit} className="flex items-center gap-1.5">
              <input type="number" min="0" max="200000" value={stepsInput} onChange={(e) => setStepsInput(e.target.value)} className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs tabular-nums" aria-label="تعداد گام‌ها" />
              <button type="submit" className="rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-bold text-white">ذخیره</button>
            </form>
          ) : (
            <div className="flex flex-col gap-1">
              <button type="button" onClick={() => { setStepsInput(String(activeLog.steps)); setEditingSteps(true); }} className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[42px]">ویرایش گام‌ها</button>
              <button type="button" onClick={onGoToAutoTracker} className="text-[11px] text-[#0F766E] dark:text-teal-400">گام‌شمار خودکار</button>
            </div>
          )}
        </div>

        {/* Daily Weight */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Scale className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
              <span>وزن ثبت‌شده</span>
            </div>
            {editingWeight ? (
              <form onSubmit={handleSaveWeight} className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  step="0.1"
                  min="30"
                  max="220"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  ذخیره
                </button>
              </form>
            ) : (
              <>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatDecimalFa(activeLog.weightKg ?? activeUser.weightKg)}{' '}
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">کیلوگرم</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  هدف: {formatDecimalFa(activeUser.targetWeightKg)} کیلوگرم
                </p>
              </>
            )}
          </div>
          {!editingWeight && (
            <button
              type="button"
              onClick={() => {
                setWeightInput(String(activeLog.weightKg ?? activeUser.weightKg));
                setEditingWeight(true);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[42px]"
            >
              ثبت وزن
            </button>
          )}
        </div>
      </section>

      {/* Meals & Activities Split */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Meals Log */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <div className="flex items-center gap-2">
              <Utensils className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">وعده‌های غذایی امروز</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              مجموع {formatNumFa(totals.caloriesIn)} کیلوکالری
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mt) => {
              const items = mealsByType[mt];
              const subKcal = items.reduce((s, m) => s + m.calories, 0);
              return (
                <div key={mt} className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{MEAL_TYPE_LABELS[mt]}</h3>
                      <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                        · {formatNumFa(subKcal)} کیلوکالری
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenQuickMeal(mt)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-teal-400 hover:text-[#115E59] py-1.5 px-2.5 rounded-lg hover:bg-[#0F766E]/5 dark:hover:bg-teal-500/10"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>افزودن</span>
                    </button>
                  </div>

                  {items.length > 0 ? (
                    <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((meal) => (
                        <li key={meal.id} className="flex items-center justify-between py-2.5 gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{meal.foodName}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {toFa(meal.quantity)} × {meal.unitLabel} · پروتئین {toFa(meal.protein)} گرم · کربوهیدرات {toFa(meal.carbs)} گرم · ساعت {toFa(meal.timestamp)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                              {formatNumFa(meal.calories)}
                            </span>
                            <button type="button" onClick={() => beginEditMeal(meal)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-[#0F766E]" aria-label="ویرایش وعده"><Pencil className="h-4 w-4" /></button>
                            <button
                              type="button"
                              onClick={() => deleteMeal(meal.id)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                              aria-label="حذف وعده"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">موردی برای {MEAL_TYPE_LABELS[mt]} ثبت نشده است.</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Activities Log */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#EA580C] dark:text-orange-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">فعالیت‌ها و کالری‌سوزی</h2>
            </div>
            <button
              type="button"
              onClick={onOpenQuickActivity}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] dark:text-orange-400 hover:text-[#C2410C] py-1.5 px-2.5 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-500/10"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ثبت فعالیت</span>
            </button>
          </div>

          <div className="flex-1 p-5">
            {activeLog.activities.length > 0 ? (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeLog.activities.map((act) => {
                  const srcLabel =
                    act.source === 'auto_sensor'
                      ? 'ثبت خودکار حسگر'
                      : act.source === 'auto_timer'
                        ? 'ثبت خودکار تایمر'
                        : act.source === 'auto_routine'
                          ? 'ثبت خودکار روتین'
                          : 'ثبت دستی';
                  return (
                    <li key={act.id} className="flex items-center justify-between py-3 gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{act.activityName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {formatNumFa(act.durationMinutes)} دقیقه · MET {toFa(act.met)} · {srcLabel} · {toFa(act.timestamp)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-left">
                          <span className="text-sm font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">
                            −{formatNumFa(act.caloriesBurned)}
                          </span>
                          <span className="block text-[10px] text-slate-400 dark:text-slate-500">کیلوکالری</span>
                        </div>
                        <button type="button" onClick={() => beginEditActivity(act)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-[#0F766E]" aria-label="ویرایش فعالیت"><Pencil className="h-4 w-4" /></button>
                        <button
                          type="button"
                          onClick={() => deleteActivity(act.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                          aria-label="حذف فعالیت"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">هنوز فعالیتی برای امروز ثبت نشده است</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  می‌توانید به‌صورت دستی ورزش اضافه کنید یا ردیاب خودکار گام و تمرین را روشن نمایید.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onOpenQuickActivity}
                    className="rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                  >
                    ثبت دستی ورزش
                  </button>
                  <button
                    type="button"
                    onClick={onGoToAutoTracker}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    ردیاب خودکار
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      {editingMeal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setEditingMeal(null)}>
          <form onSubmit={saveMealEdit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="font-extrabold text-slate-900 dark:text-slate-100">ویرایش وعده: {editingMeal.foodName}</h3>
            <label className="block text-xs font-semibold">نوع وعده<select value={mealEditType} onChange={(e) => setMealEditType(e.target.value as MealType)} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-2.5">{(Object.keys(MEAL_TYPE_LABELS) as MealType[]).map((type) => <option key={type} value={type}>{MEAL_TYPE_LABELS[type]}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold">وزن کل (گرم)<input type="number" min="1" value={mealEditGrams} onChange={(e) => setMealEditGrams(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-2.5" /></label>
              <label className="text-xs font-semibold">تعداد / ضریب<input type="number" min="0.1" step="0.1" value={mealEditQuantity} onChange={(e) => setMealEditQuantity(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-2.5" /></label>
            </div>
            <label className="block text-xs font-semibold">عنوان واحد مصرف<input value={mealEditUnit} onChange={(e) => setMealEditUnit(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-2.5" /></label>
            <label className="block text-xs font-semibold">ساعت ثبت<input type="time" value={mealEditTime} onChange={(e) => setMealEditTime(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-2.5" /></label>
            <p className="text-[11px] text-slate-500">مقادیر کالری و درشت‌مغذی‌ها بر اساس وزن جدید دوباره محاسبه می‌شوند.</p>
            <div className="flex gap-2"><button type="submit" className="flex-1 rounded-xl bg-[#0F766E] p-2.5 text-sm font-bold text-white">ذخیره وعده</button><button type="button" onClick={() => setEditingMeal(null)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm">انصراف</button></div>
          </form>
        </div>
      )}

      {editingActivity && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setEditingActivity(null)}>
          <form onSubmit={saveActivityEdit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="font-extrabold text-slate-900 dark:text-slate-100">ویرایش فعالیت: {editingActivity.activityName}</h3>
            <label className="block text-xs font-semibold">مدت فعالیت (دقیقه)<input type="number" min="1" max="1440" value={activityEditMinutes} onChange={(e) => setActivityEditMinutes(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-2.5" /></label>
            <label className="block text-xs font-semibold">گام‌های منتسب به این فعالیت<input type="number" min="0" max="200000" value={activityEditSteps} onChange={(e) => setActivityEditSteps(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-2.5" /></label>
            <p className="text-[11px] text-slate-500">کالری سوزانده‌شده بر اساس مدت جدید و وزن پروفایل دوباره محاسبه می‌شود.</p>
            <div className="flex gap-2"><button type="submit" className="flex-1 rounded-xl bg-[#EA580C] p-2.5 text-sm font-bold text-white">ذخیره فعالیت</button><button type="button" onClick={() => setEditingActivity(null)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm">انصراف</button></div>
          </form>
        </div>
      )}

    </div>
  );
};
