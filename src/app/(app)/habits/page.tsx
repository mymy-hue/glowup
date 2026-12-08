"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { Field, Modal, PageHeader } from "@/components/ui";
import { addEntry, getEntries, removeEntry, saveEntry } from "@/lib/api";
import { addDays, parseDay, weekStart } from "@/lib/dates";
import { bestStreak, habitStreak } from "@/lib/summary";
import type { Entry, HabitData, HabitLogData } from "@/lib/types";

const EMOJIS = ["🧘", "🚶‍♀️", "💧", "📖", "✍️", "🥗", "🍓", "💪", "🌙", "☀️", "🧴", "🫖", "🌿", "🎧", "🙏", "🦷", "🛌", "🐶"];
const IDEAS = { en: [["🧘", "Stretch 10 min"], ["✍️", "Journal"], ["🚶‍♀️", "Morning walk"], ["🥗", "Veggies at lunch"], ["🌙", "Screens off at 10 pm"], ["🧴", "Evening skincare"]], fr: [["🧘", "Étirements 10 min"], ["✍️", "Journal"], ["🚶‍♀️", "Marche du matin"], ["🥗", "Légumes au déjeuner"], ["🌙", "Écrans éteints à 22 h"], ["🧴", "Routine soin du soir"]] };

export default function HabitsPage() {
  const { t, today, lang } = useApp();
  const [habits, setHabits] = useState<Entry<HabitData>[]>([]);
  const [logs, setLogs] = useState<Entry<HabitLogData>[]>([]);
  const [edit, setEdit] = useState<{ id?: string; name: string; emoji: string } | null>(null);
  const [anchor, setAnchor] = useState(weekStart(today));

  const load = useCallback(async () => {
    const [h, l] = await Promise.all([getEntries<HabitData>(["habit"]), getEntries<HabitLogData>(["habit_log"], addDays(today, -400), today)]);
    setHabits(h.filter((x) => !x.data.archived));
    setLogs(l);
  }, [today]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const doneSet = (id: string) => new Set(logs.filter((l) => l.data.habitId === id).map((l) => l.date));
  const week = Array.from({ length: 7 }, (_, i) => addDays(anchor, i));
  const doneToday = habits.filter((h) => doneSet(h.id).has(today)).length;

  async function toggle(id: string, date: string) {
    if (date > today) return;
    const ex = logs.find((l) => l.data.habitId === id && l.date === date);
    // optimistic
    if (ex) setLogs(logs.filter((l) => l.id !== ex.id)); else setLogs([...logs, { id: `tmp-${id}-${date}`, kind: "habit_log", date, data: { habitId: id }, createdAt: 0, updatedAt: 0 }]);
    if (ex) await removeEntry(ex.id); else await addEntry("habit_log", date, { habitId: id });
    load();
  }
  async function saveHabit() {
    if (!edit?.name.trim()) return;
    if (edit.id) { const h = habits.find((x) => x.id === edit.id)!; await saveEntry(edit.id, { ...h.data, name: edit.name.trim(), emoji: edit.emoji }); }
    else await addEntry("habit", today, { name: edit.name.trim(), emoji: edit.emoji, order: habits.length });
    setEdit(null); load();
  }

  const dow = (d: string) => parseDay(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "narrow", timeZone: "UTC" });
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_habits")} title={t("habits_title")} sub={habits.length ? t("habits_done_today", { a: doneToday, b: habits.length }) : undefined}
        action={<button className="btn-primary" onClick={() => setEdit({ name: "", emoji: "🧘" })}>+ {t("add_habit")}</button>} />

      {habits.length > 0 && doneToday === habits.length && <div className="card-soft text-center serif text-xl text-burgundy animate-pop">🐶 {t("all_done")}</div>}

      {habits.length === 0 ? (
        <section className="card text-center">
          <p className="muted">{t("habits_empty")}</p>
          <div className="mt-4 eyebrow">{t("habit_suggestions")}</div>
          <div className="mt-2 flex flex-wrap justify-center gap-2">{IDEAS[lang].map(([e, n]) => (
            <button key={n} className="chip" onClick={async () => { await addEntry("habit", today, { name: n, emoji: e }); load(); }}>{e} {n}</button>
          ))}</div>
        </section>
      ) : (
        <section className="card overflow-x-auto">
          <div className="mb-3 flex items-center justify-between">
            <button className="btn-ghost btn-sm" onClick={() => setAnchor(addDays(anchor, -7))}>‹</button>
            <span className="text-sm text-taupe-dark">{week[0]} → {week[6]}</span>
            <button className="btn-ghost btn-sm" disabled={addDays(anchor, 7) > today} onClick={() => setAnchor(addDays(anchor, 7))}>›</button>
          </div>
          <table className="w-full min-w-[520px] border-separate border-spacing-y-2">
            <thead><tr><th />{week.map((d) => <th key={d} className={`text-xs font-normal ${d === today ? "text-burgundy" : "text-taupe"}`}>{dow(d)}<div className="text-[10px]">{d.slice(8)}</div></th>)}<th /></tr></thead>
            <tbody>{habits.map((h) => {
              const set = doneSet(h.id);
              const streak = habitStreak(set, today, addDays);
              return (
                <tr key={h.id}>
                  <td className="pr-3">
                    <button className="flex items-center gap-2 text-left" onClick={() => setEdit({ id: h.id, name: h.data.name, emoji: h.data.emoji })}>
                      <span className="text-2xl">{h.data.emoji}</span>
                      <span><span className="block text-sm">{h.data.name}</span>
                        <span className="block text-[11px] text-taupe">{streak > 0 ? `🔥 ${t("streak", { n: streak })}` : ""} {bestStreak(set, addDays) > 1 ? `· ${t("best_streak", { n: bestStreak(set, addDays) })}` : ""}</span></span>
                    </button>
                  </td>
                  {week.map((d) => {
                    const on = set.has(d);
                    return (
                      <td key={d} className="text-center">
                        <button disabled={d > today} onClick={() => toggle(h.id, d)} aria-label={`${h.data.name} ${d}`}
                          className={`h-9 w-9 rounded-full border transition ${on ? "border-burgundy bg-burgundy text-ivory animate-pop" : d > today ? "border-beige/50 opacity-40" : "border-sand bg-white/70 hover:border-rose"} ${d === today && !on ? "ring-2 ring-rose-soft" : ""}`}>
                          {on ? "✓" : ""}
                        </button>
                      </td>
                    );
                  })}
                  <td className="pl-2 text-right text-xs text-taupe">{week.filter((d) => set.has(d)).length}/7</td>
                </tr>
              );
            })}</tbody>
          </table>
        </section>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t("edit") : t("add_habit")}>
        {edit && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveHabit(); }}>
            <Field label={t("habit_name")}><input autoFocus className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={80} /></Field>
            <Field label={t("habit_emoji")}>
              <div className="flex flex-wrap gap-1.5">{EMOJIS.map((e) => (
                <button type="button" key={e} onClick={() => setEdit({ ...edit, emoji: e })} className={`h-10 w-10 rounded-full text-xl transition ${edit.emoji === e ? "bg-rose-soft ring-2 ring-burgundy" : "bg-white/70 hover:bg-cream"}`}>{e}</button>
              ))}
                <input className="input !w-20 text-center" value={EMOJIS.includes(edit.emoji) ? "" : edit.emoji} placeholder="✦" onChange={(e) => e.target.value && setEdit({ ...edit, emoji: firstGrapheme(e.target.value) ?? edit.emoji })} />
              </div>
            </Field>
            <div className="flex gap-2">
              {edit.id && <button type="button" className="btn-ghost" onClick={async () => { const h = habits.find((x) => x.id === edit.id)!; await saveEntry(edit.id!, { ...h.data, archived: true }); setEdit(null); load(); }}>{t("archive")}</button>}
              <button className="btn-primary flex-1">{t("save")}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function firstGrapheme(s: string): string | undefined {
  const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  return seg ? [...seg.segment(s)][0]?.segment : [...s][0];
}
