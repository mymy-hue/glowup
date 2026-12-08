"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers";
import { ProfileSection, SECTIONS, SECTION_TITLE } from "@/components/profile-form";
import { Disclaimer, Field, PageHeader } from "@/components/ui";
import { api, clean } from "@/lib/api";
import type { Profile } from "@/lib/types";

export default function SettingsPage() {
  const { t, profile, setProfile, email, refresh } = useApp();
  const router = useRouter();
  const [p, setP] = useState<Profile | null>(profile);
  const [status, setStatus] = useState("");
  const [pw, setPw] = useState({ current: "", next: "", msg: "" });
  const [del, setDel] = useState({ password: "", confirm: "", msg: "" });
  if (!p) return null;

  async function save() {
    setStatus("…");
    try {
      const r = await api<{ profile: Profile }>("/api/profile", { method: "PUT", body: clean(p as unknown as Record<string, unknown>) });
      setProfile(r.profile); setStatus(t("saved"));
    } catch { setStatus(t("err_invalid")); }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={email ?? ""} title={t("settings_title")} action={<button className="btn-primary" onClick={save}>{t("save")} {status && <span className="text-xs opacity-80">· {status}</span>}</button>} />
      {SECTIONS.map((s) => (
        <section key={s} className="card">
          <h2 className="text-2xl mb-4">{t(SECTION_TITLE[s])}</h2>
          <ProfileSection section={s} p={p} set={(x) => { setP(x); setStatus(""); }} />
        </section>
      ))}
      <div className="flex justify-end"><button className="btn-primary" onClick={save}>{t("save")} {status && <span className="text-xs opacity-80">· {status}</span>}</button></div>

      <section className="card space-y-4">
        <h2 className="text-2xl">{t("privacy")}</h2>
        <p className="text-sm muted">{t("privacy_list")}</p>
        <div className="flex flex-wrap gap-2">
          <a className="btn-soft" href="/api/export">⇩ {t("export_data")}</a>
          <a className="btn-ghost border border-beige" href="/api/export?photos=1">⇩ {t("export_with_photos")}</a>
        </div>
        <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end border-t border-beige pt-4" onSubmit={async (e) => {
          e.preventDefault();
          try { await api("/api/account", { method: "PUT", body: { current: pw.current, next: pw.next } }); setPw({ current: "", next: "", msg: t("password_changed") }); }
          catch (x) { setPw({ ...pw, msg: t((x as Error).message === "wrong" ? "err_wrong" : "err_invalid") }); }
        }}>
          <Field label={t("current_password")}><input type="password" autoComplete="current-password" className="input" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
          <Field label={t("new_password")} hint={t("password_hint")}><input type="password" autoComplete="new-password" minLength={10} className="input" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
          <button className="btn-soft mb-5">{t("change_password")}</button>
          {pw.msg && <p className="text-sm text-burgundy sm:col-span-3">{pw.msg}</p>}
        </form>
        <form className="space-y-3 rounded-3xl border border-burgundy/30 bg-rose-mist p-4" onSubmit={async (e) => {
          e.preventDefault();
          try { await api("/api/account", { method: "DELETE", body: { password: del.password, confirm: del.confirm } }); await refresh(); router.replace("/"); }
          catch (x) { setDel({ ...del, msg: t((x as Error).message === "wrong" ? "err_wrong" : "err_invalid") }); }
        }}>
          <h3 className="serif text-xl text-burgundy">{t("delete_account")}</h3>
          <p className="text-sm muted">{t("delete_account_sub")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("password")}><input type="password" className="input" value={del.password} onChange={(e) => setDel({ ...del, password: e.target.value })} /></Field>
            <Field label={t("type_delete")}><input className="input" value={del.confirm} onChange={(e) => setDel({ ...del, confirm: e.target.value })} /></Field>
          </div>
          {del.msg && <p className="text-sm text-burgundy">{del.msg}</p>}
          <button className="btn bg-burgundy-dark text-ivory" disabled={del.confirm !== "DELETE" || !del.password}>{t("delete_account")}</button>
        </form>
      </section>
      <Disclaimer />
    </div>
  );
}
