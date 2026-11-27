"use client";

import clsx from "clsx";
import { Banknote, Download, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { HealthBadge } from "@/components/status";
import { Avatar, Empty, PageHeader, Progress, Segmented } from "@/components/ui";
import { downloadCSV } from "@/lib/csv";
import { fmtDate } from "@/lib/dates";
import { FREQ_LABEL, LOAN_TYPES, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";
import { can } from "@/lib/auth";
import type { LoanType } from "@/lib/types";

type Status = "all" | "active" | "overdue" | "pending" | "closed";

export default function LoansPage() {
  const { db, summaries, customer, me } = useStore();
  const [q, setQ] = useState("");
  const [type, setType] = useState<LoanType | "all">("all");
  const [status, setStatus] = useState<Status>("all");

  const term = q.trim().toLowerCase();
  const all = db.loans.map((l) => ({ l, s: summaries[l.id], c: customer(l.customerId) }));
  const count = (st: Status) => all.filter(({ l, s }) => match(st, l.status, s.health)).length;
  const list = all.filter(({ l, s, c }) => {
    if (type !== "all" && l.type !== type) return false;
    if (!match(status, l.status, s.health)) return false;
    if (term && ![l.code, c?.name ?? "", c?.phone ?? "", l.asset?.details["Reg. No"] ?? ""].some((v) => v.toLowerCase().includes(term))) return false;
    return true;
  });

  const totals = list.reduce((t, { l, s }) => ({ principal: t.principal + l.principal, outstanding: t.outstanding + s.outstanding, overdue: t.overdue + s.overdueAmount }), {
    principal: 0,
    outstanding: 0,
    overdue: 0,
  });

  return (
    <>
      <PageHeader
        title="Loans"
        subtitle={`${list.length} loans · ${inr(totals.principal)} principal · ${inr(totals.outstanding)} outstanding · ${inr(totals.overdue)} overdue`}
        actions={
          <>
            <button
              className="btn-ghost"
              onClick={() =>
                downloadCSV(
                  "loans.csv",
                  list.map(({ l, s, c }) => ({
                    "Loan No": l.code,
                    Customer: c?.name,
                    Phone: c?.phone,
                    Type: LOAN_TYPES[l.type].label,
                    Principal: l.principal,
                    "Rate %": l.rate,
                    Method: l.method,
                    Frequency: l.frequency,
                    Tenure: l.tenure,
                    EMI: s.emi,
                    "Start date": l.startDate,
                    Paid: s.paid,
                    Outstanding: s.outstanding,
                    Overdue: s.overdueAmount,
                    "Days overdue": s.maxDaysOverdue,
                    Status: s.health,
                  })),
                )
              }
            >
              <Download size={16} /> Export
            </button>
            {can(me?.role, "createLoan") && (
              <Link href="/loans/new" className="btn-primary">
                <Plus size={16} /> New Loan
              </Link>
            )}
          </>
        }
      />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {(["all", ...Object.keys(LOAN_TYPES)] as (LoanType | "all")[]).map((t) => (
          <button key={t} onClick={() => setType(t)} className={clsx("pill shrink-0", type === t && "pill-active")}>
            {t !== "all" && <span className="size-2 rounded-full" style={{ background: LOAN_TYPES[t].color }} />}
            {t === "all" ? "All types" : LOAN_TYPES[t].label}
            <span className="text-xs text-muted">{t === "all" ? db.loans.length : db.loans.filter((l) => l.type === t).length}</span>
          </button>
        ))}
      </div>

      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-10" placeholder="Loan no, customer, phone, vehicle no…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented
          value={status}
          onChange={setStatus}
          options={(["all", "active", "overdue", "pending", "closed"] as Status[]).map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: count(s) }))}
        />
      </div>

      <div className="card overflow-x-auto p-2">
        {list.length === 0 ? (
          <Empty icon={<Banknote size={22} />} title="No loans match" />
        ) : (
          <table className="w-full min-w-[900px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="px-3 py-3 font-medium">Loan</th>
                <th className="px-3 py-3 font-medium">Customer</th>
                <th className="px-3 py-3 text-right font-medium">Principal</th>
                <th className="px-3 py-3 text-right font-medium">EMI</th>
                <th className="px-3 py-3 font-medium">Repaid</th>
                <th className="px-3 py-3 font-medium">Next due</th>
                <th className="px-3 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map(({ l, s, c }) => (
                <tr key={l.id} className="border-t border-line/70 hover:bg-shell/60">
                  <td className="px-3 py-3">
                    <Link href={`/loans/${l.id}`} className="flex items-center gap-2.5">
                      <span className="size-2.5 rounded-full" style={{ background: LOAN_TYPES[l.type].color }} />
                      <span>
                        <span className="block font-medium">{l.code}</span>
                        <span className="text-xs text-muted">{LOAN_TYPES[l.type].label}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <Link href={`/customers/${c?.id}`} className="flex items-center gap-2.5">
                      <Avatar name={c?.name ?? "?"} photo={c?.photo} size={32} />
                      {c?.name}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-right">{inr(l.principal)}</td>
                  <td className="px-3 py-3 text-right">
                    {inr(s.emi)}
                    <span className="block text-xs text-muted">
                      {FREQ_LABEL[l.frequency]} × {l.tenure}
                    </span>
                  </td>
                  <td className="w-40 px-3 py-3">
                    <Progress value={s.progress} tone={s.health === "overdue" ? "red" : "green"} />
                    <span className="mt-1 block text-xs text-muted">
                      {s.paidCount}/{l.tenure} · {inr(s.outstanding)} left
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs">{s.nextDue && l.status === "active" ? fmtDate(s.nextDue.dueDate) : "—"}</td>
                  <td className="px-3 py-3">
                    <HealthBadge s={s} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function match(st: Status, loanStatus: string, health: string) {
  if (st === "all") return true;
  if (st === "overdue") return health === "overdue";
  if (st === "active") return loanStatus === "active";
  return loanStatus === st;
}
