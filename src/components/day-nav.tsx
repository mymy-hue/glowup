"use client";
import { useApp } from "./providers";
import { addDays, dayNumber, formatLong } from "@/lib/dates";

export function DayNav({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const { t, lang, today, profile } = useApp();
  return (
    <div className="flex items-center justify-between gap-2 rounded-full border border-beige bg-white/60 px-2 py-1.5">
      <button className="btn-ghost btn-sm" onClick={() => setDate(addDays(date, -1))} aria-label={t("prev_day")}>‹</button>
      <div className="text-center">
        <div className="text-sm">{date === today ? t("today") : date === addDays(today, -1) ? t("yesterday") : formatLong(date, lang)}</div>
        {profile && dayNumber(date, profile.startDate) >= 1 && <div className="eyebrow !text-[10px]">{t("day_n", { n: dayNumber(date, profile.startDate) })}</div>}
      </div>
      <button className="btn-ghost btn-sm" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} aria-label={t("next_day")}>›</button>
    </div>
  );
}
