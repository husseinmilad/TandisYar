import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  BellRing,
  Check,
  Download,
  FileSpreadsheet,
  Plus,
  Pencil,
  Printer,
  Trash2,
  TrendingDown,
  Utensils,
} from 'lucide-react';
import { AppStore } from '../store/useAppStore';
import { DIET_PLANS } from '../data/dietPlans';
import { calculateDailyCalorieTarget, getLastNDates } from '../data/seedUsers';
import {
  computeUserCompliance,
  downloadTextFile,
  formatDecimalFa,
  formatNumFa,
  formatPersianDateShort,
  getDailyTotals,
  MEAL_TYPE_LABELS,
  toFa,
} from '../utils/format';
import { ReminderItem } from '../types/app';

interface DietAnalyticsViewProps {
  store: AppStore;
  isDark: boolean;
}

const REMINDER_TYPE_LABELS: Record<ReminderItem['type'], string> = {
  meal: 'وعده غذایی',
  water: 'نوشیدن آب',
  workout: 'تمرین ورزشی',
  weigh_in: 'وزن‌کشی',
};

export const DietAnalyticsView: React.FC<DietAnalyticsViewProps> = ({ store, isDark }) => {
  const {
    activeUser,
    selectDietPlan,
    addReminder,
    toggleReminder,
    updateReminder,
    deleteReminder,
    testReminderNow,
    pushToast,
  } = store;

  const [subTab, setSubTab] = useState<'analytics' | 'diet' | 'reminders'>('analytics');

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const axisTickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    borderRadius: 12,
    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    color: isDark ? '#F8FAFC' : '#0F172A',
    fontSize: 12,
    direction: 'rtl' as const,
    textAlign: 'right' as const,
  };

  // Reminder form state
  const [remTitle, setRemTitle] = useState('');
  const [remType, setRemType] = useState<ReminderItem['type']>('meal');
  const [remTime, setRemTime] = useState('13:00');
  const [remDays, setRemDays] = useState('هر روز');
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [editRemTitle, setEditRemTitle] = useState('');
  const [editRemType, setEditRemType] = useState<ReminderItem['type']>('meal');
  const [editRemTime, setEditRemTime] = useState('13:00');
  const [editRemDays, setEditRemDays] = useState('هر روز');

  const beginEditReminder = (rem: ReminderItem) => {
    setEditingReminderId(rem.id);
    setEditRemTitle(rem.title);
    setEditRemType(rem.type);
    setEditRemTime(rem.time);
    setEditRemDays(rem.daysLabel);
  };

  const saveReminderEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReminderId || !editRemTitle.trim()) return;
    updateReminder(editingReminderId, { title: editRemTitle.trim(), type: editRemType, time: editRemTime, daysLabel: editRemDays });
    setEditingReminderId(null);
  };

  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const activeDiet = DIET_PLANS.find((d) => d.id === activeUser.dietPlanId) ?? DIET_PLANS[0];
  const dailyTarget = calculateDailyCalorieTarget(activeUser);
  const compliance = computeUserCompliance(activeUser);

  const chartSeries = useMemo(() => {
    const dates = getLastNDates(14);
    return dates.map((iso) => {
      const log = activeUser.logs[iso];
      const totals = getDailyTotals(log);
      const { dayMonth } = formatPersianDateShort(iso);
      return {
        date: iso,
        label: dayMonth,
        intake: totals.caloriesIn,
        burned: totals.caloriesBurned,
        net: totals.netCalories,
        target: dailyTarget,
        steps: totals.steps,
        weight: log?.weightKg ?? activeUser.weightKg,
        protein: totals.protein,
        carbs: totals.carbs,
        fat: totals.fat,
      };
    });
  }, [activeUser, dailyTarget]);

  const weeklySummary = useMemo(() => {
    const last7 = chartSeries.slice(-7);
    const avgIn = Math.round(last7.reduce((s, d) => s + d.intake, 0) / Math.max(1, last7.length));
    const avgBurn = Math.round(last7.reduce((s, d) => s + d.burned, 0) / Math.max(1, last7.length));
    const avgSteps = Math.round(last7.reduce((s, d) => s + d.steps, 0) / Math.max(1, last7.length));
    const totalPro = Math.round(last7.reduce((s, d) => s + d.protein, 0));
    const totalCarb = Math.round(last7.reduce((s, d) => s + d.carbs, 0));
    const totalFat = Math.round(last7.reduce((s, d) => s + d.fat, 0));
    const weightChange = Number((chartSeries[chartSeries.length - 1].weight - chartSeries[0].weight).toFixed(1));
    return { avgIn, avgBurn, avgSteps, totalPro, totalCarb, totalFat, weightChange };
  }, [chartSeries]);

  const macroPieData = [
    { name: 'پروتئین', value: Math.max(1, weeklySummary.totalPro * 4), color: isDark ? '#14B8A6' : '#0F766E' },
    { name: 'کربوهیدرات', value: Math.max(1, weeklySummary.totalCarb * 4), color: '#0284C7' },
    { name: 'چربی سالم', value: Math.max(1, weeklySummary.totalFat * 9), color: '#D97706' },
  ];

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      pushToast('مرورگر شما از اعلان سیستم پشتیبانی نمی‌کند؛ یادآورهای داخلی فعال هستند.', undefined, 'info');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
      pushToast(
        res === 'granted' ? 'اعلان‌های گوشی/مرورگر فعال شدند' : 'اعلان درون‌برنامه‌ای فعال است',
        undefined,
        res === 'granted' ? 'success' : 'info'
      );
    } catch {
      pushToast('اعلان‌های درون‌برنامه‌ای و زنگ هشدار فعال هستند', undefined, 'info');
    }
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    addReminder({
      title: remTitle.trim(),
      type: remType,
      time: remTime,
      daysLabel: remDays,
      enabled: true,
    });
    setRemTitle('');
  };

  const handleExportCsv = () => {
    const header = 'Date,Calories_In,Calories_Burned,Net_Calories,Target,Steps,Weight_Kg,Protein_g,Carbs_g,Fat_g\n';
    const rows = chartSeries
      .map(
        (r) =>
          `${r.date},${r.intake},${r.burned},${r.net},${r.target},${r.steps},${r.weight},${r.protein},${r.carbs},${r.fat}`
      )
      .join('\n');
    downloadTextFile(`salamat-hamrah-report-${activeUser.id}.csv`, '\uFEFF' + header + rows, 'text/csv;charset=utf-8');
    pushToast('گزارش اکسل (CSV) ۱۴ روزه دانلود شد');
  };

  const handleExportJson = () => {
    downloadTextFile(
      `salamat-hamrah-profile-${activeUser.id}.json`,
      JSON.stringify(activeUser, null, 2),
      'application/json'
    );
    pushToast('فایل پشتیبان JSON دانلود شد');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-2xl">
            رژیم غذایی، یادآورها و تحلیل پیشرفت
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm tabular-nums">
            پروفایل {activeUser.name} · رژیم فعال: {activeDiet.nameFa} · پایبندی هفته اخیر: {formatNumFa(compliance)}٪
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 self-start no-print">
          {[
            { id: 'analytics', label: 'نمودارها و گزارش' },
            { id: 'diet', label: 'برنامه رژیم غذایی' },
            { id: 'reminders', label: 'یادآورها' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'analytics' | 'diet' | 'reminders')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                subTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ANALYTICS & REPORTING TAB */}
      {subTab === 'analytics' && (
        <div className="space-y-6">
          {/* 4-Column Weekly KPI Summary */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">میانگین دریافتی ۷ روزه</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatNumFa(weeklySummary.avgIn)}
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">هدف: {formatNumFa(dailyTarget)} کیلوکالری</p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">میانگین کالری‌سوزی روزانه</p>
              <p className="mt-2 text-2xl font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">
                {formatNumFa(weeklySummary.avgBurn)}
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                میانگین {formatNumFa(weeklySummary.avgSteps)} گام در روز
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">تغییر وزن ۱۴ روزه</p>
              <p className="mt-2 text-2xl font-extrabold text-[#0F766E] dark:text-teal-400 tabular-nums flex items-center gap-1.5">
                <TrendingDown className="h-5 w-5 shrink-0" />
                <span>
                  {weeklySummary.weightChange > 0 ? '+' : ''}
                  {formatDecimalFa(weeklySummary.weightChange)} کیلوگرم
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                فعلی: {formatDecimalFa(activeUser.weightKg)} · هدف: {formatDecimalFa(activeUser.targetWeightKg)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">شاخص پایبندی به برنامه</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">{formatNumFa(compliance)}٪</p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                {compliance >= 80 ? 'روند عالی و منظم' : compliance >= 65 ? 'قابل بهبود در فعالیت' : 'نیازمند توجه بیشتر'}
              </p>
            </div>
          </div>

          {/* Export Report Action Bar */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex flex-wrap items-center justify-between gap-3 no-print">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">خروجی و گزارش‌گیری تحلیلی</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                گزارش ۱۴ روزه کالری، درشت‌مغذی‌ها و روند وزن را برای ارائه به پزشک یا مربی دریافت کنید.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#115E59] min-h-[40px]"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>دانلود اکسل (CSV)</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 min-h-[40px]"
              >
                <Download className="h-4 w-4" />
                <span>پشتیبان JSON</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 min-h-[40px]"
              >
                <Printer className="h-4 w-4" />
                <span>چاپ گزارش</span>
              </button>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Calorie Intake vs Burned Chart */}
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">روند ۱۴ روزه کالری دریافتی و سوزانده‌شده</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">مقایسه روزانه در برابر هدف کالری خالص ({formatNumFa(dailyTarget)})</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#0F766E]" /> دریافتی
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#EA580C]" /> سوزانده‌شده
                  </span>
                </div>
              </div>
              <div className="h-72 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={chartSeries} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisTickColor }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: axisTickColor }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <ReferenceLine y={dailyTarget} stroke={isDark ? '#94A3B8' : '#0F172A'} strokeDasharray="4 4" />
                    <Bar dataKey="intake" name="کالری دریافتی" fill={isDark ? '#14B8A6' : '#0F766E'} radius={[6, 6, 0, 0]} maxBarSize={24} />
                    <Bar dataKey="burned" name="کالری سوزانده‌شده" fill="#EA580C" radius={[6, 6, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Macro Distribution Donut */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">توزیع انرژی درشت‌مغذی‌ها (۷ روزه)</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">نسبت واقعی دریافتی در مقایسه با الگوی رژیم</p>
              </div>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={macroPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {macroPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-center">
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">پروتئین</p>
                  <p className="text-sm font-bold text-[#0F766E] dark:text-teal-400 tabular-nums">{formatNumFa(weeklySummary.totalPro)} گرم</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">کربوهیدرات</p>
                  <p className="text-sm font-bold text-sky-600 dark:text-sky-400 tabular-nums">{formatNumFa(weeklySummary.totalCarb)} گرم</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">چربی</p>
                  <p className="text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">{formatNumFa(weeklySummary.totalFat)} گرم</p>
                </div>
              </div>
            </div>
          </div>

          {/* Weight Progress Area Chart */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">نمودار روند تغییر وزن بدن (۱۴ روز اخیر)</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  خط‌چین سبز نشان‌دهنده وزن هدف ({formatDecimalFa(activeUser.targetWeightKg)} کیلوگرم) است
                </p>
              </div>
            </div>
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={chartSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isDark ? '#14B8A6' : '#0F766E'} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={isDark ? '#14B8A6' : '#0F766E'} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisTickColor }} axisLine={false} tickLine={false} />
                  <YAxis
                    domain={['dataMin - 1.5', 'dataMax + 1.5']}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <ReferenceLine y={activeUser.targetWeightKg} stroke="#15803D" strokeDasharray="4 4" />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    name="وزن (کیلوگرم)"
                    stroke={isDark ? '#14B8A6' : '#0F766E'}
                    strokeWidth={2.5}
                    fill="url(#weightGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* DIET PLANS TAB */}
      {subTab === 'diet' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DIET_PLANS.map((plan) => {
              const isSelected = plan.id === activeUser.dietPlanId;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border-[#0F766E] dark:border-teal-500 bg-[#0F766E]/[0.04] dark:bg-teal-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{plan.nameFa}</h3>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] dark:text-teal-400 whitespace-nowrap shrink-0">
                          <Check className="h-3.5 w-3.5" /> فعال
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">{plan.tagline}</p>
                    <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">{plan.description}</p>
                  </div>

                  <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <span>پروتئین {toFa(plan.macroSplit.proteinPct)}٪</span>
                      <span>کربوهیدرات {toFa(plan.macroSplit.carbsPct)}٪</span>
                      <span>چربی {toFa(plan.macroSplit.fatPct)}٪</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectDietPlan(plan.id)}
                      disabled={isSelected}
                      className={`w-full rounded-xl py-2.5 text-xs font-bold transition-colors min-h-[42px] ${
                        isSelected
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-default'
                          : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
                      }`}
                    >
                      {isSelected ? 'رژیم فعال فعلی شما' : 'انتخاب و فعال‌سازی این رژیم'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Diet Suggested Daily Schedule */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  برنامه وعده‌های پیشنهادی ({activeDiet.nameFa})
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                آب پیشنهادی: {formatNumFa(activeDiet.waterTargetGlasses)} لیوان
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeDiet.sampleSchedule.map((item) => (
                <div key={item.mealType} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {MEAL_TYPE_LABELS[item.mealType]} <span className="text-xs font-normal text-slate-400 dark:text-slate-500">· ساعت {item.time}</span>
                    </p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.suggestion}</p>
                  </div>
                  <span className="text-sm font-bold text-[#0F766E] dark:text-teal-400 tabular-nums whitespace-nowrap shrink-0">
                    حدود {formatNumFa(item.approxCalories)} کیلوکالری
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REMINDERS TAB */}
      {subTab === 'reminders' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <BellRing className="h-5 w-5 text-[#0F766E] dark:text-teal-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">سیستم یادآوری هوشمند وعده‌ها، آب و ورزش</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  وضعیت اعلان سیستم: {notifPermission === 'granted' ? 'فعال و مجاز' : 'درون‌برنامه‌ای با زنگ هشدار'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap min-h-[42px]"
            >
              فعال‌سازی اعلان گوشی / مرورگر
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">فهرست یادآورهای فعال و زمان‌بندی‌شده</h3>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 px-5">
              {activeUser.reminders.map((rem) => (
                <div key={rem.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  {editingReminderId === rem.id ? (
                    <form onSubmit={saveReminderEdit} className="grid flex-1 grid-cols-1 sm:grid-cols-4 gap-2">
                      <input value={editRemTitle} onChange={(e) => setEditRemTitle(e.target.value)} required className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-2 text-sm" aria-label="عنوان یادآور" />
                      <select value={editRemType} onChange={(e) => setEditRemType(e.target.value as ReminderItem['type'])} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-2 text-xs"><option value="meal">وعده غذایی</option><option value="water">نوشیدن آب</option><option value="workout">تمرین ورزشی</option><option value="weigh_in">وزن‌کشی</option></select>
                      <input type="time" value={editRemTime} onChange={(e) => setEditRemTime(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-2 text-xs" />
                      <input value={editRemDays} onChange={(e) => setEditRemDays(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-2 text-xs" placeholder="روزها" />
                      <div className="sm:col-span-4 flex gap-2"><button type="submit" className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-bold text-white">ذخیره</button><button type="button" onClick={() => setEditingReminderId(null)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs">انصراف</button></div>
                    </form>
                  ) : (
                  <>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rem.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {REMINDER_TYPE_LABELS[rem.type]} · ساعت {toFa(rem.time)} · {rem.daysLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => testReminderNow(rem)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[36px]"
                    >
                      <Bell className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-400" />
                      <span>تست اعلان</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReminder(rem.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold min-h-[36px] ${
                        rem.enabled
                          ? 'bg-[#0F766E]/10 dark:bg-teal-500/15 text-[#0F766E] dark:text-teal-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {rem.enabled ? 'روشن' : 'خاموش'}
                    </button>
                    <button type="button" onClick={() => beginEditReminder(rem)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-[#0F766E]" aria-label="ویرایش یادآور"><Pencil className="h-4 w-4" /></button>
                    <button
                      type="button"
                      onClick={() => deleteReminder(rem.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400"
                      aria-label="حذف یادآور"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  </>
                  )}
                </div>
              ))}
              {activeUser.reminders.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">هنوز یادآوری اضافه نشده است.</p>
              )}
            </div>

            <form onSubmit={handleAddReminder} className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                type="text"
                required
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="عنوان یادآور جدید (مثلاً نوشیدن آب عصرگاهی)"
                className="sm:col-span-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 min-h-[44px]"
              />
              <select
                value={remType}
                onChange={(e) => setRemType(e.target.value as ReminderItem['type'])}
                className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100 min-h-[44px]"
              >
                <option value="meal">وعده غذایی</option>
                <option value="water">نوشیدن آب</option>
                <option value="workout">تمرین ورزشی</option>
                <option value="weigh_in">وزن‌کشی</option>
              </select>
              <input
                type="time"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 tabular-nums min-h-[44px]"
              />
              <input
                type="text"
                value={remDays}
                onChange={(e) => setRemDays(e.target.value)}
                placeholder="تکرار (مثلاً هر روز)"
                className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 min-h-[44px]"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#115E59] min-h-[44px]"
              >
                <Plus className="h-4 w-4" />
                <span>ثبت یادآور</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
