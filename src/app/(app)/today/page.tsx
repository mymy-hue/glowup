"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { Mascot } from "@/components/mascot";
import { AiBadge, Bar, Disclaimer, Field, Modal, Ring, RichText, Scale, Spinner } from "@/components/ui";
import { addEntry, api, clean, getEntries, numOrU, removeEntry } from "@/lib/api";
import { addDays, dayNumber, diffDays, formatLong, nextOccurrence, weekStart } from "@/lib/dates";
import { estimateCycle } from "@/lib/cycle";
import { byDate, foodTotals, habitStreak, hydrationMl, latestWeight, proteinTarget } from "@/lib/summary";
import { readiness } from "@/lib/workouts";
import type { CheckinData, CycleData, DrinkData, Entry, FoodData, HabitData, HabitLogData, WorkoutData } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

type All = {
  food: Entry<FoodData>[]; drink: Entry<DrinkData>[]; checkin: Entry<CheckinData>[]; workout: Entry<WorkoutData>[];
  cycle: Entry<CycleData>[]; habit: Entry<HabitData>[]; habit_log: Entry<HabitLogData>[];
};

export default function Today() {
  const { profile, t, lang, today, ai } = useApp();
  const [d, setD] = useState<All | null>(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [fbBusy, setFbBusy] = useState(false);

  const load = useCallback(async () => {
    const from = addDays(today, -56);
    const [food, drink, checkin, workout, cycle, habit, habit_log] = await Promise.all([
      getEntries<FoodData>(["food"], addDays(today, -7), today),
      getEntries<DrinkData>(["drink"], addDays(today, -7), today),
      getEntries<CheckinData>(["checkin"], from, today),
      getEntries<WorkoutData>(["workout"], weekStart(today), addDays(weekStart(today), 6)),
      getEntries<CycleData>(["cycle"], addDays(today, -200), today),
      getEntries<HabitData>(["habit"]),
      getEntries<HabitLogData>(["habit_log"], addDays(today, -60), today),
    ]);
    setD({ food, drink, checkin, workout, cycle, habit, habit_log });
  }, [today]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    api("/api/reports?auto=1").catch(() => {}); // creates last week's report automatically once
  }, [load]);

  if (!profile || !d) return <div className="grid place-items-center py-20"><Spinner /></div>;

  const foodsToday = d.food.filter((f) => f.date === today);
  const totals = foodTotals(foodsToday);
  const water = hydrationMl(d.drink.filter((x) => x.date === today));
  const check = d.checkin.find((c) => c.date === today)?.data;
  const cycToday = d.cycle.find((c) => c.date === today)?.data;
  const weight = latestWeight(d.checkin, profile.startWeightKg);
  const pTarget = proteinTarget(weight, profile.proteinGoalG);
  const ready = readiness(check, cycToday);
  const est = profile.tracksCycle ? estimateCycle(d.cycle, today, profile.cycleLength, profile.periodLength) : null;
  const todaysWorkouts = d.workout.filter((w) => w.date === today);
  const hour = new Date().getHours();
  const greet = hour < 12 ? t("greeting_morning") : hour < 18 ? t("greeting_afternoon") : t("greeting_evening");

  // weekly weight trend: this week's avg vs last week's avg
  const avgW = (from: string, to: string) => {
    const v = d.checkin.filter((c) => c.date >= from && c.date <= to && c.data.weightKg).map((c) => c.data.weightKg!);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const wNow = avgW(addDays(today, -6), today), wPrev = avgW(addDays(today, -13), addDays(today, -7));
  const trend = wNow != null && wPrev != null ? wNow - wPrev : null;

  // countdowns
  const year = Number(today.slice(0, 4));
  const fixed = [
    { label: t("christmas"), date: nextOccurrence(`${year}-12-25`, today, true), icon: "🎄" },
    { label: t("nye"), date: nextOccurrence(`${year}-12-31`, today, true), icon: "🥂" },
  ];
  const countdowns = [
    ...profile.keyDates.map((k) => ({ label: k.label, date: nextOccurrence(k.date, today, !!k.recurring || k.kind === "birthday"), icon: k.kind === "wedding" ? "💍" : k.kind === "birthday" ? "🎂" : "✦" })),
    ...fixed,
  ].filter((c) => c.date >= today).sort((a, b) => (a.date < b.date ? -1 : 1));

  // rule-based recommendations
  const recs: string[] = [];
  if (!check) recs.push(t("rec_checkin"));
  if (check?.sleepHours != null && check.sleepHours < 6.5) recs.push(t("rec_sleep"));
  if (ready.level === "gentle") recs.push(t("rec_gentle"));
  if (ready.level === "strong" && todaysWorkouts.some((w) => w.data.status === "planned")) recs.push(t("rec_strong"));
  if (hour >= 14 && totals.protein < pTarget * 0.5) recs.push(t("rec_protein", { g: Math.round(totals.protein) }));
  if (hour >= 12 && water < profile.waterGoalMl * 0.4) recs.push(t("rec_water", { ml: water }));
  if (est && est.phase !== "unknown") recs.push(t(`rec_${est.phase}` as TKey));

  // weekly progress
  const ws = weekStart(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((x) => x <= today);
  const foodBy = byDate(d.food), drinkBy = byDate(d.drink);
  const doneWorkouts = d.workout.filter((w) => w.data.status === "done").length;
  const plannedWorkouts = d.workout.filter((w) => w.data.category !== "rest").length;
  const sleeps = d.checkin.filter((c) => c.date >= ws && c.data.sleepHours != null).map((c) => c.data.sleepHours!);
  const protDays = weekDays.filter((x) => foodBy[x]).map((x) => foodTotals(foodBy[x]).protein);
  const waterDays = weekDays.filter((x) => hydrationMl(drinkBy[x] ?? []) >= profile.waterGoalMl).length;

  const habits = d.habit.filter((h) => !h.data.archived);
  const habitDone = (id: string) => d.habit_log.find((l) => l.data.habitId === id && l.date === today);

  async function addWater(ml: number) {
    await addEntry("drink", today, { type: "water", ml, time: new Date().toTimeString().slice(0, 5) });
    load();
  }
  async function toggleHabit(id: string) {
    const ex = habitDone(id);
    if (ex) await removeEntry(ex.id); else await addEntry("habit_log", today, { habitId: id });
    load();
  }
  async function getFeedback() {
    setFbBusy(true);
    try { setFeedback((await api<{ text: string }>("/api/coach/review", { method: "POST", body: { kind: "daily" } })).text); }
    catch { setFeedback(t("coach_err")); } finally { setFbBusy(false); }
  }

  const tile = "card !p-4 flex flex-col gap-2";
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 animate-rise">
        <div>
          <div className="eyebrow">{t("day_n", { n: dayNumber(today, profile.startDate) })} · {formatLong(today, lang)}</div>
          <h1 className="text-4xl md:text-5xl mt-1">{greet}, <em className="text-burgundy">{profile.name}</em></h1>
        </div>
        <button className="btn-soft" onClick={() => setCheckOpen(true)}>{check ? "✓ " : ""}{t("checkin")}</button>
      </header>

      {/* Recommendations + Chic Chic */}
      <section className="card-soft animate-rise">
        <div className="flex gap-4">
          <Mascot size={72} className="shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="eyebrow mb-2">{t("recommendations")}</div>
            <ul className="space-y-1.5 text-[15px]">{recs.slice(0, 4).map((r, i) => <li key={i} className="flex gap-2"><span className="text-rose">✦</span>{r}</li>)}</ul>
            {feedback && <div className="mt-4 rounded-2xl bg-white/70 p-4"><RichText text={feedback} /><div className="mt-2"><AiBadge /></div></div>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/coach" className="btn-primary btn-sm">🐶 {t("ask_coach")}</Link>
              {ai && <button className="btn-ghost btn-sm" disabled={fbBusy} onClick={getFeedback}>{fbBusy ? <Spinner /> : "✦"} {t("daily_feedback")}</button>}
            </div>
            <Disclaimer className="mt-3" />
          </div>
        </div>
      </section>

      {/* Stat tiles */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Link href="/progress" className={tile}>
          <span className="eyebrow">{t("weight")}</span>
          <span className="serif text-3xl">{weight ?? "–"} <span className="text-base text-taupe">{t("kg")}</span></span>
          <span className="text-xs text-taupe">{trend == null ? t("weekly_trend") : `${trend > 0 ? "+" : ""}${trend.toFixed(1)} ${t("kg")} · ${t("weekly_trend")}`}</span>
        </Link>
        <Link href="/food" className={`${tile} items-center`}>
          <span className="eyebrow self-start">{t("protein")}</span>
          <Ring value={totals.protein} max={pTarget}><span className="serif text-xl">{Math.round(totals.protein)}<span className="text-xs text-taupe">/{pTarget}{t("g")}</span></span></Ring>
        </Link>
        <div className={`${tile} items-center`}>
          <span className="eyebrow self-start">{t("water")}</span>
          <Ring value={water} max={profile.waterGoalMl} color="#b07a52"><span className="serif text-xl">{(water / 1000).toFixed(1)}<span className="text-xs text-taupe">/{profile.waterGoalMl / 1000} L</span></span></Ring>
          <div className="flex gap-1">{[250, 500].map((ml) => <button key={ml} className="chip !px-2.5 !py-0.5 !text-xs" onClick={() => addWater(ml)}>+{ml}</button>)}</div>
        </div>
        <button className={`${tile} text-left`} onClick={() => setCheckOpen(true)}>
          <span className="eyebrow">{t("steps")}</span>
          <span className="serif text-3xl">{check?.steps?.toLocaleString() ?? "–"}</span>
          <Bar value={check?.steps ?? 0} max={profile.stepsGoal} color="bg-rose" />
          <span className="text-xs text-taupe">/ {profile.stepsGoal.toLocaleString()}</span>
        </button>
        <Link href="/fitness" className={tile}>
          <span className="eyebrow">{t("workout")}</span>
          {todaysWorkouts.length ? todaysWorkouts.map((w) => (
            <span key={w.id} className="text-sm">{w.data.status === "done" ? "✓" : "○"} {w.data.title}</span>
          )) : <span className="text-sm text-taupe">{t("no_workout")}</span>}
          <span className="text-xs text-taupe">{t(ready.level === "gentle" ? "ready_gentle" : ready.level === "strong" ? "ready_strong" : "ready_normal")}</span>
        </Link>
        <button className={`${tile} text-left`} onClick={() => setCheckOpen(true)}>
          <span className="eyebrow">{t("sleep")}</span>
          <span className="serif text-3xl">{check?.sleepHours ?? "–"} <span className="text-base text-taupe">h</span></span>
          <span className="text-xs text-taupe">{check?.sleepQuality ? "★".repeat(check.sleepQuality) : ""}</span>
        </button>
        <button className={`${tile} text-left`} onClick={() => setCheckOpen(true)}>
          <span className="eyebrow">{t("energy")} · {t("mood")}</span>
          <span className="serif text-3xl">{check?.energy ?? "–"}<span className="text-base text-taupe">/5</span> · {check?.mood ?? "–"}<span className="text-base text-taupe">/5</span></span>
        </button>
        <Link href="/cycle" className={tile}>
          <span className="eyebrow">{t("cycle_phase")}</span>
          {est ? <>
            <span className="serif text-2xl">{t(`phase_${est.phase}` as TKey)}</span>
            {est.cycleDay && <span className="text-xs text-taupe">{t("cycle_day", { n: est.cycleDay })} · {t("estimate")}</span>}
          </> : <span className="text-sm text-taupe">—</span>}
        </Link>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Habits */}
        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-2xl">{t("habits_title")}</h2>
            <Link href="/habits" className="text-xs text-burgundy underline underline-offset-4">{t("open")}</Link>
          </div>
          {habits.length === 0 ? <p className="text-sm text-taupe">{t("habits_empty")}</p> : (
            <ul className="space-y-2">{habits.map((h) => {
              const done = !!habitDone(h.id);
              const streak = habitStreak(new Set(d.habit_log.filter((l) => l.data.habitId === h.id).map((l) => l.date)), today, addDays);
              return (
                <li key={h.id}>
                  <button onClick={() => toggleHabit(h.id)} className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-2.5 text-left transition ${done ? "border-burgundy/30 bg-rose-soft" : "border-beige bg-white/60 hover:border-rose"}`}>
                    <span className="text-xl">{h.data.emoji}</span>
                    <span className={`flex-1 text-sm ${done ? "text-burgundy" : ""}`}>{h.data.name}</span>
                    {streak > 0 && <span className="text-xs text-taupe-dark">🔥 {streak}</span>}
                    <span className={`grid h-6 w-6 place-items-center rounded-full border ${done ? "border-burgundy bg-burgundy text-ivory animate-pop" : "border-sand"}`}>{done ? "✓" : ""}</span>
                  </button>
                </li>
              );
            })}</ul>
          )}
        </section>

        {/* Countdowns */}
        <section className="card">
          <h2 className="text-2xl mb-3">{t("countdowns")}</h2>
          <ul className="divide-y divide-beige/70">
            {countdowns.slice(0, 5).map((c, i) => {
              const n = diffDays(c.date, today);
              return (
                <li key={i} className="flex items-center justify-between py-2.5">
                  <span className="text-sm"><span className="mr-2">{c.icon}</span>{c.label}</span>
                  <span className="serif text-xl text-burgundy">{n === 0 ? t("is_today") : n === 1 ? t("day_left") : t("days_left", { n })}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Weekly progress */}
      <section className="card">
        <h2 className="text-2xl mb-4">{t("weekly_progress")}</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div><div className="serif text-3xl">{doneWorkouts}<span className="text-base text-taupe">/{plannedWorkouts || profile.trainingDays}</span></div><div className="text-xs text-taupe">{t("workouts_done")}</div></div>
          <div><div className="serif text-3xl">{sleeps.length ? (sleeps.reduce((a, b) => a + b, 0) / sleeps.length).toFixed(1) : "–"}<span className="text-base text-taupe"> h</span></div><div className="text-xs text-taupe">{t("avg_sleep")}</div></div>
          <div><div className="serif text-3xl">{protDays.length ? Math.round(protDays.reduce((a, b) => a + b, 0) / protDays.length) : "–"}<span className="text-base text-taupe"> {t("g")}</span></div><div className="text-xs text-taupe">{t("avg_protein")}</div></div>
          <div><div className="serif text-3xl">{waterDays}<span className="text-base text-taupe">/{weekDays.length}</span></div><div className="text-xs text-taupe">{t("hydration_days")}</div></div>
        </div>
        <div className="mt-4 flex gap-1.5">{Array.from({ length: 7 }, (_, i) => addDays(ws, i)).map((x) => {
          const w = d.workout.find((q) => q.date === x);
          return <div key={x} className={`h-2 flex-1 rounded-full ${w?.data.status === "done" ? "bg-burgundy" : w ? "bg-rose-soft" : "bg-beige/60"} ${x === today ? "ring-2 ring-rose ring-offset-2 ring-offset-ivory" : ""}`} />;
        })}</div>
      </section>

      <CheckinModal open={checkOpen} onClose={() => setCheckOpen(false)} initial={check} onSaved={() => { setCheckOpen(false); load(); }} />
    </div>
  );
}

function CheckinModal({ open, onClose, initial, onSaved }: { open: boolean; onClose: () => void; initial?: CheckinData; onSaved: () => void }) {
  const { t, today } = useApp();
  const [c, setC] = useState<CheckinData>({});
  const [s, setS] = useState({ sleep: "", steps: "", weight: "" });
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setC(initial ?? {});
    setS({ sleep: initial?.sleepHours?.toString() ?? "", steps: initial?.steps?.toString() ?? "", weight: initial?.weightKg?.toString() ?? "" });
  }, [open, initial]);
  async function save() {
    const data = clean({ ...c, sleepHours: numOrU(s.sleep), steps: numOrU(s.steps), weightKg: numOrU(s.weight) } as Record<string, unknown>);
    await api("/api/entries", { method: "POST", body: { kind: "checkin", date: today, data, daily: "replace" } });
    onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title={t("checkin")}>
      <p className="mb-4 text-sm muted">{t("checkin_sub")}</p>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Field label={t("sleep_hours")}><input className="input" inputMode="decimal" value={s.sleep} onChange={(e) => setS({ ...s, sleep: e.target.value })} /></Field>
          <Field label={t("steps_today")}><input className="input" inputMode="numeric" value={s.steps} onChange={(e) => setS({ ...s, steps: e.target.value })} /></Field>
          <Field label={t("weight_today")}><input className="input" inputMode="decimal" value={s.weight} onChange={(e) => setS({ ...s, weight: e.target.value })} /></Field>
        </div>
        <Field label={t("sleep_quality")}><Scale value={c.sleepQuality} onChange={(v) => setC({ ...c, sleepQuality: v })} /></Field>
        <Field label={t("energy")}><Scale value={c.energy} onChange={(v) => setC({ ...c, energy: v })} /></Field>
        <Field label={t("mood")}><Scale value={c.mood} onChange={(v) => setC({ ...c, mood: v })} labels={["☁︎", "◔", "◑", "◕", "☀︎"]} /></Field>
        <Field label={t("soreness")}><Scale value={c.soreness} onChange={(v) => setC({ ...c, soreness: v })} /></Field>
        <Field label={t("stress")}><Scale value={c.stress} onChange={(v) => setC({ ...c, stress: v })} /></Field>
        <button className="btn-primary w-full" onClick={save}>{t("save")}</button>
      </div>
    </Modal>
  );
}
