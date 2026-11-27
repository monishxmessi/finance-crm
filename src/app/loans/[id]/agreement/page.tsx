"use client";

import { useParams } from "next/navigation";
import { DocShell, SignLine } from "@/components/DocShell";
import { fmtDate } from "@/lib/dates";
import { FREQ_LABEL, FREQ_UNIT, LOAN_TYPES, dueDate, inr } from "@/lib/finance";
import { mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";

export default function AgreementPage() {
  const { id } = useParams<{ id: string }>();
  const { db, summaries, customer } = useStore();
  const loan = db.loans.find((l) => l.id === id);
  if (!loan) return <p className="p-10 text-center text-muted">Loan not found</p>;
  const c = customer(loan.customerId)!;
  const s = summaries[loan.id];
  const biz = db.settings?.name || "the Lender";
  const a = loan.asset;
  const rows: [string, string][] = [
    ["Loan type", LOAN_TYPES[loan.type].label],
    ["Loan amount", inr(loan.principal)],
    ["Interest", `${loan.rate}% per annum (${loan.method === "flat" ? "flat rate" : "reducing balance"})`],
    ["Repayment", `${loan.tenure} ${FREQ_LABEL[loan.frequency].toLowerCase()} installments of ${inr(s.emi)}`],
    ["Total interest", inr(s.totalInterest)],
    ["Total payable", inr(s.totalPayable)],
    ["Processing fee", inr(loan.processingFee)],
    ["Amount disbursed", inr(loan.principal - loan.processingFee)],
    ["Disbursement date", fmtDate(loan.startDate)],
    ["First / last installment", `${fmtDate(dueDate(loan.startDate, loan.frequency, 1))} / ${fmtDate(dueDate(loan.startDate, loan.frequency, loan.tenure))}`],
  ];
  return (
    <DocShell title="Loan agreement" number={loan.code} date={fmtDate(loan.startDate)}>
      <p>
        This agreement is made on <b>{fmtDate(loan.startDate)}</b> between <b>{biz}</b> (“the Lender”) and <b>{c.name}</b>, {c.occupation ? `${c.occupation}, ` : ""}residing at{" "}
        {[c.address, c.area, c.city, c.pincode].filter(Boolean).join(", ")} (“the Borrower”), customer ID {c.code}, phone {c.phone}
        {c.aadhaar ? `, Aadhaar ${c.aadhaar}` : ""}
        {c.pan ? `, PAN ${c.pan}` : ""}.
      </p>

      <h2 className="mt-6 mb-2 font-semibold text-[#0f1f4b]">1. Loan details</h2>
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-[#e5e7eb]">
              <td className="w-1/2 py-1.5 pr-3 text-[#6b7280]">{k}</td>
              <td className="py-1.5 font-medium">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {a && (
        <>
          <h2 className="mt-6 mb-2 font-semibold text-[#0f1f4b]">2. Security / collateral</h2>
          <p>
            The Borrower pledges <b>{a.description || a.kind}</b> valued at <b>{inr(a.value)}</b>
            {Object.entries(a.details)
              .filter(([, v]) => v)
              .map(([k, v]) => ` · ${k}: ${v}`)
              .join("")}
            {a.location ? ` · location: ${mapsLink(a.location)}` : ""}. The security will be returned on full repayment of all dues.
          </p>
        </>
      )}

      <h2 className="mt-6 mb-2 font-semibold text-[#0f1f4b]">{a ? "3" : "2"}. Terms</h2>
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>
          The Borrower shall pay each installment of {inr(s.emi)} on or before the due date, every {loan.frequency === "daily" ? "day" : loan.frequency === "weekly" ? "week" : "month"} for {loan.tenure}{" "}
          {FREQ_UNIT[loan.frequency]}.
        </li>
        <li>Payments may be made in cash (against a receipt), by UPI, bank transfer or cheque. Only receipts issued by the Lender are valid proof of payment.</li>
        <li>Delayed installments may attract a late payment charge as per the Lender&apos;s policy, and the Lender may contact the Borrower and the guarantor for recovery.</li>
        <li>The Borrower may close the loan early by paying the outstanding amount as calculated by the Lender on that date.</li>
        {a && <li>If installments remain unpaid for more than 90 days, the Lender may, after written notice, sell the pledged security to recover the dues; any surplus will be returned to the Borrower.</li>}
        <li>The Borrower confirms that the information and documents given are true, and will inform the Lender of any change of address or phone number.</li>
        {c.guarantor && <li>The guarantor, {c.guarantor.name}, agrees to pay the dues if the Borrower fails to do so.</li>}
      </ol>

      <div className={`mt-8 grid gap-6 ${c.guarantor ? "grid-cols-3" : "grid-cols-2"}`}>
        <SignLine label="Borrower" name={c.name} />
        {c.guarantor && <SignLine label={`Guarantor (${c.guarantor.relation})`} name={c.guarantor.name} />}
        <SignLine label={`For ${biz}`} name="Authorised signatory" />
      </div>
    </DocShell>
  );
}
