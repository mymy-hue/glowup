"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { DayNav } from "@/components/day-nav";
import { Mascot } from "@/components/mascot";
import { AiBadge, Disclaimer, Field, PageHeader, RichText, Scale, Spinner } from "@/components/ui";
import { api, clean, getEntries } from "@/lib/api";
import { addDays, formatShort } from "@/lib/dates";
import type { Entry, JournalData } from "@/lib/types";

export default function JournalPage() {
  const { t, today, ai, lang } = useApp();
  const [date, setDate] = useState(today);
  const [entry, setEntry] = useState<Entry<JournalData> | null>(null);
  const [j, setJ] = useState<JournalData>({});
  const [recent, setRecent] = useState<Entry<JournalData>[]>([]);
  const [status, setStatus] = useState<"" | "saving" | "saved">("");
  const [reviewing, setReviewing] = useState(false);

  const load = useCallback(async () => {
    const all = await getEntries<JournalData>(["journal"], addDays(today, -30), today);
    setRecent(all.slice().reverse());
    const e = all.find((x) => x.date === date) ?? (await getEntries<JournalData>(["journal"], date, date))[0] ?? null;
    setEntry(e); setJ(e?.data ?? {}); setStatus("");
  }, [date, today]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  async function save(): Promise<Entry<JournalData>> {
    setStatus("saving");
    const r = await api<{ entry: Entry<JournalData> }>("/api/entries", { method: "POST", body: { kind: "journal", date, data: clean({ ...j, aiReview: entry?.data.aiReview } as Record<string, unknown>), daily: "replace" } });
    setEntry(r.entry); setStatus("saved");
    return r.entry;
  }
  async function review() {
    setReviewing(true);
    try {
      const e = await save();
      const r = await api<{ text: string; entry: Entry<JournalData> }>("/api/coach/review", { method: "POST", body: { kind: "journal", entryId: e.id } });
      setEntry(r.entry);
    } catch { /* shown below */ } finally { setReviewing(false); }
  }
  const up = (k: keyof JournalData, v: unknown) => { setJ({ ...j, [k]: v }); setStatus(""); };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_journal")} title={t("journal_title")} />
      <DayNav date={date} setDate={setDate} />
      <div className="grid gap-6 md:grid-cols-[1fr_260px]">
        <section className="card space-y-4 bg-[linear-gradient(transparent_31px,#f2e1de_32px)] bg-[length:100%_32px]">
          <Field label={t("feelings")}><textarea className="input min-h-28 serif !text-lg" value={j.feelings ?? ""} onChange={(e) => up("feelings", e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("motivation")}><Scale value={j.motivation} onChange={(v) => up("motivation", v)} /></Field>
            <Field label={t("hunger")}><Scale value={j.hunger} onChange={(v) => up("hunger", v)} /></Field>
            <Field label={t("stress")}><Scale value={j.stress} onChange={(v) => up("stress", v)} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("cravings")}><input className="input" value={j.cravings ?? ""} onChange={(e) => up("cravings", e.target.value)} /></Field>
            <Field label={t("symptoms")}><input className="input" value={j.symptoms ?? ""} onChange={(e) => up("symptoms", e.target.value)} /></Field>
          </div>
          <Field label={t("achievements")}><textarea className="input min-h-16" value={j.achievements ?? ""} onChange={(e) => up("achievements", e.target.value)} /></Field>
          <Field label={t("free_text")}><textarea className="input min-h-36 serif !text-lg" value={j.text ?? ""} onChange={(e) => up("text", e.target.value)} /></Field>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-primary" onClick={save} disabled={status === "saving"}>{status === "saved" ? `✓ ${t("saved")}` : t("save")}</button>
            {ai && <button className="btn-soft" onClick={review} disabled={reviewing}>{reviewing ? <Spinner /> : "🐶"} {t("ask_review")}</button>}
          </div>
          {entry?.data.aiReview && (
            <div className="rounded-3xl bg-rose-mist p-5 animate-rise">
              <div className="mb-2 flex items-center gap-2"><Mascot size={32} /><span className="serif text-xl">{t("ai_review")}</span><AiBadge /></div>
              <RichText text={entry.data.aiReview} />
              <Disclaimer className="mt-3" />
            </div>
          )}
        </section>
        <aside className="card !p-4 h-fit">
          <div className="eyebrow mb-2">{t("history")}</div>
          {recent.length === 0 ? <p className="text-xs text-taupe">{t("none_yet")}</p> : (
            <ul className="space-y-1">{recent.map((r) => (
              <li key={r.id}><button className={`w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream ${r.date === date ? "bg-rose-soft" : ""}`} onClick={() => setDate(r.date)}>
                <span className="text-taupe">{formatShort(r.date, lang)}</span> · <span className="line-clamp-1">{r.data.feelings || r.data.text || r.data.achievements || "…"}</span>
              </button></li>
            ))}</ul>
          )}
        </aside>
      </div>
    </div>
  );
}
