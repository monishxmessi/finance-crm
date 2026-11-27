"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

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
    .split(" ")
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

export function Stat({ label, value, hint, icon, tone = "blue" }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: Tone }) {
  return (
    <div className="card flex items-start gap-3 p-4">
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={clsx("card max-h-[92vh] w-full overflow-y-auto rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]", wide ? "max-w-2xl" : "max-w-md")}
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
      <div className={clsx("h-full rounded-full transition-all", c)} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-2xl bg-white/60", className)} />;
}
