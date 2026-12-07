import React, { useMemo, useState } from 'react';
import { Flame, Plus, Search, Utensils, X } from 'lucide-react';
import { ActivityItem, FoodItem, MealType } from '../types/app';
import { calculateCaloriesBurned } from '../data/activities';
import { formatNumFa, MEAL_TYPE_LABELS, toFa } from '../utils/format';

interface QuickLogModalProps {
  mode: 'meal' | 'activity';
  defaultMealType?: MealType;
  foods: FoodItem[];
  activities: ActivityItem[];
  userWeightKg: number;
  onLogMeal: (food: FoodItem, mealType: MealType, unitLabel: string, grams: number, quantity: number) => void;
  onLogActivity: (activity: ActivityItem, durationMinutes: number) => void;
  onClose: () => void;
}

export const QuickLogModal: React.FC<QuickLogModalProps> = ({
  mode,
  defaultMealType = 'lunch',
  foods,
  activities,
  userWeightKg,
  onLogMeal,
  onLogActivity,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [mealType, setMealType] = useState<MealType>(defaultMealType);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(foods[0] ?? null);
  const [servingIdx, setServingIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [selectedActivity, setSelectedActivity] = useState<ActivityItem | null>(activities[1] ?? activities[0] ?? null);
  const [durationMin, setDurationMin] = useState(30);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foods.slice(0, 18);
    return foods.filter(
      (f) => f.nameFa.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q)
    );
  }, [foods, query]);

  const filteredActivities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activities.slice(0, 18);
    return activities.filter(
      (a) => a.nameFa.toLowerCase().includes(q) || a.nameEn.toLowerCase().includes(q)
    );
  }, [activities, query]);

  const activeServing = selectedFood?.servings[servingIdx] ?? selectedFood?.servings[0];
  const totalGrams = activeServing ? Math.round(activeServing.grams * quantity) : 100;
  const previewKcal = selectedFood ? Math.round((selectedFood.caloriesPer100g * totalGrams) / 100) : 0;
  const previewBurn = selectedActivity
    ? calculateCaloriesBurned(selectedActivity.met, userWeightKg, durationMin)
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'meal' && selectedFood && activeServing) {
      onLogMeal(selectedFood, mealType, activeServing.label, totalGrams, quantity);
      onClose();
    } else if (mode === 'activity' && selectedActivity) {
      onLogActivity(selectedActivity, durationMin);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-t-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 md:rounded-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 md:hidden" />

        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {mode === 'meal' ? (
              <Utensils className="h-5 w-5 text-[#0F766E] dark:text-teal-400" />
            ) : (
              <Flame className="h-5 w-5 text-[#EA580C] dark:text-orange-400" />
            )}
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {mode === 'meal' ? 'ثبت سریع وعده غذایی' : 'ثبت فعالیت ورزشی و کالری‌سوزی'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="بستن پنجره"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
          <div className="overflow-y-auto p-5 space-y-5">
            {mode === 'meal' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">وعده مورد نظر</label>
                <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mt) => (
                    <button
                      key={mt}
                      type="button"
                      onClick={() => setMealType(mt)}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        mealType === mt
                          ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-teal-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {MEAL_TYPE_LABELS[mt]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === 'meal'
                    ? 'جستجوی غذای ایرانی یا بین‌المللی (مثلاً قورمه‌سبزی، سنگک، تخم‌مرغ)...'
                    : 'جستجوی ورزش یا فعالیت (مثلاً دویدن، پیاده‌روی، شنا، بدنسازی)...'
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2.5 pr-10 pl-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
              />
            </div>

            {mode === 'meal' ? (
              <>
                <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                  {filteredFoods.map((food) => {
                    const isSel = selectedFood?.id === food.id;
                    return (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => {
                          setSelectedFood(food);
                          setServingIdx(0);
                          setQuantity(1);
                        }}
                        className={`w-full flex items-center justify-between px-4 py-2.5 text-right transition-colors min-h-[48px] ${
                          isSel
                            ? 'bg-[#0F766E]/10 dark:bg-teal-500/15 text-[#0F766E] dark:text-teal-300'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0 pl-3">
                          <p className="text-sm font-semibold truncate">{food.nameFa}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatNumFa(food.caloriesPer100g)} کالری در ۱۰۰ گرم · پروتئین {toFa(food.proteinPer100g)} گرم
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                          {food.servings[0]?.label}
                        </span>
                      </button>
                    );
                  })}
                  {filteredFoods.length === 0 && (
                    <p className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">غذایی با این نام یافت نشد.</p>
                  )}
                </div>

                {selectedFood && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F6F8F7] dark:bg-slate-800/60 p-4 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{selectedFood.nameFa}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">منبع داده: {selectedFood.sourceRepo}</p>
                      </div>
                      <div className="text-left shrink-0">
                        <p className="text-xl font-extrabold text-[#0F766E] dark:text-teal-400 tabular-nums">{formatNumFa(previewKcal)}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">کیلوکالری ({formatNumFa(totalGrams)} گرم)</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">واحد اندازه‌گیری</label>
                        <select
                          value={servingIdx}
                          onChange={(e) => setServingIdx(Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F766E] focus:outline-none min-h-[42px]"
                        >
                          {selectedFood.servings.map((s, idx) => (
                            <option key={s.label} value={idx}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">تعداد / ضریب</label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(0.5, Number((q - 0.5).toFixed(1))))}
                            className="flex h-[42px] w-11 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={0.25}
                            max={20}
                            step={0.5}
                            value={quantity}
                            onChange={(e) => setQuantity(Math.max(0.25, Number(e.target.value) || 0.5))}
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 text-center text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums min-h-[42px]"
                          />
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.min(20, Number((q + 0.5).toFixed(1))))}
                            className="flex h-[42px] w-11 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                  {filteredActivities.map((act) => {
                    const isSel = selectedActivity?.id === act.id;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => setSelectedActivity(act)}
                        className={`w-full flex items-center justify-between px-4 py-2.5 text-right transition-colors min-h-[48px] ${
                          isSel
                            ? 'bg-[#EA580C]/10 dark:bg-orange-500/15 text-[#EA580C] dark:text-orange-300'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0 pl-3">
                          <p className="text-sm font-semibold truncate">{act.nameFa}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            ضریب MET: {toFa(act.met)} · شدت {act.intensity}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                          {formatNumFa(calculateCaloriesBurned(act.met, userWeightKg, 30))} کالری / ۳۰ دقیقه
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedActivity && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F6F8F7] dark:bg-slate-800/60 p-4 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{selectedActivity.nameFa}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          بر اساس وزن فعلی ({toFa(userWeightKg)} کیلوگرم) و ضریب MET {toFa(selectedActivity.met)}
                        </p>
                      </div>
                      <div className="text-left shrink-0">
                        <p className="text-xl font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">{formatNumFa(previewBurn)}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">کیلوکالری سوزانده‌شده</p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
                        <span>مدت زمان فعالیت</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">{formatNumFa(durationMin)} دقیقه</span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={180}
                        step={5}
                        value={durationMin}
                        onChange={(e) => setDurationMin(Number(e.target.value))}
                        className="w-full accent-[#EA580C]"
                      />
                      <div className="mt-2 flex items-center gap-2">
                        {[15, 30, 45, 60, 90].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setDurationMin(m)}
                            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                              durationMin === m
                                ? 'bg-[#EA580C] text-white'
                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {toFa(m)} دقیقه
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex items-center gap-3">
            <button
              type="submit"
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition-colors min-h-[46px] ${
                mode === 'meal' ? 'bg-[#0F766E] hover:bg-[#115E59]' : 'bg-[#EA580C] hover:bg-[#C2410C]'
              }`}
            >
              <Plus className="h-4 w-4" />
              <span>{mode === 'meal' ? 'ثبت در برنامه امروز' : 'ثبت کالری‌سوزی امروز'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[46px]"
            >
              انصراف
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
