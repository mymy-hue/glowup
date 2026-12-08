"use client";
import type { Entry, EntryKind } from "./types";

export async function api<T = unknown>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(url, {
    method: opts.method || "GET",
    headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && typeof window !== "undefined" && !url.startsWith("/api/auth")) window.location.assign("/?expired=1");
  if (!r.ok) throw Object.assign(new Error(data.error || "error"), { status: r.status, data });
  return data as T;
}

export async function getEntries<T = Record<string, unknown>>(kinds: EntryKind[], from?: string, to?: string): Promise<Entry<T>[]> {
  const q = new URLSearchParams({ kind: kinds.join(",") });
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  const r = await api<{ entries: Entry<T>[] }>(`/api/entries?${q}`);
  return r.entries;
}

export async function addEntry<T>(kind: EntryKind, date: string, data: T, daily = false): Promise<Entry<T>> {
  const r = await api<{ entry: Entry<T> }>("/api/entries", { method: "POST", body: { kind, date, data, daily } });
  return r.entry;
}

export async function saveEntry<T>(id: string, data: T, date?: string): Promise<Entry<T>> {
  const r = await api<{ entry: Entry<T> }>(`/api/entries/${id}`, { method: "PUT", body: { data, date } });
  return r.entry;
}

export async function removeEntry(id: string) {
  await api(`/api/entries/${id}`, { method: "DELETE" });
}

/** Resize client-side (also converts HEIC etc. to JPEG where the browser can decode it) and upload. */
export async function uploadPhoto(file: File, purpose = "meal"): Promise<string> {
  let blob: Blob = file;
  try {
    const bmp = await createImageBitmap(file);
    const max = 1600;
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.86));
  } catch {
    /* fall back to original file */
  }
  const fd = new FormData();
  fd.append("file", blob, "photo.jpg");
  fd.append("purpose", purpose);
  const r = await fetch("/api/photos", { method: "POST", body: fd });
  if (!r.ok) throw new Error("upload");
  return (await r.json()).id;
}

/** Strip empty strings / NaN so optional fields validate cleanly. */
export function clean<T extends Record<string, unknown>>(o: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === "" || v === undefined || v === null || (typeof v === "number" && Number.isNaN(v))) continue;
    out[k] = v;
  }
  return out as T;
}

export const numOrU = (s: string): number | undefined => (s.trim() === "" ? undefined : Number(s.replace(",", ".")));
