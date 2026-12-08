import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, rateLimit, sameOrigin, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";

const body = z.object({ email: z.string().max(200), password: z.string().max(200) });
import bcrypt from "bcryptjs";
// Fallback hash so unknown emails take as long as wrong passwords.
let dummy: string | null = null;
const DUMMY = () => (dummy ??= bcrypt.hashSync("not-a-real-password", 12));

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad origin" }, { status: 403 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const email = parsed.data.email.toLowerCase().trim();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`login:${email}`, 8, 15 * 60_000) || !rateLimit(`loginip:${ip}`, 30, 15 * 60_000)) {
    return NextResponse.json({ error: "too_many" }, { status: 429 });
  }
  const row = db().prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email) as { id: string; password_hash: string } | undefined;
  const ok = await verifyPassword(parsed.data.password, row?.password_hash ?? DUMMY());
  if (!row || !ok) return NextResponse.json({ error: "wrong" }, { status: 401 });
  await createSession(row.id);
  return NextResponse.json({ ok: true });
}
