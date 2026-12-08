import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { aiConfigured, COACH_NAME } from "@/lib/coach";

export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ user: null });
  return NextResponse.json({ user: { email: u.email, profile: u.profile }, ai: aiConfigured(), coachName: COACH_NAME });
}
