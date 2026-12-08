import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { aiConfigured, coachOneShot } from "@/lib/coach";
import { getEntry, updateEntry } from "@/lib/records";
import type { JournalData } from "@/lib/types";

const body = z.object({ kind: z.enum(["journal", "daily"]), entryId: z.string().max(100).optional() });

export async function POST(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  if (!u.profile) return NextResponse.json({ error: "no profile" }, { status: 400 });
  if (!aiConfigured()) return NextResponse.json({ error: "ai_not_configured" }, { status: 503 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    if (p.data.kind === "journal" && p.data.entryId) {
      const e = getEntry(u.id, p.data.entryId);
      if (!e || e.kind !== "journal") return NextResponse.json({ error: "not found" }, { status: 404 });
      const text = await coachOneShot(u.id, u.profile,
        "Review this diary entry with warmth. Reflect back what you notice in one or two sentences, then suggest 2-3 small, practical next steps for the rest of today or tomorrow (food, movement, rest, stress). Keep it under 150 words. If anything suggests distress, disordered eating or a medical concern, gently suggest professional support.",
        `Diary entry for ${e.date}:\n${JSON.stringify(e.data)}`);
      const updated = updateEntry(u.id, e.id, undefined, { ...(e.data as JournalData), aiReview: text });
      return NextResponse.json({ text, entry: updated });
    }
    const text = await coachOneShot(u.id, u.profile,
      "Give today's short personalised feedback and plan: 1) one thing going well, 2) what to focus on for the rest of today (food/protein, hydration, movement adapted to readiness and cycle estimate, rest), 3) one tiny tip for tomorrow. Under 140 words, warm and specific to the data. Use a few short bullet points.");
    return NextResponse.json({ text });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "ai_error" }, { status: 502 });
  }
}
