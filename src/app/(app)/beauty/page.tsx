"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { Field, Modal, PageHeader, Scale } from "@/components/ui";
import { addEntry, clean, getEntries, removeEntry, saveEntry } from "@/lib/api";
import { addDays, diffDays, formatLong, nextOccurrence } from "@/lib/dates";
import type { BeautyData, Entry, OccasionData } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

const CATS = ["lymphatic", "massage", "skincare", "microneedling", "hair", "relax", "wedding", "other"];
const ICON: Record<string, string> = { lymphatic: "❀", massage: "✋", skincare: "🧴", microneedling: "✧", hair: "✂︎", relax: "☾", wedding: "💍", other: "✦" };
const ACTIVE = new Set(["microneedling", "skincare"]);

type Draft = { id?: string; date: string; data: BeautyData };

export default function BeautyPage() {
  const { t, today, lang, profile } = useApp();
  const [items, setItems] = useState<Entry<BeautyData>[]>([]);
  const [events, setEvents] = useState<{ label: string; date: string }[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);

  const load = useCallback(async () => {
    const [b, o] = await Promise.all([getEntries<BeautyData>(["beauty"], addDays(today, -365), addDays(today, 365)), getEntries<OccasionData>(["occasion"], today, addDays(today, 365))]);
    setItems(b);
    const kd = (profile?.keyDates ?? []).map((k) => ({ label: k.label, date: nextOccurrence(k.date, today, !!k.recurring || k.kind === "birthday") }));
    setEvents([...kd, ...o.map((x) => ({ label: x.data.title, date: x.date }))]);
  }, [today, profile?.keyDates]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const upcoming = items.filter((i) => i.date >= today).sort((a, b) => (a.date < b.date ? -1 : 1));
  const past = items.filter((i) => i.date < today).sort((a, b) => (a.date < b.date ? 1 : -1));
  const nearEvent = (d: string, cat: string) => ACTIVE.has(cat) ? events.find((e) => { const n = diffDays(e.date, d); return n >= 0 && n <= 7; }) : undefined;

  async function save() {
    if (!draft) return;
    const data = clean(draft.data as Record<string, unknown>) as BeautyData;
    if (draft.id) await saveEntry(draft.id, data, draft.date); else await addEntry("beauty", draft.date, data);
    setDraft(null); load();
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_beauty")} title={t("beauty_title")}
        action={<button className="btn-primary" onClick={() => setDraft({ date: today, data: { category: "lymphatic", title: t("b_lymphatic") } })}>+ {t("add_appt")}</button>} />
      {events.filter((e) => diffDays(e.date, today) <= 120).length > 0 && (
        <div className="flex flex-wrap gap-2">{events.filter((e) => diffDays(e.date, today) <= 120).sort((a, b) => (a.date < b.date ? -1 : 1)).map((e, i) => (
          <span key={i} className="chip !cursor-default">✦ {e.label} · {diffDays(e.date, today)} {lang === "fr" ? "j" : "d"}</span>
        ))}</div>
      )}
      <section className="space-y-3">
        <h2 className="text-2xl">{t("upcoming")}</h2>
        {upcoming.length === 0 ? <p className="text-sm text-taupe">{t("none_yet")}</p> : upcoming.map((e) => <BeautyCard key={e.id} e={e} warn={e.date >= today ? nearEvent(e.date, e.data.category) : undefined} onOpen={() => setDraft({ id: e.id, date: e.date, data: e.data })} />)}
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl">{t("past")}</h2>
        {past.length === 0 ? <p className="text-sm text-taupe">{t("none_yet")}</p> : past.map((e) => <BeautyCard key={e.id} e={e} warn={e.date >= today ? nearEvent(e.date, e.data.category) : undefined} onOpen={() => setDraft({ id: e.id, date: e.date, data: e.data })} />)}
      </section>

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? t("edit") : t("add_appt")}>
        {draft && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <Field label={t("category")}>
              <div className="flex flex-wrap gap-1.5">{CATS.map((c) => (
                <button type="button" key={c} className={`chip !text-xs ${draft.data.category === c ? "chip-on" : ""}`}
                  onClick={() => setDraft({ ...draft, data: { ...draft.data, category: c, title: !draft.data.title || CATS.some((x) => t(`b_${x}` as TKey) === draft.data.title) ? t(`b_${c}` as TKey) : draft.data.title } })}>{ICON[c]} {t(`b_${c}` as TKey)}</button>
              ))}</div>
            </Field>
            <Field label={t("label")}><input className="input" required value={draft.data.title} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, title: e.target.value } })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("date")}><input type="date" className="input" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
              <Field label={t("time")}><input type="time" className="input" value={draft.data.time ?? ""} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, time: e.target.value } })} /></Field>
            </div>
            {nearEvent(draft.date, draft.data.category) && <p className="text-xs text-burgundy">⚠︎ {t("b_near_event", { e: nearEvent(draft.date, draft.data.category)!.label })}</p>}
            <Field label={t("location")}><input className="input" value={draft.data.location ?? ""} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, location: e.target.value } })} /></Field>
            <Field label={t("notes")}><textarea className="input min-h-16" value={draft.data.notes ?? ""} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, notes: e.target.value } })} /></Field>
            {draft.date <= today && <>
              <Field label={t("feeling_after")}><textarea className="input min-h-16" value={draft.data.feelingAfter ?? ""} onChange={(e) => setDraft({ ...draft, data: { ...draft.data, feelingAfter: e.target.value } })} /></Field>
              <Field label={t("rating")}><Scale value={draft.data.rating} onChange={(v) => setDraft({ ...draft, data: { ...draft.data, rating: v } })} labels={["★", "★★", "★★★", "★★★★", "★★★★★"]} /></Field>
            </>}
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

function BeautyCard({ e, warn, onOpen }: { e: Entry<BeautyData>; warn?: { label: string }; onOpen: () => void }) {
  const { t, lang } = useApp();
  return (
    <button onClick={onOpen} className="flex w-full gap-4 rounded-3xl border border-beige bg-white/60 p-4 text-left hover:border-rose transition">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-rose-soft text-xl text-burgundy">{ICON[e.data.category] ?? "✦"}</div>
      <div className="min-w-0 flex-1">
        <div className="text-sm">{e.data.title}</div>
        <div className="text-xs text-taupe">{formatLong(e.date, lang)}{e.data.time ? ` · ${e.data.time}` : ""}{e.data.location ? ` · ${e.data.location}` : ""}</div>
        {e.data.feelingAfter && <div className="mt-1 text-xs italic text-taupe-dark">“{e.data.feelingAfter}”{e.data.rating ? ` ${"★".repeat(e.data.rating)}` : ""}</div>}
        {warn && <div className="mt-1 text-xs text-burgundy">⚠︎ {t("b_near_event", { e: warn.label })}</div>}
      </div>
    </button>
  );
}
