"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { Field, Modal, PageHeader } from "@/components/ui";
import { addEntry, clean, getEntries, removeEntry, saveEntry } from "@/lib/api";
import { addDays, diffDays, formatLong, nextOccurrence } from "@/lib/dates";
import type { Entry, OccasionData } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

const TYPES = ["birthday", "christmas", "nye", "romantic", "business", "holiday", "wedding", "other"];
const ICON: Record<string, string> = { birthday: "🎂", christmas: "🎄", nye: "🥂", romantic: "🕯", business: "💼", holiday: "✈︎", wedding: "💍", other: "✦" };

export default function OccasionsPage() {
  const { t, today, lang, profile } = useApp();
  const [items, setItems] = useState<Entry<OccasionData>[]>([]);
  const [draft, setDraft] = useState<{ id?: string; date: string; data: OccasionData } | null>(null);

  const load = useCallback(async () => setItems(await getEntries<OccasionData>(["occasion"], addDays(today, -365), addDays(today, 730))), [today]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  if (!profile) return null;

  const year = Number(today.slice(0, 4));
  const auto = [
    { title: t("o_christmas"), type: "christmas", date: nextOccurrence(`${year}-12-25`, today, true) },
    { title: t("o_nye"), type: "nye", date: nextOccurrence(`${year}-12-31`, today, true) },
    ...profile.keyDates.map((k) => ({ title: k.label, type: k.kind === "other" ? "other" : k.kind, date: nextOccurrence(k.date, today, !!k.recurring || k.kind === "birthday") })),
  ].filter((a) => !items.some((i) => i.date === a.date && i.data.type === a.type));
  const upcoming = [
    ...items.filter((i) => (i.data.endDate || i.date) >= today).map((i) => ({ ...i.data, date: i.date, entry: i })),
    ...auto.map((a) => ({ ...a, endDate: undefined as string | undefined, notes: undefined as string | undefined, entry: undefined as Entry<OccasionData> | undefined })),
  ].sort((a, b) => (a.date < b.date ? -1 : 1));
  const past = items.filter((i) => (i.data.endDate || i.date) < today).sort((a, b) => (a.date < b.date ? 1 : -1));

  async function save() {
    if (!draft) return;
    const data = clean(draft.data as Record<string, unknown>) as OccasionData;
    if (draft.id) await saveEntry(draft.id, data, draft.date); else await addEntry("occasion", draft.date, data);
    setDraft(null); load();
  }
  const planPrompt = (o: { title: string; date: string; type: string }) =>
    lang === "fr"
      ? `J'ai « ${o.title} » le ${o.date}. Peux-tu adapter ma nutrition et mes entraînements de la semaine autour de cet événement, sans culpabilité, sans jeûne ni compensation ?`
      : `I have "${o.title}" on ${o.date}. Can you adapt my nutrition and training for that week around it, with no guilt, fasting or compensating?`;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_occasions")} title={t("occ_title")}
        action={<button className="btn-primary" onClick={() => setDraft({ date: today, data: { title: "", type: "romantic" } })}>+ {t("add_occ")}</button>} />
      <div className="card-soft text-sm">🐶 {t("occ_tip")}</div>
      <section className="grid gap-3 md:grid-cols-2">
        {upcoming.map((o, i) => {
          const n = diffDays(o.date, today);
          return (
            <div key={i} className="card !p-4 flex gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-rose-soft text-2xl">{ICON[o.type] ?? "✦"}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="serif text-xl leading-tight">{o.title}</div>
                    <div className="text-xs text-taupe">{formatLong(o.date, lang)}{o.endDate ? ` → ${formatLong(o.endDate, lang)}` : ""}</div>
                  </div>
                  <span className="serif text-xl text-burgundy whitespace-nowrap">{n === 0 ? t("is_today") : t("days_left", { n })}</span>
                </div>
                {o.notes && <p className="mt-1 text-xs text-taupe-dark">{o.notes}</p>}
                <div className="mt-2 flex gap-2">
                  <Link href={`/coach?q=${encodeURIComponent(planPrompt(o))}`} className="btn-soft btn-sm">🐶 {t("occ_plan_ask")}</Link>
                  {o.entry && <button className="btn-ghost btn-sm" onClick={() => setDraft({ id: o.entry!.id, date: o.entry!.date, data: o.entry!.data })}>{t("edit")}</button>}
                </div>
              </div>
            </div>
          );
        })}
      </section>
      {past.length > 0 && (
        <section className="card">
          <h2 className="text-2xl mb-2">{t("past")}</h2>
          <ul className="divide-y divide-beige/60">{past.map((p) => (
            <li key={p.id} className="flex justify-between py-2 text-sm"><span>{ICON[p.data.type]} {p.data.title}</span><span className="text-taupe">{formatLong(p.date, lang)}</span></li>
          ))}</ul>
        </section>
      )}

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? t("edit") : t("add_occ")}>
        {draft && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <Field label={t("occ_type")}>
              <div className="flex flex-wrap gap-1.5">{TYPES.map((ty) => (
                <button type="button" key={ty} className={`chip !text-xs ${draft.data.type === ty ? "chip-on" : ""}`} onClick={() => setDraft({ ...draft, data: { ...draft.data, type: ty } })}>{ICON[ty]} {t(`o_${ty}` as TKey)}</button>
              ))}</div>
            </Field>
            <Field label={t("label")}><input className="input" required value={draft.data.title} placeholder={t(`o_${draft.data.type}` as TKey)} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, title: e.target.value } })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("date")}><input type="date" className="input" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
              <Field label={t("end_date")}><input type="date" className="input" value={draft.data.endDate ?? ""} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, endDate: e.target.value } })} /></Field>
            </div>
            <Field label={t("notes")}><textarea className="input min-h-16" value={draft.data.notes ?? ""} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, notes: e.target.value } })} /></Field>
            <div className="flex gap-2 pt-2">
              {draft.id && <button type="button" className="btn-ghost" onClick={async () => { await removeEntry(draft.id!); setDraft(null); load(); }}>{t("delete")}</button>}
              <button className="btn-primary flex-1">{t("save")}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
