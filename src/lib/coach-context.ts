import "server-only";
import { listEntries } from "./records";
import { addDays, dayNumber, diffDays, nextOccurrence, nowTimeIn, todayIn } from "./dates";
import { estimateCycle, cycleFlags } from "./cycle";
import { avg, byDate, habitStreak, foodTotals, hydrationMl, latestWeight, proteinTarget } from "./summary";
import { EX_BY_ID, readiness } from "./workouts";
import type {
  BeautyData, CheckinData, HabitData, HabitLogData, CycleData, DrinkData, Entry, FoodData, JournalData, OccasionData, Profile, ReportData, WorkoutData,
} from "./types";

const MEAL_LABEL: Record<string, string> = {
  breakfast: "Breakfast", morning_snack: "Morning snack", lunch: "Lunch", afternoon_snack: "Afternoon snack",
  dinner: "Dinner", evening_snack: "Evening snack", drinks: "Drinks",
};

function fmtFood(f: Entry<FoodData>) {
  const d = f.data;
  const macros = [d.kcal != null ? `${Math.round(d.kcal)} kcal` : "", d.protein != null ? `${Math.round(d.protein)} g protein` : ""].filter(Boolean).join(", ");
  return `- ${MEAL_LABEL[d.meal]}${d.time ? ` (${d.time})` : ""}: ${d.name}${d.portion ? `, ${d.portion}` : ""}${macros ? ` [${macros}${d.confidence ? `, ${d.confidence} confidence` : ""}]` : ""}${d.notes ? ` (note: ${d.notes})` : ""}`;
}

function fmtWorkout(w: Entry<WorkoutData>) {
  const d = w.data;
  const ex = d.exercises.map((e) => {
    const done = e.sets.filter((s) => s.done);
    const top = Math.max(0, ...e.sets.map((s) => s.weight || 0));
    return `${EX_BY_ID[e.exerciseId]?.name.en ?? e.exerciseId}${top ? ` (top ${top} kg)` : ""}${d.status === "done" ? ` ${done.length}/${e.sets.length} sets` : ""}`;
  });
  return `- ${w.date}: ${d.title} [${d.status}${d.intensity ? `, ${d.intensity}` : ""}]${ex.length ? ` - ${ex.join("; ")}` : ""}`;
}

/** Builds the per-turn context block the coach sees: today's data, cycle, plans and recent history. */
const ACTIVITY_NAMES: Record<string, string> = {
  gym: "gym", home: "home workouts", reformer: "reformer Pilates studio", dumbbells: "dumbbells", bands: "resistance bands",
  belly_dance: "belly dance", pickleball: "pickleball", ems: "EMS (electrical muscle stimulation) training, max once a week", trampoline: "trampoline fitness", walking: "walking",
};

