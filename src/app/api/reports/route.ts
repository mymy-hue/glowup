import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { aiConfigured, coachOneShot } from "@/lib/coach";
import { createEntry, listEntries } from "@/lib/records";
import { addDays, todayIn, weekStart } from "@/lib/dates";
import { avg, foodTotals, hydrationMl, byDate } from "@/lib/summary";
import type { AuthUser } from "@/lib/auth";
import type { CheckinData, DrinkData, Entry, FoodData, ReportData, WorkoutData } from "@/lib/types";

function plainSummary(u: AuthUser, ws: string): string {
  const we = addDays(ws, 6);
  const fr = u.profile!.language === "fr";
  const foods = byDate(listEntries(u.id, { kind: "food", from: ws, to: we }) as Entry<FoodData>[]);
  const drinks = byDate(listEntries(u.id, { kind: "drink", from: ws, to: we }) as Entry<DrinkData>[]);
  const checks = listEntries(u.id, { kind: "checkin", from: ws, to: we }) as Entry<CheckinData>[];
  const wos = (listEntries(u.id, { kind: "workout", from: ws, to: we }) as Entry<WorkoutData>[]).filter((w) => w.data.status === "done");
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const prot = avg(days.filter((d) => foods[d]).map((d) => foodTotals(foods[d]).protein));
  const water = avg(days.filter((d) => drinks[d]).map((d) => hydrationMl(drinks[d])));
  const sleep = avg(checks.map((c) => c.data.sleepHours));
  const energy = avg(checks.map((c) => c.data.energy));
  const f = (n: number | null, d = 0) => (n == null ? "-" : n.toFixed(d));
  return fr
    ? `Semaine du ${ws}\n• Séances terminées : ${wos.length}\n• Protéines moyennes (jours notés) : ${f(prot)} g\n• Hydratation moyenne : ${f(water)} ml\n• Sommeil moyen : ${f(sleep, 1)} h\n• Énergie moyenne : ${f(energy, 1)}/5\nContinuez en douceur : la régularité compte plus que la perfection.`
    : `Week of ${ws}\n• Sessions completed: ${wos.length}\n• Average protein (logged days): ${f(prot)} g\n• Average hydration: ${f(water)} ml\n• Average sleep: ${f(sleep, 1)} h\n• Average energy: ${f(energy, 1)}/5\nKeep going gently: consistency matters more than perfection.`;
}

async function generate(u: AuthUser, ws: string): Promise<Entry<ReportData>> {
  let text = "", by: "ai" | "summary" = "summary";
  if (aiConfigured()) {
    try {
      const we = addDays(ws, 6);
      const week = listEntries(u.id, { from: ws, to: we }).filter((e) => e.kind !== "report");
      text = await coachOneShot(u.id, u.profile!,
        `Write the weekly progress report for the week ${ws} to ${we}. Sections (short, warm, specific): "Achievements" (3-5 bullets: consistency, strength progress, protein, hydration, sleep, energy, how they felt; do NOT judge success by weight alone), "Observations" (2-4 bullets including patterns with sleep, energy, cycle estimate, cravings), "Next week" (3-4 concrete, kind recommendations adapted to upcoming events). Max 250 words. End with one encouraging line from Chic Chic the shih tzu.`,
        `All entries for that week (JSON):\n${JSON.stringify(week.map((e) => ({ kind: e.kind, date: e.date, data: e.data }))).slice(0, 60000)}`);
      if (text) by = "ai";
    } catch (e) { console.error(e); }
  }
  if (!text) text = plainSummary(u, ws);
  return createEntry(u.id, "report", addDays(ws, 6), { weekStart: ws, text, generatedBy: by }) as Entry<ReportData>;
}

export async function GET(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  if (!u.profile) return NextResponse.json({ reports: [] });
  const reports = listEntries(u.id, { kind: "report" }) as Entry<ReportData>[];
  // Automatic weekly report: once a week ends, create it on the next visit.
  const today = todayIn(u.profile.timezone);
  const lastWeek = addDays(weekStart(today), -7);
  const auto = new URL(req.url).searchParams.get("auto") === "1";
  if (auto && lastWeek >= weekStart(u.profile.startDate) && !reports.some((r) => r.data.weekStart === lastWeek)) {
    reports.push(await generate(u, lastWeek));
  }
  return NextResponse.json({ reports: reports.reverse() });
}

export async function POST(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  if (!u.profile) return NextResponse.json({ error: "no profile" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const today = todayIn(u.profile.timezone);
  const ws = typeof b?.weekStart === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.weekStart) ? weekStart(b.weekStart) : weekStart(today);
  const report = await generate(u, ws);
  return NextResponse.json({ report });
}
