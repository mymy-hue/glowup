import "server-only";
import { z } from "zod";
import { db } from "./db";
import { newId, seal, unseal } from "./crypto";
import type { Entry, EntryKind } from "./types";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const str = (max = 2000) => z.string().max(max);
const num = (min = 0, max = 100000) => z.number().min(min).max(max);
const scale = z.number().int().min(0).max(5);
const time = z.string().regex(/^\d{2}:\d{2}$/).or(z.literal(""));

export const SCHEMAS: Record<EntryKind, z.ZodTypeAny> = {
  food: z.object({
    meal: z.enum(["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner", "evening_snack", "drinks"]),
    time: time.optional(), name: str(300).min(1), portion: str(200).optional(),
    kcal: num(0, 10000).optional(), protein: num(0, 1000).optional(), carbs: num(0, 1000).optional(),
    fat: num(0, 1000).optional(), fibre: num(0, 500).optional(), notes: str().optional(),
    photoId: str(100).optional(), source: z.enum(["manual", "coach"]).optional(),
    confidence: z.enum(["low", "medium", "high"]).optional(),
  }).strict(),
  drink: z.object({ type: z.enum(["water", "tea", "matcha", "coffee", "milk", "electrolyte", "other"]), ml: num(1, 5000), time: time.optional() }).strict(),
  checkin: z.object({
    weightKg: num(20, 400).optional(), sleepHours: num(0, 24).optional(), sleepQuality: scale.optional(),
    energy: scale.optional(), mood: scale.optional(), soreness: scale.optional(), stress: scale.optional(),
    steps: num(0, 200000).optional(),
  }).strict(),
  workout: z.object({
    title: str(200), templateId: str(100).optional(), category: str(50),
    exercises: z.array(z.object({
      exerciseId: str(100), note: str(500).optional(),
      sets: z.array(z.object({ reps: num(0, 1000), weight: num(0, 1000).optional(), done: z.boolean() }).strict()).max(20),
    }).strict()).max(30),
    durationMin: num(0, 600).optional(), status: z.enum(["planned", "done", "skipped"]),
    intensity: z.enum(["gentle", "normal", "strong"]).optional(), notes: str().optional(),
  }).strict(),
  cycle: z.object({
    period: z.boolean().optional(), flow: z.enum(["none", "spotting", "light", "medium", "heavy"]).optional(),
    cramps: scale.optional(), breastTenderness: scale.optional(), bloating: scale.optional(), appetite: scale.optional(),
    cravings: str(500).optional(), mood: str(500).optional(), skin: str(500).optional(), fatigue: scale.optional(), notes: str().optional(),
  }).strict(),
  beauty: z.object({
    category: str(50), title: str(200).min(1), time: time.optional(), location: str(200).optional(),
    notes: str().optional(), feelingAfter: str().optional(), rating: scale.optional(), done: z.boolean().optional(),
  }).strict(),
  occasion: z.object({ title: str(200).min(1), type: str(50), notes: str().optional(), endDate: day.optional().or(z.literal("")) }).strict(),
  journal: z.object({
    feelings: str(5000).optional(), motivation: scale.optional(), hunger: scale.optional(), stress: scale.optional(),
    cravings: str(1000).optional(), symptoms: str(1000).optional(), achievements: str(2000).optional(), text: str(10000).optional(),
    aiReview: str(10000).optional(),
  }).strict(),
  measurement: z.object({
    waist: num(0, 300).optional(), hips: num(0, 300).optional(), chest: num(0, 300).optional(),
    thigh: num(0, 300).optional(), arm: num(0, 300).optional(), photoIds: z.array(str(100)).max(10).optional(), notes: str().optional(),
  }).strict(),
  habit: z.object({ name: str(80).min(1), emoji: str(16).min(1), archived: z.boolean().optional(), order: num(0, 1000).optional() }).strict(),
  habit_log: z.object({ habitId: str(100) }).strict(),
  report: z.object({ weekStart: day, text: str(20000), generatedBy: z.enum(["ai", "summary"]) }).strict(),
};

export const KINDS = Object.keys(SCHEMAS) as EntryKind[];
export const isKind = (k: string): k is EntryKind => (KINDS as string[]).includes(k);
export const daySchema = day;

type Row = { id: string; kind: EntryKind; date: string; data: string; created_at: number; updated_at: number };
const toEntry = (r: Row): Entry => ({ id: r.id, kind: r.kind, date: r.date, data: unseal(r.data), createdAt: r.created_at, updatedAt: r.updated_at });

export function listEntries(userId: string, opts: { kind?: EntryKind; from?: string; to?: string; limit?: number }): Entry[] {
  const where = ["user_id = ?"];
  const args: (string | number)[] = [userId];
  if (opts.kind) { where.push("kind = ?"); args.push(opts.kind); }
  if (opts.from) { where.push("date >= ?"); args.push(opts.from); }
  if (opts.to) { where.push("date <= ?"); args.push(opts.to); }
  const lim = opts.limit ? ` LIMIT ${Math.min(5000, Math.max(1, Math.floor(opts.limit)))}` : "";
  const rows = db().prepare(`SELECT * FROM entries WHERE ${where.join(" AND ")} ORDER BY date ASC, created_at ASC${lim}`).all(...args) as Row[];
  return rows.map(toEntry);
}

export function getEntry(userId: string, id: string): Entry | null {
  const r = db().prepare("SELECT * FROM entries WHERE id = ? AND user_id = ?").get(id, userId) as Row | undefined;
  return r ? toEntry(r) : null;
}

export function createEntry(userId: string, kind: EntryKind, date: string, data: unknown): Entry {
  const parsed = SCHEMAS[kind].parse(data) as Record<string, unknown>;
  const now = Date.now();
  const id = newId("e_");
  db().prepare("INSERT INTO entries (id, user_id, kind, date, data, created_at, updated_at) VALUES (?,?,?,?,?,?,?)")
    .run(id, userId, kind, daySchema.parse(date), seal(parsed), now, now);
  return { id, kind, date, data: parsed, createdAt: now, updatedAt: now };
}

export function updateEntry(userId: string, id: string, date: string | undefined, data: unknown): Entry | null {
  const cur = getEntry(userId, id);
  if (!cur) return null;
  const parsed = SCHEMAS[cur.kind].parse(data) as Record<string, unknown>;
  const d = date ? daySchema.parse(date) : cur.date;
  const now = Date.now();
  db().prepare("UPDATE entries SET data = ?, date = ?, updated_at = ? WHERE id = ? AND user_id = ?").run(seal(parsed), d, now, id, userId);
  return { ...cur, date: d, data: parsed, updatedAt: now };
}

/** For one-per-day kinds (checkin, cycle, journal): merge into the day's entry or create it. */
export function upsertDaily(userId: string, kind: EntryKind, date: string, patch: Record<string, unknown>, replace = false): Entry {
  const existing = listEntries(userId, { kind, from: date, to: date })[0];
  if (existing) return updateEntry(userId, existing.id, date, replace ? patch : { ...existing.data, ...patch })!;
  return createEntry(userId, kind, date, patch);
}

export function deleteEntry(userId: string, id: string): boolean {
  return db().prepare("DELETE FROM entries WHERE id = ? AND user_id = ?").run(id, userId).changes > 0;
}
