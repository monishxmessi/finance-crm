"use client";

import { CheckCircle2, LocateFixed, MessageCircle, Printer } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { currentPosition, mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";
import type { Location, Payment, PayMode } from "@/lib/types";
import { Field, Modal } from "./ui";

export function whatsappLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function PaymentModal({ loanId, open, onClose }: { loanId?: string; open: boolean; onClose: () => void }) {
  const { db, summaries, customer, addPayment, today } = useStore();
  const activeLoans = db.loans.filter((l) => l.status === "active");
  const [selected, setSelected] = useState(loanId ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [mode, setMode] = useState<PayMode>("cash");
  const [note, setNote] = useState("");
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
    setGps(undefined);
    setGpsMsg("");
  }, [open, loanId, today]);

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
    const p = addPayment({ loanId: loan.id, amount: Math.round(Number(amount)), date, mode, note: note || undefined, collectedBy: by || undefined, location: gps });
    setDone(p);
  };

  if (done && loan && c) {
    const msg = `Payment received ✅\nReceipt: ${done.receiptNo}\nCustomer: ${c.name}\nLoan: ${loan.code}\nAmount: ${inr(done.amount)} (${done.mode.toUpperCase()})\nDate: ${fmtDate(done.date)}\nThank you!`;
    return (
      <Modal open={open} onClose={onClose} title="Payment recorded">
        <div className="flex flex-col items-center py-2 text-center">
          <CheckCircle2 size={52} className="text-paid" />
          <p className="mt-3 text-3xl font-semibold">{inr(done.amount)}</p>
          <p className="text-sm text-muted">
            {done.receiptNo} · {c.name} · {loan.code}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <a className="btn-primary bg-none bg-[#25d366]" href={whatsappLink(c.phone, msg)} target="_blank" rel="noreferrer">
            <MessageCircle size={16} /> WhatsApp receipt
          </a>
          <Link className="btn-ghost" href={`/receipt/${done.id}`} onClick={onClose}>
            <Printer size={16} /> Print receipt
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
          <div className="grid grid-cols-4 gap-1.5">
            {(["cash", "upi", "bank", "cheque"] as PayMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-xl py-2 text-xs font-medium uppercase ring-1 transition ${mode === m ? "bg-brand text-white ring-brand" : "ring-line hover:bg-shell"}`}
              >
                {m}
              </button>
            ))}
          </div>
        </Field>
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
