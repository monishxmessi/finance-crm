"use client";

import clsx from "clsx";
import { CalendarClock, Check, MapPinned, MessageSquareText, PhoneCall, Send, X } from "lucide-react";
import { useEffect, useState } from "react";
import { addDays, fmtDate } from "@/lib/dates";
import { inr } from "@/lib/finance";
import { useStore } from "@/lib/store";
import type { FollowUp, FollowUpType } from "@/lib/types";
import { Badge, Field, Modal, type Tone } from "./ui";

export const FU_META: Record<FollowUpType, { label: string; icon: typeof PhoneCall; tone: Tone }> = {
  call: { label: "Call", icon: PhoneCall, tone: "blue" },
  visit: { label: "Visit", icon: MapPinned, tone: "purple" },
  promise: { label: "Promise to pay", icon: CalendarClock, tone: "amber" },
  reminder: { label: "Reminder sent", icon: Send, tone: "green" },
  note: { label: "Note", icon: MessageSquareText, tone: "gray" },
};

/** Effective status of a promise: open promises past their date count as broken. */
export function promiseState(f: FollowUp, today: string): "open" | "kept" | "broken" | undefined {
  if (f.type !== "promise") return undefined;
  if (f.status === "kept" || f.status === "broken") return f.status;
  return f.promiseDate && f.promiseDate < today ? "broken" : "open";
}

export function FollowUpModal({ loanId, open, onClose }: { loanId?: string; open: boolean; onClose: () => void }) {
  const { addFollowUp, today, summaries } = useStore();
  const [type, setType] = useState<FollowUpType>("call");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(addDays(today, 2));
  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (!open || !loanId) return;
    setType("call");
    setNote("");
    setDate(addDays(today, 2));
    const s = summaries[loanId];
    setAmount(String(s?.overdueAmount || s?.emi || ""));
  }, [open, loanId, today, summaries]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanId) return;
    addFollowUp({ loanId, type, note: note.trim() || undefined, ...(type === "promise" ? { promiseDate: date, promiseAmount: Number(amount) || undefined } : {}) });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Add follow-up">
      <form onSubmit={save} className="space-y-3">
        <div className="grid grid-cols-4 gap-1.5">
          {(["call", "visit", "promise", "note"] as FollowUpType[]).map((t) => {
            const M = FU_META[t];
            return (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={clsx("flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium ring-1 transition", type === t ? "bg-brand text-white ring-brand" : "ring-line hover:bg-shell")}
              >
                <M.icon size={16} />
                {t === "promise" ? "Promise" : M.label}
              </button>
            );
          })}
        </div>
        {type === "promise" && (
          <div className="anim-pop grid grid-cols-2 gap-3">
            <Field label="Will pay on">
              <input className="input" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Amount (₹)">
              <input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
            </Field>
          </div>
        )}
        <Field label={type === "visit" ? "What happened at the visit?" : type === "call" ? "What did the customer say?" : "Note"}>
          <textarea className="input min-h-24" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <button className="btn-primary w-full py-3">Save follow-up</button>
      </form>
    </Modal>
  );
}

/** Timeline of follow-ups for one loan, with keep/break buttons on promises. */
export function FollowUpTimeline({ loanId }: { loanId: string }) {
  const { db, today, updateFollowUp } = useStore();
  const list = (db.followUps ?? []).filter((f) => f.loanId === loanId);
  if (!list.length) return <p className="py-6 text-center text-sm text-muted">No calls, visits or promises recorded yet</p>;
  return (
    <ol className="relative space-y-3 border-l-2 border-line pl-5">
      {list.map((f, i) => {
        const M = FU_META[f.type];
        const ps = promiseState(f, today);
        return (
          <li key={f.id} className="anim-fade-up relative" style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
            <span className="absolute -left-[31px] top-0.5 inline-flex size-5 items-center justify-center rounded-full bg-surface ring-2 ring-line">
              <M.icon size={11} className="text-brand" />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={M.tone}>{M.label}</Badge>
              {ps && <Badge tone={ps === "kept" ? "green" : ps === "broken" ? "red" : "blue"}>{ps === "open" ? "Waiting" : ps === "kept" ? "Kept" : "Broken"}</Badge>}
              <span className="text-xs text-muted">
                {fmtDate(f.createdAt.slice(0, 10))}
                {f.by ? ` · ${f.by}` : ""}
              </span>
            </div>
            {f.type === "promise" && (
              <p className="mt-1 text-sm font-medium">
                {f.promiseAmount ? inr(f.promiseAmount) : "Payment"} by {fmtDate(f.promiseDate)}
              </p>
            )}
            {f.note && <p className="mt-0.5 text-sm text-muted">{f.note}</p>}
            {f.type === "promise" && ps !== "kept" && f.status !== "broken" && (
              <div className="mt-1.5 flex gap-1.5">
                <button className="btn-ghost px-2.5 py-1 text-[11px]" onClick={() => updateFollowUp(f.id, { status: "kept" })}>
                  <Check size={12} /> Kept
                </button>
                <button className="btn-ghost px-2.5 py-1 text-[11px]" onClick={() => updateFollowUp(f.id, { status: "broken" })}>
                  <X size={12} /> Broken
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
