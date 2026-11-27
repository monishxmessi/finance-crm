"use client";

import clsx from "clsx";
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  HandCoins,
  Send,
  UserPlus,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EmiCalendar } from "@/components/EmiCalendar";
import { PaymentModal } from "@/components/PaymentModal";
import { Avatar, Stat } from "@/components/ui";
import { diffDays, fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";
import { kycChecklist } from "@/lib/kyc";
import { BRAND, LOGO } from "@/lib/brand";
import { Phone } from "lucide-react";

export default function Dashboard() {
  const { db, summaries, today } = useStore();

  const k = useMemo(() => {
    const active = db.loans.filter((l) => l.status === "active");
    const month = today.slice(0, 7);
    const outstanding = active.reduce((s, l) => s + summaries[l.id].outstanding, 0);
    const npa = active.filter((l) => summaries[l.id].maxDaysOverdue > 90).reduce((s, l) => s + summaries[l.id].outstanding, 0);
    return {
      disbursed: db.loans.filter((l) => l.status !== "pending").reduce((s, l) => s + l.principal, 0),
      outstanding,
      collectedToday: db.payments.filter((p) => p.date === today).reduce((s, p) => s + p.amount, 0),
      collectedMonth: db.payments.filter((p) => p.date.startsWith(month)).reduce((s, p) => s + p.amount, 0),
      overdue: active.reduce((s, l) => s + summaries[l.id].overdueAmount, 0),
      overdueLoans: active.filter((l) => summaries[l.id].overdueAmount > 0).length,
      active: active.length,
      npaPct: outstanding ? (npa / outstanding) * 100 : 0,
    };
  }, [db, summaries, today]);

  return (
    <div className="space-y-4 lg:space-y-5">
      <BrandBand />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Total disbursed" value={inr(k.disbursed, { compact: true })} icon={<Banknote size={18} />} tone="blue" />
        <Stat label="Outstanding" value={inr(k.outstanding, { compact: true })} hint={`${k.active} active loans`} icon={<Wallet size={18} />} tone="purple" />
        <Stat label="Collected today" value={inr(k.collectedToday)} icon={<HandCoins size={18} />} tone="green" />
        <Stat label="This month" value={inr(k.collectedMonth, { compact: true })} icon={<CalendarDays size={18} />} tone="green" />
        <Stat label="Overdue" value={inr(k.overdue, { compact: true })} hint={`${k.overdueLoans} loans late`} icon={<AlertTriangle size={18} />} tone="red" />
        <Stat label="NPA (90+ days)" value={`${k.npaPct.toFixed(1)}%`} icon={<ChartColumn size={18} />} tone="amber" />
      </div>

      <EmiCalendar />

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
        <DueSoon />
        <NewCustomers />
        <Assistant />
      </div>
    </div>
  );
}

function BrandBand() {
  const { today } = useStore();
  return (
    <section className="relative overflow-hidden rounded-[var(--radius-card)] bg-gradient-to-br from-[#0f1f4b] via-[#16307a] to-[#0f1f4b] p-4 text-white shadow-[var(--shadow-soft)] sm:p-5">
      <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full border-[10px] border-gold/30" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-gold-deep via-[#f5d77a] to-gold-deep" />
      <div className="relative flex flex-wrap items-center gap-4">
        <span className="inline-flex size-16 shrink-0 overflow-hidden rounded-2xl bg-white ring-2 ring-gold sm:size-[72px]">
          <img src={LOGO} alt="" className="size-full object-contain" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{BRAND.name}</h1>
          <p className="text-[15px] font-medium text-[#f5d77a]">{BRAND.tamil}</p>
          <p className="text-sm italic text-white/75">{BRAND.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden rounded-full bg-white/10 px-3 py-2 text-sm text-white/85 ring-1 ring-white/15 md:inline">
            {fmtDate(today, { weekday: "long", day: "numeric", month: "long" })}
          </span>
          {BRAND.phones.map((p) => (
            <a key={p} href={`tel:${p}`} className="inline-flex items-center gap-2 rounded-full bg-gold px-3.5 py-2 text-sm font-semibold text-[#0f1f4b] shadow-[0_8px_20px_-10px_rgba(212,166,42,.9)] hover:brightness-105">
              <Phone size={14} /> {p}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function DueSoon() {
  const { db, summaries, customer, today } = useStore();
  const [payLoan, setPayLoan] = useState<string | undefined>();

  const items = db.loans
    .filter((l) => l.status === "active" && summaries[l.id].nextDue)
    .map((l) => ({ l, s: summaries[l.id], c: customer(l.customerId)! }))
    .sort((a, b) => a.s.nextDue!.dueDate.localeCompare(b.s.nextDue!.dueDate))
    .slice(0, 6);

  const when = (d: string) => {
    const n = diffDays(d, today);
    if (n < 0) return `${-n} days late`;
    if (n === 0) return "Today";
    if (n === 1) return "Tomorrow";
    return `In ${n} days`;
  };

  return (
    <section className="card flex max-h-[560px] flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-2xl font-medium">Upcoming Dues</h3>
        <Link href="/collections" className="btn-ghost py-2">
          <ArrowUpRight size={16} /> View all
        </Link>
      </div>
      <div className="-mx-1 space-y-3 overflow-y-auto px-1 pb-1">
        {items.map(({ l, s, c }, i) => {
          const due = s.nextDue!;
          const hot = i === 0;
          return (
            <div key={l.id} className={clsx("rounded-3xl p-4", hot ? "bg-gradient-to-br from-[#fde68a] to-[#fcd34d] shadow-[0_12px_30px_-14px_rgba(234,179,8,.8)]" : "bg-shell/70 ring-1 ring-line/60")}>
              <div className="flex items-start justify-between gap-2">
                <Link href={`/loans/${l.id}`} className="min-w-0">
                  <p className="truncate text-[17px]">{c.name}</p>
                  <p className={clsx("truncate text-sm", hot ? "text-ink/70" : "text-muted")}>
                    {LOAN_TYPES[l.type].label} · {l.code}
                  </p>
                </Link>
                <span className={clsx("whitespace-nowrap rounded-full px-2 py-0.5 text-[11px]", due.dueDate < today ? "bg-overdue text-white" : "bg-white/80")}>• {when(due.dueDate)}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={clsx("rounded-xl px-3 py-1.5 text-sm", hot ? "bg-white/40" : "bg-white")}>{inr(s.overdueAmount || due.amount - due.paid)}</span>
                <span className={clsx("inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm", hot ? "bg-white/40" : "bg-white")}>
                  <CalendarDays size={14} /> {fmtDate(due.dueDate, { day: "numeric", month: "short" })}
                </span>
                <button onClick={() => setPayLoan(l.id)} className={clsx("ml-auto rounded-full px-3 py-1.5 text-xs font-medium", hot ? "bg-ink text-white" : "bg-brand text-white")}>
                  Collect
                </button>
              </div>
            </div>
          );
        })}
        {items.length === 0 && <p className="py-10 text-center text-sm text-muted">No dues 🎉</p>}
      </div>
      <PaymentModal loanId={payLoan} open={!!payLoan} onClose={() => setPayLoan(undefined)} />
    </section>
  );
}

function NewCustomers() {
  const { db } = useStore();
  const list = db.customers.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  return (
    <section className="card flex max-h-[560px] flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-2xl font-medium">New Customers</h3>
        <Link href="/customers" className="btn-ghost py-2">
          <ArrowUpRight size={16} /> View all
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 overflow-y-auto pb-1">
        {list.map((c) => {
          const k = kycChecklist(c);
          return (
            <Link key={c.id} href={`/customers/${c.id}`} className="flex flex-col items-center rounded-3xl bg-white p-4 text-center shadow-[var(--shadow-pill)] ring-1 ring-line/60 transition hover:-translate-y-0.5">
              <Avatar name={c.name} photo={c.photo} size={60} />
              <p className="mt-2 line-clamp-1 text-[15px]">{c.name}</p>
              <p className="line-clamp-1 text-xs text-muted">{c.occupation || c.city}</p>
              <span className={clsx("mt-3 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs", k.done === k.total ? "bg-paid/12 text-[#0f9a5a]" : "bg-shell text-ink/80")}>
                <ClipboardCheck size={14} /> {k.done}/{k.total} KYC done
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Assistant() {
  const { db, summaries, customer, today } = useStore();
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<{ q: string; lines: { text: string; href?: string }[] } | null>(null);

  const ask = (raw: string) => {
    const t = raw.trim().toLowerCase();
    if (!t) return;
    const active = db.loans.filter((l) => l.status === "active");
    let lines: { text: string; href?: string }[] = [];
    if (/overdue|late|pending due|npa/.test(t)) {
      const od = active.filter((l) => summaries[l.id].overdueAmount > 0).sort((a, b) => summaries[b.id].overdueAmount - summaries[a.id].overdueAmount);
      lines = od.length
        ? od.map((l) => ({ text: `${customer(l.customerId)?.name} — ${inr(summaries[l.id].overdueAmount)} (${summaries[l.id].maxDaysOverdue}d)`, href: `/loans/${l.id}` }))
        : [{ text: "No overdue loans 🎉" }];
    } else if (/today|due/.test(t)) {
      const due = active.filter((l) => summaries[l.id].nextDue?.dueDate === today);
      const got = db.payments.filter((p) => p.date === today).reduce((s, p) => s + p.amount, 0);
      lines = [{ text: `Collected today: ${inr(got)}` }, ...due.map((l) => ({ text: `Due: ${customer(l.customerId)?.name} — ${inr(summaries[l.id].emi)}`, href: `/loans/${l.id}` }))];
    } else if (/gold|vehicle|personal|property|business|daily/.test(t)) {
      const type = (["gold", "vehicle", "personal", "property", "business", "daily"] as const).find((x) => t.includes(x))!;
      const ls = db.loans.filter((l) => l.type === type);
      lines = [
        { text: `${LOAN_TYPES[type].label}: ${ls.length} loans, ${inr(ls.reduce((s, l) => s + summaries[l.id].outstanding, 0))} outstanding` },
        ...ls.map((l) => ({ text: `${l.code} · ${customer(l.customerId)?.name}`, href: `/loans/${l.id}` })),
      ];
    } else {
      const hits = db.customers.filter((c) => t.split(/\s+/).some((w) => w.length > 2 && (c.name.toLowerCase().includes(w) || c.city.toLowerCase().includes(w) || c.area.toLowerCase().includes(w) || c.phone.includes(w))));
      lines = hits.length
        ? hits.map((c) => ({ text: `${c.name} · ${c.area}, ${c.city} · ${c.phone}`, href: `/customers/${c.id}` }))
        : [{ text: "Try: “overdue customers”, “today’s collection”, “gold loans”, or a customer name / city." }];
    }
    setAnswer({ q: raw, lines: lines.slice(0, 8) });
    setQ("");
  };

  return (
    <section id="assistant" className="card relative flex flex-col overflow-hidden p-5">
      <div className="pointer-events-none absolute -top-10 left-1/2 size-56 -translate-x-1/2 rounded-full bg-gold/20 blur-3xl" />
      {!answer ? (
        <div className="relative flex flex-1 flex-col items-center justify-center pt-4 text-center">
          <div className="size-36 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#fde9a8_16%,#e3b23c_40%,#1f3f99_72%,#0f1f4b_100%)] shadow-[0_30px_60px_-20px_rgba(15,31,75,.65),inset_-10px_-14px_30px_rgba(15,31,75,.5)]" />
          <p className="mt-6 text-2xl leading-snug">
            Vanakkam!
            <br />
            What can I help with today?
          </p>
        </div>
      ) : (
        <div className="relative flex-1 space-y-2 overflow-y-auto">
          <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3 py-2 text-sm text-white">{answer.q}</div>
          <div className="w-fit max-w-[95%] space-y-1 rounded-2xl rounded-bl-md bg-shell px-3 py-2 text-sm">
            {answer.lines.map((l, i) =>
              l.href ? (
                <Link key={i} href={l.href} className="block text-brand-deep hover:underline">
                  {l.text}
                </Link>
              ) : (
                <p key={i}>{l.text}</p>
              ),
            )}
          </div>
          <button className="text-xs text-muted underline" onClick={() => setAnswer(null)}>
            Clear
          </button>
        </div>
      )}
      <div className="relative mt-5 flex flex-wrap justify-center gap-2">
        <Link href="/customers/new" className="pill px-3 py-2 text-xs">
          <UserPlus size={15} /> Add customer
        </Link>
        <Link href="/reports" className="pill px-3 py-2 text-xs">
          <ChartColumn size={15} /> Get reports
        </Link>
        <button onClick={() => ask("overdue customers")} className="pill px-3 py-2 text-xs">
          <AlertTriangle size={15} /> Overdue list
        </button>
      </div>
      <form
        className="relative mt-4 rounded-3xl bg-white p-3 shadow-[var(--shadow-pill)] ring-1 ring-line"
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
      >
        <div className="flex items-center gap-2">
          <input className="flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted" placeholder="Ask me anything" maxLength={300} value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className="text-ink/70 hover:text-brand" aria-label="Send">
            <Send size={18} />
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2">
          {["Today's due", "Gold loans"].map((s) => (
            <button key={s} type="button" onClick={() => ask(s)} className="rounded-xl bg-shell px-2.5 py-1.5 text-xs text-muted hover:text-ink">
              {s}
            </button>
          ))}
          <span className="ml-auto text-xs text-muted">{q.length}/300</span>
        </div>
      </form>
    </section>
  );
}
