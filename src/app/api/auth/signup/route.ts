import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, createUser, hashPassword, rateLimit, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";

const body = z.object({ email: z.string().email().max(200), password: z.string().min(10).max(200) });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad origin" }, { status: 403 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`signup:${ip}`, 10, 3600_000)) return NextResponse.json({ error: "too_many" }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const email = parsed.data.email.toLowerCase().trim();
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(email)) {
    return NextResponse.json({ error: "exists" }, { status: 409 });
  }
  const id = createUser(email, await hashPassword(parsed.data.password));
  await createSession(id);
  return NextResponse.json({ ok: true });
}
