import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { aiConfigured, chatHistory, coachReply } from "@/lib/coach";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  return NextResponse.json({ messages: chatHistory(u.id, 100), ai: aiConfigured() });
}

const body = z.object({ text: z.string().max(8000), photoIds: z.array(z.string().max(100)).max(4).default([]) });

export async function POST(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  if (!u.profile) return NextResponse.json({ error: "no profile" }, { status: 400 });
  if (!aiConfigured()) return NextResponse.json({ error: "ai_not_configured" }, { status: 503 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || (!parsed.data.text.trim() && !parsed.data.photoIds.length)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const gen = coachReply(u.id, u.profile, parsed.data.text.trim(), parsed.data.photoIds);
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async pull(controller) {
      const { value, done } = await gen.next();
      if (done) return controller.close();
      controller.enqueue(enc.encode(JSON.stringify(value) + "\n"));
    },
    async cancel() { await gen.return(undefined); },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function DELETE(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  db().prepare("DELETE FROM chat_messages WHERE user_id = ?").run(u.id);
  return NextResponse.json({ ok: true });
}
