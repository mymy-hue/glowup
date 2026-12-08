"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "./providers";
import { Mascot } from "./mascot";
import { dayNumber } from "@/lib/dates";
import type { TKey } from "@/lib/i18n";
import { api } from "@/lib/api";

const NAV: { href: string; key: TKey; icon: string }[] = [
  { href: "/today", key: "nav_today", icon: "☼" },
  { href: "/coach", key: "nav_coach", icon: "🐶" },
  { href: "/food", key: "nav_food", icon: "❦" },
  { href: "/water", key: "nav_water", icon: "◌" },
  { href: "/habits", key: "nav_habits", icon: "✓" },
  { href: "/fitness", key: "nav_fitness", icon: "✧" },
  { href: "/cycle", key: "nav_cycle", icon: "☾" },
  { href: "/journal", key: "nav_journal", icon: "✎" },
  { href: "/progress", key: "nav_progress", icon: "↗" },
  { href: "/beauty", key: "nav_beauty", icon: "❀" },
  { href: "/occasions", key: "nav_occasions", icon: "✦" },
  { href: "/settings", key: "nav_settings", icon: "⚙︎" },
];
const MOBILE = ["/today", "/coach", "/food", "/habits"];

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, email, profile, t, today, refresh } = useApp();
  const path = usePathname();
  const router = useRouter();
  const [more, setMore] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!email) router.replace("/");
    else if (!profile) router.replace("/welcome");
  }, [ready, email, profile, router]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMore(false), [path]);

  // Gentle hydration reminders while the app is open (every 2 h, 9:00-21:00).
  useEffect(() => {
    if (!profile?.remindersOn) return;
    if (typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission().catch(() => {});
    const id = setInterval(() => {
      const h = new Date().getHours();
      if (h < 9 || h > 21) return;
      const msg = t("reminder_text");
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) new Notification("The Wellness Diary", { body: msg });
      else setToast(msg);
    }, 2 * 3600_000);
    return () => clearInterval(id);
  }, [profile?.remindersOn, t]);

  if (!ready || !profile || !today) return <div className="grid min-h-dvh place-items-center"><Mascot size={64} mood="think" className="animate-pulse" /></div>;

  const day = dayNumber(today, profile.startDate);
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[250px_1fr]">
      <aside className="hidden md:flex sticky top-0 h-dvh flex-col border-r border-beige bg-rose-mist/80 px-5 py-7">
        <Link href="/today" className="mb-8 block">
          <div className="serif text-2xl leading-tight text-burgundy">The Wellness<br /><em>Diary</em></div>
          <div className="eyebrow mt-2">{day >= 1 ? t("day_n", { n: day }) : profile.startDate}</div>
        </Link>
        <nav className="flex-1 space-y-0.5 overflow-y-auto">
          {NAV.map((n) => {
            const on = path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-full px-4 py-2 text-sm transition ${on ? "bg-burgundy text-ivory" : "text-taupe-dark hover:bg-beige/60"}`}>
                <span className="w-5 text-center opacity-80">{n.icon}</span>{t(n.key)}
              </Link>
            );
          })}
        </nav>
        <button className="btn-ghost btn-sm mt-4 justify-start" onClick={async () => { await api("/api/auth/logout", { method: "POST" }); await refresh(); router.replace("/"); }}>{t("logout")}</button>
      </aside>

      <div className="min-w-0">
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-ivory/85 px-5 py-3 backdrop-blur border-b border-beige/60">
          <Link href="/today" className="serif text-xl text-burgundy">The Wellness <em>Diary</em></Link>
          <span className="eyebrow">{day >= 1 ? t("day_n", { n: day }) : ""}</span>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:px-10 md:pt-10">{children}</main>
      </div>

      <nav className="md:hidden fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-full border border-beige bg-white/90 px-2 py-1.5 shadow-lg backdrop-blur">
        {NAV.filter((n) => MOBILE.includes(n.href)).map((n) => {
          const on = path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} className={`flex flex-col items-center rounded-full px-3 py-1 text-[10px] ${on ? "text-burgundy" : "text-taupe"}`}>
              <span className={`text-lg leading-none ${on ? "animate-pop" : ""}`}>{n.icon}</span>{t(n.key)}
            </Link>
          );
        })}
        <button onClick={() => setMore(true)} className="flex flex-col items-center px-3 py-1 text-[10px] text-taupe"><span className="text-lg leading-none">⋯</span>{t("nav_more")}</button>
      </nav>

      {more && (
        <div className="md:hidden fixed inset-0 z-50 bg-ink/30" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-[2rem] bg-ivory p-6 animate-rise" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-3 gap-3">
              {NAV.filter((n) => !MOBILE.includes(n.href)).map((n) => (
                <Link key={n.href} href={n.href} className="flex flex-col items-center gap-1 rounded-2xl bg-white/70 border border-beige p-3 text-xs text-taupe-dark">
                  <span className="text-xl">{n.icon}</span>{t(n.key)}
                </Link>
              ))}
            </div>
            <button className="btn-ghost w-full mt-4" onClick={async () => { await api("/api/auth/logout", { method: "POST" }); await refresh(); router.replace("/"); }}>{t("logout")}</button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 z-50 flex items-center gap-3 rounded-full bg-ink px-5 py-3 text-sm text-ivory shadow-xl animate-rise">
          {toast}
          <Link href="/water" className="underline" onClick={() => setToast(null)}>+</Link>
          <button onClick={() => setToast(null)} aria-label="close">✕</button>
        </div>
      )}
    </div>
  );
}
