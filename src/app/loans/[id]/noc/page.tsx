"use client";

import { useParams } from "next/navigation";
import { DocShell, SignLine } from "@/components/DocShell";
import { fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";

export default function NocPage() {
  const { id } = useParams<{ id: string }>();
  const { db, summaries, customer, today } = useStore();
  const loan = db.loans.find((l) => l.id === id);
  if (!loan) return <p className="p-10 text-center text-muted">Loan not found</p>;
  const c = customer(loan.customerId)!;
  const s = summaries[loan.id];
  const biz = db.settings?.name || "the Lender";
  const lastPay = db.payments.filter((p) => p.loanId === loan.id).sort((a, b) => b.date.localeCompare(a.date))[0];
  const closedOn = lastPay?.date ?? today;
  const settled = s.outstanding === 0;
  const text = `${biz}: No-objection certificate for ${loan.code}. Your ${LOAN_TYPES[loan.type].label} of ${inr(loan.principal)} is ${settled ? "fully repaid" : "closed"}. Thank you, ${c.name}!`;
  return (
    <DocShell title="No-objection certificate" number={`NOC/${loan.code}`} date={fmtDate(today)} share={{ phone: c.phone, text }}>
      <p className="mt-2">To whomsoever it may concern,</p>
      <p className="mt-4">
        This is to certify that <b>{c.name}</b> (customer ID {c.code}), residing at {[c.address, c.area, c.city].filter(Boolean).join(", ")}, had availed a{" "}
        <b>{LOAN_TYPES[loan.type].label}</b> of <b>{inr(loan.principal)}</b> from {biz} under loan account <b>{loan.code}</b> on {fmtDate(loan.startDate)}.
      </p>
      <p className="mt-4">
        {settled ? (
          <>
            The loan has been <b>fully repaid</b>, with a total of {inr(s.paid)} received, the last payment on {fmtDate(closedOn)}. There are no dues outstanding against this account.
          </>
        ) : (
          <>The loan account has been closed by {biz}.</>
        )}
      </p>
      {loan.asset && (
        <p className="mt-4">
          The pledged security, <b>{loan.asset.description || loan.asset.kind}</b>
          {loan.asset.details["Reg. No"] ? ` (Reg. No ${loan.asset.details["Reg. No"]})` : ""}, has been <b>released</b> to the borrower, and {biz} has no lien or claim on it.
        </p>
      )}
      <p className="mt-4">{biz} has no objection to the borrower dealing with the above in any manner.</p>
      <div className="mt-10 grid grid-cols-2 gap-6">
        <div />
        <SignLine label={`For ${biz}`} name="Authorised signatory" />
      </div>
    </DocShell>
  );
}
