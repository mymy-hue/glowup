import "server-only";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { DATA_DIR } from "./db";

// AES-256-GCM encryption for all health data at rest.
// In production set DATA_ENCRYPTION_KEY (32 bytes, base64). For local use a key
// is generated once in data/secret.key.
let cached: Buffer | null = null;
function key(): Buffer {
  if (cached) return cached;
  const env = process.env.DATA_ENCRYPTION_KEY;
  if (env) {
    const k = Buffer.from(env, "base64");
    if (k.length !== 32) throw new Error("DATA_ENCRYPTION_KEY must be 32 bytes, base64-encoded");
    cached = k;
    return k;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATA_ENCRYPTION_KEY is required in production");
  }
  const file = path.join(DATA_DIR, "secret.key");
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, crypto.randomBytes(32).toString("base64"), { mode: 0o600 });
  }
  cached = Buffer.from(fs.readFileSync(file, "utf8").trim(), "base64");
  return cached;
}

export function encryptBuf(plain: Buffer): Buffer {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]);
}

export function decryptBuf(blob: Buffer): Buffer {
  const iv = blob.subarray(0, 12);
  const tag = blob.subarray(12, 28);
  const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(blob.subarray(28)), d.final()]);
}

export function seal(obj: unknown): string {
  return encryptBuf(Buffer.from(JSON.stringify(obj), "utf8")).toString("base64");
}

export function unseal<T = unknown>(s: string): T {
  return JSON.parse(decryptBuf(Buffer.from(s, "base64")).toString("utf8")) as T;
}

export function newId(prefix = ""): string {
  return prefix + crypto.randomBytes(12).toString("base64url");
}

export function sha256(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}
