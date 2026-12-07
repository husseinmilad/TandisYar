import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Database, ExternalLink, Flame, Plus, Search, Utensils } from 'lucide-react';
import { AppStore } from '../store/useAppStore';
import { FOOD_CATEGORY_LABELS, GITHUB_DATA_SOURCES } from '../data/foods';
import { ACTIVITY_CATEGORY_LABELS, calculateCaloriesBurned } from '../data/activities';
import { ActivityCategory, FoodCategory, MealType } from '../types/app';
import { formatNumFa, MEAL_TYPE_LABELS, toFa } from '../utils/format';

interface DatabaseViewProps {
  store: AppStore;
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({ store }) => {
  const { foods, activities, activeUser, logMeal, logActivity, addCustomFood, addCustomActivity } = store;

  const [section, setSection] = useState<'foods' | 'activities' | 'sources'>('foods');
  const [search, setSearch] = useState('');
  const [foodCat, setFoodCat] = useState<FoodCategory | 'all'>('all');
  const [actCat, setActCat] = useState<ActivityCategory | 'all'>('all');

  // Calculator state
  const [calcMealType, setCalcMealType] = useState<MealType>('lunch');
  const [calcDuration, setCalcDuration] = useState(30);
  const [calcWeight, setCalcWeight] = useState(activeUser.weightKg);

  useEffect(() => {
    setCalcWeight(activeUser.weightKg);
  }, [activeUser.weightKg]);

  // Add custom modal form toggles
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodCat, setNewFoodCat] = useState<FoodCategory>('iranian');
  const [newFoodCal, setNewFoodCal] = useState('180');
  const [newFoodPro, setNewFoodPro] = useState('12');
  const [newFoodCarb, setNewFoodCarb] = useState('18');
  const [newFoodFat, setNewFoodFat] = useState('6');

