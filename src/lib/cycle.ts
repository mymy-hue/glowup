import { addDays, diffDays } from "./dates";
import type { CycleData, Entry } from "./types";

export type Phase = "menstrual" | "follicular" | "ovulatory" | "luteal" | "unknown";

/** Group logged period days into period starts (a gap of >2 days starts a new period). */
export function periodStarts(entries: Entry<CycleData>[]): string[] {
  const days = entries
    .filter((e) => e.data.period && e.data.flow !== "spotting")
    .map((e) => e.date)
    .sort();
  const starts: string[] = [];
  let prev: string | null = null;
  for (const d of days) {
    if (!prev || diffDays(d, prev) > 2) starts.push(d);
    prev = d;
  }
  return starts;
}

export function averageCycle(starts: string[], fallback: number): number {
  if (starts.length < 2) return fallback;
  const gaps = [];
  for (let i = 1; i < starts.length; i++) gaps.push(diffDays(starts[i], starts[i - 1]));
  const recent = gaps.slice(-6).filter((g) => g >= 15 && g <= 60);
  if (!recent.length) return fallback;
  return Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
}

export type CycleEstimate = {
  phase: Phase;
  cycleDay: number | null;
  cycleLength: number;
  lastStart: string | null;
  nextPeriod: string | null;
  confidence: "low" | "medium";
};

/** A cautious estimate only. Never medically certain. */
export function estimateCycle(entries: Entry<CycleData>[], today: string, defaultLength: number, periodLength: number): CycleEstimate {
  const starts = periodStarts(entries).filter((s) => s <= today);
  const len = averageCycle(starts, defaultLength);
  const last = starts[starts.length - 1] ?? null;
  if (!last) return { phase: "unknown", cycleDay: null, cycleLength: len, lastStart: null, nextPeriod: null, confidence: "low" };
  const day = diffDays(today, last) + 1;
  let phase: Phase;
  const ovulation = len - 14;
  if (day <= periodLength) phase = "menstrual";
  else if (day < ovulation - 1) phase = "follicular";
  else if (day <= ovulation + 1) phase = "ovulatory";
  else if (day <= len + 7) phase = "luteal";
  else phase = "unknown";
  return {
    phase,
    cycleDay: day,
    cycleLength: len,
    lastStart: last,
    nextPeriod: addDays(last, len),
    confidence: starts.length >= 3 ? "medium" : "low",
  };
}

export type Flag = { key: string; severity: "info" | "see_doctor" };

/** Observations that may warrant professional advice. Not a diagnosis. */
export function cycleFlags(entries: Entry<CycleData>[], today: string): Flag[] {
  const flags: Flag[] = [];
  const starts = periodStarts(entries);
  const recent = entries.filter((e) => diffDays(today, e.date) <= 90);
  // Period lasting more than 8 days
  const sorted = entries.filter((e) => e.data.period && e.data.flow !== "spotting").map((e) => e.date).sort();
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (diffDays(sorted[i], sorted[i - 1]) === 1) {
      run++;
      if (run > 8) { flags.push({ key: "long_period", severity: "see_doctor" }); break; }
    } else run = 1;
  }
  const heavyDays = recent.filter((e) => e.data.flow === "heavy").length;
  if (heavyDays >= 4) flags.push({ key: "heavy_flow", severity: "see_doctor" });
  if (recent.some((e) => (e.data.cramps ?? 0) >= 3)) flags.push({ key: "severe_pain", severity: "see_doctor" });
  for (let i = 1; i < starts.length; i++) {
    const g = diffDays(starts[i], starts[i - 1]);
    if (diffDays(today, starts[i]) <= 120 && (g < 21 || g > 45)) { flags.push({ key: "irregular", severity: "see_doctor" }); break; }
  }
  const last = starts[starts.length - 1];
  if (last && diffDays(today, last) > 60) flags.push({ key: "missed", severity: "see_doctor" });
  const spotting = recent.filter((e) => e.data.flow === "spotting").length;
  if (spotting >= 4) flags.push({ key: "frequent_spotting", severity: "see_doctor" });
  return flags;
}
