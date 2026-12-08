import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireUser } from "@/lib/auth";
import { db, photoDir } from "@/lib/db";
import { decryptBuf } from "@/lib/crypto";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const { id } = await ctx.params;
  const row = db().prepare("SELECT mime FROM photos WHERE id = ? AND user_id = ?").get(id, u.id) as { mime: string } | undefined;
  const file = path.join(photoDir(u.id), id.replace(/[^a-zA-Z0-9_-]/g, ""));
  if (!row || !fs.existsSync(file)) return NextResponse.json({ error: "not found" }, { status: 404 });
  return new NextResponse(new Uint8Array(decryptBuf(fs.readFileSync(file))), {
    headers: { "Content-Type": row.mime, "Cache-Control": "private, max-age=3600" },
  });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const { id } = await ctx.params;
  const ok = db().prepare("DELETE FROM photos WHERE id = ? AND user_id = ?").run(id, u.id).changes > 0;
  const file = path.join(photoDir(u.id), id.replace(/[^a-zA-Z0-9_-]/g, ""));
  if (ok && fs.existsSync(file)) fs.unlinkSync(file);
  return NextResponse.json({ ok });
}
