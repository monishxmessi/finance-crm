"use client";

import { ArrowLeft, MessageCircle, Printer } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { PAY_LABEL, whatsappLink } from "@/components/PaymentModal";
import { IS_DEMO } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";
import { BRAND, LOGO } from "@/lib/brand";

function words(n: number): string {
  const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x: number) => (x < 20 ? a[x] : `${b[Math.floor(x / 10)]}${x % 10 ? " " + a[x % 10] : ""}`);
  const three = (x: number) => (x >= 100 ? `${a[Math.floor(x / 100)]} Hundred${x % 100 ? " " + two(x % 100) : ""}` : two(x));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const cr = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const th = Math.floor((n % 1e5) / 1e3);
  const rest = n % 1e3;
  if (cr) parts.push(`${three(cr)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (th) parts.push(`${two(th)} Thousand`);
  if (rest) parts.push(three(rest));
  return parts.join(" ");
}

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { db, summaries, customer } = useStore();
  const p = db.payments.find((x) => x.id === id);
  if (!p) return <p className="p-10 text-center text-muted">Receipt not found</p>;
  const loan = db.loans.find((l) => l.id === p.loanId)!;
  const c = customer(loan.customerId)!;
  const s = summaries[loan.id];
  const biz = db.settings ?? { name: BRAND.name, address: "", phone: BRAND.phones.join(" / ") };

  const msg = `Payment received ✅\nReceipt: ${p.receiptNo}\nCustomer: ${c.name}\nLoan: ${loan.code}\nAmount: ${inr(p.amount)}\nDate: ${fmtDate(p.date)}\nBalance: ${inr(s.outstanding)}\n— ${biz.name}`;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={() => router.back()}>
          <ArrowLeft size={16} /> Back
        </button>
        <a className="btn-ghost ml-auto" href={whatsappLink(c.phone, msg)} target="_blank" rel="noreferrer">
          <MessageCircle size={16} /> WhatsApp
        </a>
        {!IS_DEMO && (
          <button className="btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> Print / PDF
          </button>
        )}
      </div>

      <div className="card p-8 print:shadow-none">
        <div className="flex items-start justify-between gap-4 border-b border-dashed border-line pb-5">
          <div className="flex items-center gap-3">
            <img src={LOGO} alt="" className="size-16 rounded-xl object-contain ring-1 ring-gold/50" />
            <div>
            <p className="text-2xl font-semibold text-brand-deep">{biz.name}</p>
            {biz.name === BRAND.name && <p className="text-sm font-medium text-gold-deep">{BRAND.tamil}</p>}
            {biz.address ? <p className="text-sm text-muted">{biz.address}</p> : <p className="text-sm italic text-muted">{BRAND.tagline}</p>}
            {biz.phone && <p className="text-sm text-muted">📞 {biz.phone}</p>}
            {biz.gstin && <p className="text-xs text-muted">GSTIN {biz.gstin}</p>}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-muted">Payment receipt</p>
            <p className="text-lg font-semibold">{p.receiptNo}</p>
            <p className="text-sm text-muted">{fmtDate(p.date)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 py-5 text-sm">
          <div>
            <p className="text-xs text-muted">Received from</p>
            <p className="font-medium">{c.name}</p>
            <p className="text-muted">
              {c.code} · {c.phone}
            </p>
            <p className="text-muted">
              {c.area}, {c.city}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted">Towards</p>
            <p className="font-medium">{LOAN_TYPES[loan.type].label}</p>
            <p className="text-muted">{loan.code}</p>
            <p className="text-muted">Paid by: {PAY_LABEL[p.mode]}</p>
            {p.reference && <p className="text-muted">Ref: {p.reference}</p>}
          </div>
        </div>

        <div className="rounded-2xl bg-shell p-5 text-center">
          <p className="text-xs text-muted">Amount received</p>
          <p className="text-4xl font-semibold tracking-tight">{inr(p.amount)}</p>
          <p className="mt-1 text-xs text-muted">Rupees {words(Math.round(p.amount))} only</p>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 text-center text-sm">
          <div>
            <p className="text-xs text-muted">Loan amount</p>
            <p className="font-medium">{inr(loan.principal)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Total paid</p>
            <p className="font-medium">{inr(s.paid)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Balance</p>
            <p className="font-medium">{inr(s.outstanding)}</p>
          </div>
        </div>

        {p.note && <p className="mt-4 text-sm text-muted">Note: {p.note}</p>}

        <div className="mt-12 flex items-end justify-between text-xs text-muted">
          <p>{p.collectedBy ? `Collected by ${p.collectedBy}` : ""}</p>
          <p className="border-t border-line pt-1">Authorised signature</p>
        </div>
      </div>
    </div>
  );
}
