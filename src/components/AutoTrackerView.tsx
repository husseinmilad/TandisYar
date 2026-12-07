import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Footprints,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Smartphone,
  Square,
  Trash2,
} from 'lucide-react';
import { AppStore } from '../store/useAppStore';
import { calculateCaloriesBurned } from '../data/activities';
import { formatDecimalFa, formatNumFa, toFa } from '../utils/format';

const FITNESS_BANNER_IMG = '/src/assets/images/banner_fitness_activity_1796626591839.jpg';

interface AutoTrackerViewProps {
  store: AppStore;
}

export const AutoTrackerView: React.FC<AutoTrackerViewProps> = ({ store }) => {
  const {
    activeUser,
    activities,
    logActivity,
    addAutoRoutine,
    toggleAutoRoutine,
    updateAutoRoutine,
    deleteAutoRoutine,
    runAutoRoutinesNow,
    pushToast,
  } = store;

  // Live Sensor Step Detector state
  const [sensorActive, setSensorActive] = useState(false);
  const [simulatingMotion, setSimulatingMotion] = useState(false);
  const [motionMode, setMotionMode] = useState<'walk' | 'brisk' | 'run'>('brisk');
  const [liveSteps, setLiveSteps] = useState(0);
  const [sensorSeconds, setSensorSeconds] = useState(0);
  const lastStepTimestamp = useRef<number>(0);

  // Live Workout Stopwatch state
  const [selectedWorkoutId, setSelectedWorkoutId] = useState(activities[4]?.id ?? activities[0].id);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  // Add Auto Routine form
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineActId, setRoutineActId] = useState('act-walk-brisk');
  const [routineMin, setRoutineMin] = useState(25);
  const [routineTime, setRoutineTime] = useState('18:00');
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [editRoutineTitle, setEditRoutineTitle] = useState('');
  const [editRoutineActId, setEditRoutineActId] = useState('act-walk-brisk');
  const [editRoutineMinutes, setEditRoutineMinutes] = useState('25');
  const [editRoutineTime, setEditRoutineTime] = useState('18:00');

  const beginEditRoutine = (rule: (typeof activeUser.autoRoutines)[number]) => {
    setEditingRoutineId(rule.id);
    setEditRoutineTitle(rule.title);
    setEditRoutineActId(rule.activityId);
    setEditRoutineMinutes(String(rule.durationMinutes));
    setEditRoutineTime(rule.scheduledTime);
  };

  const saveRoutineEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoutineId || !editRoutineTitle.trim()) return;
    updateAutoRoutine(editingRoutineId, {
      title: editRoutineTitle.trim(),
      activityId: editRoutineActId,
      durationMinutes: Math.max(5, Number(editRoutineMinutes) || 20),
      scheduledTime: editRoutineTime,
    });
    setEditingRoutineId(null);
  };

  const [bannerFailed, setBannerFailed] = useState(false);

  const selectedWorkout = activities.find((a) => a.id === selectedWorkoutId) ?? activities[0];
  const workoutMinutes = timerSeconds / 60;
  const liveWorkoutBurn = calculateCaloriesBurned(selectedWorkout.met, activeUser.weightKg, Math.max(0.1, workoutMinutes));

  const sensorMet = motionMode === 'run' ? 8.3 : motionMode === 'brisk' ? 4.3 : 3.0;
  const sensorBurn = calculateCaloriesBurned(sensorMet, activeUser.weightKg, Math.max(0.2, sensorSeconds / 60));
  const sensorDistanceKm = (liveSteps * 0.74) / 1000;

  // Real DeviceMotion listener + optional desktop simulation
  useEffect(() => {
    if (!sensorActive) return;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const magnitude = Math.sqrt((acc.x ?? 0) ** 2 + (acc.y ?? 0) ** 2 + (acc.z ?? 0) ** 2);
      const now = Date.now();
      if (magnitude > 12.2 && now - lastStepTimestamp.current > 320) {
        lastStepTimestamp.current = now;
        setLiveSteps((s) => s + 1);
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    const secInterval = window.setInterval(() => {
      setSensorSeconds((s) => s + 1);
      if (simulatingMotion) {
        const stepsPerSec = motionMode === 'run' ? 3 : motionMode === 'brisk' ? 2 : 1;
        setLiveSteps((s) => s + stepsPerSec);
      }
    }, 1000);

    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.clearInterval(secInterval);
    };
  }, [sensorActive, simulatingMotion, motionMode]);

  // Live Workout Timer effect
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const startSensorTracking = async (simulate: boolean) => {
    // Request iOS motion permission if applicable
    const dm = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    if (!simulate && typeof dm?.requestPermission === 'function') {
      try {
        await dm.requestPermission();
      } catch {
        // Fallback smoothly
      }
    }
    setSimulatingMotion(simulate);
    setSensorActive(true);
    pushToast(
      simulate ? 'شبیه‌ساز حسگر حرکتی اندروید فعال شد' : 'حسگر گام‌شمار خودکار فعال شد',
      'گام‌ها و کالری‌سوزی شما به‌صورت زنده ثبت می‌شوند.',
      'info'
    );
  };

  const stopAndAutoLogSensor = () => {
    setSensorActive(false);
    setSimulatingMotion(false);
    if (liveSteps > 0 || sensorSeconds >= 10) {
      const actId = motionMode === 'run' ? 'act-jogging' : motionMode === 'brisk' ? 'act-walk-brisk' : 'act-walk-casual';
      const act = activities.find((a) => a.id === actId) ?? activities[0];
      const mins = Math.max(1, Math.round(sensorSeconds / 60) || Math.max(1, Math.round(liveSteps / 110)));
      logActivity(act, mins, 'auto_sensor', liveSteps);
    }
    setLiveSteps(0);
    setSensorSeconds(0);
  };

  const finishAndAutoLogWorkout = () => {
    setTimerRunning(false);
    if (timerSeconds >= 5) {
      const mins = Math.max(1, Math.round(timerSeconds / 60));
      logActivity(selectedWorkout, mins, 'auto_timer');
    }
    setTimerSeconds(0);
  };

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const str =
      h > 0
        ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return toFa(str);
  };

  const handleAddRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineTitle.trim()) return;
    addAutoRoutine({
      title: routineTitle.trim(),
      activityId: routineActId,
      durationMinutes: Math.max(5, routineMin),
      scheduledTime: routineTime,
      enabled: true,
    });
    setRoutineTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[180px]">
        {!bannerFailed ? (
          <img
            src={FITNESS_BANNER_IMG}
            alt="دونده در مسیر پارک صبحگاهی برای پایش خودکار فعالیت بدنی"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="h-full w-full object-cover max-h-[210px]"
          />
        ) : (
          <div className="h-[180px] w-full bg-gradient-to-l from-[#0F766E] to-slate-800" />
        )}
        <div className="absolute inset-0 bg-gradient-to-l from-slate-950/85 via-slate-950/55 to-transparent flex flex-col justify-center p-6 text-white">
          <p className="text-xs font-semibold text-emerald-200">
            ثبت خودکار فعالیت‌های روزانه · حسگر شتاب‌سنج گوشی و قوانین هوشمند
          </p>
          <h1 className="mt-1.5 text-xl font-extrabold sm:text-2xl text-balance max-w-2xl">
            پایش زنده گام‌ها، تایمر هوشمند تمرین و ثبت خودکار روتین‌های روزمره
          </h1>
          <p className="mt-1.5 text-xs text-slate-200 max-w-xl leading-5">
            بدون نیاز به محاسبه دستی، هر حرکت و تمرین با ضریب MET علمی و وزن فعلی شما ({formatDecimalFa(activeUser.weightKg)} کیلوگرم) به گزارش روزانه افزوده می‌شود.
          </p>
        </div>
      </section>

      {/* Two-Column Live Auto Trackers */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
        {/* 1. Accelerometer Auto Step & Activity Detector */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-[#0F766E] dark:text-teal-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">تشخیص خودکار حرکت و گام‌شمار حسگر</h2>
              </div>
              <span className={`text-xs font-semibold ${sensorActive ? 'text-[#0F766E] dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'}`}>
                {sensorActive ? (simulatingMotion ? 'در حال شبیه‌سازی زنده' : 'حسگر فعال است') : 'آماده شروع'}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-6 text-slate-500 dark:text-slate-400">
              روی گوشی از حسگر شتاب‌سنج (`DeviceMotion`) برای شمارش خودکار گام‌ها استفاده می‌کند؛ در رایانه نیز می‌توانید با «تست با شبیه‌ساز گام» عملکرد ثبت خودکار را آزمایش کنید.
            </p>

            {/* Activity Mode Selector */}
            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              {[
                { id: 'walk', label: 'پیاده‌روی آرام' },
                { id: 'brisk', label: 'پیاده‌روی تند' },
                { id: 'run', label: 'دویدن' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMotionMode(m.id as 'walk' | 'brisk' | 'run')}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors min-h-[38px] ${
                    motionMode === m.id
                      ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-teal-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Live Sensor Telemetry */}
            <div className="mt-5 grid grid-cols-3 gap-3 border-y border-slate-100 dark:border-slate-800 py-4 text-center">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">گام زنده</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">{formatNumFa(liveSteps)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">مسافت تخمینی</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatDecimalFa(sensorDistanceKm, 2)} <span className="text-xs font-normal text-slate-400 dark:text-slate-500">کم</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">کالری سوزانده‌شده</p>
                <p className="mt-1 text-2xl font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">{formatNumFa(sensorBurn)}</p>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums flex items-center justify-between">
              <span>زمان پایش: {formatTimer(sensorSeconds)}</span>
              <span>ضریب MET انتخابی: {toFa(sensorMet)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!sensorActive ? (
              <>
                <button
                  type="button"
                  onClick={() => startSensorTracking(false)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#115E59] min-h-[46px] whitespace-nowrap"
                >
                  <Footprints className="h-4 w-4" />
                  <span>شروع با حسگر گوشی</span>
                </button>
                <button
                  type="button"
                  onClick={() => startSensorTracking(true)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 min-h-[46px] whitespace-nowrap"
                >
                  <Activity className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
                  <span>تست با شبیه‌ساز گام</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={stopAndAutoLogSensor}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#C2410C] min-h-[46px]"
              >
                <Square className="h-4 w-4" />
                <span>توقف و ثبت خودکار در گزارش امروز</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Live Workout Stopwatch Auto-Logger */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-[#EA580C] dark:text-orange-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">تایمر هوشمند ثبت تمرین ورزشی</h2>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                MET {toFa(selectedWorkout.met)}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-6 text-slate-500 dark:text-slate-400">
              ورزش مورد نظر را انتخاب کنید و تایمر را بزنید؛ پس از پایان جلسه، کالری دقیق سوزانده‌شده به‌طور خودکار در دفترچه امروز ثبت می‌شود.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">انتخاب نوع تمرین</label>
              <select
                value={selectedWorkoutId}
                disabled={timerRunning}
                onChange={(e) => setSelectedWorkoutId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:border-[#0F766E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none disabled:opacity-60 min-h-[44px]"
              >
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nameFa} (MET {toFa(a.met)})
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-5 rounded-xl bg-[#F6F8F7] dark:bg-slate-800/70 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">زمان سپری‌شده</p>
                <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                  {formatTimer(timerSeconds)}
                </p>
              </div>
              <div className="text-left">
                <p className="text-xs text-slate-500 dark:text-slate-400">کالری زنده</p>
                <p className="mt-1 text-3xl font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">
                  {formatNumFa(liveWorkoutBurn)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white min-h-[46px] transition-colors ${
                timerRunning ? 'bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600' : 'bg-[#0F766E] hover:bg-[#115E59]'
              }`}
            >
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{timerRunning ? 'مکث تمرین' : timerSeconds > 0 ? 'ادامه تمرین' : 'شروع تمرین'}</span>
            </button>
            <button
              type="button"
              disabled={timerSeconds < 5}
              onClick={finishAndAutoLogWorkout}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#C2410C] disabled:opacity-40 min-h-[46px]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>پایان و ثبت خودکار</span>
            </button>
          </div>
        </div>
      </section>

      {/* Automated Daily Routine Rules */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">روتین‌های ثبت خودکار روزانه</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              فعالیت‌های تکرارشونده روزمره خود را تعریف کنید تا با یک لمس یا به‌صورت روزانه در گزارش ثبت شوند.
            </p>
          </div>
          <button
            type="button"
            onClick={runAutoRoutinesNow}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#115E59] whitespace-nowrap min-h-[42px]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>همگام‌سازی و ثبت روتین‌های امروز</span>
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeUser.autoRoutines.map((rule) => {
              const act = activities.find((a) => a.id === rule.activityId) ?? activities[0];
              const estKcal = calculateCaloriesBurned(act.met, activeUser.weightKg, rule.durationMinutes);
              return (
                <div key={rule.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  {editingRoutineId === rule.id ? (
                    <form onSubmit={saveRoutineEdit} className="grid flex-1 grid-cols-1 sm:grid-cols-4 gap-2">
                      <input value={editRoutineTitle} onChange={(e) => setEditRoutineTitle(e.target.value)} required className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-2 text-sm" aria-label="عنوان روتین" />
                      <select value={editRoutineActId} onChange={(e) => setEditRoutineActId(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-2 text-xs">{activities.map((item) => <option key={item.id} value={item.id}>{item.nameFa}</option>)}</select>
                      <input type="number" min="5" max="180" value={editRoutineMinutes} onChange={(e) => setEditRoutineMinutes(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-2 text-xs" aria-label="مدت به دقیقه" />
                      <input type="time" value={editRoutineTime} onChange={(e) => setEditRoutineTime(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-2 text-xs" />
                      <div className="sm:col-span-4 flex gap-2"><button type="submit" className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-bold text-white">ذخیره</button><button type="button" onClick={() => setEditingRoutineId(null)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs">انصراف</button></div>
                    </form>
                  ) : (
                  <>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rule.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {act.nameFa} · {formatNumFa(rule.durationMinutes)} دقیقه · ساعت {toFa(rule.scheduledTime)} · حدود {formatNumFa(estKcal)} کیلوکالری
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleAutoRoutine(rule.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors min-h-[36px] ${
                        rule.enabled
                          ? 'bg-[#0F766E]/10 dark:bg-teal-500/15 text-[#0F766E] dark:text-teal-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {rule.enabled ? 'فعال' : 'غیرفعال'}
                    </button>
                    <button type="button" onClick={() => beginEditRoutine(rule)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-[#0F766E]" aria-label="ویرایش روتین"><Pencil className="h-4 w-4" /></button>
                    <button
                      type="button"
                      onClick={() => deleteAutoRoutine(rule.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400"
                      aria-label="حذف روتین"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  </>
                  )}
                </div>
              );
            })}
            {activeUser.autoRoutines.length === 0 && (
              <p className="py-4 text-sm text-slate-500 dark:text-slate-400 text-center">هنوز قانون ثبت خودکاری تعریف نشده است.</p>
            )}
          </div>

          {/* Add new routine form */}
          <form onSubmit={handleAddRoutine} className="grid grid-cols-1 gap-3 border-t border-slate-100 dark:border-slate-800 pt-5 sm:grid-cols-12">
            <input
              type="text"
              required
              value={routineTitle}
              onChange={(e) => setRoutineTitle(e.target.value)}
              placeholder="عنوان روتین (مثلاً پیاده‌روی عصرگاهی پارک)"
              className="sm:col-span-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 min-h-[44px]"
            />
            <select
              value={routineActId}
              onChange={(e) => setRoutineActId(e.target.value)}
              className="sm:col-span-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 min-h-[44px]"
            >
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nameFa}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={5}
              max={180}
              value={routineMin}
              onChange={(e) => setRoutineMin(Number(e.target.value) || 20)}
              className="sm:col-span-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2.5 text-center text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums min-h-[44px]"
              aria-label="دقیقه"
            />
            <input
              type="time"
              value={routineTime}
              onChange={(e) => setRoutineTime(e.target.value)}
              className="sm:col-span-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-2.5 text-xs text-slate-900 dark:text-slate-100 tabular-nums min-h-[44px]"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-teal-500 min-h-[44px] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>افزودن روتین</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
