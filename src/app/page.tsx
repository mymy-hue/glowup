"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers";
import { Mascot } from "@/components/mascot";
import { api } from "@/lib/api";

export default function Landing() {
  const { ready, email, profile, t, lang, setLang, refresh } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [form, setForm] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && email) router.replace(profile ? "/today" : "/welcome");
  }, [ready, email, profile, router]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("expired")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setErr(t("err_session")); setMode("login");
    }
  }, [t]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      await api(`/api/auth/${mode}`, { method: "POST", body: form });
      await refresh();
    } catch (x) {
      const code = (x as Error).message;
      setErr(t(code === "wrong" ? "err_wrong" : code === "exists" ? "err_exists" : code === "too_many" ? "err_too_many" : code === "invalid" ? "err_invalid" : "err_generic"));
    } finally { setBusy(false); }
  }

  return (
    <main className="min-h-dvh grid md:grid-cols-2">
      <section className="relative hidden md:flex flex-col justify-between overflow-hidden bg-cream p-12">
        <div className="eyebrow">Wellness · Nourishment · Strength</div>
        <div className="animate-rise">
          <Mascot size={120} />
          <h1 className="mt-8 text-6xl leading-[1.05] text-burgundy">The Wellness<br /><em>Diary</em></h1>
          <p className="mt-5 max-w-sm text-lg text-taupe-dark serif italic">{t("tagline")}</p>
        </div>
        <svg className="absolute -right-24 -bottom-24 opacity-60" width="420" height="420" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="90" fill="none" stroke="#e8707f" strokeWidth="0.6" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#e8707f" strokeWidth="0.6" />
          <path d="M100 30 C130 70 130 130 100 170 C70 130 70 70 100 30Z" fill="none" stroke="#b07a52" strokeWidth="0.6" />
        </svg>
        <p className="text-xs text-taupe max-w-sm">{t("privacy_note")}</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="md:hidden mb-8 text-center">
            <Mascot size={84} className="mx-auto" />
            <h1 className="mt-4 text-4xl text-burgundy">The Wellness Diary</h1>
            <p className="mt-2 text-sm muted serif italic text-lg">{t("tagline")}</p>
          </div>
          <div className="mb-6 flex justify-end gap-1">
            {(["en", "fr"] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)} className={`chip !px-3 !py-1 text-xs ${lang === l ? "chip-on" : ""}`}>{l.toUpperCase()}</button>
            ))}
          </div>
          <h2 className="text-3xl mb-6">{mode === "signup" ? t("signup") : t("login")}</h2>
          <form onSubmit={submit} className="space-y-4">
            <label className="block"><span className="label">{t("email")}</span>
              <input className="input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="block"><span className="label">{t("password")}</span>
              <input className="input" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={mode === "signup" ? 10 : 1}
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              {mode === "signup" && <span className="mt-1 block text-xs text-taupe">{t("password_hint")}</span>}</label>
            {err && <p className="text-sm text-burgundy">{err}</p>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? "…" : mode === "signup" ? t("signup") : t("login")}</button>
          </form>
          <p className="mt-6 text-center text-sm muted">
            {mode === "signup" ? t("have_account") : t("no_account")}{" "}
            <button className="text-burgundy underline underline-offset-4" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setErr(""); }}>
              {mode === "signup" ? t("login") : t("signup")}
            </button>
          </p>
          <p className="mt-10 text-center text-[11px] text-taupe md:hidden">{t("privacy_note")}</p>
        </div>
      </section>
    </main>
  );
}
