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

/** Apply a theme to the page by overriding the CSS colour tokens. */
export function applyTheme(t: ThemeSettings = DEFAULT_THEME) {
  if (typeof document === "undefined") return;
  const s = document.documentElement.style;
  s.setProperty("--color-brand", t.brand);
  s.setProperty("--color-brand-deep", t.brandDeep);
  s.setProperty("--color-gold", t.gold);
  s.setProperty("--color-gold-deep", mix(t.gold, "#000000", 0.25));
  s.setProperty("--color-gold-light", mix(t.gold, "#ffffff", 0.5));
  s.setProperty("--color-canvas", t.canvas);
  s.setProperty("--color-shell", mix(t.canvas, "#ffffff", 0.55));
  s.setProperty("--shadow-lift", `0 12px 32px -12px ${t.brandDeep}88`);
  document.documentElement.dataset.anim = t.animations ? "on" : "off";
}
