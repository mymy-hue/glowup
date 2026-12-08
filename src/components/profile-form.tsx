"use client";
import { useState } from "react";
import { useApp } from "./providers";
import { Field, Toggle } from "./ui";
import { DIET_OPTIONS, GOAL_OPTIONS, type KeyDate, type Profile } from "@/lib/types";
import { todayIn } from "@/lib/dates";
import type { TKey } from "@/lib/i18n";

export function defaultProfile(lang: "en" | "fr"): Profile {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return {
    name: "", language: lang, startDate: todayIn(tz), goals: [], dietary: [], keyDates: [], sex: "female",
    waterGoalMl: 2000, stepsGoal: 8000, sleepGoalH: 8, trackCalories: false, tracksCycle: true, cycleLength: 28, periodLength: 5,
    timezone: tz, remindersOn: false, trainingDays: 4, experience: "beginner", equipment: ["gym"],
  };
}

export const SECTIONS = ["about", "goals", "food", "dates", "training"] as const;
export type Section = (typeof SECTIONS)[number];

const EQUIPMENT = ["gym", "home", "reformer", "dumbbells", "bands", "belly_dance", "pickleball", "ems", "trampoline", "walking"];

export function ProfileSection({ section, p, set }: { section: Section; p: Profile; set: (p: Profile) => void }) {
  const { t, setLang } = useApp();
  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => set({ ...p, [k]: v });
  const num = (s: string) => (s === "" ? undefined : Number(s.replace(",", ".")));
  const toggleIn = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const [nd, setNd] = useState<KeyDate>({ id: "", label: "", date: "", kind: "wedding", recurring: false });

  if (section === "about") return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t("name")}><input className="input" value={p.name} onChange={(e) => up("name", e.target.value)} required /></Field>
      <Field label={t("language")}>
        <div className="flex gap-2">{(["en", "fr"] as const).map((l) => (
          <button type="button" key={l} className={`chip ${p.language === l ? "chip-on" : ""}`} onClick={() => { up("language", l); setLang(l); }}>{l === "en" ? "English" : "Français"}</button>
        ))}</div>
      </Field>
      <Field label={t("birth_date")}><input type="date" className="input" value={p.birthDate ?? ""} onChange={(e) => up("birthDate", e.target.value || undefined)} /></Field>
      <Field label={t("sex")}>
        <select className="input" value={p.sex ?? "female"} onChange={(e) => up("sex", e.target.value as Profile["sex"])}>
          <option value="female">{t("female")}</option><option value="male">{t("male")}</option><option value="other">{t("other")}</option>
        </select>
      </Field>
      <Field label={t("height")}><input type="number" inputMode="decimal" className="input" value={p.heightCm ?? ""} onChange={(e) => up("heightCm", num(e.target.value))} /></Field>
      <Field label={t("start_weight")}><input type="number" step="0.1" inputMode="decimal" className="input" value={p.startWeightKg ?? ""} onChange={(e) => up("startWeightKg", num(e.target.value))} /></Field>
      <Field label={t("start_date")}><input type="date" className="input" value={p.startDate} onChange={(e) => up("startDate", e.target.value)} required /></Field>
    </div>
  );

  if (section === "goals") return (
    <div className="space-y-5">
      <Field label={t("goals")}>
        <div className="flex flex-wrap gap-2">{GOAL_OPTIONS.map((g) => (
          <button type="button" key={g} className={`chip ${p.goals.includes(g) ? "chip-on" : ""}`} onClick={() => up("goals", toggleIn(p.goals, g))}>{t(`goal_${g}` as TKey)}</button>
        ))}</div>
      </Field>
      <Field label={t("goal_notes")}><textarea className="input min-h-24" placeholder={t("goal_notes_ph")} value={p.goalNotes ?? ""} onChange={(e) => up("goalNotes", e.target.value)} /></Field>
      <Field label={t("beauty_goals")}><textarea className="input min-h-20" placeholder={t("beauty_goals_ph")} value={p.beautyGoals ?? ""} onChange={(e) => up("beautyGoals", e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("water_goal")}><input type="number" className="input" value={p.waterGoalMl} onChange={(e) => up("waterGoalMl", num(e.target.value) ?? 2000)} /></Field>
        <Field label={t("protein_goal")} hint={t("protein_auto")}><input type="number" className="input" value={p.proteinGoalG ?? ""} onChange={(e) => up("proteinGoalG", num(e.target.value))} /></Field>
        <Field label={t("steps_goal")}><input type="number" className="input" value={p.stepsGoal} onChange={(e) => up("stepsGoal", num(e.target.value) ?? 0)} /></Field>
        <Field label={t("sleep_goal")}><input type="number" step="0.5" className="input" value={p.sleepGoalH} onChange={(e) => up("sleepGoalH", num(e.target.value) ?? 8)} /></Field>
      </div>
    </div>
  );

  if (section === "food") return (
    <div className="space-y-5">
      <Field label={t("dietary")}>
        <div className="flex flex-wrap gap-2">{DIET_OPTIONS.map((d) => (
          <button type="button" key={d} className={`chip ${p.dietary.includes(d) ? "chip-on" : ""}`} onClick={() => up("dietary", toggleIn(p.dietary, d))}>{t(`diet_${d}` as TKey)}</button>
        ))}</div>
      </Field>
      <Field label={t("dietary_notes")}><textarea className="input min-h-24" value={p.dietaryNotes ?? ""} onChange={(e) => up("dietaryNotes", e.target.value)} /></Field>
      <Toggle checked={p.trackCalories} onChange={(v) => up("trackCalories", v)} label={t("track_calories")} sub={t("track_calories_sub")} />
    </div>
  );

  if (section === "dates") return (
    <div className="space-y-4">
      <p className="text-sm muted">{t("key_dates_sub")}</p>
      <ul className="space-y-2">
        {([["🎄", t("christmas"), "25/12"], ["🥂", t("nye"), "31/12"]] as const).map(([icon, label, d]) => (
          <li key={label} className="flex items-center justify-between rounded-2xl bg-rose-mist border border-rose-soft px-4 py-2.5">
            <span><span className="mr-2">{icon}</span>{label} <span className="text-taupe text-sm">· {d} ↻</span></span>
            <span className="eyebrow">{t("auto_date")}</span>
          </li>
        ))}
        {p.keyDates.map((k) => (
          <li key={k.id} className="flex items-center justify-between rounded-2xl bg-white/70 border border-beige px-4 py-2.5">
            <span><span className="mr-2">{k.kind === "wedding" ? "💍" : k.kind === "birthday" ? "🎂" : "✦"}</span>{k.label} <span className="text-taupe text-sm">· {k.date}{k.recurring ? " ↻" : ""}</span></span>
            <button type="button" className="btn-ghost btn-sm" onClick={() => up("keyDates", p.keyDates.filter((x) => x.id !== k.id))}>✕</button>
          </li>
        ))}
      </ul>
      <div className="grid gap-3 sm:grid-cols-[auto_1fr_auto] items-end rounded-2xl bg-cream/60 p-4">
        <Field label={t("category")}>
          <select className="input" value={nd.kind} onChange={(e) => setNd({ ...nd, kind: e.target.value as KeyDate["kind"], recurring: e.target.value === "birthday" })}>
            <option value="wedding">{t("wedding")}</option><option value="birthday">{t("birthday")}</option><option value="other">{t("other_date")}</option>
          </select>
        </Field>
        <Field label={t("label")}><input className="input" value={nd.label} placeholder={nd.kind === "wedding" ? t("wedding") : nd.kind === "birthday" ? t("birthday") : ""} onChange={(e) => setNd({ ...nd, label: e.target.value })} /></Field>
        <Field label={t("date")}><input type="date" className="input" value={nd.date} onChange={(e) => setNd({ ...nd, date: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm muted sm:col-span-2"><input type="checkbox" checked={!!nd.recurring} onChange={(e) => setNd({ ...nd, recurring: e.target.checked })} /> {t("repeats_yearly")}</label>
        <button type="button" className="btn-soft" disabled={!nd.date} onClick={() => {
          const label = nd.label || (nd.kind === "wedding" ? t("wedding") : nd.kind === "birthday" ? t("birthday") : t("other_date"));
          up("keyDates", [...p.keyDates, { ...nd, label, id: Math.random().toString(36).slice(2) }]);
          setNd({ id: "", label: "", date: "", kind: "other", recurring: false });
        }}>+ {t("add_date")}</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("training_days")}>
          <div className="flex flex-wrap gap-1.5">{[2, 3, 4, 5].map((n) => (
            <button type="button" key={n} className={`chip ${p.trainingDays === n ? "chip-on" : ""}`} onClick={() => up("trainingDays", n)}>{n}</button>
          ))}</div>
        </Field>
        <Field label={t("experience")}>
          <div className="flex flex-wrap gap-1.5">{(["beginner", "intermediate", "advanced"] as const).map((x) => (
            <button type="button" key={x} className={`chip ${p.experience === x ? "chip-on" : ""}`} onClick={() => up("experience", x)}>{t(x)}</button>
          ))}</div>
        </Field>
      </div>
      <Field label={t("equipment")}>
        <div className="flex flex-wrap gap-2">{EQUIPMENT.map((e) => (
          <button type="button" key={e} className={`chip ${p.equipment.includes(e) ? "chip-on" : ""}`} onClick={() => up("equipment", toggleIn(p.equipment, e))}>{t(`eq_${e}` as TKey)}</button>
        ))}</div>
      </Field>
      <Toggle checked={p.tracksCycle} onChange={(v) => up("tracksCycle", v)} label={t("tracks_cycle")} />
      {p.tracksCycle && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("cycle_length")}><input type="number" className="input" value={p.cycleLength} onChange={(e) => up("cycleLength", num(e.target.value) ?? 28)} /></Field>
          <Field label={t("period_length")}><input type="number" className="input" value={p.periodLength} onChange={(e) => up("periodLength", num(e.target.value) ?? 5)} /></Field>
        </div>
      )}
      <Toggle checked={p.remindersOn} onChange={(v) => up("remindersOn", v)} label={t("reminders")} />
    </div>
  );
}

export const SECTION_TITLE: Record<Section, TKey> = { about: "ob_step_about", goals: "ob_step_goals", food: "ob_step_food", dates: "ob_step_dates", training: "ob_step_training" };
