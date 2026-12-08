export function todayIn(tz?: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function nowTimeIn(tz?: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz || undefined, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  } catch {
    return new Date().toISOString().slice(11, 16);
  }
}

export function parseDay(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

export function fmtDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(d: string, n: number): string {
  const x = parseDay(d);
  x.setUTCDate(x.getUTCDate() + n);
  return fmtDay(x);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseDay(a).getTime() - parseDay(b).getTime()) / 864e5);
}

/** Day 1 = start date. */
export function dayNumber(date: string, start: string): number {
  return diffDays(date, start) + 1;
}

export function weekStart(d: string): string {
  const x = parseDay(d);
  const dow = (x.getUTCDay() + 6) % 7; // Monday = 0
  return addDays(d, -dow);
}

export function range(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export function monthGrid(year: number, month: number): string[] {
  // 6 weeks grid starting Monday
  const first = fmtDay(new Date(Date.UTC(year, month, 1)));
  const start = weekStart(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** Next occurrence of a date (for recurring yearly dates like birthdays). */
export function nextOccurrence(date: string, today: string, recurring: boolean): string {
  if (!recurring) return date;
  const [, m, d] = date.split("-");
  const y = Number(today.slice(0, 4));
  let cand = `${y}-${m}-${d}`;
  if (cand < today) cand = `${y + 1}-${m}-${d}`;
  return cand;
}

export function formatLong(d: string, lang: string): string {
  return parseDay(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
export function formatShort(d: string, lang: string): string {
  return parseDay(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
export function formatMonth(y: number, m: number, lang: string): string {
  return new Date(Date.UTC(y, m, 1)).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
