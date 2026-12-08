import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireUser } from "@/lib/auth";
import { deleteEntry, updateEntry } from "@/lib/records";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const entry = updateEntry(u.id, id, b.date, b.data);
    if (!entry) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ entry });
  } catch (e) {
    if (e instanceof ZodError) return NextResponse.json({ error: "invalid", issues: e.issues.slice(0, 5) }, { status: 400 });
    throw e;
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await requireUser(req);
  if (u instanceof NextResponse) return u;
  const { id } = await ctx.params;
  return NextResponse.json({ ok: deleteEntry(u.id, id) });
}
