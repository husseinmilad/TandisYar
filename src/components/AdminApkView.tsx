import React, { useEffect, useMemo, useState } from 'react';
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
  Download,
  ExternalLink,
  Eye,
  Flame,
  Package,
  RotateCcw,
  Search,
  Smartphone,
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
import { generateAndroidApkKitZip } from '../utils/apkKitGenerator';
import { DietPlanId, UserProfile } from '../types/app';
import { PWAInstallButton } from './PWAInstallButton';

interface AdminApkViewProps {
  store: AppStore;
  initialSubSection?: 'dashboard' | 'apk';
}

export const AdminApkView: React.FC<AdminApkViewProps> = ({ store, initialSubSection = 'dashboard' }) => {
  const {
    users,
    activeUser,
    foods,
    activities,
    setActiveUserId,
    selectDietPlan,
    updateUserProfileFields,
    addNewUser,
    resetDemoData,
    pushToast,
  } = store;

  const [subSection, setSubSection] = useState<'dashboard' | 'apk'>(initialSubSection);

  useEffect(() => {
    setSubSection(initialSubSection);
  }, [initialSubSection]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'attention' | 'paused'>('all');
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);

  // Add user form state
  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState('تهران');
  const [newAge, setNewAge] = useState('30');
  const [newGender, setNewGender] = useState<'male' | 'female'>('male');
  const [newHeight, setNewHeight] = useState('175');
  const [newWeight, setNewWeight] = useState('78');
  const [newTargetWeight, setNewTargetWeight] = useState('72');
  const [newGoal, setNewGoal] = useState<UserProfile['goal']>('lose');
  const [newDiet, setNewDiet] = useState<DietPlanId>('balanced_iranian');

  // APK Export Config state
  const [apkAppName, setApkAppName] = useState('تندیس‌یار');
  const [apkPackageId, setApkPackageId] = useState('com.tandisyar.health');
  const [apkVersion, setApkVersion] = useState('1.0.0');
  const [apkWebUrl, setApkWebUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://tandisyar.app'
  );
  const [generatingZip, setGeneratingZip] = useState(false);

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
        name: x.user.name.split(' ')[0],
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

  const handleDownloadApkKit = async () => {
    setGeneratingZip(true);
    try {
      await generateAndroidApkKitZip(
        {
          appName: apkAppName.trim() || 'تندیس‌یار',
          packageId: apkPackageId.trim() || 'com.tandisyar.health',
          versionName: apkVersion.trim() || '1.0.0',
          versionCode: 1,
          webUrl: apkWebUrl.trim() || window.location.origin,
        },
        foods,
        activities
      );
      pushToast(
        'بسته کامل پروژه APK دانلود شد',
        'فایل ZIP شامل تنظیمات Capacitor، TWA، AndroidManifest و ورک‌فلوی ساخت خودکار گیت‌هاب است.'
      );
    } finally {
      setGeneratingZip(false);
    }
  };

  const statusLabel = (s: UserProfile['status']) =>
    s === 'active' ? 'فعال و منظم' : s === 'attention' ? 'نیازمند پیگیری' : 'متوقف‌شده';

  return (
    <div className="space-y-6">
      {/* Header & Section Switch */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            داشبورد مدیریتی و مرکز خروجی APK اندروید
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            پایش متمرکز پیشرفت کاربران، مدیریت رژیم‌ها و تولید بسته آماده کامپایل APK
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 self-start">
          <button
            type="button"
            onClick={() => setSubSection('dashboard')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
              subSection === 'dashboard' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            پنل مدیریت کاربران
          </button>
          <button
            type="button"
            onClick={() => setSubSection('apk')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
              subSection === 'apk' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            مرکز ساخت و دانلود APK
          </button>
        </div>
      </div>

      {/* ADMIN MANAGEMENT DASHBOARD */}
      {subSection === 'dashboard' && (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">کل کاربران تحت پایش</span>
                <Users className="h-4 w-4 text-[#0F766E]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">{formatNumFa(users.length)}</p>
              <p className="mt-1 text-xs text-slate-400 tabular-nums">
                {formatNumFa(adminKpis.activeCount)} کاربر کاملاً فعال
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">میانگین پایبندی کل</span>
                <UserCheck className="h-4 w-4 text-[#0F766E]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0F766E] tabular-nums">
                {formatNumFa(adminKpis.avgCompliance)}٪
              </p>
              <p className="mt-1 text-xs text-slate-400">بر اساس تراز کالری، گام و آب</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">کالری سوزانده‌شده امروز</span>
                <Flame className="h-4 w-4 text-[#EA580C]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#EA580C] tabular-nums">
                {formatNumFa(adminKpis.totalBurnToday)}
              </p>
              <p className="mt-1 text-xs text-slate-400">مجموع فعالیت تمام کاربران</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">هشدار افت فعالیت</span>
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-amber-700 tabular-nums">
                {formatNumFa(adminKpis.attentionCount)}
              </p>
              <p className="mt-1 text-xs text-slate-400">کاربران نیازمند یادآوری مربی</p>
            </div>
          </div>

          {/* Cohort Comparison Chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">مقایسه درصد پایبندی کاربران به برنامه غذایی و ورزشی</h2>
                <p className="text-xs text-slate-500 mt-0.5">تحلیل عملکرد ۷ روز اخیر هر کاربر</p>
              </div>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>بازنشانی داده‌های نمونه</span>
              </button>
            </div>
            <div className="h-60 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={complianceChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12, direction: 'rtl' }}
                  />
                  <Bar dataKey="compliance" name="درصد پایبندی" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Users Management Table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="جستجوی کاربر بر اساس نام یا شهر..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-4 text-sm focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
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
                          statusFilter === st.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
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
                <form onSubmit={handleCreateUser} className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-6">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="نام و نام خانوادگی"
                    className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="شهر"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as 'male' | 'female')}
                    className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
                  >
                    <option value="male">مرد</option>
                    <option value="female">زن</option>
                  </select>
                  <input
                    type="number"
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value)}
                    placeholder="سن"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    value={newHeight}
                    onChange={(e) => setNewHeight(e.target.value)}
                    placeholder="قد (سانتی‌متر)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    placeholder="وزن فعلی (کگ)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    value={newTargetWeight}
                    onChange={(e) => setNewTargetWeight(e.target.value)}
                    placeholder="وزن هدف (کگ)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
                  />
                  <select
                    value={newGoal}
                    onChange={(e) => setNewGoal(e.target.value as UserProfile['goal'])}
                    className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
                  >
                    <option value="lose">کاهش وزن</option>
                    <option value="maintain">تثبیت وزن</option>
                    <option value="gain">افزایش وزن</option>
                  </select>
                  <select
                    value={newDiet}
                    onChange={(e) => setNewDiet(e.target.value as DietPlanId)}
                    className="col-span-2 rounded-xl border border-slate-200 px-2 py-2 text-xs"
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
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">کاربر</th>
                    <th className="px-4 py-3.5 tabular-nums">وزن / هدف</th>
                    <th className="px-4 py-3.5">رژیم تخصیص‌یافته</th>
                    <th className="px-4 py-3.5 tabular-nums">پایبندی</th>
                    <th className="px-4 py-3.5">وضعیت</th>
                    <th className="px-5 py-3.5 text-left">مدیریت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map(({ user, compliance, bmi }) => {
                    const isCurrent = user.id === activeUser.id;
                    return (
                      <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {user.name} {isCurrent && <span className="text-xs font-bold text-[#0F766E]">(پروفایل فعال)</span>}
                          </p>
                          <p className="text-xs text-slate-400 tabular-nums">
                            {user.city} · {toFa(user.age)} سال · BMI {formatDecimalFa(bmi)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs tabular-nums whitespace-nowrap">
                          <strong className="text-slate-900">{formatDecimalFa(user.weightKg)}</strong> ← {formatDecimalFa(user.targetWeightKg)} کگ
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={user.dietPlanId}
                            onChange={(e) => selectDietPlan(e.target.value as DietPlanId, user.id)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            {DIET_PLANS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nameFa}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums font-bold text-slate-900">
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
                            className={`rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold ${
                              user.status === 'active'
                                ? 'text-[#0F766E]'
                                : user.status === 'attention'
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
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
                              onClick={() => setInspectedUser(user)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>تحلیل</span>
                            </button>
                            {!isCurrent && (
                              <button
                                type="button"
                                onClick={() => setActiveUserId(user.id)}
                                className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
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
        </div>
      )}

      {/* ANDROID APK BUILD & EXPORT STUDIO */}
      {subSection === 'apk' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Configuration & Download Card */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-start gap-3">
                <Package className="h-6 w-6 text-[#0F766E] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">تولید بسته پروژه و ساخت خودکار فایل APK اندروید</h2>
                  <p className="mt-1 text-xs leading-6 text-slate-500">
                    از آنجا که این محیط مبتنی بر وب است و ابزارهای کامپایل Android SDK/Gradle روی سرور آن وجود ندارد، این ابزار تمام فایل‌های پیکربندی بومی اندروید (Capacitor، TWA، AndroidManifest با مجوز حسگر گام‌شمار و اعلان، و اسکریپت کامپایل خودکار GitHub Actions) را همراه با دیتاست‌های JSON در یک فایل ZIP آماده دانلود تولید می‌کند.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">نام نمایشی اپلیکیشن در اندروید</label>
                  <input
                    type="text"
                    value={apkAppName}
                    onChange={(e) => setApkAppName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">شناسه بسته (Package ID)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={apkPackageId}
                    onChange={(e) => setApkPackageId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono-num min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">شماره نسخه (Version Name)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={apkVersion}
                    onChange={(e) => setApkVersion(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono-num min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">نشانی وب منتشرشده (برای TWA)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={apkWebUrl}
                    onChange={(e) => setApkWebUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-mono-num min-h-[44px]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={generatingZip}
                  onClick={handleDownloadApkKit}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white hover:bg-[#115E59] disabled:opacity-60 min-h-[48px]"
                >
                  <Download className="h-4 w-4" />
                  <span>{generatingZip ? 'در حال آماده‌سازی بسته...' : 'دانلود بسته کامل ساخت APK (ZIP)'}</span>
                </button>
                <a
                  href={`https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(apkWebUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 min-h-[48px]"
                >
                  <ExternalLink className="h-4 w-4 text-[#0F766E]" />
                  <span>ساخت آنلاین APK در PWABuilder</span>
                </a>
                <PWAInstallButton />
              </div>
            </div>

            {/* 3-Step APK Release Checklist */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-[#0F766E]" />
                <h2 className="text-base font-bold text-slate-900">مسیرهای سریع دریافت فایل نصبی APK</h2>
              </div>

              <ol className="space-y-4 text-xs leading-6 text-slate-600">
                <li className="border-b border-slate-100 pb-3.5">
                  <p className="font-bold text-slate-900">۰۱. ساخت خودکار APK بدون Android Studio (GitHub Actions)</p>
                  <p className="mt-1">
                    فایل <span className="font-mono-num text-slate-800">.github/workflows/build-android-apk.yml</span> درون بسته ZIP را در مخزن گیت‌هاب قرار دهید تا گیت‌هاب به‌صورت ابری و رایگان فایل <span className="font-mono-num text-slate-800">app-debug.apk</span> را کامپایل و آماده دانلود کند.
                  </p>
                </li>
                <li className="border-b border-slate-100 pb-3.5">
                  <p className="font-bold text-slate-900">۰۲. بسته‌بندی امضاشده با PWABuilder / Bubblewrap</p>
                  <p className="mt-1">
                    اپ تندیس‌یار دارای <span className="font-mono-num text-slate-800">manifest.webmanifest</span> کامل، Service Worker آفلاین و آیکون‌های Maskable ۵۱۲×۵۱۲ است؛ با ورود آدرس وب در PWABuilder فایل APK/AAB آماده انتشار در کافه‌بازار یا گوگل‌پلی تولید می‌شود.
                  </p>
                </li>
                <li>
                  <p className="font-bold text-slate-900">۰۳. نصب مستقیم و تمام‌صفحه روی اندروید (هم‌اکنون)</p>
                  <p className="mt-1">
                    روی گوشی اندروید با مرورگر Chrome دکمه «نصب مستقیم روی گوشی» را بزنید تا اپ با آیکون اختصاصی، بدون نوار آدرس و با پشتیبانی آفلاین روی صفحه اصلی نصب شود.
                  </p>
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* User Drill-Down Modal */}
      {inspectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setInspectedUser(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">تحلیل اختصاصی پیشرفت: {inspectedUser.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {inspectedUser.city} · وزن فعلی {formatDecimalFa(inspectedUser.weightKg)} کگ · هدف {formatDecimalFa(inspectedUser.targetWeightKg)} کگ · پایبندی {formatNumFa(computeUserCompliance(inspectedUser))}٪
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedUser(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="بستن"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">روند تغییر وزن (۱۴ روز اخیر)</p>
                <div className="h-48 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <LineChart data={inspectedSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="weight" name="وزن (کیلوگرم)" stroke="#0F766E" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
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
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
