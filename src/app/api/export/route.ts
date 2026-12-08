import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireUser } from "@/lib/auth";
import { listEntries } from "@/lib/records";
import { chatHistory } from "@/lib/coach";
import { db, photoDir } from "@/lib/db";
import { decryptBuf } from "@/lib/crypto";

export async function GET(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const withPhotos = new URL(req.url).searchParams.get("photos") === "1";
  const photos = (db().prepare("SELECT id, mime, purpose, created_at FROM photos WHERE user_id = ?").all(u.id) as { id: string; mime: string; purpose: string; created_at: number }[])
    .map((p) => {
      const f = path.join(photoDir(u.id), p.id);
      return { ...p, data: withPhotos && fs.existsSync(f) ? decryptBuf(fs.readFileSync(f)).toString("base64") : undefined };
    });
  const body = {
    exportedAt: new Date().toISOString(),
    account: { email: u.email },
    profile: u.profile,
    entries: listEntries(u.id, {}),
    coachConversation: chatHistory(u.id, 100000),
    photos,
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="wellness-diary-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
