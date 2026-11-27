"use client";

import { useParams } from "next/navigation";
import { DocShell } from "@/components/DocShell";
import { fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";

export default function StatementPage() {
  const { id } = useParams<{ id: string }>();
  const { db, summaries, customer, loansOf, today } = useStore();
  const c = customer(id);
  if (!c) return <p className="p-10 text-center text-muted">Customer not found</p>;
  const loans = loansOf(c.id).filter((l) => l.status !== "pending");
  const totals = loans.reduce((t, l) => ({ payable: t.payable + summaries[l.id].totalPayable, paid: t.paid + summaries[l.id].paid, due: t.due + summaries[l.id].outstanding }), { payable: 0, paid: 0, due: 0 });
  const text = `Account statement from ${db.settings?.name ?? ""} for ${c.name} (${c.code}) as on ${fmtDate(today)}:\n${loans
    .map((l) => `${l.code} ${LOAN_TYPES[l.type].label}: paid ${inr(summaries[l.id].paid)}, balance ${inr(summaries[l.id].outstanding)}`)
    .join("\n")}\nTotal balance: ${inr(totals.due)}`;

  return (
    <DocShell title="Account statement" number={c.code} date={`As on ${fmtDate(today)}`} share={{ phone: c.phone, text }}>
      <div className="grid gap-1 sm:grid-cols-2">
        <p>
          <span className="text-[#6b7280]">Customer: </span>
          <b>{c.name}</b>
        </p>
        <p>
          <span className="text-[#6b7280]">Phone: </span>
          {c.phone}
        </p>
        <p className="sm:col-span-2">
          <span className="text-[#6b7280]">Address: </span>
          {[c.address, c.area, c.city, c.pincode].filter(Boolean).join(", ")}
        </p>
      </div>

      {loans.length === 0 && <p className="mt-6 text-center text-[#6b7280]">No loans</p>}
      {loans.map((l) => {
        const s = summaries[l.id];
        const pays = db.payments.filter((p) => p.loanId === l.id).sort((a, b) => a.date.localeCompare(b.date));
        let bal = s.totalPayable;
        return (
          <section key={l.id} className="mt-6 break-inside-avoid">
            <h2 className="mb-2 flex flex-wrap justify-between gap-2 font-semibold text-[#0f1f4b]">
              <span>
                {l.code} · {LOAN_TYPES[l.type].label}
              </span>
              <span className="text-xs font-normal text-[#6b7280]">
                {inr(l.principal)} @ {l.rate}% · {l.status === "closed" ? "Closed" : `${s.paidCount}/${l.tenure} paid`}
              </span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f3f4f6] text-left">
                    <th className="px-2 py-1.5 font-medium">Date</th>
                    <th className="px-2 py-1.5 font-medium">Particulars</th>
                    <th className="px-2 py-1.5 text-right font-medium">Debit</th>
                    <th className="px-2 py-1.5 text-right font-medium">Credit</th>
                    <th className="px-2 py-1.5 text-right font-medium">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-[#e5e7eb]">
                    <td className="px-2 py-1.5">{fmtDate(l.startDate)}</td>
                    <td className="px-2 py-1.5">Loan disbursed (principal + interest payable)</td>
                    <td className="px-2 py-1.5 text-right">{inr(s.totalPayable)}</td>
                    <td className="px-2 py-1.5 text-right" />
                    <td className="px-2 py-1.5 text-right">{inr(bal)}</td>
                  </tr>
                  {pays.map((p) => {
                    bal -= p.amount;
                    return (
                      <tr key={p.id} className="border-b border-[#e5e7eb]">
                        <td className="px-2 py-1.5">{fmtDate(p.date)}</td>
                        <td className="px-2 py-1.5">
                          Payment {p.receiptNo} ({p.mode.toUpperCase()}
                          {p.reference ? ` · ${p.reference}` : ""})
                        </td>
                        <td className="px-2 py-1.5 text-right" />
                        <td className="px-2 py-1.5 text-right">{inr(p.amount)}</td>
                        <td className="px-2 py-1.5 text-right">{inr(Math.max(0, bal))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {s.overdueAmount > 0 && <p className="mt-1.5 text-xs text-[#d02b2b]">Overdue: {inr(s.overdueAmount)} ({s.maxDaysOverdue} days)</p>}
          </section>
        );
      })}

      <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl bg-[#f3f4f6] p-4 text-center">
        <div>
          <p className="text-xs text-[#6b7280]">Total payable</p>
          <p className="font-semibold">{inr(totals.payable)}</p>
        </div>
        <div>
          <p className="text-xs text-[#6b7280]">Total paid</p>
          <p className="font-semibold">{inr(totals.paid)}</p>
        </div>
        <div>
          <p className="text-xs text-[#6b7280]">Balance due</p>
          <p className="font-semibold text-[#0f1f4b]">{inr(totals.due)}</p>
        </div>
      </div>
      <p className="mt-4 text-center text-[11px] text-[#6b7280]">This is a computer-generated statement.</p>
    </DocShell>
  );
}
