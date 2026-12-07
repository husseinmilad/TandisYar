import React, { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Database,
  Download,
  Eye,
  Flame,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AppStore } from '../store/useAppStore';
import { DIET_PLANS } from '../data/dietPlans';
import { calculateBMI, calculateDailyCalorieTarget, getLastNDates } from '../data/seedUsers';
import {
  computeUserCompliance,
  formatDecimalFa,
  formatNumFa,
  formatPersianDateShort,
  getDailyTotals,
  toFa,
} from '../utils/format';
import { DietPlanId, UserProfile } from '../types/app';

interface AdminApkViewProps {
  store: AppStore;
  isDark: boolean;
}

export const AdminApkView: React.FC<AdminApkViewProps> = ({ store, isDark }) => {
  const {
    users,
    activeUser,
    setActiveUserId,
    selectDietPlan,
    updateUserProfileFields,
    addNewUser,
    deleteUser,
    resetDemoData,
    clearAllData,
    exportFullBackup,
    restoreFromBackup,
  } = store;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'attention' | 'paused'>('all');
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editAge, setEditAge] = useState('30');
  const [editGender, setEditGender] = useState<'male' | 'female'>('male');
  const [editHeight, setEditHeight] = useState('175');
  const [editWeight, setEditWeight] = useState('75');
  const [editTargetWeight, setEditTargetWeight] = useState('70');
  const [editActivityLevel, setEditActivityLevel] = useState<UserProfile['activityLevel']>('moderate');
  const [editGoal, setEditGoal] = useState<UserProfile['goal']>('maintain');
  const [editDiet, setEditDiet] = useState<DietPlanId>('balanced_iranian');
  const [editStepsGoal, setEditStepsGoal] = useState('8000');
  const [editWaterGoal, setEditWaterGoal] = useState('8');
  const [editStatus, setEditStatus] = useState<UserProfile['status']>('active');


  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState('تهران');
  const [newAge, setNewAge] = useState('30');
  const [newGender, setNewGender] = useState<'male' | 'female'>('male');
  const [newHeight, setNewHeight] = useState('175');
  const [newWeight, setNewWeight] = useState('78');
  const [newTargetWeight, setNewTargetWeight] = useState('72');
  const [newGoal, setNewGoal] = useState<UserProfile['goal']>('lose');
  const [newDiet, setNewDiet] = useState<DietPlanId>('balanced_iranian');

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const axisTickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    borderRadius: 12,
    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    color: isDark ? '#F8FAFC' : '#0F172A',
    fontSize: 12,
    direction: 'rtl' as const,
  };

  const enrichedUsers = useMemo(() => {
    const todayIso = getLastNDates(1)[0];
    return users.map((u) => {
      const compliance = computeUserCompliance(u);
      const todayTotals = getDailyTotals(u.logs[todayIso]);
      const target = calculateDailyCalorieTarget(u);
      const bmi = calculateBMI(u.weightKg, u.heightCm);
      return { user: u, compliance, todayTotals, target, bmi };
    });
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedUsers.filter(({ user }) => {
      if (statusFilter !== 'all' && user.status !== statusFilter) return false;
      if (!q) return true;
      return user.name.toLowerCase().includes(q) || user.city.toLowerCase().includes(q);
    });
  }, [enrichedUsers, search, statusFilter]);

  const adminKpis = useMemo(() => {
    const activeCount = users.filter((u) => u.status === 'active').length;
    const attentionCount = users.filter((u) => u.status === 'attention').length;
    const avgCompliance = Math.round(
      enrichedUsers.reduce((s, x) => s + x.compliance, 0) / Math.max(1, enrichedUsers.length)
    );
    const totalBurnToday = enrichedUsers.reduce((s, x) => s + x.todayTotals.caloriesBurned, 0);
    return { activeCount, attentionCount, avgCompliance, totalBurnToday };
  }, [users, enrichedUsers]);

  const complianceChartData = useMemo(
    () =>
      enrichedUsers.map((x) => ({
        name: x.user.name,
        compliance: x.compliance,
        burned: x.todayTotals.caloriesBurned,
      })),
    [enrichedUsers]
  );

  const inspectedSeries = useMemo(() => {
    if (!inspectedUser) return [];
    const dates = getLastNDates(14);
    return dates.map((iso) => {
      const log = inspectedUser.logs[iso];
      const t = getDailyTotals(log);
      return {
        label: formatPersianDateShort(iso).dayMonth,
        weight: log?.weightKg ?? inspectedUser.weightKg,
        intake: t.caloriesIn,
        burned: t.caloriesBurned,
      };
    });
  }, [inspectedUser]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addNewUser({
      name: newName.trim(),
      city: newCity.trim(),
      age: Math.max(12, Number(newAge) || 28),
      gender: newGender,
      heightCm: Math.max(120, Number(newHeight) || 175),
      weightKg: Math.max(35, Number(newWeight) || 75),
      targetWeightKg: Math.max(35, Number(newTargetWeight) || 70),
      goal: newGoal,
      dietPlanId: newDiet,
    });
    setNewName('');
    setShowAddUser(false);
  };

  const beginEditUser = (user: UserProfile) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditCity(user.city);
    setEditAge(String(user.age));
    setEditGender(user.gender);
    setEditHeight(String(user.heightCm));
    setEditWeight(String(user.weightKg));
    setEditTargetWeight(String(user.targetWeightKg));
    setEditActivityLevel(user.activityLevel);
    setEditGoal(user.goal);
    setEditDiet(user.dietPlanId);
    setEditStepsGoal(String(user.dailyStepGoal));
    setEditWaterGoal(String(user.waterGoalGlasses));
    setEditStatus(user.status);
  };

  const handleSaveUserEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editName.trim()) return;
    updateUserProfileFields(editingUser.id, {
      name: editName.trim(),
      city: editCity.trim() || 'تهران',
      age: Math.max(12, Number(editAge) || 30),
      gender: editGender,
      heightCm: Math.max(120, Number(editHeight) || 175),
      weightKg: Math.max(25, Number(editWeight) || 75),
      targetWeightKg: Math.max(25, Number(editTargetWeight) || 70),
      activityLevel: editActivityLevel,
      goal: editGoal,
      dietPlanId: editDiet,
      dailyStepGoal: Math.max(500, Number(editStepsGoal) || 8000),
      waterGoalGlasses: Math.max(1, Number(editWaterGoal) || 8),
      status: editStatus,
    });
    setEditingUser(null);
  };

  const handleRestoreFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        restoreFromBackup(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const statusLabel = (s: UserProfile['status']) =>
    s === 'active' ? 'فعال و منظم' : s === 'attention' ? 'نیازمند پیگیری' : 'متوقف‌شده';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-2xl">
            پنل مدیریت کاربران و اطلاعات
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            پایش متمرکز پیشرفت کاربران، تخصیص رژیم غذایی، پشتیبان‌گیری، بازیابی و پاکسازی داده‌ها
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">کل کاربران تحت پایش</span>
            <Users className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">{formatNumFa(users.length)}</p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {formatNumFa(adminKpis.activeCount)} کاربر کاملاً فعال
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">میانگین پایبندی کل</span>
            <UserCheck className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F766E] dark:text-teal-400 tabular-nums">
            {formatNumFa(adminKpis.avgCompliance)}٪
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">بر اساس تراز کالری، گام و آب</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">کالری سوزانده‌شده امروز</span>
            <Flame className="h-4 w-4 text-[#EA580C] dark:text-orange-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">
            {formatNumFa(adminKpis.totalBurnToday)}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">مجموع فعالیت تمام کاربران</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">هشدار افت فعالیت</span>
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
            {formatNumFa(adminKpis.attentionCount)}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">کاربران نیازمند یادآوری مربی</p>
        </div>
      </div>

      {/* Backup, Restore & Clear Data Management Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <Database className="h-5 w-5 text-[#0F766E] dark:text-teal-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              پشتیبان‌گیری، بازیابی و پاکسازی داده‌ها
            </h2>
            <p className="mt-0.5 text-xs leading-6 text-slate-500 dark:text-slate-400">
              از کل اطلاعات کاربران، سوابق غذایی و ورزشی نسخه پشتیبان JSON بگیرید، فایل پشتیبان قبلی را بازیابی کنید یا تمام داده‌های ذخیره شده را پاکسازی نمایید.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={exportFullBackup}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#115E59] transition-colors min-h-[42px] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>پشتیبان‌گیری (JSON)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors min-h-[42px] whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
            <span>بازیابی اطلاعات</span>
          </button>

          <button
            type="button"
            onClick={() => setShowClearConfirm(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/60 dark:bg-red-950/40 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-100/70 dark:hover:bg-red-950/70 transition-colors min-h-[42px] whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>پاکسازی داده‌ها</span>
          </button>
        </div>
      </section>

      {/* Cohort Comparison Chart */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مقایسه درصد پایبندی کاربران به برنامه غذایی و ورزشی
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">تحلیل عملکرد ۷ روز اخیر هر کاربر</p>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>بازنشانی داده‌های نمونه</span>
          </button>
        </div>
        <div className="h-60 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={complianceChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="name" interval={0} angle={-18} textAnchor="end" height={58} tick={{ fontSize: 10, fill: axisTickColor }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: axisTickColor }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="compliance" name="درصد پایبندی" fill={isDark ? '#14B8A6' : '#0F766E'} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Users Management Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجوی کاربر بر اساس نام یا شهر..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2.5 pr-10 pl-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                {(
                  [
                    { id: 'all', label: 'همه' },
                    { id: 'active', label: 'فعال' },
                    { id: 'attention', label: 'نیازمند پیگیری' },
                    { id: 'paused', label: 'متوقف' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      statusFilter === st.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAddUser((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#115E59] min-h-[40px] whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4" />
                <span>کاربر جدید</span>
              </button>
            </div>
          </div>

          {showAddUser && (
            <form onSubmit={handleCreateUser} className="grid grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 sm:grid-cols-6">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="نام و نام خانوادگی"
                className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="شهر"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              <select
                value={newGender}
                onChange={(e) => setNewGender(e.target.value as 'male' | 'female')}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="male">مرد</option>
                <option value="female">زن</option>
              </select>
              <input
                type="number"
                value={newAge}
                onChange={(e) => setNewAge(e.target.value)}
                placeholder="سن"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
              />
              <input
                type="number"
                value={newHeight}
                onChange={(e) => setNewHeight(e.target.value)}
                placeholder="قد (سانتی‌متر)"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
              />
              <input
                type="number"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                placeholder="وزن فعلی (کگ)"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
              />
              <input
                type="number"
                value={newTargetWeight}
                onChange={(e) => setNewTargetWeight(e.target.value)}
                placeholder="وزن هدف (کگ)"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
              />
              <select
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value as UserProfile['goal'])}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="lose">کاهش وزن</option>
                <option value="maintain">تثبیت وزن</option>
                <option value="gain">افزایش وزن</option>
              </select>
              <select
                value={newDiet}
                onChange={(e) => setNewDiet(e.target.value as DietPlanId)}
                className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {DIET_PLANS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameFa}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#115E59]"
              >
                ثبت کاربر
              </button>
            </form>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">کاربر</th>
                <th className="px-4 py-3.5 tabular-nums">وزن / هدف</th>
                <th className="px-4 py-3.5">رژیم تخصیص‌یافته</th>
                <th className="px-4 py-3.5 tabular-nums">پایبندی</th>
                <th className="px-4 py-3.5">وضعیت</th>
                <th className="px-5 py-3.5 text-left">مدیریت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.map(({ user, compliance, bmi }) => {
                const isCurrent = user.id === activeUser.id;
                return (
                  <tr key={user.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {user.name}{' '}
                        {isCurrent && (
                          <span className="text-xs font-bold text-[#0F766E] dark:text-teal-400">(پروفایل فعال)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                        {user.city} · {toFa(user.age)} سال · BMI {formatDecimalFa(bmi)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      <strong className="text-slate-900 dark:text-slate-100">{formatDecimalFa(user.weightKg)}</strong> ←{' '}
                      {formatDecimalFa(user.targetWeightKg)} کگ
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={user.dietPlanId}
                        onChange={(e) => selectDietPlan(e.target.value as DietPlanId, user.id)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100"
                      >
                        {DIET_PLANS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nameFa}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums font-bold text-slate-900 dark:text-slate-100">
                      {formatNumFa(compliance)}٪
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={user.status}
                        onChange={(e) =>
                          updateUserProfileFields(user.id, {
                            status: e.target.value as UserProfile['status'],
                          })
                        }
                        className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs font-semibold ${
                          user.status === 'active'
                            ? 'text-[#0F766E] dark:text-teal-400'
                            : user.status === 'attention'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <option value="active">{statusLabel('active')}</option>
                        <option value="attention">{statusLabel('attention')}</option>
                        <option value="paused">{statusLabel('paused')}</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => beginEditUser(user)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>ویرایش</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`کاربر «${user.name}» و تمام سوابق او حذف شود؟ این عملیات قابل بازگشت نیست.`)) deleteUser(user.id);
                          }}
                          disabled={users.length <= 1}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-900/70 px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectedUser(user)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>تحلیل</span>
                        </button>
                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => setActiveUserId(user.id)}
                            className="rounded-lg bg-slate-900 dark:bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-teal-500"
                          >
                            فعال‌سازی
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clear Data Confirmation Modal */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">تایید پاکسازی داده‌ها</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="بستن"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
              پیش از پاکسازی توصیه می‌شود یک نسخه پشتیبان JSON ذخیره کنید. کدام نوع پاکسازی را انتخاب می‌کنید؟
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  clearAllData();
                  setShowClearConfirm(false);
                }}
                className="w-full rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 min-h-[44px]"
              >
                پاکسازی کامل همه کاربران و سوابق (شروع از صفر)
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setShowClearConfirm(false);
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 min-h-[44px]"
              >
                بازنشانی به داده‌های نمونه اولیه
              </button>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="w-full rounded-xl py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs" onClick={() => setEditingUser(null)}>
          <form onSubmit={handleSaveUserEdit} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">ویرایش کامل پروفایل کاربر</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">نام، مشخصات بدنی، اهداف و تنظیمات روزانه</p>
              </div>
              <button type="button" onClick={() => setEditingUser(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">نام و نام خانوادگی<input required value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">شهر<input value={editCity} onChange={(e) => setEditCity(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">سن<input type="number" min="12" max="110" value={editAge} onChange={(e) => setEditAge(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">جنسیت<select value={editGender} onChange={(e) => setEditGender(e.target.value as 'male' | 'female')} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm"><option value="male">مرد</option><option value="female">زن</option></select></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">قد (سانتی‌متر)<input type="number" min="120" max="230" value={editHeight} onChange={(e) => setEditHeight(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">وزن فعلی (کیلوگرم)<input type="number" min="25" max="250" step="0.1" value={editWeight} onChange={(e) => setEditWeight(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">وزن هدف (کیلوگرم)<input type="number" min="25" max="250" step="0.1" value={editTargetWeight} onChange={(e) => setEditTargetWeight(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">سطح فعالیت<select value={editActivityLevel} onChange={(e) => setEditActivityLevel(e.target.value as UserProfile['activityLevel'])} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm"><option value="sedentary">کم‌تحرک</option><option value="light">سبک</option><option value="moderate">متوسط</option><option value="active">فعال</option><option value="very_active">بسیار فعال</option></select></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">هدف<select value={editGoal} onChange={(e) => setEditGoal(e.target.value as UserProfile['goal'])} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm"><option value="lose">کاهش وزن</option><option value="maintain">حفظ وزن</option><option value="gain">افزایش وزن</option></select></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">برنامه غذایی<select value={editDiet} onChange={(e) => setEditDiet(e.target.value as DietPlanId)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm">{DIET_PLANS.map((p) => <option key={p.id} value={p.id}>{p.nameFa}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">هدف گام روزانه<input type="number" min="500" max="100000" value={editStepsGoal} onChange={(e) => setEditStepsGoal(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">هدف آب (لیوان)<input type="number" min="1" max="30" value={editWaterGoal} onChange={(e) => setEditWaterGoal(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm" /></label>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">وضعیت کاربر<select value={editStatus} onChange={(e) => setEditStatus(e.target.value as UserProfile['status'])} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm"><option value="active">فعال</option><option value="attention">نیازمند پیگیری</option><option value="paused">متوقف</option></select></label>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#115E59]">ذخیره تغییرات</button>
              <button type="button" onClick={() => setEditingUser(null)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold">انصراف</button>
            </div>
          </form>
        </div>
      )}

      {/* User Drill-Down Modal */}
      {inspectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setInspectedUser(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  تحلیل اختصاصی پیشرفت: {inspectedUser.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {inspectedUser.city} · وزن فعلی {formatDecimalFa(inspectedUser.weightKg)} کگ · هدف{' '}
                  {formatDecimalFa(inspectedUser.targetWeightKg)} کگ · پایبندی{' '}
                  {formatNumFa(computeUserCompliance(inspectedUser))}٪
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedUser(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="بستن"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">روند تغییر وزن (۱۴ روز اخیر)</p>
                <div className="h-48 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <LineChart data={inspectedSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisTickColor }} axisLine={false} tickLine={false} />
                      <YAxis
                        domain={['dataMin - 1', 'dataMax + 1']}
                        tick={{ fontSize: 11, fill: axisTickColor }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        name="وزن (کیلوگرم)"
                        stroke={isDark ? '#14B8A6' : '#0F766E'}
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setActiveUserId(inspectedUser.id);
                    setInspectedUser(null);
                  }}
                  className="rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#115E59]"
                >
                  تغییر پروفایل فعال اپ به این کاربر
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedUser(null)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  بستن
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
