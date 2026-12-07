import { DailyLog, UserProfile } from '../types/app';
import { calculateCaloriesBurned, INITIAL_ACTIVITIES } from './activities';
import { INITIAL_FOODS } from './foods';

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLastNDates(n: number): string[] {
  const result: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    result.push(formatDateISO(d));
  }
  return result;
}

export function calculateBMR(user: Pick<UserProfile, 'gender' | 'weightKg' | 'heightCm' | 'age'>): number {
  // Mifflin-St Jeor equation
  const base = 10 * user.weightKg + 6.25 * user.heightCm - 5 * user.age;
  return Math.round(user.gender === 'male' ? base + 5 : base - 161);
}

export function calculateTDEE(user: Pick<UserProfile, 'gender' | 'weightKg' | 'heightCm' | 'age' | 'activityLevel'>): number {
  const multipliers: Record<UserProfile['activityLevel'], number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };
  return Math.round(calculateBMR(user) * multipliers[user.activityLevel]);
}

export function calculateDailyCalorieTarget(user: UserProfile): number {
  const tdee = calculateTDEE(user);
  if (user.goal === 'lose') return Math.max(1250, tdee - 420);
  if (user.goal === 'gain') return tdee + 320;
  return tdee;
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  const h = heightCm / 100;
  return Number((weightKg / (h * h)).toFixed(1));
}

function makeMealEntry(foodId: string, mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack', servingIndex: number, qty: number, timeStr: string, uid: string) {
  const food = INITIAL_FOODS.find((f) => f.id === foodId) ?? INITIAL_FOODS[0];
  const serving = food.servings[servingIndex] ?? food.servings[0];
  const grams = Math.round(serving.grams * qty);
  const factor = grams / 100;
  return {
    id: uid,
    foodId: food.id,
    foodName: food.nameFa,
    mealType,
    unitLabel: serving.label,
    quantity: qty,
    grams,
    calories: Math.round(food.caloriesPer100g * factor),
    protein: Number((food.proteinPer100g * factor).toFixed(1)),
    carbs: Number((food.carbsPer100g * factor).toFixed(1)),
    fat: Number((food.fatPer100g * factor).toFixed(1)),
    fiber: Number(((food.fiberPer100g ?? 0) * factor).toFixed(1)),
    timestamp: timeStr,
  };
}

function makeActivityEntry(
  activityId: string,
  durationMinutes: number,
  weightKg: number,
  source: 'manual' | 'auto_sensor' | 'auto_timer' | 'auto_routine',
  timeStr: string,
  uid: string,
  steps?: number
) {
  const act = INITIAL_ACTIVITIES.find((a) => a.id === activityId) ?? INITIAL_ACTIVITIES[1];
  return {
    id: uid,
    activityId: act.id,
    activityName: act.nameFa,
    met: act.met,
    durationMinutes,
    caloriesBurned: calculateCaloriesBurned(act.met, weightKg, durationMinutes),
    source,
    steps,
    timestamp: timeStr,
  };
}

