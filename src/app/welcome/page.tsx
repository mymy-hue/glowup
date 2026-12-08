"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers";
import { Mascot } from "@/components/mascot";
import { defaultProfile, ProfileSection, SECTIONS, SECTION_TITLE } from "@/components/profile-form";
import { api, clean } from "@/lib/api";
import type { Profile } from "@/lib/types";

export default function Welcome() {
  const { ready, email, profile, lang, t, setProfile } = useApp();
  const router = useRouter();
  const [p, setP] = useState<Profile | null>(null);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!email) router.replace("/");
    else if (profile) router.replace("/today");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else setP((cur) => cur ?? defaultProfile(lang));
  }, [ready, email, profile, router, lang]);

  async function finish() {
    setBusy(true); setErr("");
    try {
      const r = await api<{ profile: Profile }>("/api/profile", { method: "PUT", body: clean(p! as unknown as Record<string, unknown>) });
      setProfile(r.profile);
      router.replace("/today");
    } catch { setErr(t("err_invalid")); setBusy(false); }
  }

  if (!p) return null;
  const last = step === SECTIONS.length - 1;
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <div className="flex items-center gap-4 animate-rise">
        <Mascot size={64} mood="wink" />
        <div>
          <h1 className="text-4xl">{t("ob_title")}</h1>
          <p className="text-sm muted">{t("ob_sub")}</p>
        </div>
      </div>
      <div className="mt-8 flex gap-1.5">
        {SECTIONS.map((s, i) => <div key={s} className={`h-1 flex-1 rounded-full transition ${i <= step ? "bg-burgundy" : "bg-beige"}`} />)}
      </div>
      <form className="card mt-6" onSubmit={(e) => { e.preventDefault(); if (last) finish(); else setStep(step + 1); }} key={step}>
        <div className="eyebrow mb-1">{step + 1} / {SECTIONS.length}</div>
        <h2 className="text-3xl mb-5">{t(SECTION_TITLE[SECTIONS[step]])}</h2>
        <ProfileSection section={SECTIONS[step]} p={p} set={(x) => setP(x)} />
        {err && <p className="mt-4 text-sm text-burgundy">{err}</p>}
        <div className="mt-8 flex justify-between">
          <button type="button" className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>{t("back")}</button>
          <button className="btn-primary" disabled={busy || (step === 0 && !p.name.trim())}>{last ? t("finish") : t("next")}</button>
        </div>
      </form>
    </main>
  );
}
