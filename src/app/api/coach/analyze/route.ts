import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { aiConfigured, analyzeFood } from "@/lib/coach";

const body = z.object({ photoIds: z.array(z.string().max(100)).max(4), description: z.string().max(2000).default("") });

export async function POST(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  if (!u.profile) return NextResponse.json({ error: "no profile" }, { status: 400 });
  if (!aiConfigured()) return NextResponse.json({ error: "ai_not_configured" }, { status: 503 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success || (!p.data.photoIds.length && !p.data.description.trim())) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const estimate = await analyzeFood(u.id, u.profile, p.data.photoIds, p.data.description);
    if (!estimate) return NextResponse.json({ error: "no_estimate" }, { status: 422 });
    return NextResponse.json({ estimate });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "ai_error" }, { status: 502 });
  }
}