function build14DayLogs(
  seedIdx: number,
  startWeight: number,
  weightDelta14d: number,
  complianceFactor: number,
  primaryActId: string
): Record<string, DailyLog> {
  const dates = getLastNDates(14);
  const logs: Record<string, DailyLog> = {};

  const breakfastPool = ['gr-sangak', 'da-boiled-egg', 'gr-oats', 'ir-adasi', 'in-omelette-veggie'];
  const lunchPool = ['ir-ghormeh-sabzi', 'ir-zereshk-polo', 'ir-joojeh-kabab', 'ir-sabzi-polo-mahi', 'ir-adas-polo', 'ir-gheymeh'];
  const dinnerPool = ['ir-mirza-ghasemi', 'in-caesar-salad', 'pr-chicken-breast', 'ir-ash-reshteh', 'pr-salmon', 'ir-kookoo-sabzi'];
  const snackPool = ['fv-apple', 'da-greek-yogurt', 'fv-almonds', 'fv-banana', 'fv-dates', 'fv-pomegranate'];

  dates.forEach((date, dayIdx) => {
    const progress = dayIdx / 13;
    const wave = Math.sin((dayIdx + seedIdx) * 1.1) * 0.18;
    const dayWeight = Number((startWeight + weightDelta14d * progress + wave).toFixed(1));

    const bFood = breakfastPool[(dayIdx + seedIdx) % breakfastPool.length];
    const lFood = lunchPool[(dayIdx + seedIdx * 2) % lunchPool.length];
    const dFood = dinnerPool[(dayIdx + seedIdx) % dinnerPool.length];
    const sFood = snackPool[(dayIdx + seedIdx * 3) % snackPool.length];

    const meals = [
      makeMealEntry(bFood, 'breakfast', 0, 1.5, '07:45', `m-${seedIdx}-${dayIdx}-b1`),
      makeMealEntry('da-feta', 'breakfast', 0, 1, '07:50', `m-${seedIdx}-${dayIdx}-b2`),
      makeMealEntry(lFood, 'lunch', 0, 1, '13:30', `m-${seedIdx}-${dayIdx}-l1`),
      makeMealEntry('gr-white-rice', 'lunch', 1, complianceFactor > 0.78 ? 1.5 : 2.5, '13:35', `m-${seedIdx}-${dayIdx}-l2`),
      makeMealEntry(sFood, 'snack', 0, 1, '17:15', `m-${seedIdx}-${dayIdx}-s1`),
      makeMealEntry(dFood, 'dinner', 0, 1, '20:30', `m-${seedIdx}-${dayIdx}-d1`),
    ];

    const walkMins = Math.round((20 + ((dayIdx * 7 + seedIdx * 5) % 25)) * complianceFactor);
    const steps = Math.round(walkMins * 115 + 2400 + ((dayIdx * 431 + seedIdx * 217) % 1900));

    const activities = [
      makeActivityEntry('act-walk-brisk', walkMins, dayWeight, 'auto_sensor', '08:30', `a-${seedIdx}-${dayIdx}-1`, Math.round(walkMins * 115)),
    ];

    if ((dayIdx + seedIdx) % 2 === 0 || dayIdx === 13) {
      const sportMins = Math.round((28 + ((dayIdx * 5 + seedIdx * 3) % 25)) * complianceFactor);
      activities.push(
        makeActivityEntry(
          primaryActId,
          sportMins,
          dayWeight,
          dayIdx % 3 === 0 ? 'auto_routine' : 'auto_timer',
          '18:15',
          `a-${seedIdx}-${dayIdx}-2`
        )
      );
    }

    logs[date] = {
      date,
      meals,
      activities,
      waterGlasses: Math.min(12, Math.max(4, Math.round(6 + complianceFactor * 3 + (dayIdx % 3) - 1))),
      steps,
      weightKg: dayWeight,
    };
  });

  return logs;
}

