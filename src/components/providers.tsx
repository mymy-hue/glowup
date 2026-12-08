"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { translate, type TKey } from "@/lib/i18n";
import { todayIn } from "@/lib/dates";
import type { Lang, Profile } from "@/lib/types";

type Ctx = {
  ready: boolean;
  email: string | null;
  profile: Profile | null;
  ai: boolean;
  lang: Lang;
  today: string;
  t: (k: TKey, vars?: Record<string, string | number>) => string;
  refresh: () => Promise<void>;
  setProfile: (p: Profile) => void;
  setLang: (l: Lang) => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ai, setAi] = useState(false);
  const [guestLang, setGuestLang] = useState<Lang>("en");
  const [today, setToday] = useState("");

  const refresh = useCallback(async () => {
    const r = await fetch("/api/me", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ user: null }));
    setEmail(r.user?.email ?? null);
    setProfile(r.user?.profile ?? null);
    setAi(!!r.ai);
    setReady(true);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    const stored = typeof window !== "undefined" ? localStorage.getItem("wd_lang") : null;
    if (stored === "fr" || stored === "en") setGuestLang(stored);
    else if (typeof navigator !== "undefined" && navigator.language.startsWith("fr")) setGuestLang("fr");
  }, [refresh]);

  // Keep "today" fresh across midnight.
  useEffect(() => {
    const tz = profile?.timezone;
    const tick = () => setToday(todayIn(tz));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [profile?.timezone]);

  const lang: Lang = profile?.language ?? guestLang;
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const value = useMemo<Ctx>(() => ({
    ready, email, profile, ai, lang, today,
    t: (k, v) => translate(lang, k, v),
    refresh,
    setProfile,
    setLang: (l) => { setGuestLang(l); localStorage.setItem("wd_lang", l); },
  }), [ready, email, profile, ai, lang, today, refresh]);

  return <AppCtx value={value}>{children}</AppCtx>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside Providers");
  return c;
}
