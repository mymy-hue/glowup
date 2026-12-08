"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { ExerciseArt } from "@/components/exercise-art";
import { LineChart } from "@/components/charts";
import { Field, Modal, PageHeader, Spinner } from "@/components/ui";
import { addEntry, getEntries, removeEntry, saveEntry } from "@/lib/api";
import { addDays, formatShort, parseDay, weekStart } from "@/lib/dates";
import { adaptSets, EXERCISES, EX_BY_ID, readiness, suggestedWeek, TEMPLATES, TEMPLATE_BY_ID } from "@/lib/workouts";
import type { CheckinData, CycleData, Entry, WorkoutData, WorkoutExercise } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

const firstNum = (s: string) => Number(s.match(/\d+/)?.[0] ?? 10);

export default function FitnessPage() {
  const { t, today, lang, profile } = useApp();
  const [anchor, setAnchor] = useState(weekStart(today));
  const [all, setAll] = useState<Entry<WorkoutData>[] | null>(null);
  const [check, setCheck] = useState<CheckinData | undefined>();
  const [cyc, setCyc] = useState<CycleData | undefined>();
  const [open, setOpen] = useState<Entry<WorkoutData> | null>(null);
  const [planFor, setPlanFor] = useState<string | null>(null);
  const [chartEx, setChartEx] = useState("hip_thrust");

  const load = useCallback(async () => {
    const [w, c, cy] = await Promise.all([
      getEntries<WorkoutData>(["workout"], addDays(today, -365), addDays(today, 60)),
      getEntries<CheckinData>(["checkin"], today, today),
      getEntries<CycleData>(["cycle"], today, today),
    ]);
    setAll(w); setCheck(c[0]?.data); setCyc(cy[0]?.data);
  }, [today]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const ready = readiness(check, cyc);
  const week = Array.from({ length: 7 }, (_, i) => addDays(anchor, i));
  const done = useMemo(() => (all ?? []).filter((w) => w.data.status === "done").sort((a, b) => (a.date < b.date ? 1 : -1)), [all]);

  /** Last logged top weight for an exercise before a date. */
  const lastFor = useCallback((exId: string, before: string) => {
    for (const w of done) {
      if (w.date >= before) continue;
      const e = w.data.exercises.find((x) => x.exerciseId === exId);
      if (e) { const top = Math.max(0, ...e.sets.filter((s) => s.done).map((s) => s.weight ?? 0)); const reps = Math.max(0, ...e.sets.filter((s) => s.done).map((s) => s.reps)); if (top || reps) return { top, reps, date: w.date }; }
    }
    return null;
  }, [done]);

  function buildFromTemplate(tid: string, date: string): WorkoutData {
    const tpl = TEMPLATE_BY_ID[tid];
    return {
      title: tpl.name[lang], templateId: tid, category: tpl.category, status: "planned", durationMin: tpl.durationMin,
      exercises: tpl.exercises.map((id): WorkoutExercise => {
        const ex = EX_BY_ID[id]; const last = lastFor(id, date);
        return { exerciseId: id, sets: Array.from({ length: ex.sets }, () => ({ reps: firstNum(ex.reps), weight: ex.loaded ? last?.top || undefined : undefined, done: false })) };
      }),
    };
  }

  async function planWeek() {
    const split = suggestedWeek(profile?.trainingDays ?? 3, profile?.equipment ?? []);
    for (let i = 0; i < 7; i++) {
      const d = week[i];
      if (d < today || (all ?? []).some((w) => w.date === d)) continue;
      await addEntry("workout", d, buildFromTemplate(split[i], d));
    }
    load();
  }

  const strength = useMemo(() => {
    return done.slice().reverse().flatMap((w) => {
      const e = w.data.exercises.find((x) => x.exerciseId === chartEx);
      const top = e ? Math.max(0, ...e.sets.filter((s) => s.done).map((s) => s.weight ?? 0)) : 0;
      return top ? [{ label: formatShort(w.date, lang), value: top }] : [];
    });
  }, [done, chartEx, lang]);
  const trackedExercises = EXERCISES.filter((e) => e.loaded && done.some((w) => w.data.exercises.some((x) => x.exerciseId === e.id && x.sets.some((s) => s.weight))));

  if (!all) return <Spinner />;
  const dow = (d: string) => parseDay(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "short", timeZone: "UTC" });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_fitness")} title={t("fitness_title")}
        action={<div className="flex gap-2"><button className="btn-soft" onClick={planWeek}>✦ {t("fill_week")}</button><button className="btn-primary" onClick={() => setPlanFor(today)}>+ {t("plan_session")}</button></div>} />

      <section className={`card-soft flex items-start gap-4 ${ready.level === "gentle" ? "!bg-cream" : ""}`}>
        <div className="serif text-4xl">{ready.level === "gentle" ? "☾" : ready.level === "strong" ? "☼" : "◐"}</div>
        <div>
          <div className="eyebrow">{t("readiness")}</div>
          <div className="serif text-2xl">{t(ready.level === "gentle" ? "ready_gentle" : ready.level === "strong" ? "ready_strong" : "ready_normal")}</div>
          <p className="text-sm muted">{t(ready.level === "gentle" ? "ready_gentle_sub" : ready.level === "strong" ? "ready_strong_sub" : "ready_normal_sub")}</p>
          {!check && <p className="text-xs text-taupe mt-1">{t("rec_checkin")}</p>}
        </div>
      </section>

      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <button className="btn-ghost btn-sm" onClick={() => setAnchor(addDays(anchor, -7))}>‹</button>
          <h2 className="text-2xl">{t("this_week")}</h2>
          <button className="btn-ghost btn-sm" onClick={() => setAnchor(addDays(anchor, 7))}>›</button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-7">
          {week.map((d) => {
            const ws = all.filter((w) => w.date === d);
            return (
              <div key={d} className={`rounded-2xl border p-2.5 min-h-24 ${d === today ? "border-rose bg-rose-mist" : "border-beige bg-white/50"}`}>
                <div className="flex items-center justify-between text-xs text-taupe"><span className="capitalize">{dow(d)} {d.slice(8)}</span><button className="hover:text-burgundy" onClick={() => setPlanFor(d)}>+</button></div>
                {ws.map((w) => (
                  <button key={w.id} onClick={() => setOpen(w)} className={`mt-1.5 block w-full rounded-xl px-2 py-1.5 text-left text-xs transition ${w.data.status === "done" ? "bg-burgundy text-ivory" : w.data.status === "skipped" ? "bg-beige/60 text-taupe line-through" : "bg-white border border-beige hover:border-rose"}`}>
                    {w.data.status === "done" ? "✓ " : ""}{w.data.title}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-2xl">{t("strength_progress")}</h2>
            <select className="input !w-auto !py-1.5 text-xs" value={chartEx} onChange={(e) => setChartEx(e.target.value)}>
              {(trackedExercises.length ? trackedExercises : EXERCISES.filter((e) => e.loaded)).map((e) => <option key={e.id} value={e.id}>{e.name[lang]}</option>)}
            </select>
          </div>
          {strength.length ? <LineChart points={strength} unit=" kg" /> : <p className="text-sm text-taupe py-6 text-center">{t("no_data")}</p>}
        </section>
        <section className="card">
          <h2 className="text-2xl mb-2">{t("history")}</h2>
          {done.length === 0 ? <p className="text-sm text-taupe">{t("none_yet")}</p> : (
            <ul className="divide-y divide-beige/60 max-h-72 overflow-y-auto">{done.slice(0, 30).map((w) => (
              <li key={w.id}><button className="flex w-full justify-between py-2 text-left text-sm" onClick={() => setOpen(w)}>
                <span>{w.data.title}</span><span className="text-taupe">{formatShort(w.date, lang)}{w.data.durationMin ? ` · ${w.data.durationMin} min` : ""}</span>
              </button></li>
            ))}</ul>
          )}
        </section>
      </div>

      <Modal open={!!planFor} onClose={() => setPlanFor(null)} title={t("plan_session")}>
        {planFor && <PlanForm date={planFor} onPlan={async (tid, d) => { const e = await addEntry("workout", d, buildFromTemplate(tid, d)); setPlanFor(null); await load(); setOpen(e); }} />}
      </Modal>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.data.title ?? ""} wide>
        {open && <Session entry={open} lastFor={lastFor} gentle={ready.level === "gentle" && open.date === today}
          onSaved={(e) => { setOpen(e); load(); }} onDelete={async () => { await removeEntry(open.id); setOpen(null); load(); }} />}
      </Modal>
    </div>
  );
}

function PlanForm({ date, onPlan }: { date: string; onPlan: (tid: string, d: string) => void }) {
  const { t, lang } = useApp();
  const [d, setD] = useState(date);
  return (
    <div className="space-y-4">
      <Field label={t("date")}><input type="date" className="input" value={d} onChange={(e) => setD(e.target.value)} /></Field>
      <div className="grid gap-2 sm:grid-cols-2">{TEMPLATES.map((tpl) => (
        <button key={tpl.id} onClick={() => onPlan(tpl.id, d)} className="flex items-center gap-3 rounded-2xl border border-beige bg-white/70 p-3 text-left hover:border-rose">
          <ExerciseArt pattern={EX_BY_ID[tpl.exercises[0]].pattern} size={48} />
          <span><span className="block text-sm">{tpl.name[lang]}</span><span className="text-xs text-taupe">{t(`cat_${tpl.category}` as TKey)} · {tpl.durationMin} min</span></span>
        </button>
      ))}</div>
    </div>
  );
}

function Session({ entry, lastFor, gentle, onSaved, onDelete }: {
  entry: Entry<WorkoutData>; gentle: boolean; onSaved: (e: Entry<WorkoutData>) => void; onDelete: () => void;
  lastFor: (id: string, before: string) => { top: number; reps: number; date: string } | null;
}) {
  const { t, lang } = useApp();
  const [w, setW] = useState<WorkoutData>(entry.data);
  const [howTo, setHowTo] = useState<string | null>(null);
  const [addEx, setAddEx] = useState("");
  const [saving, setSaving] = useState(false);

  const setSet = (ei: number, si: number, patch: Partial<WorkoutData["exercises"][0]["sets"][0]>) =>
    setW({ ...w, exercises: w.exercises.map((e, i) => (i !== ei ? e : { ...e, sets: e.sets.map((s, j) => (j !== si ? s : { ...s, ...patch })) })) });

  async function persist(next: WorkoutData) {
    setSaving(true);
    const clean = { ...next, exercises: next.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ reps: s.reps || 0, done: s.done, ...(s.weight ? { weight: s.weight } : {}) })) })) };
    const e = await saveEntry(entry.id, clean);
    setW(e.data); setSaving(false); onSaved(e);
  }
  function applyGentle() {
    setW({ ...w, intensity: "gentle", exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.slice(0, adaptSets(e.sets.length, "gentle")).map((s) => ({ ...s, weight: s.weight ? Math.round(s.weight * 0.85 * 2) / 2 : s.weight })) })) });
  }

  return (
    <div className="space-y-4">
      {gentle && w.status === "planned" && w.intensity !== "gentle" && (
        <div className="card-soft !p-4 flex items-center justify-between gap-3 text-sm">
          <span>☾ {t("ready_gentle_sub")}</span>
          <button className="btn-soft btn-sm shrink-0" onClick={applyGentle}>{t("ready_gentle")}</button>
        </div>
      )}
      {w.exercises.map((e, ei) => {
        const ex = EX_BY_ID[e.exerciseId];
        if (!ex) return null;
        const last = lastFor(e.exerciseId, entry.date);
        return (
          <div key={ei} className="rounded-3xl border border-beige bg-white/60 p-4">
            <div className="flex gap-3">
              <button onClick={() => setHowTo(howTo === ex.id ? null : ex.id)} aria-label={t("how_to")}><ExerciseArt pattern={ex.pattern} size={64} /></button>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xl leading-tight">{ex.name[lang]}</h3>
                  <button className="text-xs text-taupe hover:text-burgundy" onClick={() => setW({ ...w, exercises: w.exercises.filter((_, i) => i !== ei) })}>✕</button>
                </div>
                <p className="text-xs text-taupe">{ex.sets} × {ex.reps}{last ? ` · ${t("last_time", { w: `${last.top ? last.top + " kg × " : ""}${last.reps}` })}` : ""}</p>
                {last && ex.loaded && <p className="text-[11px] text-burgundy">↗ {t("progress_hint")}</p>}
                <button className="mt-1 text-xs text-burgundy underline underline-offset-2" onClick={() => setHowTo(howTo === ex.id ? null : ex.id)}>{t("how_to")}</button>
              </div>
            </div>
            {howTo === ex.id && <ol className="mt-3 space-y-1 rounded-2xl bg-rose-mist p-3 text-sm">{ex.cues[lang].map((c, i) => <li key={i}>{i + 1}. {c}</li>)}</ol>}
            <div className="mt-3 space-y-1.5">
              <div className="grid grid-cols-[2rem_1fr_1fr_2.5rem] gap-2 text-[10px] uppercase tracking-wider text-taupe"><span>#</span><span>{t("reps")}</span><span>{ex.loaded ? t("weight_used") : ""}</span><span /></div>
              {e.sets.map((s, si) => (
                <div key={si} className="grid grid-cols-[2rem_1fr_1fr_2.5rem] items-center gap-2">
                  <span className="text-sm text-taupe">{si + 1}</span>
                  <input className="input !py-1.5" inputMode="numeric" value={s.reps || ""} onChange={(ev) => setSet(ei, si, { reps: Number(ev.target.value.replace(/\D/g, "")) })} />
                  {ex.loaded ? <input className="input !py-1.5" inputMode="decimal" value={s.weight ?? ""} onChange={(ev) => setSet(ei, si, { weight: ev.target.value === "" ? undefined : Number(ev.target.value.replace(",", ".")) || 0 })} /> : <span />}
                  <button onClick={() => setSet(ei, si, { done: !s.done })} aria-label="done"
                    className={`h-9 w-9 rounded-full border transition ${s.done ? "border-burgundy bg-burgundy text-ivory animate-pop" : "border-sand bg-white"}`}>{s.done ? "✓" : ""}</button>
                </div>
              ))}
              <button className="text-xs text-burgundy" onClick={() => setW({ ...w, exercises: w.exercises.map((x, i) => (i !== ei ? x : { ...x, sets: [...x.sets, { ...(x.sets[x.sets.length - 1] ?? { reps: 10 }), done: false }] })) })}>+ {t("add_set")}</button>
            </div>
          </div>
        );
      })}
      <div className="flex gap-2">
        <select className="input flex-1" value={addEx} onChange={(e) => setAddEx(e.target.value)}>
          <option value="">{t("add_exercise")}…</option>
          {EXERCISES.map((x) => <option key={x.id} value={x.id}>{x.name[lang]}</option>)}
        </select>
        <button className="btn-soft" disabled={!addEx} onClick={() => { const x = EX_BY_ID[addEx]; setW({ ...w, exercises: [...w.exercises, { exerciseId: addEx, sets: Array.from({ length: x.sets }, () => ({ reps: firstNum(x.reps), done: false })) }] }); setAddEx(""); }}>+</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("duration")}><input className="input" inputMode="numeric" value={w.durationMin ?? ""} onChange={(e) => setW({ ...w, durationMin: Number(e.target.value.replace(/\D/g, "")) || undefined })} /></Field>
        <Field label={t("notes")}><input className="input" value={w.notes ?? ""} onChange={(e) => setW({ ...w, notes: e.target.value })} /></Field>
      </div>
      <div className="flex flex-wrap gap-2 pt-2">
        <button className="btn-ghost" onClick={() => { if (confirm(t("confirm_delete"))) onDelete(); }}>{t("delete")}</button>
        <button className="btn-ghost" onClick={() => persist({ ...w, status: "skipped" })}>{t("skip")}</button>
        <button className="btn-soft" disabled={saving} onClick={() => persist(w)}>{t("save")}</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={() => persist({ ...w, status: "done", exercises: w.exercises })}>✓ {t("mark_done")}</button>
      </div>
    </div>
  );
}
