"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx("card", className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-medium tracking-tight sm:text-[40px] sm:leading-[1.1]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  green: "bg-paid/12 text-[#0f9a5a]",
  blue: "bg-due/12 text-brand-deep",
  purple: "bg-partial/12 text-[#6d3fe0]",
  red: "bg-overdue/12 text-[#d02b2b]",
  amber: "bg-amber-400/20 text-amber-700",
  gray: "bg-slate-500/10 text-slate-600",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "gray", children, dot = true, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

const GRADIENTS = [
  "from-amber-300 to-orange-500",
  "from-sky-300 to-blue-600",
  "from-violet-300 to-purple-600",
  "from-emerald-300 to-green-600",
  "from-rose-300 to-pink-600",
  "from-teal-300 to-cyan-600",
  "from-indigo-300 to-indigo-600",
];

export function Avatar({ name, photo, size = 44, className }: { name: string; photo?: string; size?: number; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const g = GRADIENTS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % GRADIENTS.length];
  return (
    <span
      className={clsx("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-white", g, className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {photo ? <img src={photo} alt={name} className="size-full object-cover" /> : initials}
    </span>
  );
}

export function Stat({ label, value, hint, icon, tone = "blue", delay }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: Tone; delay?: number }) {
  return (
    <div className={clsx("card spot tilt flex items-start gap-3 p-4", delay !== undefined && "anim-fade-up")} style={delay !== undefined ? ({ "--d": `${delay}ms` } as React.CSSProperties) : undefined}>
      {icon && <span className={clsx("inline-flex size-10 shrink-0 items-center justify-center rounded-2xl", TONES[tone])}>{icon}</span>}
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="mt-0.5 truncate text-xl font-semibold tracking-tight">{value}</p>
        {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="anim-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={clsx("card anim-modal max-h-[92vh] w-full overflow-y-auto rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]", wide ? "max-w-2xl" : "max-w-md")}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-medium">{title}</h2>
          <button className="icon-btn size-9 shadow-none ring-1 ring-line" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-3 inline-flex size-14 items-center justify-center rounded-full bg-shell text-muted">{icon}</span>
      <p className="font-medium">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full bg-shell p-1 ring-1 ring-line">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={clsx(
            "rounded-full px-3.5 py-1.5 text-xs font-medium transition",
            value === o.value ? "bg-white text-ink shadow-[var(--shadow-pill)]" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 text-muted">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, tone = "green" }: { value: number; tone?: "green" | "blue" | "red" }) {
  const c = tone === "green" ? "bg-paid" : tone === "red" ? "bg-overdue" : "bg-brand";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-shell">
      <div className={clsx("anim-bar h-full rounded-full transition-all", c)} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-2xl bg-white/60", className)} />;
}

/* ---------- In-app confirm dialog (replaces window.confirm) ---------- */

type ConfirmReq = { message: string; ok: string; danger: boolean; resolve: (v: boolean) => void };
let confirmReq: ConfirmReq | null = null;
const confirmListeners = new Set<() => void>();
const emitConfirm = () => confirmListeners.forEach((l) => l());

/** Ask the user to confirm. Resolves true on OK, false on cancel. */
export function confirmDialog(message: string, opts: { ok?: string; danger?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    confirmReq?.resolve(false);
    confirmReq = { message, ok: opts.ok ?? "Confirm", danger: opts.danger ?? true, resolve };
    emitConfirm();
  });
}

export function ConfirmHost() {
  const req = useSyncExternalStore(
    (l) => (confirmListeners.add(l), () => confirmListeners.delete(l)),
    () => confirmReq,
    () => null,
  );
  const close = (v: boolean) => {
    req?.resolve(v);
    confirmReq = null;
    emitConfirm();
  };
  return (
    <Modal open={!!req} onClose={() => close(false)} title="Please confirm">
      <p className="text-sm text-muted">{req?.message}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => close(false)}>
          Cancel
        </button>
        <button className={req?.danger ? "btn bg-overdue text-white hover:brightness-110" : "btn-primary"} onClick={() => close(true)} autoFocus>
          {req?.ok}
        </button>
      </div>
    </Modal>
  );
}

/* ---------- Map preview ---------- */

export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === "1";

/** Keyless Google Maps embed. In the hosted demo (where iframes are blocked) shows a link card instead. */
export function MapFrame({ src, href, className, label }: { src?: string; href?: string; className?: string; label?: string }) {
  if (!src) return null;
  if (IS_DEMO)
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={clsx("relative flex flex-col items-center justify-center gap-2 overflow-hidden bg-[#e8f0e6] text-center text-sm text-[#2c5a3a]", className)}
      >
        <svg className="absolute inset-0 size-full opacity-60" preserveAspectRatio="none" viewBox="0 0 400 200" aria-hidden>
          <path d="M0 140 C80 120 120 160 200 130 S330 90 400 110" stroke="#fff" strokeWidth="14" fill="none" />
          <path d="M120 0 L160 200" stroke="#fff" strokeWidth="8" />
          <path d="M0 60 L400 40" stroke="#fff" strokeWidth="6" />
          <path d="M290 0 C300 80 260 140 300 200" stroke="#cfe0f5" strokeWidth="18" fill="none" />
        </svg>
        <span className="relative inline-flex size-11 items-center justify-center rounded-full bg-overdue text-white shadow-lg">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
          </svg>
        </span>
        <span className="relative rounded-full bg-white/90 px-3 py-1 font-medium">{label ?? "Open in Google Maps"}</span>
      </a>
    );
  return <iframe title="Map" src={src} className={clsx("border-0", className)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />;
}
