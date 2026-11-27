"use client";

import clsx from "clsx";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Download, Plus, Trash2, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { PAY_LABEL } from "@/components/PaymentModal";
import { Card, Field, PageHeader, Segmented, Stat, confirmDialog } from "@/components/ui";
import { can } from "@/lib/auth";
import { downloadCSV } from "@/lib/csv";
import { addDays, addMonths, fmtDate, parseISO } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";
import type { ExpenseCategory, PayMode } from "@/lib/types";
import { EXPENSE_LABEL } from "@/lib/accounts";


type ModeFilter = "all" | "cash" | "digital";
interface Entry {
  key: string;
  date: string;
  kind: "in" | "out";
  label: string;
  sub: string;
  amount: number;
  mode?: PayMode;
}

export default function AccountsPage() {
  const { db, summaries, customer, today, addExpense, deleteExpense, me } = useStore();
  const [date, setDate] = useState(today);
  const [mode, setMode] = useState<ModeFilter>("all");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [form, setForm] = useState({ kind: "expense" as "expense" | "capital" | "drawing", date: today, category: "fuel" as ExpenseCategory, amount: "", mode: "cash" as PayMode, note: "" });
  const allMoney = useMemo(() => db.expenses ?? [], [db.expenses]);
  const expenses = allMoney.filter((e) => (e.kind ?? "expense") === "expense");

  /** Every money movement as a ledger entry. Disbursements have no recorded mode, so they show only under "All". */
  const entries = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    for (const p of db.payments) {
      const l = db.loans.find((x) => x.id === p.loanId);
      out.push({ key: p.id, date: p.date, kind: "in", label: `Collection · ${l ? customer(l.customerId)?.name : ""}`, sub: `${p.receiptNo} · ${l?.code ?? ""}`, amount: p.amount, mode: p.mode });
    }
    for (const l of db.loans) {
      if (l.status === "pending") continue;
      const c = customer(l.customerId)?.name;
      out.push({ key: `d-${l.id}`, date: l.startDate, kind: "out", label: `Loan disbursed · ${c}`, sub: `${l.code} · ${LOAN_TYPES[l.type].label}`, amount: l.principal });
      if (l.processingFee) out.push({ key: `f-${l.id}`, date: l.startDate, kind: "in", label: `Processing fee · ${c}`, sub: l.code, amount: l.processingFee });
    }
    for (const e of allMoney)
      out.push({
        key: e.id,
        date: e.date,
        kind: e.kind === "capital" ? "in" : "out",
        label: e.kind === "capital" ? "Capital added" : e.kind === "drawing" ? "Owner withdrawal" : `Expense · ${EXPENSE_LABEL[e.category]}`,
        sub: [e.note, e.by].filter(Boolean).join(" · "),
        amount: e.amount,
        mode: e.mode,
      });
    return out;
  }, [db.payments, db.loans, allMoney, customer]);

  const match = (e: Entry) => mode === "all" || (mode === "cash" ? e.mode === "cash" : !!e.mode && e.mode !== "cash");
  const filtered = entries.filter(match);
  const net = (list: Entry[]) => list.reduce((s, e) => s + (e.kind === "in" ? e.amount : -e.amount), 0);
  const opening = net(filtered.filter((e) => e.date < date));
  const day = filtered.filter((e) => e.date === date).sort((a, b) => a.kind.localeCompare(b.kind));
  const dayIn = day.filter((e) => e.kind === "in").reduce((s, e) => s + e.amount, 0);
  const dayOut = day.filter((e) => e.kind === "out").reduce((s, e) => s + e.amount, 0);

  // Monthly P&L: interest share of collections + fees − expenses
  const pnl = (ym: string) => {
    const pays = db.payments.filter((p) => p.date.startsWith(ym));
    const interest = pays.reduce((s, p) => {
      const sm = summaries[p.loanId];
      return sm && sm.totalPayable ? s + (p.amount * sm.totalInterest) / sm.totalPayable : s;
    }, 0);
    const fees = db.loans.filter((l) => l.status !== "pending" && l.startDate.startsWith(ym)).reduce((s, l) => s + l.processingFee, 0);
    const exp = expenses.filter((e) => e.date.startsWith(ym)).reduce((s, e) => s + e.amount, 0);
    return { interest, fees, exp, net: interest + fees - exp, collected: pays.reduce((s, p) => s + p.amount, 0) };
  };
  const cur = pnl(month);
  const months = Array.from({ length: 6 }, (_, i) => addMonths(`${month}-01`, i - 5).slice(0, 7));
  const monthExp = expenses.filter((e) => e.date.startsWith(month));
  const byCat = (Object.keys(EXPENSE_LABEL) as ExpenseCategory[])
    .map((k) => ({ k, amount: monthExp.filter((e) => e.category === k).reduce((s, e) => s + e.amount, 0) }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const maxCat = Math.max(1, ...byCat.map((x) => x.amount));
  const monthLabel = (ym: string) => parseISO(`${ym}-01`).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });

  const saveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.round(Number(form.amount));
    if (!amount) return;
    addExpense({ kind: form.kind, date: form.date, category: form.kind === "expense" ? form.category : "other", amount, mode: form.mode, note: form.note.trim() || undefined });
    setForm({ ...form, amount: "", note: "" });
  };

  return (
    <>
      <PageHeader
        title="Accounts"
        subtitle="Daily cash book, expenses and profit"
        actions={
          <button
            className="btn-ghost"
            onClick={() =>
              downloadCSV(
                `cashbook_${date}.csv`,
                day.map((e) => ({ Date: e.date, Type: e.kind === "in" ? "Receipt" : "Payment", Particulars: e.label, Details: e.sub, Mode: e.mode ? PAY_LABEL[e.mode] : "—", In: e.kind === "in" ? e.amount : "", Out: e.kind === "out" ? e.amount : "" })),
              )
            }
          >
            <Download size={16} /> Export day
          </button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr] xl:gap-5">
        {/* Cash book */}
        <Card className="spot p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-medium">Day book</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full ring-1 ring-line">
                <button className="p-2 text-muted hover:text-ink" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">
                  <ChevronLeft size={16} />
                </button>
                <input type="date" className="bg-transparent text-sm outline-none" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
                <button className="p-2 text-muted hover:text-ink disabled:opacity-30" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} aria-label="Next day">
                  <ChevronRight size={16} />
                </button>
              </div>
              <Segmented
                value={mode}
                onChange={setMode}
                options={[
                  { value: "all", label: "All" },
                  { value: "cash", label: "Cash" },
                  { value: "digital", label: "Bank / UPI" },
                ]}
              />
            </div>
          </div>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Opening", opening, ""],
              ["Received", dayIn, "text-[#0f9a5a]"],
              ["Paid out", dayOut, "text-overdue"],
              ["Closing", opening + dayIn - dayOut, "text-brand-deep"],
            ].map(([k, v, cls], i) => (
              <div key={k as string} className="anim-pop rounded-2xl bg-shell px-3 py-2.5" style={{ "--d": `${i * 70}ms` } as React.CSSProperties}>
                <p className="text-[11px] text-muted">{k}</p>
                <p className={clsx("font-semibold", cls as string)}>{inr(v as number)}</p>
              </div>
            ))}
          </div>
          {mode === "all" && <p className="mb-3 text-[11px] text-muted">Loan disbursements appear under “All” (their payment mode isn&apos;t recorded).</p>}
          <div className="max-h-[440px] divide-y divide-line/70 overflow-y-auto">
            {day.length === 0 && <p className="py-10 text-center text-sm text-muted">No entries on {fmtDate(date)}</p>}
            {day.map((e, i) => (
              <div key={e.key} className="anim-fade-up flex items-center gap-3 py-2.5" style={{ "--d": `${Math.min(i, 12) * 35}ms` } as React.CSSProperties}>
                <span className={clsx("inline-flex size-8 shrink-0 items-center justify-center rounded-full", e.kind === "in" ? "bg-paid/12 text-[#0f9a5a]" : "bg-overdue/10 text-overdue")}>
                  {e.kind === "in" ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{e.label}</span>
                  <span className="block truncate text-xs text-muted">
                    {e.sub}
                    {e.mode ? ` · ${PAY_LABEL[e.mode]}` : ""}
                  </span>
                </span>
                <span className={clsx("whitespace-nowrap text-sm font-semibold", e.kind === "in" ? "text-[#0f9a5a]" : "text-overdue")}>
                  {e.kind === "in" ? "+" : "−"}
                  {inr(e.amount)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Add expense */}
        <Card className="p-5 sm:p-6">
          <h2 className="mb-3 text-xl font-medium">Add entry</h2>
          <form onSubmit={saveExpense} className="space-y-3">
            <Segmented
              value={form.kind}
              onChange={(k) => setForm({ ...form, kind: k })}
              options={[
                { value: "expense", label: "Expense" },
                { value: "capital", label: "Capital in" },
                { value: "drawing", label: "Owner withdrawal" },
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date">
                <input className="input" type="date" max={today} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </Field>
              <Field label="Amount (₹)">
                <input className="input font-semibold" inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/\D/g, "") })} />
              </Field>
            </div>
            {form.kind === "expense" && <Field label="Category">
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.keys(EXPENSE_LABEL) as ExpenseCategory[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setForm({ ...form, category: k })}
                    className={clsx("truncate rounded-xl px-1 py-2 text-[11px] font-medium ring-1 transition", form.category === k ? "bg-brand text-white ring-brand" : "ring-line hover:bg-shell")}
                  >
                    {EXPENSE_LABEL[k]}
                  </button>
                ))}
              </div>
            </Field>}
            <div className="grid grid-cols-2 gap-3">
              <Field label={form.kind === "capital" ? "Received by" : "Paid by"}>
                <select className="input" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as PayMode })}>
                  {(["cash", "upi", "bank", "cheque", "card"] as PayMode[]).map((m) => (
                    <option key={m} value={m}>
                      {PAY_LABEL[m]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Note">
                <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
              </Field>
            </div>
            <button className="btn-primary w-full py-3" disabled={!Number(form.amount)}>
              <Plus size={16} /> {form.kind === "capital" ? "Add capital" : form.kind === "drawing" ? "Record withdrawal" : "Add expense"}
            </button>
            {form.kind !== "expense" && <p className="text-[11px] text-muted">Capital and owner withdrawals change the cash balance but are not counted as profit or loss.</p>}
          </form>
        </Card>
      </div>

      {/* Profit & loss */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 xl:mt-5">
        <h2 className="text-2xl font-medium tracking-tight">Profit & loss</h2>
        <div className="inline-flex items-center rounded-full bg-surface ring-1 ring-line">
          <button className="p-2.5 text-muted hover:text-ink" onClick={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))} aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-28 text-center text-sm">{parseISO(`${month}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
          <button className="p-2.5 text-muted hover:text-ink disabled:opacity-30" disabled={month >= today.slice(0, 7)} onClick={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))} aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Interest earned (est.)" value={inr(cur.interest)} hint={`from ${inr(cur.collected)} collected`} tone="purple" delay={0} />
        <Stat label="Processing fees" value={inr(cur.fees)} tone="blue" delay={60} />
        <Stat label="Expenses" value={inr(cur.exp)} tone="red" delay={120} />
        <Stat label="Net profit" value={inr(cur.net)} tone={cur.net >= 0 ? "green" : "red"} icon={<Wallet size={18} />} delay={180} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:mt-5 xl:gap-5">
        <Card className="p-5 sm:p-6">
          <h3 className="mb-4 text-lg font-medium">Expenses by category</h3>
          {byCat.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No expenses this month</p>
          ) : (
            <div className="space-y-2.5">
              {byCat.map((x, i) => (
                <div key={x.k} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate text-muted">{EXPENSE_LABEL[x.k]}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-shell">
                    <span className="anim-bar block h-full rounded-full bg-brand" style={{ width: `${(x.amount / maxCat) * 100}%`, "--d": `${i * 80}ms` } as React.CSSProperties} />
                  </span>
                  <span className="whitespace-nowrap font-medium">{inr(x.amount)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 max-h-64 divide-y divide-line/70 overflow-y-auto">
            {monthExp.map((e) => (
              <div key={e.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block">
                    {EXPENSE_LABEL[e.category]} · {inr(e.amount)}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {fmtDate(e.date)} · {PAY_LABEL[e.mode]}
                    {e.note ? ` · ${e.note}` : ""}
                  </span>
                </span>
                {can(me?.role, "delete") && (
                  <button
                    className="text-muted hover:text-overdue"
                    aria-label="Delete expense"
                    onClick={async () => (await confirmDialog(`Delete ${EXPENSE_LABEL[e.category]} expense of ${inr(e.amount)}?`, { ok: "Delete" })) && deleteExpense(e.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h3 className="mb-4 text-lg font-medium">Last 6 months</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="pb-2 font-medium">Month</th>
                  <th className="pb-2 text-right font-medium">Interest</th>
                  <th className="pb-2 text-right font-medium">Fees</th>
                  <th className="pb-2 text-right font-medium">Expenses</th>
                  <th className="pb-2 text-right font-medium">Net</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => {
                  const r = pnl(m);
                  return (
                    <tr key={m} className={clsx("border-t border-line/70", m === month && "bg-brand/5")}>
                      <td className="py-2">
                        <button className="hover:text-brand" onClick={() => setMonth(m)}>
                          {monthLabel(m)}
                        </button>
                      </td>
                      <td className="py-2 text-right">{inr(r.interest)}</td>
                      <td className="py-2 text-right">{inr(r.fees)}</td>
                      <td className="py-2 text-right">{inr(r.exp)}</td>
                      <td className={clsx("py-2 text-right font-semibold", r.net >= 0 ? "text-[#0f9a5a]" : "text-overdue")}>{inr(r.net)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-muted">Interest is estimated as the interest share of each collection (loan interest ÷ total payable).</p>
        </Card>
      </div>
    </>
  );
}
