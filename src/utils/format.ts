import { DailyLog, MealType, UserProfile } from '../types/app';
import { calculateDailyCalorieTarget } from '../data/seedUsers';

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toFa(value: number | string): string {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function formatNumFa(n: number): string {
  return toFa(Math.round(n).toLocaleString('en-US'));
}

export function formatDecimalFa(n: number, digits = 1): string {
  return toFa(n.toFixed(digits));
}

export function formatPersianDateShort(isoDate: string): { weekday: string; dayMonth: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  try {
    const weekday = new Intl.DateTimeFormat('fa-IR', { weekday: 'short' }).format(dateObj);
    const dayMonth = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'short' }).format(dateObj);
    return { weekday, dayMonth };
  } catch {
    return { weekday: '', dayMonth: toFa(isoDate) };
  }
}

export function formatPersianFullDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dateObj);
  } catch {
    return toFa(isoDate);
  }
}

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'صبحانه',
  lunch: 'ناهار',
  dinner: 'شام',
  snack: 'میان‌وعده',
};

export function getDailyTotals(log?: DailyLog) {
  if (!log) {
    return {
      caloriesIn: 0,
      caloriesBurned: 0,
      netCalories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      activeMinutes: 0,
      waterGlasses: 0,
      steps: 0,
    };
  }

  const caloriesIn = log.meals.reduce((s, m) => s + m.calories, 0);
  const protein = Number(log.meals.reduce((s, m) => s + m.protein, 0).toFixed(1));
  const carbs = Number(log.meals.reduce((s, m) => s + m.carbs, 0).toFixed(1));
  const fat = Number(log.meals.reduce((s, m) => s + m.fat, 0).toFixed(1));
  const fiber = Number(log.meals.reduce((s, m) => s + m.fiber, 0).toFixed(1));
  const caloriesBurned = log.activities.reduce((s, a) => s + a.caloriesBurned, 0);
  const activeMinutes = log.activities.reduce((s, a) => s + a.durationMinutes, 0);

  return {
    caloriesIn,
    caloriesBurned,
    netCalories: Math.max(0, caloriesIn - caloriesBurned),
    protein,
    carbs,
    fat,
    fiber,
    activeMinutes,
    waterGlasses: log.waterGlasses,
    steps: log.steps,
  };
}

export function computeUserCompliance(user: UserProfile): number {
  const target = calculateDailyCalorieTarget(user);
  const dates = Object.keys(user.logs).sort().slice(-7);
  if (dates.length === 0) return 0;

  let scoreSum = 0;
  dates.forEach((d) => {
    const totals = getDailyTotals(user.logs[d]);
    const diffRatio = Math.abs(totals.netCalories - target) / Math.max(1, target);
    const calScore = Math.max(0, 1 - diffRatio * 1.4);
    const stepScore = Math.min(1, totals.steps / Math.max(1, user.dailyStepGoal));
    const waterScore = Math.min(1, totals.waterGlasses / Math.max(1, user.waterGoalGlasses));
    scoreSum += calScore * 0.5 + stepScore * 0.3 + waterScore * 0.2;
  });

  return Math.round((scoreSum / dates.length) * 100);
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function playReminderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.26);
    });
  } catch {
    // Audio playback blocked by browser autoplay policy
  }
}
