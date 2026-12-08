"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers";
import { Mascot } from "@/components/mascot";
import { defaultProfile, ProfileSection, SECTIONS, SECTION_TITLE } from "@/components/profile-form";
import { api, clean } from "@/lib/api";
import type { Profile } from "@/lib/types";
import type { TKey } from "@/lib/i18n";

/** Which onboarding step and label go with each profile field, so a server error can name the field. */
const FIELD_INFO: Record<string, [(typeof SECTIONS)[number], TKey]> = {
  name: ["about", "name"], language: ["about", "language"], birthDate: ["about", "birth_date"], sex: ["about", "sex"],
  heightCm: ["about", "height"], startWeightKg: ["about", "start_weight"], startDate: ["about", "start_date"],
  goals: ["goals", "goals"], goalNotes: ["goals", "goal_notes"], beautyGoals: ["goals", "beauty_goals"], waterGoalMl: ["goals", "water_goal"],
  proteinGoalG: ["goals", "protein_goal"], stepsGoal: ["goals", "steps_goal"], sleepGoalH: ["goals", "sleep_goal"],
  dietary: ["food", "dietary"], dietaryNotes: ["food", "dietary_notes"], trackCalories: ["food", "track_calories"],
  keyDates: ["dates", "date"], trainingDays: ["training", "training_days"], experience: ["training", "experience"],
  equipment: ["training", "equipment"], tracksCycle: ["training", "tracks_cycle"], cycleLength: ["training", "cycle_length"],
  periodLength: ["training", "period_length"], remindersOn: ["training", "reminders"],
};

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
    } catch (e) {
      setBusy(false);
      const field = (e as { data?: { issues?: { path?: (string | number)[] }[] } }).data?.issues?.[0]?.path?.[0];
      const where = typeof field === "string" ? FIELD_INFO[field] : undefined;
      if (where) { setStep(SECTIONS.indexOf(where[0])); setErr(`${t("err_invalid")} ${t("err_field")} ${t(where[1])}`); }
      else setErr(t("err_invalid"));
    }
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
