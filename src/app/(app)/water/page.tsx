"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { DayNav } from "@/components/day-nav";
import { BarChart } from "@/components/charts";
import { Field, Modal, PageHeader, Toggle } from "@/components/ui";
import { addEntry, api, getEntries, removeEntry } from "@/lib/api";
import { addDays, formatShort } from "@/lib/dates";
import { byDate, hydrationMl } from "@/lib/summary";
import { DRINK_TYPES, type DrinkData, type Entry, type Profile } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

const QUICK = [150, 250, 330, 500, 750];
const ICON: Record<string, string> = { water: "💧", tea: "🍵", matcha: "🍵", coffee: "☕", milk: "🥛", electrolyte: "⚡", other: "🥤" };

export default function WaterPage() {
  const { t, today, profile, setProfile, lang } = useApp();
  const [date, setDate] = useState(today);
  const [type, setType] = useState<DrinkData["type"]>("water");
  const [list, setList] = useState<Entry<DrinkData>[]>([]);
  const [week, setWeek] = useState<Entry<DrinkData>[]>([]);
  const [custom, setCustom] = useState<string | null>(null);

  const load = useCallback(async () => {
    const all = await getEntries<DrinkData>(["drink"], addDays(date, -13), date);
    setWeek(all);
    setList(all.filter((d) => d.date === date));
  }, [date]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  if (!profile) return null;

  const total = hydrationMl(list);
  const goal = profile.waterGoalMl;
  const pct = Math.min(1, total / goal);
  const by = byDate(week);

  async function add(ml: number) {
    if (!ml || ml <= 0) return;
    await addEntry("drink", date, { type, ml, time: date === today ? new Date().toTimeString().slice(0, 5) : undefined });
    load();
  }
  async function toggleReminders(v: boolean) {
    const p: Profile = { ...profile!, remindersOn: v };
    const r = await api<{ profile: Profile }>("/api/profile", { method: "PUT", body: p });
    setProfile(r.profile);
    if (v && typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission().catch(() => {});
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav_water")} title={t("water_title")} sub={t("water_goal_ref", { ml: goal })} />
      <DayNav date={date} setDate={setDate} />
      <section className="card flex flex-col items-center gap-6 md:flex-row md:items-center">
        {/* Vessel */}
        <div className="relative h-60 w-40 overflow-hidden rounded-b-[4rem] rounded-t-[1.5rem] border-2 border-sand bg-white/60">
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-taupe/70 to-rose/40 transition-[height] duration-1000" style={{ height: `${pct * 100}%` }}>
            <svg className="absolute -top-3 left-0 w-[200%] animate-[wave_6s_linear_infinite]" viewBox="0 0 200 20" preserveAspectRatio="none" height="14">
              <path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0Z" fill="rgba(201,151,154,0.45)" />
            </svg>
          </div>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div><div className="serif text-4xl">{(total / 1000).toFixed(2)} L</div><div className="text-xs text-taupe-dark">{Math.round(pct * 100)}%</div></div>
          </div>
        </div>
        <div className="flex-1 w-full space-y-4">
          <p className="serif text-xl text-burgundy">{total >= goal ? t("water_reached") : t("water_left", { ml: goal - total })}</p>
          <div className="flex flex-wrap gap-2">{DRINK_TYPES.map((d) => (
            <button key={d} className={`chip ${type === d ? "chip-on" : ""}`} onClick={() => setType(d)}>{ICON[d]} {t(`drink_${d}` as TKey)}</button>
          ))}</div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {QUICK.map((ml) => <button key={ml} className="btn-soft !rounded-2xl !py-3" onClick={() => add(ml)}>+{ml}<span className="text-[10px]">ml</span></button>)}
            <button className="btn-ghost !rounded-2xl border border-beige !py-3" onClick={() => setCustom("")}>{t("custom")}</button>
          </div>
          <Toggle checked={profile.remindersOn} onChange={toggleReminders} label={profile.remindersOn ? t("reminder_on") : t("reminder_off")} sub={t("reminders")} />
        </div>
      </section>

      <section className="card">
        <ul className="divide-y divide-beige/60">
          {list.length === 0 && <li className="py-3 text-sm text-taupe">{t("none_yet")}</li>}
          {list.map((d) => (
            <li key={d.id} className="flex items-center justify-between py-2.5 text-sm">
              <span>{ICON[d.data.type]} {t(`drink_${d.data.type}` as TKey)} · {d.data.ml} ml {d.data.time && <span className="text-taupe">· {d.data.time}</span>}</span>
              <button className="btn-ghost btn-sm" onClick={async () => { await removeEntry(d.id); load(); }}>✕</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="text-2xl mb-2">{t("hydration")}</h2>
        <BarChart unit=" ml" target={goal} points={Array.from({ length: 14 }, (_, i) => addDays(date, i - 13)).map((x) => ({ label: formatShort(x, lang), value: hydrationMl(by[x] ?? []) }))} />
      </section>

      <Modal open={custom != null} onClose={() => setCustom(null)} title={t("custom")}>
        <form onSubmit={(e) => { e.preventDefault(); add(Number(custom)); setCustom(null); }} className="space-y-3">
          <Field label={`${t(`drink_${type}` as TKey)} (ml)`}><input autoFocus className="input" inputMode="numeric" value={custom ?? ""} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))} /></Field>
          <button className="btn-primary w-full">{t("add")}</button>
        </form>
      </Modal>
      <style>{`@keyframes wave { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </div>
  );
}
