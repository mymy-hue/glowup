import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, saveProfile } from "@/lib/auth";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const profileSchema = z.object({
  name: z.string().min(1).max(100),
  language: z.enum(["en", "fr"]),
  birthDate: day.optional().or(z.literal("")),
  sex: z.enum(["female", "male", "other"]).optional(),
  heightCm: z.number().min(80).max(250).optional(),
  startWeightKg: z.number().min(25).max(400).optional(),
  startDate: day,
  goals: z.array(z.string().max(50)).max(20),
  goalNotes: z.string().max(2000).optional(),
  beautyGoals: z.string().max(2000).optional(),
  dietary: z.array(z.string().max(50)).max(20),
  dietaryNotes: z.string().max(2000).optional(),
  keyDates: z.array(z.object({ id: z.string().max(50), label: z.string().max(100), date: day, kind: z.enum(["birthday", "wedding", "other"]), recurring: z.boolean().optional() })).max(30),
  waterGoalMl: z.number().min(500).max(6000),
  proteinGoalG: z.number().min(20).max(400).optional(),
  stepsGoal: z.number().min(0).max(50000),
  sleepGoalH: z.number().min(4).max(12),
  trackCalories: z.boolean(),
  tracksCycle: z.boolean(),
  cycleLength: z.number().int().min(18).max(60),
  periodLength: z.number().int().min(1).max(12),
  timezone: z.string().max(100),
  remindersOn: z.boolean(),
  trainingDays: z.number().int().min(0).max(7),
  experience: z.enum(["beginner", "intermediate", "advanced"]),
  equipment: z.array(z.string().max(50)).max(20),
});

export async function GET(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  return NextResponse.json({ profile: u.profile });
}

export async function PUT(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const parsed = profileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid", issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  const p = { ...parsed.data, birthDate: parsed.data.birthDate || undefined };
  saveProfile(u.id, p);
  return NextResponse.json({ profile: p });
}
