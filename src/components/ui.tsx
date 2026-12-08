"use client";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./providers";
import { uploadPhoto } from "@/lib/api";

export function PageHeader({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-rise">
      <div>
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h1 className="text-4xl md:text-5xl text-ink leading-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm muted max-w-xl">{sub}</p>}
      </div>
      {action}
    </header>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-taupe">{hint}</span>}
    </label>
  );
}

/** 1-5 (or 0-3) pill selector. */
export function Scale({ value, onChange, min = 1, max = 5, labels }: { value?: number; onChange: (v: number | undefined) => void; min?: number; max?: number; labels?: string[] }) {
  const opts = Array.from({ length: max - min + 1 }, (_, i) => i + min);
  return (
    <div className="flex flex-wrap gap-1.5">
      {opts.map((n, i) => (
        <button type="button" key={n} onClick={() => onChange(value === n ? undefined : n)}
          className={`min-w-10 h-10 rounded-full border text-sm transition ${value === n ? "bg-burgundy border-burgundy text-ivory animate-pop" : "border-beige bg-white/70 text-taupe-dark hover:border-rose"}`}>
          {labels?.[i] ?? n}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, sub }: { checked: boolean; onChange: (v: boolean) => void; label: string; sub?: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-start gap-3 text-left">
      <span className={`mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${checked ? "bg-burgundy" : "bg-sand"}`}>
        <span className={`h-5 w-5 rounded-full bg-white shadow transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      <span>
        <span className="block text-sm text-ink">{label}</span>
        {sub && <span className="block text-xs text-taupe">{sub}</span>}
      </span>
    </button>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-ink/30 backdrop-blur-[2px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={`w-full ${wide ? "md:max-w-2xl" : "md:max-w-lg"} max-h-[92dvh] overflow-y-auto rounded-t-[2rem] md:rounded-[2rem] bg-ivory p-6 shadow-2xl animate-rise`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-3xl">{title}</h2>
          <button onClick={onClose} className="btn-ghost btn-sm" aria-label="close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Circular progress ring. */
export function Ring({ value, max, size = 88, stroke = 7, children, color = "#c4313c" }: { value: number; max: number; size?: number; stroke?: number; children?: React.ReactNode; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#f3cfc3" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(.2,.7,.2,1)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, max, color = "bg-burgundy" }: { value: number; max: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0));
  return (
    <div className="h-2 w-full rounded-full bg-beige/70 overflow-hidden">
      <div className={`h-full rounded-full ${color} transition-[width] duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Disclaimer({ className = "" }: { className?: string }) {
  const { t } = useApp();
  return <p className={`text-[11px] leading-relaxed text-taupe ${className}`}>⚕︎ {t("not_medical")}</p>;
}

export function AiBadge() {
  const { t } = useApp();
  return <span className="inline-flex items-center gap-1 rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-burgundy">✦ {t("ai_label")}</span>;
}

export function Photo({ id, className = "", alt = "" }: { id: string; className?: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/api/photos/${id}`} alt={alt} className={`object-cover ${className}`} loading="lazy" />;
}

export function PhotoButton({ onUploaded, label, purpose = "meal", className = "btn-soft", capture }: { onUploaded: (id: string) => void; label: React.ReactNode; purpose?: string; className?: string; capture?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input ref={ref} type="file" accept="image/*" {...(capture ? { capture: "environment" } : {})} className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true);
          try { onUploaded(await uploadPhoto(f, purpose)); } catch { alertSoft("Upload failed"); } finally { setBusy(false); }
        }} />
      <button type="button" className={className} disabled={busy} onClick={() => ref.current?.click()}>{busy ? "…" : label}</button>
    </>
  );
}

function alertSoft(msg: string) {
  console.warn(msg);
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-taupe italic">{children}</p>;
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-rose border-t-transparent" />;
}

/** Tiny markdown-ish renderer for coach text: paragraphs, bullets, bold. */
export function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  const inline = (s: string, k: number) => {
    const parts = s.split(/(\*\*[^*]+\*\*)/g);
    return <span key={k}>{parts.map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong> : p))}</span>;
  };
  return (
    <div className="space-y-2 text-[15px] leading-relaxed">
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*([-•*]|\d+[.)])\s+/.test(l))) {
          return <ul key={i} className="space-y-1 pl-1">{lines.map((l, j) => <li key={j} className="flex gap-2"><span className="text-rose">•</span>{inline(l.replace(/^\s*([-•*]|\d+[.)])\s+/, ""), j)}</li>)}</ul>;
        }
        return <p key={i}>{lines.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l.replace(/^#+\s*/, ""), j)}</span>)}</p>;
      })}
    </div>
  );
}