export function buildCoachContext(uid: string, profile: Profile): string {
  const tz = profile.timezone;
  const today = todayIn(tz);
  const from14 = addDays(today, -13);
  const upto = addDays(today, 21);

  const foods = listEntries(uid, { kind: "food", from: from14, to: today }) as Entry<FoodData>[];
  const drinks = listEntries(uid, { kind: "drink", from: from14, to: today }) as Entry<DrinkData>[];
  const checkins = listEntries(uid, { kind: "checkin", from: addDays(today, -60), to: today }) as Entry<CheckinData>[];
  const workouts = listEntries(uid, { kind: "workout", from: from14, to: addDays(today, 7) }) as Entry<WorkoutData>[];
  const cycle = listEntries(uid, { kind: "cycle", from: addDays(today, -200), to: today }) as Entry<CycleData>[];
  const journal = listEntries(uid, { kind: "journal", from: addDays(today, -6), to: today }) as Entry<JournalData>[];
  const occasions = listEntries(uid, { kind: "occasion", from: today, to: upto }) as Entry<OccasionData>[];
  const beauty = listEntries(uid, { kind: "beauty", from: addDays(today, -30), to: upto }) as Entry<BeautyData>[];
  const habits = (listEntries(uid, { kind: "habit" }) as Entry<HabitData>[]).filter((h) => !h.data.archived);
  const habitLogs = listEntries(uid, { kind: "habit_log", from: addDays(today, -60), to: today }) as Entry<HabitLogData>[];
  const reports = listEntries(uid, { kind: "report", from: addDays(today, -14), to: today }) as Entry<ReportData>[];

  const foodsBy = byDate(foods), drinksBy = byDate(drinks), checkBy = byDate(checkins);
  const todayFoods = foodsBy[today] ?? [];
  const todayCheck = checkBy[today]?.[0]?.data;
  const todayCycle = cycle.find((c) => c.date === today)?.data;
  const weight = latestWeight(checkins, profile.startWeightKg);
  const pTarget = proteinTarget(weight, profile.proteinGoalG);
  const totals = foodTotals(todayFoods);
  const water = hydrationMl(drinksBy[today] ?? []);
  const est = profile.tracksCycle ? estimateCycle(cycle, today, profile.cycleLength, profile.periodLength) : null;
  const flags = profile.tracksCycle ? cycleFlags(cycle, today) : [];
  const ready = readiness(todayCheck, todayCycle);

  const lines: string[] = [];
  lines.push(`Today is ${today}, local time ${nowTimeIn(tz)} (${tz}). Diary day ${dayNumber(today, profile.startDate)}.`);
  lines.push("");
  lines.push("## Profile");
  lines.push(`Name: ${profile.name}. ${profile.sex ?? ""}${profile.birthDate ? `, age ${Math.floor(diffDays(today, profile.birthDate) / 365.25)}` : ""}${profile.heightCm ? `, ${profile.heightCm} cm` : ""}.`);
  lines.push(`Start weight ${profile.startWeightKg ?? "?"} kg on ${profile.startDate}; latest ${weight ?? "?"} kg.`);
  lines.push(`Goals: ${profile.goals.join(", ") || "not set"}${profile.goalNotes ? `. In their words: ${profile.goalNotes}` : ""}`);
  if (profile.beautyGoals) lines.push(`Beauty & self-care goals: ${profile.beautyGoals}`);
  lines.push(`Dietary needs: ${profile.dietary.join(", ") || "none"}${profile.dietaryNotes ? ` (${profile.dietaryNotes})` : ""}.`);
  lines.push(`Reference targets: protein ~${pTarget} g/day, water ~${profile.waterGoalMl} ml, ${profile.stepsGoal} steps, ${profile.sleepGoalH} h sleep. Calorie tracking ${profile.trackCalories ? "on" : "off (do not volunteer calorie numbers unless asked)"}.`);
  lines.push(`Training: ${profile.trainingDays} days/week, ${profile.experience}, trains at / enjoys: ${profile.equipment.map((e) => ACTIVITY_NAMES[e] ?? e).join(", ") || "unspecified"}.`);
  const holidays = [{ label: "Christmas", date: `${today.slice(0, 4)}-12-25`, recurring: true, kind: "other" }, { label: "New Year's Eve", date: `${today.slice(0, 4)}-12-31`, recurring: true, kind: "other" }];
  const kd = [...holidays, ...profile.keyDates].map((k) => ({ ...k, next: nextOccurrence(k.date, today, !!k.recurring || k.kind === "birthday") }))
    .filter((k) => k.next >= today).map((k) => `${k.label} on ${k.next} (in ${diffDays(k.next, today)} days)`);
  if (kd.length) lines.push(`Key dates: ${kd.join("; ")}.`);
  lines.push("");

  lines.push("## Today so far");
  lines.push(todayFoods.length ? todayFoods.map(fmtFood).join("\n") : "- Nothing logged yet today.");
  lines.push(`Logged totals today: ${Math.round(totals.protein)} g protein${profile.trackCalories ? `, ${Math.round(totals.kcal)} kcal` : ""}. Hydration ${water} ml of ~${profile.waterGoalMl} ml.`);
  if (todayCheck) {
    lines.push(`Check-in: sleep ${todayCheck.sleepHours ?? "?"} h (quality ${todayCheck.sleepQuality ?? "?"}/5), energy ${todayCheck.energy ?? "?"}/5, mood ${todayCheck.mood ?? "?"}/5, soreness ${todayCheck.soreness ?? "?"}/5, stress ${todayCheck.stress ?? "?"}/5, steps ${todayCheck.steps ?? "?"}${todayCheck.weightKg ? `, weight ${todayCheck.weightKg} kg` : ""}.`);
  } else lines.push("No check-in yet today (sleep/energy/mood unknown, ask gently if relevant).");
  lines.push(`Training readiness estimate: ${ready.level}${ready.reasons.length ? ` (${ready.reasons.join(", ")})` : ""}.`);
  lines.push("");

  lines.push("## Cycle (estimate only, not medically certain)");
  if (!profile.tracksCycle) lines.push("User does not track a cycle.");
  else if (est && est.phase !== "unknown") {
    lines.push(`Estimated phase: ${est.phase}, cycle day ${est.cycleDay} of ~${est.cycleLength} (confidence ${est.confidence}). Last period start ${est.lastStart}; next estimated ${est.nextPeriod}.`);
  } else lines.push("Not enough period data to estimate a phase.");
  if (todayCycle) lines.push(`Today's symptoms: ${JSON.stringify(todayCycle)}`);
  if (flags.length) lines.push(`Observations that may need a doctor's opinion: ${flags.map((f) => f.key).join(", ")}.`);
  lines.push("");

  lines.push("## Workouts");
  const todays = workouts.filter((w) => w.date === today);
  lines.push(todays.length ? `Today: ${todays.map((w) => `${w.data.title} [${w.data.status}]`).join(", ")}` : "Today: nothing planned.");
  const upcoming = workouts.filter((w) => w.date > today && w.data.status === "planned");
  if (upcoming.length) lines.push(`Coming up: ${upcoming.map((w) => `${w.date} ${w.data.title}`).join("; ")}`);
  const past = workouts.filter((w) => w.date < today && w.data.status === "done");
  if (past.length) lines.push("Recent completed sessions:\n" + past.slice(-5).map(fmtWorkout).join("\n"));
  lines.push("");

  lines.push("## Last 7 days (before today)");
  for (let i = 7; i >= 1; i--) {
    const d = addDays(today, -i);
    if (d < profile.startDate) continue;
    const f = foodsBy[d] ?? [];
    const c = checkBy[d]?.[0]?.data;
    const t = foodTotals(f);
    const w = workouts.filter((x) => x.date === d && x.data.status === "done").map((x) => x.data.title);
    lines.push(`- ${d}: ${f.length} food entries, ${Math.round(t.protein)} g protein, water ${hydrationMl(drinksBy[d] ?? [])} ml${c ? `, sleep ${c.sleepHours ?? "?"} h, energy ${c.energy ?? "?"}/5, mood ${c.mood ?? "?"}/5` : ""}${w.length ? `, trained: ${w.join(", ")}` : ""}`);
  }
  const yFoods = foodsBy[addDays(today, -1)] ?? [];
  if (yFoods.length) lines.push("Yesterday's meals:\n" + yFoods.map(fmtFood).join("\n"));
  const avgSleep = avg(checkins.filter((c) => c.date >= addDays(today, -7)).map((c) => c.data.sleepHours));
  if (avgSleep) lines.push(`Average sleep this week: ${avgSleep.toFixed(1)} h.`);
  lines.push("");

  if (journal.length) {
    lines.push("## Recent diary entries");
    for (const j of journal.slice(-3)) {
      const d = j.data;
      lines.push(`- ${j.date}: ${[d.feelings, d.text].filter(Boolean).join(" ").slice(0, 600)}${d.hunger != null ? ` | hunger ${d.hunger}/5` : ""}${d.stress != null ? ` | stress ${d.stress}/5` : ""}${d.cravings ? ` | cravings: ${d.cravings}` : ""}${d.symptoms ? ` | symptoms: ${d.symptoms}` : ""}${d.achievements ? ` | wins: ${d.achievements}` : ""}`);
    }
    lines.push("");
  }
  if (habits.length) {
    lines.push("## Habits");
    for (const h of habits) {
      const done = new Set(habitLogs.filter((l) => l.data.habitId === h.id).map((l) => l.date));
      const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).filter((d) => done.has(d)).length;
      lines.push(`- ${h.data.emoji} ${h.data.name}: ${done.has(today) ? "done today" : "not yet today"}, streak ${habitStreak(done, today, addDays)} days, ${week}/7 this week`);
    }
    lines.push("");
  }
  if (occasions.length || beauty.length) {
    lines.push("## Upcoming events");
    for (const o of occasions) lines.push(`- ${o.date}: ${o.data.title} (${o.data.type})${o.data.notes ? ` - ${o.data.notes}` : ""}`);
    for (const b of beauty.filter((b) => b.date >= today)) lines.push(`- ${b.date}: ${b.data.title} (${b.data.category})${b.data.notes ? ` - ${b.data.notes}` : ""}`);
    lines.push("");
  }
  const pastBeauty = beauty.filter((b) => b.date < today && (b.data.feelingAfter || b.data.rating));
  if (pastBeauty.length) {
    lines.push("## Recent beauty & wellness treatments");
    for (const b of pastBeauty.slice(-3)) lines.push(`- ${b.date}: ${b.data.title}${b.data.feelingAfter ? `, felt: ${b.data.feelingAfter}` : ""}${b.data.rating ? ` (${b.data.rating}/5)` : ""}`);
    lines.push("");
  }
  const lastReport = reports[reports.length - 1];
  if (lastReport) lines.push(`## Last weekly report (week of ${lastReport.data.weekStart})\n${lastReport.data.text.slice(0, 1500)}`);
  return lines.join("\n");
}
