"use client";

import clsx from "clsx";
import { Check, Monitor, Moon, Palette, Phone, RotateCcw, Sparkles, Sun } from "lucide-react";
import { useStore } from "@/lib/store";
import { DEFAULT_THEME, THEME_PRESETS, mix } from "@/lib/theme";
import type { ThemeSettings } from "@/lib/types";
import { Card } from "../ui";

const PICKERS: { key: "brand" | "brandDeep" | "gold" | "canvas"; label: string; hint: string }[] = [
  { key: "brand", label: "Main colour", hint: "Buttons, today, active tabs" },
  { key: "brandDeep", label: "Dark colour", hint: "Banner, headings" },
  { key: "gold", label: "Accent", hint: "Highlights, call buttons" },
  { key: "canvas", label: "Background", hint: "Page background (light mode)" },
];

/** Admin-editable theme: presets, custom colours, live preview, animation switch. Changes apply instantly. */
export function ThemeCard() {
  const { db, updateSettings } = useStore();
  const theme = db.settings?.theme ?? DEFAULT_THEME;
  const set = (patch: Partial<ThemeSettings>) => updateSettings({ theme: { ...theme, ...patch } });

  return (
    <Card className="p-5 sm:p-6 lg:col-span-2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-medium">
            <Palette size={18} className="text-brand" /> Theme & colours
          </h2>
          <p className="text-sm text-muted">Pick a preset or set your own colours. Changes apply instantly for everyone on this device.</p>
        </div>
        <button className="btn-ghost py-2 text-xs" onClick={() => set({ ...DEFAULT_THEME, animations: theme.animations })}>
          <RotateCcw size={14} /> Reset to Navy & Gold
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {THEME_PRESETS.map((p) => {
              const on = theme.preset === p.preset;
              return (
                <button
                  key={p.preset}
                  onClick={() => set({ preset: p.preset, brand: p.brand, brandDeep: p.brandDeep, gold: p.gold, canvas: p.canvas })}
                  className={clsx("group rounded-2xl bg-shell p-2 text-left ring-1 transition hover:-translate-y-0.5", on ? "ring-2 ring-brand" : "ring-line")}
                >
                  <span className="relative block h-12 overflow-hidden rounded-xl" style={{ background: `linear-gradient(120deg, ${p.brandDeep}, ${p.brand})` }}>
                    <span className="absolute bottom-1.5 right-1.5 size-4 rounded-full ring-2 ring-white/70" style={{ background: p.gold }} />
                    {on && (
                      <span className="absolute left-1.5 top-1.5 inline-flex size-5 items-center justify-center rounded-full bg-white text-ink">
                        <Check size={12} />
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 block truncate px-0.5 text-xs font-medium text-ink">{p.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PICKERS.map(({ key, label, hint }) => (
              <label key={key} className="flex cursor-pointer items-center gap-3 rounded-2xl bg-shell p-2.5 ring-1 ring-line">
                <span className="relative size-10 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/10" style={{ background: theme[key] }}>
                  <input
                    type="color"
                    value={theme[key]}
                    onChange={(e) => set({ [key]: e.target.value, preset: "custom" })}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                    aria-label={label}
                  />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-medium">{label}</span>
                  <span className="block font-mono text-[11px] uppercase text-muted">{theme[key]}</span>
                  <span className="hidden truncate text-[10px] text-muted sm:block">{hint}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-shell px-4 py-3 ring-1 ring-line">
            <span className="text-sm">Appearance</span>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
              {(
                [
                  ["light", Sun, "Light"],
                  ["dark", Moon, "Dark"],
                  ["system", Monitor, "Auto (device)"],
                ] as const
              ).map(([v, I, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set({ mode: v })}
                  className={clsx(
                    "flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition",
                    (theme.mode ?? "light") === v ? "bg-brand text-white shadow-[var(--shadow-lift)]" : "text-muted hover:text-ink",
                  )}
                >
                  <I size={14} /> {label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-2xl bg-shell px-4 py-3 ring-1 ring-line">
            <span className="flex items-center gap-2 text-sm">
              <Sparkles size={16} className="text-gold-deep" /> Dashboard animations
              <span className="text-xs text-muted">(motion, 3D tilt, confetti, shimmer)</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={theme.animations}
              onClick={() => set({ animations: !theme.animations })}
              className={clsx("relative h-7 w-12 shrink-0 rounded-full transition", theme.animations ? "bg-brand" : "bg-slate-300")}
            >
              <span className={clsx("absolute top-1 size-5 rounded-full bg-white shadow transition-all", theme.animations ? "left-6" : "left-1")} />
            </button>
          </label>
        </div>

        {/* Live preview */}
        <div className="overflow-hidden rounded-3xl bg-canvas p-3 ring-1 ring-line">
          <p className="mb-2 px-1 text-[11px] font-medium text-muted">Live preview</p>
          <div className="anim-shimmer relative overflow-hidden rounded-2xl p-3 text-white" style={{ background: `linear-gradient(120deg, ${theme.brandDeep}, ${theme.brand}, ${theme.brandDeep})` }}>
            <p className="text-sm font-semibold">{db.settings?.name || "Your Finance"}</p>
            <p className="text-[11px]" style={{ color: mix(theme.gold, "#ffffff", 0.5) }}>
              Your Trusted Financial Partner
            </p>
            <span className="mt-2 inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: theme.gold, color: theme.brandDeep }}>
              <Phone size={10} className="mr-1 inline" /> Call now
            </span>
            <span className="absolute inset-x-0 bottom-0 h-0.5" style={{ background: theme.gold }} />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {["Paid", "Due", "Overdue"].map((l, i) => (
              <div key={l} className="rounded-xl bg-white p-2">
                <p className="text-[10px] text-muted">{l}</p>
                <p className="text-sm font-semibold">{["₹42K", "₹8.2K", "₹3.1K"][i]}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-white p-2">
            <span className="rounded-lg px-2 py-1 text-center text-[10px] leading-tight text-white" style={{ background: theme.brand }}>
              Fri
              <br />
              27
            </span>
            <span className="h-6 flex-1 rounded-lg bg-paid/80" />
            <span className="rounded-full px-3 py-1.5 text-[11px] font-medium text-white" style={{ background: theme.brand }}>
              Collect
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
