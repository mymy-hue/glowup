"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { DayNav } from "@/components/day-nav";
import { Mascot } from "@/components/mascot";
import { AiBadge, Disclaimer, Field, Modal, PageHeader, Photo, PhotoButton, Spinner } from "@/components/ui";
import { addEntry, api, clean, getEntries, numOrU, removeEntry, saveEntry } from "@/lib/api";
import { foodTotals, latestWeight, proteinTarget } from "@/lib/summary";
import { addDays } from "@/lib/dates";
import { MEALS, type CheckinData, type Entry, type FoodData, type Meal } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

type Estimate = {
  name: string; portion: string; kcal: number; kcalLow: number; kcalHigh: number; protein: number; carbs: number; fat: number; fibre: number;
  confidence: "low" | "medium" | "high"; items: { name: string; portion: string; kcal: number; protein: number }[]; notes: string; suggestedMeal: Meal;
};
type Draft = { id?: string; meal: Meal; time: string; name: string; portion: string; kcal: string; protein: string; carbs: string; fat: string; fibre: string; notes: string; photoId?: string; source?: "manual" | "coach"; confidence?: "low" | "medium" | "high" };

const nowHM = () => new Date().toTimeString().slice(0, 5);
const guessMeal = (): Meal => { const h = new Date().getHours(); return h < 10 ? "breakfast" : h < 12 ? "morning_snack" : h < 15 ? "lunch" : h < 18 ? "afternoon_snack" : h < 21 ? "dinner" : "evening_snack"; };
const s = (n?: number) => (n == null ? "" : String(Math.round(n * 10) / 10));

