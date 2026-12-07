import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityItem,
  AppToast,
  AutoRoutineRule,
  DailyLog,
  DietPlanId,
  FoodItem,
  LoggedActivity,
  LoggedMeal,
  MealType,
  ReminderItem,
  UserProfile,
} from '../types/app';
import { INITIAL_FOODS } from '../data/foods';
import { calculateCaloriesBurned, INITIAL_ACTIVITIES } from '../data/activities';
import { createInitialUsers, formatDateISO } from '../data/seedUsers';
import { playReminderChime } from '../utils/format';

const STORAGE_KEY = 'salamat_hamrah_state_v1';
const LEGACY_STORAGE_KEY = 'tandisyar_state_v1';
const APP_ICON_URL = '/assets/aistudio/______ChatGPT_______________________95d51f9f.png';

interface PersistedState {
  users: UserProfile[];
  activeUserId: string;
  foods: FoodItem[];
  activities: ActivityItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.users) && parsed.users.length > 0 && Array.isArray(parsed.foods)) {
        return {
          ...parsed,
          activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_ACTIVITIES,
        };
      }
    }
  } catch {
    // Fallback to clean seed state
  }
  const users = createInitialUsers();
  return {
    users,
    activeUserId: users[0].id,
    foods: INITIAL_FOODS,
    activities: INITIAL_ACTIVITIES,
  };
}

function ensureDailyLog(user: UserProfile, date: string): DailyLog {
  if (user.logs[date]) return user.logs[date];
  return {
    date,
    meals: [],
    activities: [],
    waterGlasses: 0,
    steps: 0,
    weightKg: user.weightKg,
  };
}

