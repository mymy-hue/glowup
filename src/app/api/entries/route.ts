import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createEntry, daySchema, isKind, listEntries, upsertDaily } from "@/lib/records";
import { ZodError } from "zod";

export async function GET(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const sp = new URL(req.url).searchParams;
  const kinds = (sp.get("kind") || "").split(",").filter(Boolean);
  const from = sp.get("from") || undefined, to = sp.get("to") || undefined;
  if ((from && !daySchema.safeParse(from).success) || (to && !daySchema.safeParse(to).success)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (kinds.some((k) => !isKind(k))) return NextResponse.json({ error: "invalid kind" }, { status: 400 });
  const entries = kinds.length
    ? kinds.flatMap((k) => listEntries(u.id, { kind: k as never, from, to }))
    : listEntries(u.id, { from, to });
  return NextResponse.json({ entries });
}

export async function POST(req: Request) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const b = await req.json().catch(() => null);
  if (!b || !isKind(b.kind)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const entry = b.daily ? upsertDaily(u.id, b.kind, b.date, b.data, b.daily === "replace") : createEntry(u.id, b.kind, b.date, b.data);
    return NextResponse.json({ entry });
  } catch (e) {
    if (e instanceof ZodError) return NextResponse.json({ error: "invalid", issues: e.issues.slice(0, 5) }, { status: 400 });
    throw e;
  }
}