export function createInitialUsers(): UserProfile[] {
  return [
    {
      id: 'usr-amir',
      name: 'امیرمهدی موسوی',
      city: 'تهران',
      age: 29,
      gender: 'male',
      heightCm: 179,
      weightKg: 81.4,
      targetWeightKg: 75.0,
      activityLevel: 'moderate',
      goal: 'lose',
      dietPlanId: 'balanced_iranian',
      dailyStepGoal: 8500,
      waterGoalGlasses: 9,
      status: 'active',
      joinedDate: '۱۴۰۵/۰۷/۱۲',
      logs: build14DayLogs(1, 83.0, -1.6, 0.92, 'act-jogging'),
      reminders: [
        { id: 'rem-1', title: 'صبحانه سالم و پروتئینی', type: 'meal', time: '07:45', enabled: true, daysLabel: 'هر روز' },
        { id: 'rem-2', title: 'نوشیدن یک لیوان آب', type: 'water', time: '11:00', enabled: true, daysLabel: 'هر روز' },
        { id: 'rem-3', title: 'ثبت وعده ناهار', type: 'meal', time: '13:30', enabled: true, daysLabel: 'هر روز' },
        { id: 'rem-4', title: 'پیاده‌روی تند یا دویدن عصرگاهی', type: 'workout', time: '18:00', enabled: true, daysLabel: 'شنبه تا پنجشنبه' },
        { id: 'rem-5', title: 'وزن‌کشی هفتگی صبحگاهی', type: 'weigh_in', time: '07:15', enabled: false, daysLabel: 'شنبه‌ها' },
      ],
      autoRoutines: [
        { id: 'rt-1', title: 'پیاده‌روی صبحگاهی مسیر کار', activityId: 'act-walk-brisk', durationMinutes: 25, scheduledTime: '08:15', enabled: true },
        { id: 'rt-2', title: 'کار ایستاده پشت میز (۲ نوبت)', activityId: 'act-standing-desk', durationMinutes: 45, scheduledTime: '11:30', enabled: true },
        { id: 'rt-3', title: 'کششی و ریکاوری شبانه', activityId: 'act-stretching', durationMinutes: 15, scheduledTime: '21:30', enabled: false },
      ],
    },
    {
      id: 'usr-sara',
      name: 'سارا رضایی',
      city: 'اصفهان',
      age: 26,
      gender: 'female',
      heightCm: 165,
      weightKg: 62.2,
      targetWeightKg: 58.0,
      activityLevel: 'moderate',
      goal: 'lose',
      dietPlanId: 'weight_loss',
      dailyStepGoal: 9000,
      waterGoalGlasses: 8,
      status: 'active',
      joinedDate: '۱۴۰۵/۰۶/۲۸',
      logs: build14DayLogs(2, 63.5, -1.3, 0.95, 'act-pilates'),
      reminders: [
        { id: 'rem-s1', title: 'وعده صبحانه رژیمی', type: 'meal', time: '08:00', enabled: true, daysLabel: 'هر روز' },
        { id: 'rem-s2', title: 'تمرین پیلاتس خانگی', type: 'workout', time: '17:30', enabled: true, daysLabel: 'روزهای زوج' },
      ],
      autoRoutines: [
        { id: 'rt-s1', title: 'پیاده‌روی پارک عصرگاهی', activityId: 'act-walk-brisk', durationMinutes: 30, scheduledTime: '17:45', enabled: true },
      ],
    },
    {
      id: 'usr-reza',
      name: 'رضا کریمی',
      city: 'مشهد',
      age: 34,
      gender: 'male',
      heightCm: 182,
      weightKg: 89.8,
      targetWeightKg: 82.0,
      activityLevel: 'active',
      goal: 'lose',
      dietPlanId: 'high_protein',
      dailyStepGoal: 10000,
      waterGoalGlasses: 10,
      status: 'active',
      joinedDate: '۱۴۰۵/۰۵/۱۴',
      logs: build14DayLogs(3, 91.6, -1.8, 0.89, 'act-weights-vigorous'),
      reminders: [
        { id: 'rem-r1', title: 'شیک پروتئین پس از تمرین', type: 'meal', time: '19:30', enabled: true, daysLabel: 'هر روز' },
      ],
      autoRoutines: [
        { id: 'rt-r1', title: 'تمرین با وزنه باشگاه', activityId: 'act-weights-vigorous', durationMinutes: 50, scheduledTime: '18:00', enabled: true },
      ],
    },
    {
      id: 'usr-negar',
      name: 'نگار فرهادی',
      city: 'شیراز',
      age: 31,
      gender: 'female',
      heightCm: 168,
      weightKg: 66.5,
      targetWeightKg: 60.0,
      activityLevel: 'light',
      goal: 'lose',
      dietPlanId: 'mediterranean',
      dailyStepGoal: 7500,
      waterGoalGlasses: 8,
      status: 'attention',
      joinedDate: '۱۴۰۵/۰۸/۰۳',
      logs: build14DayLogs(4, 67.1, -0.6, 0.64, 'act-yoga-vinyasa'),
      reminders: [
        { id: 'rem-n1', title: 'نوشیدن آب ظهر', type: 'water', time: '12:00', enabled: true, daysLabel: 'هر روز' },
      ],
      autoRoutines: [
        { id: 'rt-n1', title: 'یوگا صبحگاهی', activityId: 'act-yoga-hatha', durationMinutes: 20, scheduledTime: '07:30', enabled: true },
      ],
    },
    {
      id: 'usr-kian',
      name: 'کیانوش احمدی',
      city: 'تبریز',
      age: 24,
      gender: 'male',
      heightCm: 176,
      weightKg: 68.4,
      targetWeightKg: 73.0,
      activityLevel: 'very_active',
      goal: 'gain',
      dietPlanId: 'high_protein',
      dailyStepGoal: 9500,
      waterGoalGlasses: 11,
      status: 'active',
      joinedDate: '۱۴۰۵/۰۷/۰۱',
      logs: build14DayLogs(5, 67.3, 1.1, 0.94, 'act-hiit'),
      reminders: [
        { id: 'rem-k1', title: 'میان‌وعده پرکالری بعدازظهر', type: 'meal', time: '16:30', enabled: true, daysLabel: 'هر روز' },
      ],
      autoRoutines: [
        { id: 'rt-k1', title: 'دوچرخه‌سواری رفت‌وآمد دانشگاه', activityId: 'act-cycle-moderate', durationMinutes: 30, scheduledTime: '08:00', enabled: true },
      ],
    },
    {
      id: 'usr-maryam',
      name: 'مریم شریفی',
      city: 'کرج',
      age: 38,
      gender: 'female',
      heightCm: 162,
      weightKg: 74.1,
      targetWeightKg: 65.0,
      activityLevel: 'light',
      goal: 'lose',
      dietPlanId: 'keto',
      dailyStepGoal: 7000,
      waterGoalGlasses: 9,
      status: 'attention',
      joinedDate: '۱۴۰۵/۰۶/۰۹',
      logs: build14DayLogs(6, 75.0, -0.9, 0.71, 'act-walk-incline'),
      reminders: [
        { id: 'rem-m1', title: 'یادآور آب و الکترولیت کتو', type: 'water', time: '15:00', enabled: true, daysLabel: 'هر روز' },
      ],
      autoRoutines: [
        { id: 'rt-m1', title: 'پیاده‌روی تند صبح', activityId: 'act-walk-brisk', durationMinutes: 25, scheduledTime: '09:00', enabled: true },
      ],
    },
    {
      id: 'usr-pouya',
      name: 'پویا حسینی',
      city: 'رشت',
      age: 27,
      gender: 'male',
      heightCm: 175,
      weightKg: 73.0,
      targetWeightKg: 73.0,
      activityLevel: 'active',
      goal: 'maintain',
      dietPlanId: 'balanced_iranian',
      dailyStepGoal: 10000,
      waterGoalGlasses: 9,
      status: 'active',
      joinedDate: '۱۴۰۵/۰۴/۲۰',
      logs: build14DayLogs(7, 73.1, -0.1, 0.91, 'act-swim-freestyle'),
      reminders: [],
      autoRoutines: [
        { id: 'rt-p1', title: 'شنای صبحگاهی استخر', activityId: 'act-swim-freestyle', durationMinutes: 35, scheduledTime: '07:00', enabled: true },
      ],
    },
    {
      id: 'usr-elham',
      name: 'الهام نادری',
      city: 'یزد',
      age: 35,
      gender: 'female',
      heightCm: 164,
      weightKg: 69.2,
      targetWeightKg: 62.0,
      activityLevel: 'sedentary',
      goal: 'lose',
      dietPlanId: 'weight_loss',
      dailyStepGoal: 6500,
      waterGoalGlasses: 8,
      status: 'paused',
      joinedDate: '۱۴۰۵/۰۸/۱۸',
      logs: build14DayLogs(8, 69.6, -0.4, 0.56, 'act-walk-casual'),
      reminders: [
        { id: 'rem-e1', title: 'وقفه حرکتی هر ۲ ساعت', type: 'workout', time: '14:30', enabled: true, daysLabel: 'روزهای کاری' },
      ],
      autoRoutines: [
        { id: 'rt-e1', title: 'پیاده‌روی آرام پس از شام', activityId: 'act-walk-casual', durationMinutes: 20, scheduledTime: '21:00', enabled: true },
      ],
    },
  ];
}
