"use client";

import clsx from "clsx";
import { AlertTriangle, ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Hourglass, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { addDays, parseISO } from "@/lib/dates";
import { LOAN_TYPES, inr, type InstallmentStatus } from "@/lib/finance";
import { useStore } from "@/lib/store";
import type { LoanType } from "@/lib/types";
import { Avatar } from "./ui";

const DAYS = 17;
const COL = 76;

const BAR: Record<InstallmentStatus, { cls: string; label: string; icon: typeof Check }> = {
  paid: { cls: "bg-gradient-to-r from-[#22c97a] to-[#12b866] text-white", label: "Paid", icon: Check },
  overdue: { cls: "bg-gradient-to-r from-[#f87171] to-[#ef4444] text-white", label: "Overdue", icon: AlertTriangle },
  partial: { cls: "bg-gradient-to-r from-[#9b6bff] to-[#7c3aed] text-white", label: "Partial", icon: Hourglass },
  due: {
    cls: "bg-gradient-to-r from-[#8fb8ff]/90 to-[#6ea0ff]/90 text-white ring-1 ring-white/70 backdrop-blur shadow-[0_10px_30px_-10px_rgba(59,130,246,.7)]",
    label: "Due today",
    icon: Clock,
  },
  upcoming: { cls: "bg-white text-brand-deep ring-1 ring-brand/25 border border-dashed border-brand/30", label: "Upcoming", icon: CalendarDays },
};

export function EmiCalendar() {
  const { db, summaries, customer, today } = useStore();
  const [center, setCenter] = useState(today);
  const [type, setType] = useState<LoanType | "all">("all");
  const [filterOpen, setFilterOpen] = useState(false);

  const start = addDays(center, -Math.floor(DAYS / 2) + 1);
  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDays(start, i)), [start]);
  const end = days[days.length - 1];

  const rows = useMemo(() => {
    return db.loans
      .filter((l) => l.status === "active" && (type === "all" || l.type === type))
      .map((l) => {
        const s = summaries[l.id];
        const byDay = new Map(s.schedule.filter((i) => i.dueDate >= start && i.dueDate <= end).map((i) => [i.dueDate, i]));
        // merge consecutive days with the same status into one bar (daily-collection loans)
        const bars: { from: number; len: number; status: InstallmentStatus; amount: number }[] = [];
        days.forEach((d, idx) => {
          const inst = byDay.get(d);
          if (!inst) return;
          const last = bars[bars.length - 1];
          if (last && last.status === inst.status && last.from + last.len === idx) {
            last.len++;
            last.amount += inst.amount - (inst.status === "paid" ? 0 : inst.paid);
          } else bars.push({ from: idx, len: 1, status: inst.status, amount: inst.status === "paid" ? inst.amount : inst.amount - inst.paid });
        });
        return { loan: l, c: customer(l.customerId), s, bars };
      })
      .sort((a, b) => b.s.overdueAmount - a.s.overdueAmount || (a.bars[0]?.from ?? 99) - (b.bars[0]?.from ?? 99));
  }, [db.loans, summaries, customer, type, start, end, days]);

  const todayIdx = days.indexOf(today);
  const title = parseISO(center).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" });

  return (
    <section className="card spot relative overflow-hidden p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-medium tracking-tight sm:text-[42px]">EMI Calendar</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full ring-1 ring-line">
            <button className="p-2.5 text-muted hover:text-ink" onClick={() => setCenter(addDays(center, -7))} aria-label="Previous week">
              <ChevronLeft size={16} />
            </button>
            <label className="relative flex cursor-pointer items-center gap-2 px-1 text-sm">
              <CalendarDays size={16} className="text-muted" />
              {title}
              <input type="date" value={center} onChange={(e) => e.target.value && setCenter(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
            <button className="p-2.5 text-muted hover:text-ink" onClick={() => setCenter(addDays(center, 7))} aria-label="Next week">
              <ChevronRight size={16} />
            </button>
          </div>
          {center !== today && (
            <button className="btn-ghost py-2" onClick={() => setCenter(today)}>
              Today
            </button>
          )}
          <div className="relative">
            <button className={clsx("btn-ghost py-2", type !== "all" && "ring-brand/40 text-brand-deep")} onClick={() => setFilterOpen((o) => !o)}>
              <SlidersHorizontal size={16} /> {type === "all" ? "Filter" : LOAN_TYPES[type].label}
            </button>
            {filterOpen && (
              <div className="card absolute right-0 z-30 mt-2 w-52 p-2">
                {(["all", ...Object.keys(LOAN_TYPES)] as (LoanType | "all")[]).map((t) => (
                  <button
                    key={t}
                    className={clsx("flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-shell", type === t && "bg-shell font-medium")}
                    onClick={() => {
                      setType(t);
                      setFilterOpen(false);
                    }}
                  >
                    <span className="size-2 rounded-full" style={{ background: t === "all" ? "#94a3b8" : LOAN_TYPES[t].color }} />
                    {t === "all" ? "All loan types" : LOAN_TYPES[t].label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Link href="/collections" className="btn-ghost py-2">
            <ArrowUpRight size={16} /> View all
          </Link>
        </div>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
        <div style={{ width: `calc(var(--name) + ${DAYS * COL}px)` }} className="relative [--name:150px] sm:[--name:250px]">
          {/* header */}
          <div className="grid items-end gap-y-2" style={{ gridTemplateColumns: `var(--name) repeat(${DAYS}, ${COL}px)` }}>
            <div className="sticky left-0 z-20 bg-white pb-2 text-lg">Customers</div>
            {days.map((d) => {
              const dt = parseISO(d);
              const isToday = d === today;
              const sunday = dt.getDay() === 0;
              return (
                <div key={d} className="px-1 pb-2">
                  <div
                    className={clsx(
                      "rounded-2xl py-1.5 text-center text-sm leading-tight",
                      isToday ? "anim-glow bg-gradient-to-b from-brand to-brand-deep text-white shadow-[var(--shadow-lift)]" : sunday ? "bg-[#e6e8ee] text-ink/80" : "bg-shell text-ink/80 ring-1 ring-line/60",
                    )}
                  >
                    <div className="text-[13px]">{dt.toLocaleDateString("en-IN", { weekday: "short" })}</div>
                    <div className="text-[15px]">{dt.getDate()}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* rows */}
          <div className="max-h-[420px] space-y-2 overflow-y-auto">
            {rows.length === 0 && <p className="py-16 text-center text-sm text-muted">No active loans for this filter</p>}
            {rows.map(({ loan, c, s, bars }, ri) => (
              <div
                key={loan.id}
                className="anim-fade-up relative grid h-[76px]"
                style={{ gridTemplateColumns: `var(--name) repeat(${DAYS}, ${COL}px)`, "--d": `${ri * 70}ms` } as React.CSSProperties}
              >
                <Link
                  href={`/loans/${loan.id}`}
                  className="sticky left-0 z-20 mr-2 flex items-center gap-3 rounded-2xl bg-white px-2.5 sm:px-3 shadow-[var(--shadow-pill)] ring-1 ring-line/50 transition hover:ring-brand/30"
                  style={{ gridColumn: 1, gridRow: 1 }}
                >
                  <span className="hidden sm:block"><Avatar name={c?.name ?? "?"} photo={c?.photo} size={48} /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm sm:text-[15px]">{c?.name}</span>
                    <span className="flex items-center gap-1.5 truncate text-xs text-muted">
                      <span className="size-1.5 rounded-full" style={{ background: LOAN_TYPES[loan.type].color }} />
                      {LOAN_TYPES[loan.type].label}
                      {s.health === "overdue" && <span className="text-overdue">· {s.maxDaysOverdue}d late</span>}
                    </span>
                  </span>
                </Link>
                {days.map((d, i) => (
                  <div
                    key={d}
                    className={clsx("m-1 rounded-2xl", parseISO(d).getDay() === 0 ? "hatch" : "bg-shell/70 ring-1 ring-line/50")}
                    style={{ gridColumn: i + 2, gridRow: 1 }}
                  />
                ))}
                {todayIdx >= 0 && (
                  <div
                    className="anim-dash pointer-events-none z-10 mx-auto w-0.5 rounded-full"
                    style={{ gridColumn: todayIdx + 2, gridRow: 1, marginTop: -8, marginBottom: -8 }}
                  />
                )}
                {bars.map((b) => {
                  const cfg = BAR[b.status];
                  const Icon = cfg.icon;
                  const wide = b.len >= 3;
                  return (
                    <Link
                      href={`/loans/${loan.id}`}
                      key={b.from}
                      title={`${cfg.label} · ${inr(b.amount)}`}
                      className={clsx("anim-bar z-10 m-1 flex items-center gap-2 overflow-hidden rounded-2xl px-2 transition hover:-translate-y-0.5 hover:shadow-lg", cfg.cls)}
                      style={{ gridColumn: `${b.from + 2} / span ${b.len}`, gridRow: 1, "--d": `${250 + ri * 70 + b.from * 30}ms` } as React.CSSProperties}
                    >
                      <span className={clsx("inline-flex size-9 shrink-0 items-center justify-center rounded-full", b.status === "upcoming" ? "bg-brand/10" : "bg-white/20 ring-1 ring-white/40")}>
                        <Icon size={16} />
                      </span>
                      {wide ? (
                        <>
                          <span className="truncate text-[15px]">{cfg.label}</span>
                          <span className="ml-auto whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[11px] text-ink">
                            {b.len}× · {inr(b.amount, { compact: true })}
                          </span>
                        </>
                      ) : b.len === 2 ? (
                        <span className="truncate text-xs">{inr(b.amount, { compact: true })}</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {(["paid", "due", "upcoming", "partial", "overdue"] as InstallmentStatus[]).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className={clsx("size-2.5 rounded-full", BAR[k].cls)} /> {BAR[k].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="hatch size-2.5 rounded-full" /> Sunday (holiday)
        </span>
      </div>
    </section>
  );
}
