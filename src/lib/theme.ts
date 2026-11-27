import type { ThemeSettings } from "./types";

export const THEME_PRESETS: (ThemeSettings & { label: string })[] = [
  { preset: "navy-gold", label: "Navy & Gold", brand: "#1f3f99", brandDeep: "#0f1f4b", gold: "#d4a62a", canvas: "#e9ecf2", animations: true },
  { preset: "royal", label: "Royal Blue", brand: "#2563eb", brandDeep: "#1e3a8a", gold: "#f59e0b", canvas: "#e8eef8", animations: true },
  { preset: "emerald", label: "Emerald", brand: "#059669", brandDeep: "#064e3b", gold: "#d4a62a", canvas: "#e6efeb", animations: true },
  { preset: "maroon", label: "Maroon & Gold", brand: "#9f1239", brandDeep: "#4c0519", gold: "#d4a62a", canvas: "#f1e8ea", animations: true },
  { preset: "purple", label: "Royal Purple", brand: "#7c3aed", brandDeep: "#3b0764", gold: "#f5b301", canvas: "#ece9f5", animations: true },
  { preset: "teal", label: "Teal", brand: "#0d9488", brandDeep: "#134e4a", gold: "#f59e0b", canvas: "#e5efee", animations: true },
  { preset: "saffron", label: "Saffron", brand: "#ea580c", brandDeep: "#7c2d12", gold: "#eab308", canvas: "#f3ece6", animations: true },
  { preset: "charcoal", label: "Charcoal", brand: "#334155", brandDeep: "#0f172a", gold: "#eab308", canvas: "#e7e9ec", animations: true },
];

export const DEFAULT_THEME: ThemeSettings = THEME_PRESETS[0];

function hex(h: string): [number, number, number] {
  const v = h.replace("#", "");
  const n = parseInt(v.length === 3 ? v.replace(/./g, "$&$&") : v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mix colour a toward b by t (0..1). */
export function mix(a: string, b: string, t: number) {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

export function resolveMode(t: ThemeSettings): "light" | "dark" {
  const m = t.mode ?? "light";
  if (m !== "system") return m;
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Apply a theme to the page by overriding the CSS colour tokens. */
export function applyTheme(t: ThemeSettings = DEFAULT_THEME) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const s = root.style;
  const dark = resolveMode(t) === "dark";
  // in dark mode lift the main colour so it reads on dark surfaces
  s.setProperty("--color-brand", dark ? mix(t.brand, "#ffffff", 0.18) : t.brand);
  s.setProperty("--color-brand-deep", t.brandDeep);
  s.setProperty("--color-gold", t.gold);
  s.setProperty("--color-gold-deep", dark ? mix(t.gold, "#ffffff", 0.1) : mix(t.gold, "#000000", 0.25));
  s.setProperty("--color-gold-light", mix(t.gold, "#ffffff", 0.5));
  if (dark) {
    const tint = (base: string, k: number) => mix(base, t.brandDeep, k);
    s.setProperty("--color-canvas", tint("#06080f", 0.25));
    s.setProperty("--color-shell", tint("#0d111c", 0.22));
    s.setProperty("--color-surface", tint("#151b2b", 0.2));
    s.setProperty("--color-ink", "#e9edf5");
    s.setProperty("--color-muted", "#98a2b6");
    s.setProperty("--color-line", tint("#283047", 0.15));
    s.setProperty("--shadow-soft", "0 1px 0 rgba(255,255,255,.04) inset, 0 10px 30px -14px rgba(0,0,0,.7)");
    s.setProperty("--shadow-pill", "0 1px 0 rgba(255,255,255,.05) inset, 0 6px 16px -8px rgba(0,0,0,.7)");
  } else {
    s.setProperty("--color-canvas", t.canvas);
    s.setProperty("--color-shell", mix(t.canvas, "#ffffff", 0.55));
    for (const k of ["--color-surface", "--color-ink", "--color-muted", "--color-line", "--shadow-soft", "--shadow-pill"]) s.removeProperty(k);
  }
  s.setProperty("--shadow-lift", `0 12px 32px -12px ${t.brandDeep}${dark ? "ee" : "88"}`);
  s.colorScheme = dark ? "dark" : "light";
  root.dataset.mode = dark ? "dark" : "light";
  root.dataset.anim = t.animations ? "on" : "off";
}
