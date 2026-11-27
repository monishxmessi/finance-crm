"use client";

import { Banknote, Building2, CreditCard, FileText, LocateFixed, MessageCircle, Printer, QrCode, Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { currentPosition, mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";
import type { Location, Payment, PaymentSettings, PayMode } from "@/lib/types";
import { LOGO } from "@/lib/brand";
import { upiLink } from "@/lib/upi";
import { QRCode } from "./QRCode";
import { celebrate } from "./Effects";
import { CountUp } from "./CountUp";
import { Field, Modal } from "./ui";

export const PAY_MODES: { value: PayMode; label: string; icon: typeof Banknote }[] = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "upi", label: "UPI / QR", icon: QrCode },
  { value: "bank", label: "Bank", icon: Building2 },
  { value: "cheque", label: "Cheque", icon: FileText },
  { value: "card", label: "Card", icon: CreditCard },
];

export const PAY_LABEL: Record<PayMode, string> = { cash: "Cash", upi: "UPI", bank: "Bank transfer", cheque: "Cheque", card: "Card" };

const REF_LABEL: Partial<Record<PayMode, string>> = { upi: "UPI transaction ID / UTR", bank: "NEFT / IMPS UTR", cheque: "Cheque no & bank", card: "Card approval code" };

export function whatsappLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function PaymentModal({ loanId, open, onClose, initialMode = "cash" }: { loanId?: string; open: boolean; onClose: () => void; initialMode?: PayMode }) {
  const { db, summaries, customer, addPayment, today, me } = useStore();
  const activeLoans = db.loans.filter((l) => l.status === "active");
  const [selected, setSelected] = useState(loanId ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [mode, setMode] = useState<PayMode>("cash");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [by, setBy] = useState("Office");
  const [gps, setGps] = useState<Location | undefined>();
  const [gpsMsg, setGpsMsg] = useState("");
  const [done, setDone] = useState<Payment | null>(null);

  const loan = db.loans.find((l) => l.id === selected);
  const s = loan ? summaries[loan.id] : undefined;
  const c = loan ? customer(loan.customerId) : undefined;

  useEffect(() => {
    if (!open) return;
    setSelected(loanId ?? "");
    setDone(null);
    setDate(today);
    setNote("");
    setReference("");
    setBy(me?.name ?? "Office");
    setMode(initialMode);
    setGps(undefined);
    setGpsMsg("");
  }, [open, loanId, today, initialMode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!s) return;
    const suggested = s.overdueAmount > 0 ? s.overdueAmount : s.nextDue ? s.nextDue.amount - s.nextDue.paid : 0;
    setAmount(suggested ? String(suggested) : "");
  }, [selected, s?.overdueAmount, s?.nextDue?.no]); // eslint-disable-line react-hooks/exhaustive-deps

  const captureGps = async () => {
    setGpsMsg("Getting location…");
    try {
      setGps(await currentPosition());
      setGpsMsg("");
    } catch (e) {
      setGpsMsg((e as Error).message);
    }
  };

  const save = () => {
    if (!loan || !Number(amount)) return;
    const p = addPayment({ loanId: loan.id, amount: Math.round(Number(amount)), date, mode, reference: reference.trim() || undefined, note: note || undefined, collectedBy: by || undefined, location: gps });
    setDone(p);
    celebrate();
  };

  if (done && loan && c) {
    const msg = `Payment received ✅\nReceipt: ${done.receiptNo}\nCustomer: ${c.name}\nLoan: ${loan.code}\nAmount: ${inr(done.amount)} (${PAY_LABEL[done.mode]}${done.reference ? ` · Ref ${done.reference}` : ""})\nDate: ${fmtDate(done.date)}\nThank you!`;
    return (
      <Modal open={open} onClose={onClose} title="Payment recorded">
        <div className="flex flex-col items-center py-2 text-center">
          <svg viewBox="0 0 52 52" className="anim-pop size-16 text-paid" aria-hidden>
            <circle cx="26" cy="26" r="24" fill="currentColor" opacity="0.14" />
            <circle cx="26" cy="26" r="18" fill="currentColor" />
            <path d="M17 27l6 6 12-13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="anim-draw" />
          </svg>
          <p className="mt-3 text-3xl font-semibold">
            <CountUp value={done.amount} format={(n) => inr(n)} duration={900} />
          </p>
          <p className="text-sm text-muted">
            {done.receiptNo} · {c.name} · {loan.code}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <a className="btn-primary bg-none bg-[#25d366]" href={whatsappLink(c.phone, msg)} target="_blank" rel="noreferrer">
            <MessageCircle size={16} /> WhatsApp receipt
          </a>
          <Link className="btn-ghost" href={`/receipt/${done.id}`} onClick={onClose}>
            <Printer size={16} /> View receipt
          </Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="Collect payment">
      <div className="space-y-3">
        {!loanId && (
          <Field label="Loan">
            <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option value="">Select customer / loan…</option>
              {activeLoans.map((l) => (
                <option key={l.id} value={l.id}>
                  {customer(l.customerId)?.name} — {l.code} ({LOAN_TYPES[l.type].label})
                </option>
              ))}
            </select>
          </Field>
        )}
        {s && (
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-shell p-3 text-center text-xs">
            <div>
              <p className="text-muted">EMI</p>
              <p className="font-semibold">{inr(s.emi)}</p>
            </div>
            <div>
              <p className="text-muted">Overdue</p>
              <p className="font-semibold text-overdue">{inr(s.overdueAmount)}</p>
            </div>
            <div>
              <p className="text-muted">Outstanding</p>
              <p className="font-semibold">{inr(s.outstanding)}</p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (₹)">
            <input className="input text-lg font-semibold" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
          </Field>
          <Field label="Date">
            <input className="input" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Payment mode">
          <div className="grid grid-cols-5 gap-1.5">
            {PAY_MODES.map(({ value: m, label, icon: Icon }) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium ring-1 transition ${mode === m ? "bg-brand text-white ring-brand shadow-[var(--shadow-lift)]" : "ring-line hover:bg-shell"}`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </Field>
        <PayPanel
          mode={mode}
          pay={db.settings?.payment ?? {}}
          amount={Number(amount) || 0}
          note={loan ? `${loan.code} ${c?.name ?? ""}` : undefined}
          phone={c?.phone}
          customerName={c?.name}
          onClose={onClose}
        />
        {REF_LABEL[mode] && (
          <Field label={REF_LABEL[mode]!}>
            <input className="input" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Optional, helps reconcile" />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Collected by">
            <input className="input" value={by} onChange={(e) => setBy(e.target.value)} />
          </Field>
          <Field label="Note">
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </Field>
        </div>
        <div className="flex items-center justify-between rounded-2xl bg-shell px-3 py-2 text-xs">
          {gps ? (
            <a href={mapsLink(gps)} target="_blank" rel="noreferrer" className="text-brand-deep underline">
              📍 Collected at {gps.lat?.toFixed(4)}, {gps.lng?.toFixed(4)}
            </a>
          ) : (
            <span className="text-muted">{gpsMsg || "Field visit? Save where this was collected."}</span>
          )}
          <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={captureGps}>
            <LocateFixed size={14} /> GPS
          </button>
        </div>
        <button className="btn-primary w-full py-3" disabled={!loan || !Number(amount)} onClick={save}>
          Save payment {Number(amount) ? inr(Number(amount)) : ""}
        </button>
      </div>
    </Modal>
  );
}

/** Method-specific help: live UPI QR with amount, bank details, or a hint to set them up. */
function PayPanel({
  mode,
  pay,
  amount,
  note,
  phone,
  customerName,
  onClose,
}: {
  mode: PayMode;
  pay: PaymentSettings;
  amount: number;
  note?: string;
  phone?: string;
  customerName?: string;
  onClose: () => void;
}) {
  if (mode === "upi") {
    const link = upiLink(pay, amount, note);
    if (!link && !pay.qrImage) return <SetupHint text="Add your UPI ID (or upload your shop QR) to show a scan-to-pay QR here." onClose={onClose} />;
    const request = `Dear ${customerName ?? "customer"}, please pay ${inr(amount)} by UPI to ${pay.upiId ?? "our UPI"}${pay.payeeName ? ` (${pay.payeeName})` : ""}${note ? ` for ${note.split(" ")[0]}` : ""}. Share the transaction ID after paying. Thank you!`;
    return (
      <div className="anim-pop flex flex-col items-center rounded-3xl bg-gradient-to-b from-shell to-white p-4 ring-1 ring-line">
        <div className="rounded-2xl bg-white p-2 shadow-[var(--shadow-soft)] ring-1 ring-gold/40">
          {link ? <QRCode value={link} size={196} logo={LOGO} /> : <img src={pay.qrImage} alt="Shop UPI QR" className="size-[196px] object-contain" />}
        </div>
        <p className="mt-3 text-2xl font-semibold tracking-tight">{amount ? inr(amount) : "Any amount"}</p>
        <p className="text-xs text-muted">
          {pay.payeeName || "Scan with any UPI app"}
          {pay.upiId ? ` · ${pay.upiId}` : ""}
        </p>
        <p className="mt-1 text-[11px] text-muted">GPay · PhonePe · Paytm · BHIM · any bank app</p>
        {!link && <p className="mt-1 text-[11px] text-amber-700">Shop QR has no amount: customer types {inr(amount)}</p>}
        {phone && pay.upiId && (
          <a className="btn-ghost mt-3 py-2 text-xs" href={whatsappLink(phone, request)} target="_blank" rel="noreferrer">
            <MessageCircle size={14} /> Send payment request on WhatsApp
          </a>
        )}
      </div>
    );
  }
  if (mode === "bank") {
    if (!pay.accountNo) return <SetupHint text="Add your bank account details to show them here for transfers." onClose={onClose} />;
    const rows: [string, string | undefined][] = [
      ["Account name", pay.accountName],
      ["Account no", pay.accountNo],
      ["IFSC", pay.ifsc],
      ["Bank", [pay.bankName, pay.branch].filter(Boolean).join(", ")],
    ];
    const text = `Bank details for payment of ${inr(amount)}:\n${rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")}`;
    return (
      <div className="anim-pop rounded-2xl bg-shell p-3 text-sm ring-1 ring-line">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 py-0.5">
              <span className="text-muted">{k}</span>
              <span className="text-right font-medium">{v}</span>
            </div>
          ))}
        {phone && (
          <a className="btn-ghost mt-2 w-full py-2 text-xs" href={whatsappLink(phone, text)} target="_blank" rel="noreferrer">
            <MessageCircle size={14} /> Send bank details on WhatsApp
          </a>
        )}
      </div>
    );
  }
  return null;
}

function SetupHint({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-amber-400/15 px-3 py-2.5 text-xs text-amber-800">
      <span className="flex-1">{text}</span>
      <Link href="/settings#payments" onClick={onClose} className="btn-ghost shrink-0 px-3 py-1.5 text-xs">
        <Settings size={13} /> Set up
      </Link>
    </div>
  );
}
