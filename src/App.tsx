import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import { AppTab, MealType } from './types/app';
import { useAppStore } from './store/useAppStore';
import { TodayView } from './components/TodayView';
import { DatabaseView } from './components/DatabaseView';
import { AutoTrackerView } from './components/AutoTrackerView';
import { DietAnalyticsView } from './components/DietAnalyticsView';
import { AdminApkView } from './components/AdminApkView';
import { QuickLogModal } from './components/QuickLogModal';
import { OfflineIndicator } from './components/PWAInstallButton';

const APP_ICON_IMG = '/health-logo.jpg';

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'داشبورد روزانه', shortLabel: 'امروز', icon: LayoutDashboard },
  { id: 'database', label: 'بانک غذا و ورزش', shortLabel: 'کالری‌ها', icon: Database },
  { id: 'tracker', label: 'ردیاب خودکار', shortLabel: 'خودکار', icon: Activity },
  { id: 'diet', label: 'رژیم و نمودارها', shortLabel: 'رژیم', icon: BarChart3 },
  { id: 'admin', label: 'مدیریت کاربران', shortLabel: 'مدیریت', icon: ShieldCheck },
];

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('salamat-hamrah-theme') === 'dark');
  const [quickModal, setQuickModal] = useState<{ open: boolean; mode: 'meal' | 'activity'; mealType?: MealType }>({
    open: false,
    mode: 'meal',
  });
  const [iconFailed, setIconFailed] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('salamat-hamrah-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  return (
    <div className="app-shell min-h-screen bg-[#F6F8F7] text-[#0F172A] flex">
      {/* Desktop Right-Side RTL Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col border-l border-slate-200 bg-white sticky top-0 h-screen no-print">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 h-16">
          {!iconFailed ? (
            <img
              src={APP_ICON_IMG}
              alt="نشان سلامت همراه"
              referrerPolicy="no-referrer"
              onError={() => setIconFailed(true)}
              className="h-9 w-9 rounded-xl object-cover shrink-0"
            />
          ) : (
            <div className="h-9 w-9 rounded-xl bg-[#0F766E] text-white flex items-center justify-center font-extrabold text-sm shrink-0">
              ت
            </div>
          )}
          <span className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">سلامت همراه</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors min-h-[44px] whitespace-nowrap ${
                  active
                    ? 'bg-[#0F766E]/10 text-[#0F766E]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active User Switcher */}
        <div className="border-t border-slate-200 p-4 space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">پروفایل کاربر فعال</label>
            <select
              value={store.activeUser.id}
              onChange={(e) => store.setActiveUserId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#0F766E] focus:bg-white focus:outline-none min-h-[40px]"
            >
              {store.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.city})
                </option>
              ))}
            </select>
          </div>

        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-base font-extrabold text-slate-900 lg:hidden whitespace-nowrap">سلامت همراه</span>
            <span className="hidden lg:inline text-sm font-semibold text-slate-700 whitespace-nowrap">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="lg:hidden">

            </div>
            <button type="button" onClick={() => setDarkMode((v) => !v)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label={darkMode ? 'فعال‌کردن تم روشن' : 'فعال‌کردن تم تاریک'}>
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setQuickModal({ open: true, mode: 'meal', mealType: 'lunch' })}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Plus className="h-4 w-4" />
              <span>ثبت سریع</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Viewport */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10">
          {activeTab === 'today' && (
            <TodayView
              store={store}
              onOpenQuickMeal={(mealType) => setQuickModal({ open: true, mode: 'meal', mealType: mealType ?? 'lunch' })}
              onOpenQuickActivity={() => setQuickModal({ open: true, mode: 'activity' })}
              onGoToAutoTracker={() => setActiveTab('tracker')}
            />
          )}

          {activeTab === 'database' && <DatabaseView store={store} />}

          {activeTab === 'tracker' && <AutoTrackerView store={store} />}

          {activeTab === 'diet' && <DietAnalyticsView store={store} />}

          {activeTab === 'admin' && (
            <AdminApkView store={store} />
          )}
        </main>
      </div>

      {/* Android-Ergonomic Fixed Mobile Bottom Tab Bar */}
      <nav
        aria-label="ناوبری اصلی موبایل"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden no-print pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'admin') setAdminInitialSection('dashboard');
                  setActiveTab(item.id);
                }}
                className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                  active ? 'text-[#0F766E]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[10px] font-semibold whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Log Modal / Bottom Sheet */}
      {quickModal.open && (
        <QuickLogModal
          mode={quickModal.mode}
          defaultMealType={quickModal.mealType}
          foods={store.foods}
          activities={store.activities}
          userWeightKg={store.activeUser.weightKg}
          onLogMeal={store.logMeal}
          onLogActivity={(act, mins) => store.logActivity(act, mins, 'manual')}
          onClose={() => setQuickModal((m) => ({ ...m, open: false }))}
        />
      )}

      <footer className="px-4 pb-20 pt-4 text-center text-[11px] text-slate-400 lg:pb-5 no-print">ساخته شده توسط سیدحسین موسوی</footer>

      {/* Toast Feedback Stack */}
      <div className="fixed top-16 left-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none no-print">
        {store.toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border bg-white px-4 py-3 shadow-md ${
              toast.tone === 'warning'
                ? 'border-amber-300'
                : toast.tone === 'info'
                  ? 'border-slate-200'
                  : 'border-emerald-200'
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">{toast.title}</p>
              {toast.description && <p className="mt-0.5 text-[11px] text-slate-500 leading-5">{toast.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => store.dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-700 shrink-0 p-1"
              aria-label="بستن اعلان"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <OfflineIndicator />
    </div>
  );
}
