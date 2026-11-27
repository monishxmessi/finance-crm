"use client";

import { Download, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { Card, Field, IS_DEMO, PageHeader, Stat } from "@/components/ui";
import { downloadCSV } from "@/lib/csv";
import { addDays, addMonths, fmtDate, parseISO } from "@/lib/dates";
import { LOAN_TYPES, inr, overdueBucket } from "@/lib/finance";
import { useStore } from "@/lib/store";
import type { LoanType, PayMode } from "@/lib/types";

export default function ReportsPage() {
  const { db, summaries, customer, today } = useStore();
  const [from, setFrom] = useState(today.slice(0, 8) + "01");
  const [to, setTo] = useState(today);
  const [hover, setHover] = useState<number | null>(null);

  const r = useMemo(() => {
    const inRange = (d: string) => d >= from && d <= to;
    const pays = db.payments.filter((p) => inRange(p.date));
    const disbursed = db.loans.filter((l) => l.status !== "pending" && inRange(l.startDate));
    // interest share of each payment = loan's interest / total payable
    const interest = pays.reduce((s, p) => {
      const sm = summaries[p.loanId];
      return sm && sm.totalPayable ? s + (p.amount * sm.totalInterest) / sm.totalPayable : s;
    }, 0);
    const fees = disbursed.reduce((s, l) => s + l.processingFee, 0);

    const byType = (Object.keys(LOAN_TYPES) as LoanType[]).map((t) => {
      const ls = db.loans.filter((l) => l.type === t && l.status === "active");
      return {
        t,
        count: ls.length,
        principal: ls.reduce((s, l) => s + l.principal, 0),
        outstanding: ls.reduce((s, l) => s + summaries[l.id].outstanding, 0),
        overdue: ls.reduce((s, l) => s + summaries[l.id].overdueAmount, 0),
      };
    });

    const aging = ["Current", "1–30 days", "31–60 days", "61–90 days", "90+ days (NPA)"].map((b) => {
      const ls = db.loans.filter((l) => l.status === "active" && overdueBucket(summaries[l.id].maxDaysOverdue) === b);
      return { b, count: ls.length, outstanding: ls.reduce((s, l) => s + summaries[l.id].outstanding, 0) };
    });

    const modes = (["cash", "upi", "bank", "cheque", "card"] as PayMode[]).map((m) => ({ m, amount: pays.filter((p) => p.mode === m).reduce((s, p) => s + p.amount, 0) }));

    const monthStart = today.slice(0, 8) + "01";
    const months = Array.from({ length: 6 }, (_, i) => {
      const start = addMonths(monthStart, i - 5);
      const end = addDays(addMonths(start, 1), -1);
      return {
        label: parseISO(start).toLocaleDateString("en-IN", { month: "short" }),
        amount: db.payments.filter((p) => p.date >= start && p.date <= end).reduce((s, p) => s + p.amount, 0),
      };
    });

    return { pays, disbursed, interest, fees, byType, aging, modes, months, collected: pays.reduce((s, p) => s + p.amount, 0) };
  }, [db, summaries, from, to, today]);

  const max = Math.max(1, ...r.months.map((m) => m.amount));

  const exportDayBook = () =>
    downloadCSV(
      `collections_${from}_to_${to}.csv`,
      r.pays
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((p) => {
          const l = db.loans.find((x) => x.id === p.loanId);
          return { Date: p.date, Receipt: p.receiptNo, Customer: l ? customer(l.customerId)?.name : "", Loan: l?.code, Type: l ? LOAN_TYPES[l.type].label : "", Mode: p.mode, Amount: p.amount, "Collected by": p.collectedBy };
        }),
    );

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={`${fmtDate(from)} – ${fmtDate(to)}`}
        actions={
          <>
            {!IS_DEMO && (
              <button className="btn-ghost no-print" onClick={() => window.print()}>
                <Printer size={16} /> Print
              </button>
            )}
            <button className="btn-primary no-print" onClick={exportDayBook}>
              <Download size={16} /> Day book (Excel)
            </button>
          </>
        }
      />

      <Card className="no-print mb-4 flex flex-wrap items-end gap-3 p-4">
        <Field label="From">
          <input type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To">
          <input type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </Field>
        {[
          ["This month", today.slice(0, 8) + "01", today],
          ["Last 7 days", addDays(today, -6), today],
          ["This year", today.slice(0, 4) + "-01-01", today],
        ].map(([l, f, t]) => (
          <button key={l} className="btn-ghost py-2.5" onClick={() => (setFrom(f), setTo(t))}>
            {l}
          </button>
        ))}
      </Card>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected" value={inr(r.collected)} hint={`${r.pays.length} receipts`} tone="green" />
        <Stat label="Disbursed" value={inr(r.disbursed.reduce((s, l) => s + l.principal, 0))} hint={`${r.disbursed.length} loans`} tone="blue" />
        <Stat label="Interest earned (est.)" value={inr(r.interest)} hint="Interest share of collections" tone="purple" />
        <Stat label="Processing fees" value={inr(r.fees)} tone="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-medium">Monthly collections</h2>
          <p className="mb-4 text-xs text-muted">Last 6 months</p>
          <div className="relative flex h-56 items-end gap-2 border-b border-line" role="img" aria-label="Monthly collections bar chart">
            {r.months.map((m, i) => (
              <div
                key={m.label}
                className="relative flex h-full flex-1 flex-col items-center justify-end"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                {hover === i && (
                  <div className="absolute z-10 -translate-y-1 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg" style={{ bottom: `${(m.amount / max) * 100}%` }}>
                    {m.label}: {inr(m.amount)}
                  </div>
                )}
                <div
                  className="w-full max-w-12 rounded-t-[4px] bg-brand transition-opacity"
                  style={{ height: `${Math.max(1, (m.amount / max) * 100)}%`, opacity: hover === null || hover === i ? 1 : 0.55 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            {r.months.map((m, i) => (
              <div key={m.label} className="flex-1 text-center text-xs text-muted">
                {m.label}
                {i === r.months.length - 1 && <span className="block font-medium text-ink">{inr(m.amount, { compact: true })}</span>}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-medium">Overdue aging</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="pb-2 font-medium">Bucket</th>
                <th className="pb-2 text-right font-medium">Loans</th>
                <th className="pb-2 text-right font-medium">Outstanding</th>
              </tr>
            </thead>
            <tbody>
              {r.aging.map((a) => (
                <tr key={a.b} className="border-t border-line/70">
                  <td className="py-2">{a.b}</td>
                  <td className="py-2 text-right">{a.count}</td>
                  <td className="py-2 text-right">{inr(a.outstanding)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 className="mb-2 mt-5 text-sm font-medium">Collections by mode</h3>
          <div className="grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-5">
            {r.modes.map((m) => (
              <div key={m.m} className="rounded-2xl bg-shell px-2 py-2.5">
                <p className="uppercase text-muted">{m.m}</p>
                <p className="font-medium">{inr(m.amount, { compact: true })}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-2">
          <h2 className="mb-4 text-lg font-medium">Portfolio by loan type (active)</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="pb-2 font-medium">Type</th>
                  <th className="pb-2 text-right font-medium">Loans</th>
                  <th className="pb-2 text-right font-medium">Principal</th>
                  <th className="pb-2 text-right font-medium">Outstanding</th>
                  <th className="pb-2 text-right font-medium">Overdue</th>
                </tr>
              </thead>
              <tbody>
                {r.byType.map((t) => (
                  <tr key={t.t} className="border-t border-line/70">
                    <td className="py-2.5">
                      <span className="mr-2 inline-block size-2 rounded-full" style={{ background: LOAN_TYPES[t.t].color }} />
                      {LOAN_TYPES[t.t].label}
                    </td>
                    <td className="py-2.5 text-right">{t.count}</td>
                    <td className="py-2.5 text-right">{inr(t.principal)}</td>
                    <td className="py-2.5 text-right">{inr(t.outstanding)}</td>
                    <td className="py-2.5 text-right">{t.overdue ? <span className="text-overdue">{inr(t.overdue)}</span> : "—"}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-line font-semibold">
                  <td className="py-2.5">Total</td>
                  <td className="py-2.5 text-right">{r.byType.reduce((s, t) => s + t.count, 0)}</td>
                  <td className="py-2.5 text-right">{inr(r.byType.reduce((s, t) => s + t.principal, 0))}</td>
                  <td className="py-2.5 text-right">{inr(r.byType.reduce((s, t) => s + t.outstanding, 0))}</td>
                  <td className="py-2.5 text-right">{inr(r.byType.reduce((s, t) => s + t.overdue, 0))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
