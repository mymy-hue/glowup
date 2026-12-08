"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { BarChart, LineChart } from "@/components/charts";
import { AiBadge, Disclaimer, Field, Modal, PageHeader, Photo, PhotoButton, RichText, Spinner } from "@/components/ui";
import { addEntry, api, clean, getEntries, numOrU, removeEntry } from "@/lib/api";
import { addDays, formatShort, range, weekStart } from "@/lib/dates";
import { byDate, foodTotals, hydrationMl, latestWeight, proteinTarget, weeklyWeights } from "@/lib/summary";
import { EX_BY_ID } from "@/lib/workouts";
import type { CheckinData, CycleData, DrinkData, Entry, FoodData, MeasurementData, ReportData, WorkoutData } from "@/lib/types";

type Data = { food: Entry<FoodData>[]; drink: Entry<DrinkData>[]; checkin: Entry<CheckinData>[]; workout: Entry<WorkoutData>[]; cycle: Entry<CycleData>[]; measurement: Entry<MeasurementData>[] };

export default function ProgressPage() {
  const { t, today, lang, profile, ai } = useApp();
  const [weeks, setWeeks] = useState(4);
  const [d, setD] = useState<Data | null>(null);
  const [reports, setReports] = useState<Entry<ReportData>[]>([]);
  const [genBusy, setGenBusy] = useState(false);
  const [meas, setMeas] = useState<null | { waist: string; hips: string; chest: string; thigh: string; arm: string; notes: string; photoIds: string[] }>(null);

  const from = addDays(today, -weeks * 7 + 1);
  const load = useCallback(async () => {
    const f = addDays(today, -7 * 12 + 1);
    const [food, drink, checkin, workout, cycle, measurement] = await Promise.all([
      getEntries<FoodData>(["food"], f, today), getEntries<DrinkData>(["drink"], f, today), getEntries<CheckinData>(["checkin"], addDays(f, -7), today),
      getEntries<WorkoutData>(["workout"], addDays(f, -7), today), getEntries<CycleData>(["cycle"], f, today), getEntries<MeasurementData>(["measurement"]),
    ]);
    setD({ food, drink, checkin, workout, cycle, measurement });
    setReports((await api<{ reports: Entry<ReportData>[] }>("/api/reports")).reports);
  }, [today]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const days = useMemo(() => range(from, today), [from, today]);
  const charts = useMemo(() => {
    if (!d || !profile) return null;
    const fb = byDate(d.food), db = byDate(d.drink), cb = byDate(d.checkin), cyb = byDate(d.cycle);
    const lbl = (x: string) => formatShort(x, lang);
    const ww = weeklyWeights(d.checkin.filter((c) => c.date >= addDays(from, -7)), weekStart).map((w) => ({ label: lbl(w.week), value: Math.round(w.value * 10) / 10 }));
    const wStarts = Array.from({ length: weeks }, (_, i) => addDays(weekStart(from), i * 7));
    const consistency = wStarts.map((w) => ({ label: lbl(w), value: d.workout.filter((x) => x.data.status === "done" && x.date >= w && x.date <= addDays(w, 6)).length }));
    // strength: most frequently logged loaded exercise
    const counts: Record<string, number> = {};
    d.workout.filter((w) => w.data.status === "done").forEach((w) => w.data.exercises.forEach((e) => { if (e.sets.some((s) => s.weight)) counts[e.exerciseId] = (counts[e.exerciseId] ?? 0) + 1; }));
    const topEx = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const strength = topEx ? d.workout.filter((w) => w.data.status === "done" && w.date >= from).sort((a, b) => (a.date < b.date ? -1 : 1)).flatMap((w) => {
      const e = w.data.exercises.find((x) => x.exerciseId === topEx); const top = e ? Math.max(0, ...e.sets.filter((s) => s.done).map((s) => s.weight ?? 0)) : 0;
      return top ? [{ label: lbl(w.date), value: top }] : [];
    }) : [];
    return {
      weight: ww,
      protein: days.map((x) => ({ label: lbl(x), value: fb[x] ? Math.round(foodTotals(fb[x]).protein) : null })),
      water: days.map((x) => ({ label: lbl(x), value: db[x] ? hydrationMl(db[x]) : null })),
      sleep: days.map((x) => ({ label: lbl(x), value: cb[x]?.[0]?.data.sleepHours ?? null })),
      energy: days.map((x) => ({ label: lbl(x), value: cb[x]?.[0]?.data.energy ?? null })),
      symptoms: days.map((x) => { const c = cyb[x]?.[0]?.data; return { label: lbl(x), value: c ? (c.cramps ?? 0) + (c.bloating ?? 0) + (c.breastTenderness ?? 0) + (c.fatigue ?? 0) : null }; }),
      consistency, strength, topEx,
      pTarget: proteinTarget(latestWeight(d.checkin, profile.startWeightKg), profile.proteinGoalG),
    };
  }, [d, profile, days, from, weeks, lang]);

  if (!d || !charts || !profile) return <Spinner />;

  async function generate() {
    setGenBusy(true);
    try { await api("/api/reports", { method: "POST", body: {} }); await load(); } finally { setGenBusy(false); }
  }
  async function saveMeas() {
    if (!meas) return;
    await addEntry("measurement", today, clean({ waist: numOrU(meas.waist), hips: numOrU(meas.hips), chest: numOrU(meas.chest), thigh: numOrU(meas.thigh), arm: numOrU(meas.arm), notes: meas.notes, photoIds: meas.photoIds.length ? meas.photoIds : undefined }));
    setMeas(null); load();
  }

  const none = <p className="py-8 text-center text-sm text-taupe">{t("no_data")}</p>;
  const photos = d.measurement.flatMap((m) => (m.data.photoIds ?? []).map((p) => ({ id: p, date: m.date }))).reverse();

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_progress")} title={t("progress_title")} sub={t("not_weight")}
        action={<div className="flex gap-1">{[4, 12].map((w) => <button key={w} className={`chip ${weeks === w ? "chip-on" : ""}`} onClick={() => setWeeks(w)}>{t(w === 4 ? "range_4w" : "range_12w")}</button>)}</div>} />

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-2xl">{t("weekly_reports")}</h2>
          <button className="btn-soft btn-sm" onClick={generate} disabled={genBusy}>{genBusy ? <Spinner /> : "✦"} {t("generate_report")}</button>
        </div>
        {reports.length === 0 ? <p className="text-sm text-taupe">{t("none_yet")}</p> : (
          <div className="space-y-3">{reports.slice(0, 4).map((r) => (
            <details key={r.id} className="rounded-3xl bg-rose-mist p-4" open={r === reports[0]}>
              <summary className="cursor-pointer serif text-xl">{formatShort(r.data.weekStart, lang)} → {formatShort(addDays(r.data.weekStart, 6), lang)} {r.data.generatedBy === "ai" && <AiBadge />}</summary>
              <div className="mt-3"><RichText text={r.data.text} /></div>
            </details>
          ))}</div>
        )}
        {!ai && <p className="mt-2 text-xs text-taupe">{t("ai_missing")}</p>}
        <Disclaimer className="mt-3" />
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <C title={t("weight_trend")}>{charts.weight.length ? <LineChart points={charts.weight} unit=" kg" /> : none}</C>
        <C title={`${t("strength_progress")}${charts.topEx ? ` · ${EX_BY_ID[charts.topEx]?.name[lang]}` : ""}`}>{charts.strength.length ? <LineChart points={charts.strength} unit=" kg" /> : none}</C>
        <C title={t("protein_intake")}>{charts.protein.some((p) => p.value) ? <BarChart points={charts.protein} unit=" g" target={charts.pTarget} /> : none}</C>
        <C title={t("hydration")}>{charts.water.some((p) => p.value) ? <BarChart points={charts.water} unit=" ml" target={profile.waterGoalMl} color="#b07a52" /> : none}</C>
        <C title={t("sleep_quality_chart")}>{charts.sleep.some((p) => p.value != null) ? <LineChart points={charts.sleep} unit=" h" target={profile.sleepGoalH} /> : none}</C>
        <C title={t("energy_levels")}>{charts.energy.some((p) => p.value != null) ? <LineChart points={charts.energy} unit="/5" color="#e8707f" /> : none}</C>
        <C title={t("consistency")}>{charts.consistency.some((p) => p.value) ? <BarChart points={charts.consistency} target={profile.trainingDays} color="#c4313c" maxBarWidth={36} /> : none}</C>
        {profile.tracksCycle && <C title={t("symptoms_chart")}>{charts.symptoms.some((p) => p.value) ? <BarChart points={charts.symptoms} color="#e8707f" /> : none}</C>}
      </div>

      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl">{t("measurements")}</h2>
          <button className="btn-soft btn-sm" onClick={() => setMeas({ waist: "", hips: "", chest: "", thigh: "", arm: "", notes: "", photoIds: [] })}>+ {t("add_measurement")}</button>
        </div>
        {d.measurement.length === 0 ? <p className="text-sm text-taupe">{t("none_yet")}</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-taupe">{["date", "waist", "hips", "chest", "thigh", "arm"].map((k) => <th key={k} className="py-1 font-normal">{t(k as "date")}</th>)}<th /></tr></thead>
            <tbody>{d.measurement.slice().reverse().map((m) => (
              <tr key={m.id} className="border-t border-beige/60">
                <td className="py-2">{formatShort(m.date, lang)}</td>
                {(["waist", "hips", "chest", "thigh", "arm"] as const).map((k) => <td key={k}>{m.data[k] ?? "–"}</td>)}
                <td className="text-right"><button className="btn-ghost btn-sm" onClick={async () => { if (confirm(t("confirm_delete"))) { await removeEntry(m.id); load(); } }}>✕</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        {photos.length > 0 && <>
          <div className="eyebrow mt-5 mb-2">{t("progress_photos")}</div>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-6">{photos.map((p) => (
            <figure key={p.id}><Photo id={p.id} className="aspect-[3/4] w-full rounded-2xl" /><figcaption className="mt-1 text-center text-[11px] text-taupe">{formatShort(p.date, lang)}</figcaption></figure>
          ))}</div>
        </>}
      </section>

      <Modal open={!!meas} onClose={() => setMeas(null)} title={t("add_measurement")}>
        {meas && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">{(["waist", "hips", "chest", "thigh", "arm"] as const).map((k) => (
              <Field key={k} label={`${t(k)} (cm)`}><input className="input" inputMode="decimal" value={meas[k]} onChange={(e) => setMeas({ ...meas, [k]: e.target.value })} /></Field>
            ))}</div>
            <Field label={t("notes")}><input className="input" value={meas.notes} onChange={(e) => setMeas({ ...meas, notes: e.target.value })} /></Field>
            <div className="flex flex-wrap items-center gap-2">
              {meas.photoIds.map((p) => <Photo key={p} id={p} className="h-16 w-12 rounded-xl" />)}
              <PhotoButton purpose="progress" className="btn-ghost btn-sm" label={<>📷 {t("progress_photos")}</>} onUploaded={(id) => setMeas({ ...meas, photoIds: [...meas.photoIds, id] })} />
            </div>
            <button className="btn-primary w-full" onClick={saveMeas}>{t("save")}</button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function C({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="card"><h2 className="text-2xl mb-2">{title}</h2>{children}</section>;
}
