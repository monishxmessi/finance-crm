"use client";

import clsx from "clsx";
import { Eye, EyeOff, Lock, LogIn, Moon, ShieldCheck, Sun, User as UserIcon } from "lucide-react";
import { useState } from "react";
import { DEMO_ACCOUNTS, ROLE_LABEL } from "@/lib/auth";
import { BRAND, LOGO } from "@/lib/brand";
import { useStore } from "@/lib/store";
import { DEFAULT_THEME, resolveMode } from "@/lib/theme";
import { Sparkles, celebrate } from "./Effects";

const COINS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  size: 14 + ((i * 7) % 18),
  t: `${10 + ((i * 3) % 9)}s`,
  d: `${-((i * 1.7) % 12)}s`,
}));

export function LoginPortal() {
  const { db, login, updateSettings } = useStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const theme = db.settings?.theme ?? DEFAULT_THEME;
  const dark = resolveMode(theme) === "dark";
  const name = db.settings?.name || BRAND.name;
  // show demo accounts only while the demo passwords are still in use (first-run accounts unchanged)
  const demoAvailable = db.users?.some((u) => DEMO_ACCOUNTS.some((a) => a.username === u.username));

  const submit = async (e?: React.FormEvent, u = username, p = password) => {
    e?.preventDefault();
    if (!u || !p) {
      setErr("Enter username and password");
      setShakeKey((k) => k + 1);
      return;
    }
    setBusy(true);
    setErr("");
    const res = await login(u, p);
    setBusy(false);
    if (res) {
      setErr(res);
      setShakeKey((k) => k + 1);
    } else celebrate();
  };

  return (
    <div className="relative grid min-h-dvh overflow-hidden bg-canvas lg:grid-cols-[1.1fr_1fr]">
      {/* Brand side */}
      <section className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-brand-deep via-brand to-brand-deep px-6 pb-16 pt-12 text-center text-white lg:min-h-dvh lg:py-16">
        <div className="anim-drift pointer-events-none absolute -left-20 -top-20 size-80 rounded-full bg-gold/25 blur-3xl" />
        <div className="anim-drift pointer-events-none absolute -bottom-24 -right-10 size-96 rounded-full bg-white/10 blur-3xl" style={{ animationDelay: "-9s" }} />
        {COINS.map((c, i) => (
          <span
            key={i}
            aria-hidden
            className="anim-rise pointer-events-none absolute bottom-[-40px] inline-flex items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-gold font-bold text-on-gold shadow-lg"
            style={{ left: c.left, width: c.size, height: c.size, fontSize: c.size * 0.55, "--t": c.t, "--d": c.d } as React.CSSProperties}
          >
            ₹
          </span>
        ))}
        <Sparkles count={10} seed={5} />

        <div className="relative">
          <div className="anim-spin-slow absolute -inset-5 rounded-full border-2 border-dashed border-gold/60" />
          <div className="anim-spin-slow absolute -inset-9 rounded-full border border-gold/25" style={{ animationDirection: "reverse" }} />
          <div className="anim-float size-32 overflow-hidden rounded-full bg-white p-1 shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)] ring-4 ring-gold sm:size-40">
            <img src={LOGO} alt={name} className="size-full rounded-full object-contain" />
          </div>
        </div>
        <h1 className="anim-fade-up relative mt-10 text-3xl font-semibold tracking-tight sm:text-5xl" style={{ "--d": "150ms" } as React.CSSProperties}>
          {name}
        </h1>
        <p className="anim-fade-up anim-gradient-text relative mt-2 text-xl font-bold sm:text-2xl" style={{ "--d": "250ms" } as React.CSSProperties}>
          {BRAND.tamil}
        </p>
        <p className="anim-fade-up relative mt-2 italic text-white/80" style={{ "--d": "350ms" } as React.CSSProperties}>
          {BRAND.tagline}
        </p>
        <div className="anim-fade-up relative mt-6 hidden flex-wrap justify-center gap-2 text-xs sm:flex" style={{ "--d": "450ms" } as React.CSSProperties}>
          {["Gold loans", "Vehicle loans", "Daily collection", "UPI QR payments", "Google Maps locations"].map((f) => (
            <span key={f} className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/20 backdrop-blur">
              {f}
            </span>
          ))}
        </div>
        <div className="relative mt-6 flex gap-2">
          {BRAND.phones.map((p) => (
            <a key={p} href={`tel:${p}`} className="rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-on-gold">
              {p}
            </a>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-gold-deep via-gold-light to-gold-deep" />
      </section>

      {/* Form side */}
      <section className="relative -mt-8 flex items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center lg:px-10">
        <button
          className="icon-btn absolute right-4 top-4 hidden lg:inline-flex"
          aria-label="Toggle dark mode"
          onClick={() => updateSettings({ theme: { ...theme, mode: dark ? "light" : "dark" } })}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div key={shakeKey} className={clsx("card anim-modal w-full max-w-md p-6 sm:p-8", shakeKey > 0 && "anim-shake")}>
          <div className="mb-6 flex items-center gap-3">
            <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <ShieldCheck size={22} />
            </span>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Staff login</h2>
              <p className="text-sm text-muted">Sign in to manage loans and collections</p>
            </div>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="label">Username</span>
              <span className="relative block">
                <UserIcon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input id="login-username" className="input pl-10 text-base" autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} />
              </span>
            </label>
            <label className="block">
              <span className="label">Password</span>
              <span className="relative block">
                <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="login-password"
                  className="input px-10 text-base"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>
            {err && <p className="rounded-2xl bg-overdue/10 px-4 py-2.5 text-sm text-overdue">{err}</p>}
            <button type="submit" className="btn-primary w-full py-3 text-base" disabled={busy}>
              {busy ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <LogIn size={18} />}
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          {demoAvailable && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="mb-2 text-xs font-medium text-muted">Demo accounts: tap to sign in</p>
              <div className="grid gap-2">
                {DEMO_ACCOUNTS.filter((a) => db.users?.some((u) => u.username === a.username)).map((a, i) => (
                  <button
                    key={a.username}
                    type="button"
                    onClick={() => {
                      setUsername(a.username);
                      setPassword(a.password);
                      submit(undefined, a.username, a.password);
                    }}
                    className="anim-fade-up lift flex items-center justify-between rounded-2xl bg-shell px-4 py-2.5 text-left text-sm ring-1 ring-line"
                    style={{ "--d": `${300 + i * 90}ms` } as React.CSSProperties}
                  >
                    <span>
                      <span className="block font-medium">{ROLE_LABEL[a.role]}</span>
                      <span className="text-xs text-muted">
                        {a.username} / {a.password}
                      </span>
                    </span>
                    <LogIn size={16} className="text-brand" />
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-muted">Admin: change these passwords in Settings → Users before real use.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
