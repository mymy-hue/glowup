import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireUser } from "@/lib/auth";
import { db, photoDir } from "@/lib/db";
import { encryptBuf, newId } from "@/lib/crypto";

const MAX = 8 * 1024 * 1024;

function sniff(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (b.subarray(0, 3).toString() === "GIF") return "image/gif";
  return null;
}

export async function POST(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const purpose = String(form?.get("purpose") || "meal").slice(0, 20);
  if (!(file instanceof Blob) || file.size > MAX) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return NextResponse.json({ error: "unsupported" }, { status: 400 });
  const id = newId("p_");
  fs.writeFileSync(path.join(photoDir(u.id), id), encryptBuf(buf));
  db().prepare("INSERT INTO photos (id, user_id, mime, purpose, created_at) VALUES (?,?,?,?,?)").run(id, u.id, mime, purpose, Date.now());
  return NextResponse.json({ id });
}
