import { NextResponse } from "next/server";
import fs from "fs";
import { z } from "zod";
import { createSession, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { db, photoDir } from "@/lib/db";

const body = z.object({ password: z.string().max(200), confirm: z.literal("DELETE") });

/** Permanently deletes the account, all entries, chat history and photos. */
export async function DELETE(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const row = db().prepare("SELECT password_hash FROM users WHERE id = ?").get(u.id) as { password_hash: string };
  if (!(await verifyPassword(p.data.password, row.password_hash))) return NextResponse.json({ error: "wrong" }, { status: 401 });
  fs.rmSync(photoDir(u.id), { recursive: true, force: true });
  db().prepare("DELETE FROM users WHERE id = ?").run(u.id); // cascades to sessions, entries, photos, chat
  await destroySession();
  return NextResponse.json({ ok: true });
}

const pw = z.object({ current: z.string().max(200), next: z.string().min(10).max(200) });
export async function PUT(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const p = pw.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const row = db().prepare("SELECT password_hash FROM users WHERE id = ?").get(u.id) as { password_hash: string };
  if (!(await verifyPassword(p.data.current, row.password_hash))) return NextResponse.json({ error: "wrong" }, { status: 401 });
  db().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(await hashPassword(p.data.next), u.id);
  db().prepare("DELETE FROM sessions WHERE user_id = ?").run(u.id); // sign out every other device
  await createSession(u.id);
  return NextResponse.json({ ok: true });
}
