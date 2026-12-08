import "server-only";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "./db";
import { newId, seal, sha256, unseal } from "./crypto";
import type { Profile } from "./types";

const COOKIE = "wd_session";
const SESSION_DAYS = 30;

export type AuthUser = { id: string; email: string; profile: Profile | null };

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = Date.now();
  db()
    .prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?,?,?,?)")
    .run(sha256(token), userId, now + SESSION_DAYS * 864e5, now);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroySession() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (t) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(t));
  c.delete(COOKIE);
}

export async function currentUser(): Promise<AuthUser | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const row = db()
    .prepare(
      `SELECT u.id, u.email, u.profile, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
    )
    .get(sha256(t)) as { id: string; email: string; profile: string | null; expires_at: number } | undefined;
  if (!row || row.expires_at < Date.now()) return null;
  return { id: row.id, email: row.email, profile: row.profile ? unseal<Profile>(row.profile) : null };
}

export function saveProfile(userId: string, profile: Profile) {
  db().prepare("UPDATE users SET profile = ? WHERE id = ?").run(seal(profile), userId);
}

export function createUser(email: string, passwordHash: string) {
  const id = newId("u_");
  db()
    .prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?,?,?,?)")
    .run(id, email, passwordHash, new Date().toISOString());
  return id;
}

/** Simple fixed-window rate limit (per key), stored in SQLite. */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const row = db().prepare("SELECT count, first_at FROM login_attempts WHERE key = ?").get(key) as
    | { count: number; first_at: number }
    | undefined;
  if (!row || now - row.first_at > windowMs) {
    db().prepare("INSERT OR REPLACE INTO login_attempts (key, count, first_at) VALUES (?,?,?)").run(key, 1, now);
    return true;
  }
  if (row.count >= max) return false;
  db().prepare("UPDATE login_attempts SET count = count + 1 WHERE key = ?").run(key);
  return true;
}

export function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

/** Rejects cross-site state-changing requests (defence in depth on top of SameSite cookies). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function requireUser(req: Request): Promise<AuthUser | NextResponse> {
  if (req.method !== "GET" && !sameOrigin(req)) {
    return NextResponse.json({ error: "bad origin" }, { status: 403 });
  }
  const u = await currentUser();
  return u ?? unauthorized();
}