  const [newActName, setNewActName] = useState('');
  const [newActCat, setNewActCat] = useState<ActivityCategory>('running_walking');
  const [newActMet, setNewActMet] = useState('6.0');
  const [newActIntensity, setNewActIntensity] = useState<'کم' | 'متوسط' | 'زیاد'>('متوسط');

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods.filter((f) => {
      if (foodCat !== 'all' && f.category !== foodCat) return false;
      if (!q) return true;
      return f.nameFa.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q);
    });
  }, [foods, foodCat, search]);

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (actCat !== 'all' && a.category !== actCat) return false;
      if (!q) return true;
      return (
        a.nameFa.toLowerCase().includes(q) ||
        a.nameEn.toLowerCase().includes(q) ||
        a.code.includes(q)
      );
    });
  }, [activities, actCat, search]);

  const handleCreateCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFoodName.trim()) return;
    addCustomFood({
      nameFa: newFoodName.trim(),
      nameEn: newFoodName.trim(),
      category: newFoodCat,
      caloriesPer100g: Math.max(0, Number(newFoodCal) || 0),
      proteinPer100g: Math.max(0, Number(newFoodPro) || 0),
      carbsPer100g: Math.max(0, Number(newFoodCarb) || 0),
      fatPer100g: Math.max(0, Number(newFoodFat) || 0),
      fiberPer100g: 1.5,
      servings: [
        { label: 'پرس متوسط (۱۵۰ گرم)', grams: 150 },
        { label: '۱۰۰ گرم', grams: 100 },
      ],
    });
    setNewFoodName('');
    setShowAddForm(false);
  };

  const handleCreateCustomActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActName.trim()) return;
    addCustomActivity({
      code: `C${Math.floor(1000 + Math.random() * 8999)}`,
      nameFa: newActName.trim(),
      nameEn: newActName.trim(),
      category: newActCat,
      met: Math.max(1, Number(newActMet) || 4),
      intensity: newActIntensity,
      descriptionFa: 'فعالیت ورزشی سفارشی تعریف‌شده در بانک محلی',
    });
    setNewActName('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-2xl">
            بانک کالری غذاها، ورزش‌ها و محاسبه‌گر MET
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm tabular-nums">
            {formatNumFa(foods.length)} ماده غذایی ایرانی و بین‌المللی · {formatNumFa(activities.length)} فعالیت ورزشی استاندارد از مخازن عمومی گیت‌هاب
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 self-start">
          {[
            { id: 'foods', label: 'مواد غذایی' },
            { id: 'activities', label: 'ورزش‌ها (MET)' },
            { id: 'sources', label: 'منابع گیت‌هاب' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id as 'foods' | 'activities' | 'sources');
                setShowAddForm(false);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                section === tab.id
                  ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {section !== 'sources' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-xl">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  section === 'foods'
                    ? 'جستجوی غذا (قورمه‌سبزی، کباب، سنگک، جو دوسر، سالمون)...'
                    : 'جستجوی ورزش یا کد Compendium (دویدن، شنا، بوکس، پیلاتس)...'
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2.5 pr-10 pl-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {section === 'foods' ? (
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>ثبت مستقیم در:</span>
                  <select
                    value={calcMealType}
                    onChange={(e) => setCalcMealType(e.target.value as MealType)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
                  >
                    {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mt) => (
                      <option key={mt} value={mt}>
                        {MEAL_TYPE_LABELS[mt]}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <label className="flex items-center gap-1.5">
                    <Calculator className="h-3.5 w-3.5 text-[#EA580C] dark:text-orange-400" />
                    <span>وزن (کیلوگرم):</span>
                    <input
                      type="number"
                      min={35}
                      max={200}
                      value={calcWeight}
                      onChange={(e) => setCalcWeight(Math.max(35, Number(e.target.value) || 70))}
                      className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-center font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span>مدت (دقیقه):</span>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      step={5}
                      value={calcDuration}
                      onChange={(e) => setCalcDuration(Math.max(5, Number(e.target.value) || 30))}
                      className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-center font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </label>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] whitespace-nowrap min-h-[40px]"
              >
                <Plus className="h-4 w-4" />
                <span>{section === 'foods' ? 'افزودن غذای جدید' : 'افزودن ورزش جدید'}</span>
              </button>
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {section === 'foods' ? (
              <>
                <button
                  type="button"
                  onClick={() => setFoodCat('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    foodCat === 'all'
                      ? 'bg-slate-900 dark:bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  همه دسته‌ها ({formatNumFa(foods.length)})
                </button>
                {(Object.keys(FOOD_CATEGORY_LABELS) as FoodCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFoodCat(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      foodCat === cat
                        ? 'bg-slate-900 dark:bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {FOOD_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActCat('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    actCat === 'all'
                      ? 'bg-slate-900 dark:bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  همه فعالیت‌ها ({formatNumFa(activities.length)})
                </button>
                {(Object.keys(ACTIVITY_CATEGORY_LABELS) as ActivityCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActCat(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      actCat === cat
                        ? 'bg-slate-900 dark:bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {ACTIVITY_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </>
            )}
          </div>

          {/* Inline Custom Item Creator */}
          {showAddForm && section === 'foods' && (
            <form onSubmit={handleCreateCustomFood} className="grid grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 sm:grid-cols-6">
              <input
                type="text"
                required
                value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                placeholder="نام غذای جدید"
                className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <select
                value={newFoodCat}
                onChange={(e) => setNewFoodCat(e.target.value as FoodCategory)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(FOOD_CATEGORY_LABELS) as FoodCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {FOOD_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={newFoodCal}
                onChange={(e) => setNewFoodCal(e.target.value)}
                placeholder="کالری/۱۰۰گ"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
              />
              <input
                type="number"
                value={newFoodPro}
                onChange={(e) => setNewFoodPro(e.target.value)}
                placeholder="پروتئین"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#115E59]"
              >
                ذخیره غذا
              </button>
            </form>
          )}

          {showAddForm && section === 'activities' && (
            <form onSubmit={handleCreateCustomActivity} className="grid grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 sm:grid-cols-5">
              <input
                type="text"
                required
                value={newActName}
                onChange={(e) => setNewActName(e.target.value)}
                placeholder="نام ورزش یا فعالیت جدید"
                className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <select
                value={newActCat}
                onChange={(e) => setNewActCat(e.target.value as ActivityCategory)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(ACTIVITY_CATEGORY_LABELS) as ActivityCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {ACTIVITY_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={newActMet}
                  onChange={(e) => setNewActMet(e.target.value)}
                  placeholder="MET"
                  className="w-1/2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                />
                <select
                  value={newActIntensity}
                  onChange={(e) => setNewActIntensity(e.target.value as 'کم' | 'متوسط' | 'زیاد')}
                  className="w-1/2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="کم">کم</option>
                  <option value="متوسط">متوسط</option>
                  <option value="زیاد">زیاد</option>
                </select>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C]"
              >
                ذخیره ورزش
              </button>
            </form>
          )}
        </div>
      )}

      {/* Foods Table */}
      {section === 'foods' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">نام ماده غذایی</th>
                  <th className="px-4 py-3.5">واحد رایج</th>
                  <th className="px-4 py-3.5 tabular-nums">کالری (۱۰۰ گرم)</th>
                  <th className="px-4 py-3.5 tabular-nums">پروتئین</th>
                  <th className="px-4 py-3.5 tabular-nums">کربوهیدرات</th>
                  <th className="px-4 py-3.5 tabular-nums">چربی</th>
                  <th className="px-5 py-3.5 text-left">اقدام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredFoods.map((food) => {
                  const defaultServing = food.servings[0];
                  const servingKcal = Math.round((food.caloriesPer100g * defaultServing.grams) / 100);
                  return (
                    <tr key={food.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{food.nameFa}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          {FOOD_CATEGORY_LABELS[food.category]} · {food.sourceRepo}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {defaultServing.label} ({formatNumFa(servingKcal)} کالری)
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatNumFa(food.caloriesPer100g)}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 tabular-nums">{toFa(food.proteinPer100g)} گرم</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 tabular-nums">{toFa(food.carbsPer100g)} گرم</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 tabular-nums">{toFa(food.fatPer100g)} گرم</td>
                      <td className="px-5 py-3 text-left">
                        <button
                          type="button"
                          onClick={() => logMeal(food, calcMealType, defaultServing.label, defaultServing.grams, 1)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#0F766E] dark:text-teal-400 hover:border-[#0F766E] hover:bg-[#0F766E]/5 dark:hover:bg-teal-500/10 whitespace-nowrap"
                        >
                          <Utensils className="h-3.5 w-3.5" />
                          <span>ثبت در {MEAL_TYPE_LABELS[calcMealType]}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredFoods.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">هیچ ماده غذایی مطابق جستجوی شما یافت نشد.</p>
          )}
        </div>
      )}

      {/* Activities Table */}
      {section === 'activities' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">نام ورزش / فعالیت بدنی</th>
                  <th className="px-4 py-3.5">کد Compendium</th>
                  <th className="px-4 py-3.5">شدت</th>
                  <th className="px-4 py-3.5 tabular-nums">ضریب MET</th>
                  <th className="px-4 py-3.5 tabular-nums">
                    کالری‌سوزی ({formatNumFa(calcDuration)} دقیقه)
                  </th>
                  <th className="px-5 py-3.5 text-left">اقدام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredActivities.map((act) => {
                  const kcal = calculateCaloriesBurned(act.met, calcWeight, calcDuration);
                  return (
                    <tr key={act.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{act.nameFa}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          {ACTIVITY_CATEGORY_LABELS[act.category]} · {act.descriptionFa}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-slate-400">{act.code}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-300">{act.intensity}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100 tabular-nums">{toFa(act.met)}</td>
                      <td className="px-4 py-3 font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">
                        {formatNumFa(kcal)} کیلوکالری
                      </td>
                      <td className="px-5 py-3 text-left">
                        <button
                          type="button"
                          onClick={() => logActivity(act, calcDuration, 'manual')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#EA580C] dark:text-orange-400 hover:border-[#EA580C] hover:bg-orange-50 dark:hover:bg-orange-500/10 whitespace-nowrap"
                        >
                          <Flame className="h-3.5 w-3.5" />
                          <span>ثبت ({toFa(calcDuration)} دقیقه)</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredActivities.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">هیچ فعالیت ورزشی مطابق جستجوی شما یافت نشد.</p>
          )}
        </div>
      )}

      {/* GitHub Open Repositories Attribution View */}
      {section === 'sources' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center gap-2.5">
              <Database className="h-5 w-5 text-[#0F766E] dark:text-teal-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">مخازن عمومی گیت‌هاب و فرمول‌های علمی مورد استفاده</h2>
            </div>
            <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
              اطلاعات کالری غذاها و ضرایب سوخت‌وساز ورزش‌ها در سلامت همراه از مخازن متن‌باز عمومی در گیت‌هاب استخراج، پاک‌سازی و با واحدهای رایج آشپزی ایرانی بومی‌سازی شده تا به‌صورت کاملاً آفلاین و سریع روی دستگاه شما اجرا شود.
            </p>
            <div className="mt-4 rounded-xl bg-[#F6F8F7] dark:bg-slate-800 p-4 text-xs leading-6 text-slate-700 dark:text-slate-300 space-y-1">
              <p className="font-bold text-slate-900 dark:text-slate-100">فرمول علمی محاسبه کالری‌سوزی فعالیت‌ها (Compendium of Physical Activities):</p>
              <p className="font-mono-num text-left" dir="ltr">
                Calories Burned (kcal) = (MET × 3.5 × Weight_kg / 200) × Duration_minutes
              </p>
              <p className="font-bold text-slate-900 dark:text-slate-100 pt-2">فرمول محاسبه متابولیسم پایه (Mifflin-St Jeor BMR):</p>
              <p className="font-mono-num text-left" dir="ltr">
                BMR = (10 × Weight_kg) + (6.25 × Height_cm) − (5 × Age) + (Male ? +5 : −161)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {GITHUB_DATA_SOURCES.map((src) => (
              <div key={src.repo} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3">
                <div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E] dark:text-teal-400 hover:underline font-mono-num"
                    dir="ltr"
                  >
                    <span>{src.repo}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-6">{src.role}</p>
                </div>
                <p className="text-xs font-medium text-slate-400 dark:text-slate-500">{src.records}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
