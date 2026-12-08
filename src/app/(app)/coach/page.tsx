"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers";
import { Mascot } from "@/components/mascot";
import { AiBadge, Disclaimer, Photo, PhotoButton, RichText } from "@/components/ui";
import { api } from "@/lib/api";
import type { TKey } from "@/lib/i18n";

type Msg = { id: string; role: "user" | "assistant"; text: string; photoIds?: string[]; logged?: string[]; pending?: boolean };
const SUGGESTIONS: TKey[] = ["sug_hungry", "sug_office", "sug_restaurant", "sug_delivery", "sug_shopping", "sug_day", "sug_week"];

export default function CoachPage() {
  const { t, ai } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    api<{ messages: Msg[] }>("/api/coach").then((r) => { setMsgs(r.messages); setLoaded(true); }).catch(() => setLoaded(true));
    const q = new URLSearchParams(window.location.search).get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q) setText(q);
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);

  const send = useCallback(async (raw?: string) => {
    const body = (raw ?? text).trim();
    if ((!body && !photos.length) || busy) return;
    setBusy(true);
    const userMsg: Msg = { id: `u${Date.now()}`, role: "user", text: body, photoIds: photos };
    const botId = `a${Date.now()}`;
    setMsgs((m) => [...m, userMsg, { id: botId, role: "assistant", text: "", logged: [], pending: true }]);
    setText(""); setPhotos([]);
    const patch = (fn: (m: Msg) => Msg) => setMsgs((all) => all.map((m) => (m.id === botId ? fn(m) : m)));
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: body, photoIds: userMsg.photoIds }) });
      if (!res.ok || !res.body) {
        const e = await res.json().catch(() => ({}));
        patch((m) => ({ ...m, pending: false, text: e.error === "ai_not_configured" ? t("ai_missing") : t("coach_err") }));
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.t === "text") patch((m) => ({ ...m, text: m.text + ev.v }));
          else if (ev.t === "logged") patch((m) => ({ ...m, logged: [...(m.logged ?? []), ev.v] }));
          else if (ev.t === "error") patch((m) => ({ ...m, text: m.text + "\n\n" + t(ev.v === "auth" ? "coach_err_auth" : ev.v === "rate" ? "coach_err_rate" : "coach_err") }));
        }
      }
    } catch {
      patch((m) => ({ ...m, text: m.text || t("coach_err") }));
    } finally {
      patch((m) => ({ ...m, pending: false }));
      setBusy(false);
      taRef.current?.focus();
    }
  }, [text, photos, busy, t]);

  return (
    <div className="flex h-[calc(100dvh-9.5rem)] md:h-[calc(100dvh-5rem)] flex-col">
      <div className="flex items-center justify-between gap-3 pb-4 animate-rise">
        <div className="flex items-center gap-3">
          <Mascot size={56} />
          <div>
            <h1 className="text-3xl md:text-4xl leading-tight">{t("coach_title")}</h1>
            <Disclaimer />
          </div>
        </div>
        {msgs.length > 0 && (
          <button className="btn-ghost btn-sm" onClick={async () => { if (confirm(t("confirm_clear"))) { await api("/api/coach", { method: "DELETE" }); setMsgs([]); } }}>{t("clear_chat")}</button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto rounded-[2rem] border border-beige/70 bg-white/50 p-4 md:p-6 space-y-5">
        {!ai && <div className="card-soft text-sm">{t("ai_missing")}</div>}
        {loaded && msgs.length === 0 && (
          <div className="flex gap-3 animate-rise">
            <Mascot size={40} mood="wink" className="shrink-0" />
            <div className="rounded-3xl rounded-tl-md bg-rose-mist px-5 py-4 max-w-xl"><p className="text-[15px] leading-relaxed">{t("coach_intro")}</p></div>
          </div>
        )}
        {msgs.map((m) => m.role === "user" ? (
          <div key={m.id} className="flex justify-end animate-rise">
            <div className="max-w-[85%] md:max-w-xl rounded-3xl rounded-tr-md bg-burgundy px-5 py-3 text-ivory">
              {m.photoIds?.length ? <div className="mb-2 flex gap-2">{m.photoIds.map((p) => <Photo key={p} id={p} className="h-24 w-24 rounded-2xl" />)}</div> : null}
              {m.text && <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m.text}</p>}
            </div>
          </div>
        ) : (
          <div key={m.id} className="flex gap-3 animate-rise">
            <Mascot size={36} mood={m.pending && !m.text ? "think" : "happy"} className="shrink-0" />
            <div className="max-w-[88%] md:max-w-2xl rounded-3xl rounded-tl-md bg-rose-mist px-5 py-4">
              {m.pending && !m.text ? <p className="text-sm italic text-taupe-dark animate-pulse">{t("thinking")}</p> : <RichText text={m.text} />}
              {m.logged?.length ? (
                <div className="mt-3 flex flex-wrap gap-1.5">{m.logged.map((l, i) => <span key={i} className="rounded-full bg-white/80 px-3 py-1 text-xs text-burgundy animate-pop">✓ {t("coach_logged", { s: l })}</span>)}</div>
              ) : null}
              {!m.pending && m.text && <div className="mt-2"><AiBadge /></div>}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {SUGGESTIONS.map((s) => (
          <button key={s} className="chip shrink-0 !text-xs" disabled={busy} onClick={() => send(t(s))}>{t(s)}</button>
        ))}
      </div>
      <form className="mt-2 flex items-end gap-2 rounded-[1.75rem] border border-beige bg-white/90 p-2 shadow-sm" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <PhotoButton className="btn-ghost !px-3 !py-2.5 text-lg" label={<span title={t("attach_photo")}>📷</span>} onUploaded={(id) => setPhotos((p) => [...p, id].slice(0, 4))} />
        <div className="flex-1">
          {photos.length > 0 && (
            <div className="flex gap-2 px-1 pt-1">{photos.map((p) => (
              <div key={p} className="relative"><Photo id={p} className="h-14 w-14 rounded-xl" />
                <button type="button" className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-ink text-[10px] text-ivory" onClick={() => setPhotos(photos.filter((x) => x !== p))}>✕</button></div>
            ))}</div>
          )}
          <textarea ref={taRef} rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("coach_ph")}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            className="w-full resize-none bg-transparent px-2 py-2.5 text-[15px] outline-none placeholder:text-taupe max-h-40" />
        </div>
        <button className="btn-primary !px-4" disabled={busy || (!text.trim() && !photos.length)} aria-label={t("send")}>↑</button>
      </form>
    </div>
  );
}