export function useAppStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateISO(new Date()));
  const [toasts, setToasts] = useState<AppToast[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const pushToast = useCallback((title: string, description?: string, tone: AppToast['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeUser = useMemo(
    () => state.users.find((u) => u.id === state.activeUserId) ?? state.users[0],
    [state.users, state.activeUserId]
  );

  const activeLog = useMemo(() => ensureDailyLog(activeUser, selectedDate), [activeUser, selectedDate]);

  // Helper to update the active user
  const updateActiveUser = useCallback((updater: (user: UserProfile) => UserProfile) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === prev.activeUserId ? updater(u) : u)),
    }));
  }, []);

  // Periodic reminder clock check every 30s
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayIso = formatDateISO(now);

      activeUser.reminders.forEach((rem) => {
        if (rem.enabled && rem.time === hhmm && rem.lastTriggeredDate !== todayIso) {
          playReminderChime();
          pushToast(`یادآور: ${rem.title}`, `زمان برنامه‌ریزی‌شده (${rem.time}) فرا رسید.`, 'info');
          if ('Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification('سلامت همراه — یادآور سلامت', { body: rem.title, icon: APP_ICON_URL });
            } catch {
              // Notification failed inside iframe
            }
          }
          updateActiveUser((u) => ({
            ...u,
            reminders: u.reminders.map((r) => (r.id === rem.id ? { ...r, lastTriggeredDate: todayIso } : r)),
          }));
        }
      });
    };

    const timer = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(timer);
  }, [activeUser.reminders, pushToast, updateActiveUser]);

  const setActiveUserId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeUserId: id }));
      const target = state.users.find((u) => u.id === id);
      if (target) {
        pushToast(`پروفایل فعال به «${target.name}» تغییر یافت`, undefined, 'info');
      }
    },
    [state.users, pushToast]
  );

  const logMeal = useCallback(
    (food: FoodItem, mealType: MealType, unitLabel: string, grams: number, quantity: number) => {
      const factor = grams / 100;
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const newMeal: LoggedMeal = {
        id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        foodId: food.id,
        foodName: food.nameFa,
        mealType,
        unitLabel,
        quantity,
        grams: Math.round(grams),
        calories: Math.round(food.caloriesPer100g * factor),
        protein: Number((food.proteinPer100g * factor).toFixed(1)),
        carbs: Number((food.carbsPer100g * factor).toFixed(1)),
        fat: Number((food.fatPer100g * factor).toFixed(1)),
        fiber: Number((food.fiberPer100g * factor).toFixed(1)),
        timestamp: timeStr,
      };

      updateActiveUser((u) => {
        const current = ensureDailyLog(u, selectedDate);
        return {
          ...u,
          logs: {
            ...u.logs,
            [selectedDate]: {
              ...current,
              meals: [newMeal, ...current.meals],
            },
          },
        };
      });
      pushToast(`«${food.nameFa}» ثبت شد`, `${newMeal.calories} کیلوکالری به برنامه روزانه اضافه شد.`);
    },
    [selectedDate, updateActiveUser, pushToast]
  );

  const deleteMeal = useCallback(
    (mealId: string) => {
      updateActiveUser((u) => {
        const current = ensureDailyLog(u, selectedDate);
        return {
          ...u,
          logs: {
            ...u.logs,
            [selectedDate]: {
              ...current,
              meals: current.meals.filter((m) => m.id !== mealId),
            },
          },
        };
      });
      pushToast('وعده از فهرست روزانه حذف شد', undefined, 'info');
    },
    [selectedDate, updateActiveUser, pushToast]
  );

  const logActivity = useCallback(
    (
      activity: ActivityItem,
      durationMinutes: number,
      source: LoggedActivity['source'] = 'manual',
      steps?: number
    ) => {
      const burned = calculateCaloriesBurned(activity.met, activeUser.weightKg, durationMinutes);
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const newAct: LoggedActivity = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        activityId: activity.id,
        activityName: activity.nameFa,
        met: activity.met,
        durationMinutes: Math.max(1, Math.round(durationMinutes)),
        caloriesBurned: burned,
        source,
        steps,
        timestamp: timeStr,
      };

      updateActiveUser((u) => {
        const current = ensureDailyLog(u, selectedDate);
        return {
          ...u,
          logs: {
            ...u.logs,
            [selectedDate]: {
              ...current,
              activities: [newAct, ...current.activities],
              steps: current.steps + (steps ?? 0),
            },
          },
        };
      });

      const sourceNote =
        source === 'auto_sensor'
          ? 'ثبت خودکار با حسگر حرکت'
          : source === 'auto_timer'
            ? 'ثبت خودکار تایمر تمرین'
            : source === 'auto_routine'
              ? 'ثبت خودکار روتین روزانه'
              : 'ثبت دستی';

      pushToast(`«${activity.nameFa}» ثبت شد`, `${burned} کیلوکالری سوزانده شد (${sourceNote})`);
    },
    [activeUser.weightKg, selectedDate, updateActiveUser, pushToast]
  );

  const deleteActivity = useCallback(
    (activityLogId: string) => {
      updateActiveUser((u) => {
        const current = ensureDailyLog(u, selectedDate);
        return {
          ...u,
          logs: {
            ...u.logs,
            [selectedDate]: {
              ...current,
              activities: current.activities.filter((a) => a.id !== activityLogId),
            },
          },
        };
      });
      pushToast('فعالیت ورزشی حذف شد', undefined, 'info');
    },
    [selectedDate, updateActiveUser, pushToast]
  );

  const updateWater = useCallback(
    (delta: number) => {
      updateActiveUser((u) => {
        const current = ensureDailyLog(u, selectedDate);
        const nextVal = Math.max(0, Math.min(20, current.waterGlasses + delta));
        return {
          ...u,
          logs: {
            ...u.logs,
            [selectedDate]: { ...current, waterGlasses: nextVal },
          },
        };
      });
    },
    [selectedDate, updateActiveUser]
  );

  const updateDailyWeight = useCallback(
    (newWeightKg: number) => {
      if (Number.isNaN(newWeightKg) || newWeightKg < 25 || newWeightKg > 250) return;
      updateActiveUser((u) => {
        const current = ensureDailyLog(u, selectedDate);
        return {
          ...u,
          weightKg: Number(newWeightKg.toFixed(1)),
          logs: {
            ...u.logs,
            [selectedDate]: { ...current, weightKg: Number(newWeightKg.toFixed(1)) },
          },
        };
      });
      pushToast('وزن روزانه به‌روزرسانی شد', `${newWeightKg.toFixed(1)} کیلوگرم در نمودار پیشرفت ثبت شد.`);
    },
    [selectedDate, updateActiveUser, pushToast]
  );

  const updateUserProfileFields = useCallback(
    (userId: string, patch: Partial<UserProfile>) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
      }));
      pushToast('تنظیمات پروفایل ذخیره شد');
    },
    [pushToast]
  );

  const selectDietPlan = useCallback(
    (dietPlanId: DietPlanId, userId?: string) => {
      const targetId = userId ?? state.activeUserId;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === targetId ? { ...u, dietPlanId } : u)),
      }));
      pushToast('برنامه رژیم غذایی با موفقیت فعال شد');
    },
    [state.activeUserId, pushToast]
  );

  // Reminders CRUD
  const addReminder = useCallback(
    (item: Omit<ReminderItem, 'id'>) => {
      const newRem: ReminderItem = { ...item, id: `rem-${Date.now()}` };
      updateActiveUser((u) => ({ ...u, reminders: [newRem, ...u.reminders] }));
      pushToast('یادآور جدید ذخیره شد', `${item.title} — ساعت ${item.time}`);
    },
    [updateActiveUser, pushToast]
  );

  const toggleReminder = useCallback(
    (id: string) => {
      updateActiveUser((u) => ({
        ...u,
        reminders: u.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
      }));
    },
    [updateActiveUser]
  );

  const deleteReminder = useCallback(
    (id: string) => {
      updateActiveUser((u) => ({
        ...u,
        reminders: u.reminders.filter((r) => r.id !== id),
      }));
      pushToast('یادآور حذف شد', undefined, 'info');
    },
    [updateActiveUser, pushToast]
  );

  const testReminderNow = useCallback(
    (rem: ReminderItem) => {
      playReminderChime();
      pushToast(`پیش‌نمایش یادآور: ${rem.title}`, `زمان تنظیم‌شده: ${rem.time} · ${rem.daysLabel}`, 'info');
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('سلامت همراه — یادآور سلامت', { body: rem.title, icon: APP_ICON_URL });
        } catch {
          // Ignore iframe restriction
        }
      }
    },
    [pushToast]
  );

  // Auto Routines CRUD & Trigger
  const addAutoRoutine = useCallback(
    (rule: Omit<AutoRoutineRule, 'id'>) => {
      const newRule: AutoRoutineRule = { ...rule, id: `rt-${Date.now()}` };
      updateActiveUser((u) => ({ ...u, autoRoutines: [newRule, ...u.autoRoutines] }));
      pushToast('قانون ثبت خودکار جدید ایجاد شد', rule.title);
    },
    [updateActiveUser, pushToast]
  );

  const toggleAutoRoutine = useCallback(
    (id: string) => {
      updateActiveUser((u) => ({
        ...u,
        autoRoutines: u.autoRoutines.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
      }));
    },
    [updateActiveUser]
  );

  const deleteAutoRoutine = useCallback(
    (id: string) => {
      updateActiveUser((u) => ({
        ...u,
        autoRoutines: u.autoRoutines.filter((r) => r.id !== id),
      }));
      pushToast('قانون خودکار حذف شد', undefined, 'info');
    },
    [updateActiveUser, pushToast]
  );

  const runAutoRoutinesNow = useCallback(() => {
    const enabled = activeUser.autoRoutines.filter((r) => r.enabled && r.lastLoggedDate !== selectedDate);
    if (enabled.length === 0) {
      pushToast('تمام روتین‌های فعال امروز قبلاً ثبت شده‌اند', undefined, 'info');
      return;
    }

    enabled.forEach((rule) => {
      const act = state.activities.find((a) => a.id === rule.activityId) ?? state.activities[0];
      const stepsEst = act.category === 'running_walking' ? rule.durationMinutes * 110 : undefined;
      logActivity(act, rule.durationMinutes, 'auto_routine', stepsEst);
    });

    updateActiveUser((u) => ({
      ...u,
      autoRoutines: u.autoRoutines.map((r) => (r.enabled ? { ...r, lastLoggedDate: selectedDate } : r)),
    }));
  }, [activeUser.autoRoutines, selectedDate, state.activities, logActivity, updateActiveUser, pushToast]);

  // Custom Food & Activity in Database
  const addCustomFood = useCallback(
    (food: Omit<FoodItem, 'id' | 'sourceRepo' | 'isCustom'>) => {
      const newItem: FoodItem = {
        ...food,
        id: `custom-food-${Date.now()}`,
        sourceRepo: 'افزوده‌شده توسط مدیر/کاربر',
        isCustom: true,
      };
      setState((prev) => ({ ...prev, foods: [newItem, ...prev.foods] }));
      pushToast(`غذای «${newItem.nameFa}» به پایگاه داده افزوده شد`);
    },
    [pushToast]
  );

  const addCustomActivity = useCallback(
    (act: Omit<ActivityItem, 'id' | 'sourceRepo' | 'isCustom'>) => {
      const newItem: ActivityItem = {
        ...act,
        id: `custom-act-${Date.now()}`,
        sourceRepo: 'افزوده‌شده توسط مدیر/کاربر',
        isCustom: true,
      };
      setState((prev) => ({ ...prev, activities: [newItem, ...prev.activities] }));
      pushToast(`ورزش «${newItem.nameFa}» به بانک MET افزوده شد`);
    },
    [pushToast]
  );

  // Admin: add new user
  const addNewUser = useCallback(
    (input: {
      name: string;
      city: string;
      age: number;
      gender: 'male' | 'female';
      heightCm: number;
      weightKg: number;
      targetWeightKg: number;
      goal: UserProfile['goal'];
      dietPlanId: DietPlanId;
    }) => {
      const todayIso = formatDateISO(new Date());
      const newUser: UserProfile = {
        id: `usr-${Date.now()}`,
        name: input.name,
        city: input.city || 'تهران',
        age: input.age,
        gender: input.gender,
        heightCm: input.heightCm,
        weightKg: input.weightKg,
        targetWeightKg: input.targetWeightKg,
        activityLevel: 'moderate',
        goal: input.goal,
        dietPlanId: input.dietPlanId,
        dailyStepGoal: 8000,
        waterGoalGlasses: 8,
        status: 'active',
        joinedDate: 'امروز',
        logs: {
          [todayIso]: {
            date: todayIso,
            meals: [],
            activities: [],
            waterGlasses: 2,
            steps: 1200,
            weightKg: input.weightKg,
          },
        },
        reminders: [
          { id: `rem-${Date.now()}-1`, title: 'ثبت صبحانه', type: 'meal', time: '08:00', enabled: true, daysLabel: 'هر روز' },
          { id: `rem-${Date.now()}-2`, title: 'نوشیدن آب', type: 'water', time: '12:00', enabled: true, daysLabel: 'هر روز' },
        ],
        autoRoutines: [
          { id: `rt-${Date.now()}-1`, title: 'پیاده‌روی روزانه', activityId: 'act-walk-brisk', durationMinutes: 20, scheduledTime: '18:00', enabled: true },
        ],
      };

      setState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        activeUserId: newUser.id,
      }));
      pushToast(`کاربر «${newUser.name}» ایجاد و فعال شد`);
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    const users = createInitialUsers();
    const fresh: PersistedState = {
      users,
      activeUserId: users[0].id,
      foods: INITIAL_FOODS,
      activities: INITIAL_ACTIVITIES,
    };
    setState(fresh);
    setSelectedDate(formatDateISO(new Date()));
    pushToast('داده‌های نمونه با موفقیت بازنشانی شدند', undefined, 'info');
  }, [pushToast]);

  const clearAllData = useCallback(() => {
    const todayIso = formatDateISO(new Date());
    const cleanUser: UserProfile = {
      id: `usr-clean-${Date.now()}`,
      name: 'کاربر جدید',
      city: 'تهران',
      age: 30,
      gender: 'male',
      heightCm: 175,
      weightKg: 75,
      targetWeightKg: 72,
      activityLevel: 'moderate',
      goal: 'maintain',
      dietPlanId: 'balanced_iranian',
      dailyStepGoal: 8000,
      waterGoalGlasses: 8,
      status: 'active',
      joinedDate: 'امروز',
      logs: {
        [todayIso]: {
          date: todayIso,
          meals: [],
          activities: [],
          waterGlasses: 0,
          steps: 0,
          weightKg: 75,
        },
      },
      reminders: [],
      autoRoutines: [],
    };

    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }

    setState({
      users: [cleanUser],
      activeUserId: cleanUser.id,
      foods: INITIAL_FOODS,
      activities: INITIAL_ACTIVITIES,
    });
    setSelectedDate(todayIso);
    pushToast('تمام داده‌ها پاکسازی شدند', 'پروفایل جدید و خالی آماده ثبت اطلاعات شماست.', 'info');
  }, [pushToast]);

  const exportFullBackup = useCallback(() => {
    try {
      const todayIso = formatDateISO(new Date());
      const payload = {
        app: 'سلامت همراه',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: state,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `salamat-hamrah-backup-${todayIso}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      pushToast('فایل پشتیبان ذخیره شد', `نام فایل: salamat-hamrah-backup-${todayIso}.json`);
    } catch {
      pushToast('خطا در ایجاد فایل پشتیبان', 'لطفاً دوباره تلاش کنید.', 'warning');
    }
  }, [state, pushToast]);

  const restoreFromBackup = useCallback(
    (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as { data?: Partial<PersistedState> } & Partial<PersistedState>;
        const candidate = parsed.data ?? parsed;
        if (
          !candidate ||
          !Array.isArray(candidate.users) ||
          candidate.users.length === 0 ||
          !Array.isArray(candidate.foods)
        ) {
          pushToast('فایل پشتیبان نامعتبر است', 'ساختار فایل JSON با سلامت همراه همخوانی ندارد.', 'warning');
          return;
        }

        const nextActiveId = candidate.users.some((u) => u.id === candidate.activeUserId)
          ? (candidate.activeUserId as string)
          : candidate.users[0].id;

        setState({
          users: candidate.users,
          activeUserId: nextActiveId,
          foods: candidate.foods,
          activities:
            Array.isArray(candidate.activities) && candidate.activities.length > 0
              ? candidate.activities
              : INITIAL_ACTIVITIES,
        });
        setSelectedDate(formatDateISO(new Date()));
        pushToast('اطلاعات با موفقیت بازیابی شدند', `${candidate.users.length} پروفایل کاربری و تمام سوابق بازگردانی شدند.`);
      } catch {
        pushToast('خطا در خواندن فایل پشتیبان', 'لطفاً یک فایل JSON معتبر انتخاب کنید.', 'warning');
      }
    },
    [pushToast]
  );

  return {
    users: state.users,
    activeUser,
    activeLog,
    selectedDate,
    setSelectedDate,
    foods: state.foods,
    activities: state.activities,
    toasts,
    dismissToast,
    pushToast,
    setActiveUserId,
    logMeal,
    deleteMeal,
    logActivity,
    deleteActivity,
    updateWater,
    updateDailyWeight,
    updateUserProfileFields,
    selectDietPlan,
    addReminder,
    toggleReminder,
    deleteReminder,
    testReminderNow,
    addAutoRoutine,
    toggleAutoRoutine,
    deleteAutoRoutine,
    runAutoRoutinesNow,
    addCustomFood,
    addCustomActivity,
    addNewUser,
    resetDemoData,
    clearAllData,
    exportFullBackup,
    restoreFromBackup,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
