// Pure helpers shared by client and server.
import type { CheckinData, DrinkData, Entry, FoodData, WorkoutData } from "./types";

export function hydrationMl(drinks: Entry<DrinkData>[]): number {
  // Coffee and milk count, electrolyte counts; everything is counted at face value
  // because the goal is a gentle reference, not a strict rule.
  return drinks.reduce((s, d) => s + (d.data.ml || 0), 0);
}

export function foodTotals(foods: Entry<FoodData>[]) {
  return foods.reduce(
    (t, f) => ({
      kcal: t.kcal + (f.data.kcal || 0),
      protein: t.protein + (f.data.protein || 0),
      carbs: t.carbs + (f.data.carbs || 0),
      fat: t.fat + (f.data.fat || 0),
      fibre: t.fibre + (f.data.fibre || 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 },
  );
}

export function proteinTarget(weightKg?: number, override?: number): number {
  if (override) return override;
  if (!weightKg) return 90;
  return Math.round(weightKg * 1.6); // evidence-based range for muscle gain is ~1.6-2.2 g/kg
}

export function byDate<T>(entries: Entry<T>[]): Record<string, Entry<T>[]> {
  const m: Record<string, Entry<T>[]> = {};
  for (const e of entries) (m[e.date] ||= []).push(e);
  return m;
}

export function latestWeight(checkins: Entry<CheckinData>[], fallback?: number): number | undefined {
  for (let i = checkins.length - 1; i >= 0; i--) if (checkins[i].data.weightKg) return checkins[i].data.weightKg;
  return fallback;
}

export function workoutDone(w: Entry<WorkoutData>[]): boolean {
  return w.some((x) => x.data.status === "done");
}

export function avg(nums: (number | undefined)[]): number | null {
  const v = nums.filter((n): n is number => typeof n === "number" && !Number.isNaN(n));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Weekly averages of weight (one point per ISO week with data). */
export function weeklyWeights(checkins: Entry<CheckinData>[], weekStartFn: (d: string) => string) {
  const m: Record<string, number[]> = {};
  for (const c of checkins) if (c.data.weightKg) (m[weekStartFn(c.date)] ||= []).push(c.data.weightKg);
  return Object.entries(m).sort(([a], [b]) => (a < b ? -1 : 1)).map(([week, ws]) => ({ week, value: ws.reduce((a, b) => a + b, 0) / ws.length }));
}

/** Current streak in days for a habit: consecutive done days ending today (or yesterday if today not yet done). */
export function habitStreak(doneDates: Set<string>, today: string, addDaysFn: (d: string, n: number) => string): number {
  let d = doneDates.has(today) ? today : addDaysFn(today, -1);
  let n = 0;
  while (doneDates.has(d)) { n++; d = addDaysFn(d, -1); }
  return n;
}
export function bestStreak(doneDates: Set<string>, addDaysFn: (d: string, n: number) => string): number {
  let best = 0;
  for (const d of doneDates) {
    if (doneDates.has(addDaysFn(d, -1))) continue;
    let n = 0, x = d;
    while (doneDates.has(x)) { n++; x = addDaysFn(x, 1); }
    best = Math.max(best, n);
  }
  return best;
}