export default function FoodPage() {
  const { t, today, profile, ai } = useApp();
  const [date, setDate] = useState(today);
  const [items, setItems] = useState<Entry<FoodData>[] | null>(null);
  const [weight, setWeight] = useState<number | undefined>();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [snap, setSnap] = useState<{ photoId?: string; desc: string; busy: boolean; est?: Estimate; err?: string } | null>(null);

  const load = useCallback(async () => {
    setItems(await getEntries<FoodData>(["food"], date, date));
    const ch = await getEntries<CheckinData>(["checkin"], addDays(date, -60), date);
    setWeight(latestWeight(ch, profile?.startWeightKg));
  }, [date, profile?.startWeightKg]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  if (!profile) return null;
  const totals = foodTotals(items ?? []);
  const pTarget = proteinTarget(weight, profile.proteinGoalG);

  const blank = (meal?: Meal): Draft => ({ meal: meal ?? guessMeal(), time: date === today ? nowHM() : "", name: "", portion: "", kcal: "", protein: "", carbs: "", fat: "", fibre: "", notes: "" });
  const fromEntry = (e: Entry<FoodData>): Draft => ({ id: e.id, meal: e.data.meal, time: e.data.time ?? "", name: e.data.name, portion: e.data.portion ?? "", kcal: s(e.data.kcal), protein: s(e.data.protein), carbs: s(e.data.carbs), fat: s(e.data.fat), fibre: s(e.data.fibre), notes: e.data.notes ?? "", photoId: e.data.photoId, source: e.data.source, confidence: e.data.confidence });

  async function save(d: Draft) {
    const data = clean({ meal: d.meal, time: d.time, name: d.name.trim(), portion: d.portion, kcal: numOrU(d.kcal), protein: numOrU(d.protein), carbs: numOrU(d.carbs), fat: numOrU(d.fat), fibre: numOrU(d.fibre), notes: d.notes, photoId: d.photoId, source: d.source ?? "manual", confidence: d.confidence }) as FoodData;
    if (d.id) await saveEntry(d.id, data); else await addEntry("food", date, data);
    setDraft(null); setSnap(null); load();
  }

  async function analyze() {
    if (!snap) return;
    setSnap({ ...snap, busy: true, err: undefined });
    try {
      const r = await api<{ estimate: Estimate }>("/api/coach/analyze", { method: "POST", body: { photoIds: snap.photoId ? [snap.photoId] : [], description: snap.desc } });
      setSnap({ ...snap, busy: false, est: r.estimate });
    } catch (e) {
      setSnap({ ...snap, busy: false, err: (e as Error).message === "ai_not_configured" ? t("ai_missing") : t("coach_err") });
    }
  }

  function applyEstimate(est: Estimate) {
    setDraft({ ...blank(est.suggestedMeal), name: est.name, portion: est.portion, kcal: s(est.kcal), protein: s(est.protein), carbs: s(est.carbs), fat: s(est.fat), fibre: s(est.fibre),
      notes: est.notes, photoId: snap?.photoId, source: "coach", confidence: est.confidence });
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_food")} title={t("food_title")} sub={t("balance_tip")}
        action={<button className="btn-primary" onClick={() => setDraft(blank())}>+ {t("add_food")}</button>} />
      <DayNav date={date} setDate={setDate} />

      {/* Photo estimate entry point */}
      <section className="card-soft">
        <div className="flex items-start gap-4">
          <Mascot size={48} className="shrink-0" />
          <div className="flex-1">
            <h2 className="text-2xl">📷 {t("snap_meal")}</h2>
            <p className="text-sm muted mt-1">{t("snap_sub")}</p>
            {!ai && <p className="mt-2 text-xs text-burgundy">{t("ai_missing")}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <PhotoButton capture className="btn-primary" label={<>📷 {t("snap_meal")}</>} onUploaded={(id) => setSnap({ photoId: id, desc: "", busy: false })} />
              <button className="btn-ghost btn-sm" onClick={() => setSnap({ desc: "", busy: false })}>✎ {t("describe_optional").split(":")[0]}</button>
            </div>
          </div>
        </div>
      </section>

      {/* Totals */}
      <section className="card grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="col-span-2 md:col-span-1"><div className="eyebrow">{t("day_totals")}</div></div>
        <div><div className="serif text-3xl">{Math.round(totals.protein)}<span className="text-sm text-taupe">/{pTarget} {t("g")}</span></div><div className="text-xs text-taupe">{t("protein")}</div></div>
        {profile.trackCalories && <div><div className="serif text-3xl">{Math.round(totals.kcal)}</div><div className="text-xs text-taupe">kcal ({t("estimate")})</div></div>}
        <div><div className="serif text-3xl">{Math.round(totals.carbs)}<span className="text-sm text-taupe"> {t("g")}</span></div><div className="text-xs text-taupe">{t("carbs")}</div></div>
        <div><div className="serif text-3xl">{Math.round(totals.fat)}<span className="text-sm text-taupe"> {t("g")}</span></div><div className="text-xs text-taupe">{t("fat")}</div></div>
      </section>

      {items == null ? <Spinner /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {MEALS.map((m) => {
            const list = items.filter((i) => i.data.meal === m).sort((a, b) => (a.data.time ?? "").localeCompare(b.data.time ?? ""));
            return (
              <section key={m} className="card !p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl">{t(`meal_${m}` as TKey)}</h3>
                  <button className="btn-ghost btn-sm" onClick={() => setDraft(blank(m))}>+</button>
                </div>
                {list.length === 0 ? <p className="text-xs text-taupe mt-1">—</p> : (
                  <ul className="mt-2 divide-y divide-beige/60">{list.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 py-2.5">
                      {e.data.photoId ? <Photo id={e.data.photoId} className="h-12 w-12 rounded-xl" /> : <div className="grid h-12 w-12 place-items-center rounded-xl bg-cream text-taupe">❦</div>}
                      <button className="min-w-0 flex-1 text-left" onClick={() => setDraft(fromEntry(e))}>
                        <div className="truncate text-sm">{e.data.name}</div>
                        <div className="text-xs text-taupe">
                          {[e.data.time, e.data.portion, e.data.protein != null ? `${Math.round(e.data.protein)} g prot.` : "", profile.trackCalories && e.data.kcal != null ? `${Math.round(e.data.kcal)} kcal` : ""].filter(Boolean).join(" · ")}
                          {e.data.source === "coach" && <span className="ml-1 text-burgundy">· {t("from_coach")}{e.data.confidence ? ` (${t(`confidence_${e.data.confidence}` as TKey)})` : ""}</span>}
                        </div>
                      </button>
                      <button className="btn-ghost btn-sm" aria-label={t("delete")} onClick={async () => { if (confirm(t("confirm_delete"))) { await removeEntry(e.id); load(); } }}>✕</button>
                    </li>
                  ))}</ul>
                )}
              </section>
            );
          })}
        </div>
      )}
      <Disclaimer />

      {/* Snap / estimate modal */}
      <Modal open={!!snap && !draft} onClose={() => setSnap(null)} title={t("snap_meal")}>
        {snap && (
          <div className="space-y-4">
            {snap.photoId && <Photo id={snap.photoId} className="h-56 w-full rounded-3xl" />}
            {!snap.photoId && <PhotoButton capture className="btn-soft w-full" label={<>📷 {t("attach_photo")}</>} onUploaded={(id) => setSnap({ ...snap, photoId: id })} />}
            <textarea className="input min-h-20" placeholder={t("describe_optional")} value={snap.desc} onChange={(e) => setSnap({ ...snap, desc: e.target.value })} />
            {!snap.est && <button className="btn-primary w-full" disabled={snap.busy || (!snap.photoId && !snap.desc.trim())} onClick={analyze}>{snap.busy ? <><Spinner /> {t("analyzing")}</> : <>✦ {t("analyze")}</>}</button>}
            {snap.err && <p className="text-sm text-burgundy">{snap.err}</p>}
            {snap.est && (
              <div className="rounded-3xl bg-rose-mist p-5 animate-rise">
                <div className="flex items-center justify-between"><span className="eyebrow">{t("estimate_title")}</span><AiBadge /></div>
                <h3 className="mt-2 text-2xl">{snap.est.name}</h3>
                <p className="text-sm muted">{snap.est.portion}</p>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <div><div className="serif text-2xl">{Math.round(snap.est.kcal)}</div><div className="text-[11px] text-taupe">kcal</div></div>
                  <div><div className="serif text-2xl">{Math.round(snap.est.protein)}</div><div className="text-[11px] text-taupe">{t("protein")}</div></div>
                  <div><div className="serif text-2xl">{Math.round(snap.est.carbs)}</div><div className="text-[11px] text-taupe">{t("carbs")}</div></div>
                  <div><div className="serif text-2xl">{Math.round(snap.est.fat)}</div><div className="text-[11px] text-taupe">{t("fat")}</div></div>
                </div>
                <p className="mt-3 text-sm">{t("estimate_range", { a: Math.round(snap.est.kcalLow), b: Math.round(snap.est.kcalHigh) })} · <b>{t(`confidence_${snap.est.confidence}` as TKey)}</b></p>
                {snap.est.items.length > 1 && <ul className="mt-2 text-xs text-taupe-dark">{snap.est.items.map((i, k) => <li key={k}>• {i.name} ({i.portion}): ~{Math.round(i.kcal)} kcal, {Math.round(i.protein)} g prot.</li>)}</ul>}
                {snap.est.notes && <p className="mt-3 text-sm italic text-taupe-dark">{snap.est.notes}</p>}
                <button className="btn-primary mt-4 w-full" onClick={() => applyEstimate(snap.est!)}>{t("edit")} & {t("save").toLowerCase()}</button>
                <p className="mt-2 text-center text-xs text-taupe">{t("review_estimate")}</p>
              </div>
            )}
            <Disclaimer />
          </div>
        )}
      </Modal>

      {/* Add / edit modal */}
      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? t("edit") : t("add_food")}>
        {draft && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(draft); }}>
            {draft.confidence && <div className="flex items-center gap-2"><AiBadge /><span className="text-xs text-taupe">{t(`confidence_${draft.confidence}` as TKey)} · {t("review_estimate")}</span></div>}
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("meal")}>
                <select className="input" value={draft.meal} onChange={(e) => setDraft({ ...draft, meal: e.target.value as Meal })}>
                  {MEALS.map((m) => <option key={m} value={m}>{t(`meal_${m}` as TKey)}</option>)}
                </select>
              </Field>
              <Field label={t("time")}><input type="time" className="input" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} /></Field>
            </div>
            <Field label={t("food_name")}><input className="input" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field label={t("portion")}><input className="input" value={draft.portion} onChange={(e) => setDraft({ ...draft, portion: e.target.value })} /></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label={`${t("protein")} (g)`}><input className="input" inputMode="decimal" value={draft.protein} onChange={(e) => setDraft({ ...draft, protein: e.target.value })} /></Field>
              <Field label={`${t("carbs")} (g)`}><input className="input" inputMode="decimal" value={draft.carbs} onChange={(e) => setDraft({ ...draft, carbs: e.target.value })} /></Field>
              <Field label={`${t("fat")} (g)`}><input className="input" inputMode="decimal" value={draft.fat} onChange={(e) => setDraft({ ...draft, fat: e.target.value })} /></Field>
              <Field label={`${t("fibre")} (g)`}><input className="input" inputMode="decimal" value={draft.fibre} onChange={(e) => setDraft({ ...draft, fibre: e.target.value })} /></Field>
              {(profile.trackCalories || draft.kcal) && <Field label="kcal"><input className="input" inputMode="decimal" value={draft.kcal} onChange={(e) => setDraft({ ...draft, kcal: e.target.value })} /></Field>}
            </div>
            <Field label={t("notes")}><textarea className="input min-h-16" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></Field>
            <div className="flex items-center gap-3">
              {draft.photoId && <Photo id={draft.photoId} className="h-16 w-16 rounded-xl" />}
              <PhotoButton className="btn-ghost btn-sm" label={<>📷 {t("photo")}</>} onUploaded={(id) => setDraft({ ...draft, photoId: id })} />
            </div>
            <div className="flex gap-2 pt-2">
              {draft.id && <button type="button" className="btn-ghost" onClick={async () => { if (confirm(t("confirm_delete"))) { await removeEntry(draft.id!); setDraft(null); load(); } }}>{t("delete")}</button>}
              <button className="btn-primary flex-1">{t("save")}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
