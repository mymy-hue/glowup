"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers";
import { Disclaimer, Field, Modal, PageHeader, Scale, Toggle } from "@/components/ui";
import { api, clean, getEntries, removeEntry } from "@/lib/api";
import { addDays, diffDays, formatLong, formatMonth, formatShort, monthGrid } from "@/lib/dates";
import { cycleFlags, estimateCycle, periodStarts } from "@/lib/cycle";
import type { CycleData, Entry } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

const SEV = (t: (k: TKey) => string) => [t("none"), t("mild"), t("moderate"), t("severe")];

export default function CyclePage() {
  const { t, today, lang, profile } = useApp();
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [entries, setEntries] = useState<Entry<CycleData>[]>([]);
  const [edit, setEdit] = useState<{ date: string; data: CycleData; id?: string } | null>(null);

  const load = useCallback(async () => setEntries(await getEntries<CycleData>(["cycle"], addDays(today, -400), addDays(today, 60))), [today]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  if (!profile) return null;
  if (!profile.tracksCycle) return (<div><PageHeader title={t("cycle_title")} /><div className="card-soft">{t("cycle_off")} <Link className="underline" href="/settings">{t("nav_settings")}</Link></div></div>);

  const est = estimateCycle(entries, today, profile.cycleLength, profile.periodLength);
  const flags = cycleFlags(entries, today);
  const byDate = Object.fromEntries(entries.map((e) => [e.date, e]));
  const starts = periodStarts(entries);
  const grid = monthGrid(ym.y, ym.m);

  // predicted future periods (next 2) and estimated ovulation window
  const predicted = new Set<string>(), ovu = new Set<string>();
  if (est.lastStart) {
    for (let k = 1; k <= 3; k++) {
      const s = addDays(est.lastStart, est.cycleLength * k);
      for (let i = 0; i < profile.periodLength; i++) predicted.add(addDays(s, i));
    }
    for (let k = 0; k <= 2; k++) {
      const o = addDays(est.lastStart, est.cycleLength * k + est.cycleLength - 14);
      for (let i = -1; i <= 1; i++) ovu.add(addDays(o, i));
    }
  }

  async function save() {
    if (!edit) return;
    await api("/api/entries", { method: "POST", body: { kind: "cycle", date: edit.date, data: clean(edit.data as Record<string, unknown>), daily: "replace" } });
    setEdit(null); load();
  }
  const sev = SEV(t);
  const shift = (n: number) => { const d = new Date(Date.UTC(ym.y, ym.m + n, 1)); setYm({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_cycle")} title={t("cycle_title")} action={<button className="btn-primary" onClick={() => setEdit({ date: today, data: byDate[today]?.data ?? {}, id: byDate[today]?.id })}>+ {t("log_day")}</button>} />
      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        <section className="card">
          <div className="mb-4 flex items-center justify-between">
            <button className="btn-ghost btn-sm" onClick={() => shift(-1)}>‹</button>
            <h2 className="text-2xl capitalize">{formatMonth(ym.y, ym.m, lang)}</h2>
            <button className="btn-ghost btn-sm" onClick={() => shift(1)}>›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-taupe mb-1">
            {Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "short", timeZone: "UTC" })).map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {grid.map((d) => {
              const e = byDate[d]?.data;
              const inMonth = Number(d.slice(5, 7)) - 1 === ym.m;
              const period = e?.period && e.flow !== "spotting";
              const spot = e?.flow === "spotting";
              const pred = !period && predicted.has(d) && d > today;
              const symptoms = e && (e.cramps || e.bloating || e.breastTenderness || e.fatigue || e.cravings || e.skin || e.mood);
              return (
                <button key={d} onClick={() => setEdit({ date: d, data: e ?? {}, id: byDate[d]?.id })}
                  className={`relative aspect-square rounded-2xl text-sm transition ${!inMonth ? "opacity-35" : ""}
                    ${period ? "bg-burgundy text-ivory" : pred ? "border border-dashed border-rose bg-rose-mist" : ovu.has(d) ? "bg-beige/60" : "bg-white/60 hover:bg-cream"}
                    ${d === today ? "ring-2 ring-rose ring-offset-2 ring-offset-ivory" : ""}`}>
                  {Number(d.slice(8))}
                  {spot && <span className="absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-rose" />}
                  {symptoms && !spot && <span className={`absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${period ? "bg-ivory" : "bg-taupe"}`} />}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-taupe-dark">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-burgundy" />{t("period")}</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-dashed border-rose bg-rose-mist" />{t("period")} ({t("estimate")})</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-beige/60" />{t("phase_ovulatory")} ({t("estimate")})</span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-rose" />{t("spotting")}</span>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="card">
            <div className="eyebrow">{t("cycle_phase")} · {t("estimate")}</div>
            <div className="serif text-3xl mt-1">{t(`phase_${est.phase}` as TKey)}</div>
            {est.cycleDay && <p className="text-sm muted">{t("cycle_day", { n: est.cycleDay })} / ~{est.cycleLength}</p>}
            {est.nextPeriod && <p className="text-sm muted">{t("next_period", { d: formatShort(est.nextPeriod, lang) })}{diffDays(est.nextPeriod, today) >= 0 ? ` (${diffDays(est.nextPeriod, today)} ${lang === "fr" ? "j" : "d"})` : ""}</p>}
            <p className="mt-2 text-[11px] text-taupe">{t("phase_disclaimer")}</p>
            {est.phase !== "unknown" && <div className="mt-4 rounded-2xl bg-rose-mist p-3 text-sm"><div className="eyebrow mb-1">{t("phase_tips")}</div>{t(`tips_${est.phase}` as TKey)}</div>}
          </section>
          {flags.length > 0 && (
            <section className="card !border-burgundy/40">
              <div className="serif text-xl text-burgundy">⚕︎ {t("flag_title")}</div>
              <ul className="mt-2 space-y-1 text-sm">{flags.map((f) => <li key={f.key}>• {t(`flag_${f.key}` as TKey)}</li>)}</ul>
              <p className="mt-2 text-xs text-taupe">{t("flag_sub")}</p>
            </section>
          )}
          {starts.length > 0 && (
            <section className="card !p-4 text-sm">
              <div className="eyebrow mb-1">{t("history")}</div>
              <ul className="space-y-0.5 text-taupe-dark">{starts.slice(-6).reverse().map((s, i, arr) => <li key={s}>{formatShort(s, lang)}{arr[i + 1] ? ` · ${diffDays(s, arr[i + 1])} ${lang === "fr" ? "j" : "d"}` : ""}</li>)}</ul>
            </section>
          )}
          <Disclaimer />
        </aside>
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit ? formatLong(edit.date, lang) : ""}>
        {edit && (() => {
          const d = edit.data; const up = (p: Partial<CycleData>) => setEdit({ ...edit, data: { ...d, ...p } });
          return (
            <div className="space-y-4">
              <Toggle checked={!!d.period} onChange={(v) => up({ period: v, flow: v ? d.flow && d.flow !== "none" ? d.flow : "medium" : d.flow === "spotting" ? "spotting" : undefined })} label={t("period")} />
              <Field label={t("flow")}>
                <div className="flex flex-wrap gap-1.5">{(["spotting", "light", "medium", "heavy"] as const).map((f) => (
                  <button key={f} type="button" className={`chip ${d.flow === f ? "chip-on" : ""}`} onClick={() => up({ flow: d.flow === f ? undefined : f, period: f === "spotting" ? d.period : true })}>{t(f)}</button>
                ))}</div>
              </Field>
              {([["cramps", "cramps"], ["breastTenderness", "breast"], ["bloating", "bloating"], ["appetite", "appetite"], ["fatigue", "fatigue"]] as const).map(([k, label]) => (
                <Field key={k} label={t(label)}><Scale min={0} max={3} labels={sev} value={d[k] as number | undefined} onChange={(v) => up({ [k]: v } as Partial<CycleData>)} /></Field>
              ))}
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={t("cravings")}><input className="input" value={d.cravings ?? ""} onChange={(e) => up({ cravings: e.target.value })} /></Field>
                <Field label={t("mood")}><input className="input" value={d.mood ?? ""} onChange={(e) => up({ mood: e.target.value })} /></Field>
                <Field label={t("skin")}><input className="input" value={d.skin ?? ""} onChange={(e) => up({ skin: e.target.value })} /></Field>
              </div>
              <Field label={t("notes")}><textarea className="input min-h-16" value={d.notes ?? ""} onChange={(e) => up({ notes: e.target.value })} /></Field>
              {(d.cramps ?? 0) >= 3 || d.flow === "heavy" ? <p className="text-xs text-burgundy">⚕︎ {t("flag_sub")}</p> : null}
              <div className="flex gap-2">
                {edit.id && <button className="btn-ghost" onClick={async () => { await removeEntry(edit.id!); setEdit(null); load(); }}>{t("delete")}</button>}
                <button className="btn-primary flex-1" onClick={save}>{t("save")}</button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
