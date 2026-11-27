"use client";

import clsx from "clsx";
import { Check, HandCoins, MessageCircle, MessageSquarePlus, Navigation, Phone, QrCode, Route, Send } from "lucide-react";
import { FollowUpModal } from "@/components/FollowUps";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PaymentModal, whatsappLink } from "@/components/PaymentModal";
import { Avatar, Badge, Empty, Modal, PageHeader, Progress, Segmented, Stat } from "@/components/ui";
import { addDays, diffDays, fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr, overdueBucket } from "@/lib/finance";
import { directionsLink, hasCoords } from "@/lib/maps";
import { useStore } from "@/lib/store";

type Tab = "overdue" | "today" | "week" | "collected";

export default function CollectionsPage() {
  const { db, summaries, customer, today, addFollowUp } = useStore();
  const [fuLoan, setFuLoan] = useState<string | undefined>();
  const [queueOpen, setQueueOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [bucket, setBucket] = useState("");
  const [payLoan, setPayLoan] = useState<string | undefined>();
  const [payMode, setPayMode] = useState<"cash" | "upi">("cash");

  const rows = useMemo(
    () =>
      db.loans
        .filter((l) => l.status === "active")
        .map((l) => ({ l, s: summaries[l.id], c: customer(l.customerId)! }))
        .filter((r) => r.s.nextDue),
    [db.loans, summaries, customer],
  );

  const weekEnd = addDays(today, 7);
  const overdue = rows.filter((r) => r.s.overdueAmount > 0).sort((a, b) => b.s.maxDaysOverdue - a.s.maxDaysOverdue);
  const dueToday = rows.filter((r) => r.s.nextDue!.dueDate <= today);
  const week = rows.filter((r) => r.s.nextDue!.dueDate > today && r.s.nextDue!.dueDate <= weekEnd).sort((a, b) => a.s.nextDue!.dueDate.localeCompare(b.s.nextDue!.dueDate));
  const collected = db.payments.filter((p) => p.date === today);

  const buckets = ["1–30 days", "31–60 days", "61–90 days", "90+ days (NPA)"];
  const list = tab === "overdue" ? overdue.filter((r) => !bucket || overdueBucket(r.s.maxDaysOverdue) === bucket) : tab === "today" ? dueToday : week;

  // Google Maps multi-stop route (no API key): up to 9 waypoints + destination
  const stops = list.map((r) => r.c.location).filter(hasCoords).slice(0, 10);
  const routeUrl =
    stops.length > 0
      ? `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${stops[stops.length - 1].lat},${stops[stops.length - 1].lng}${
          stops.length > 1 ? `&waypoints=${stops.slice(0, -1).map((s) => `${s.lat},${s.lng}`).join("%7C")}` : ""
        }`
      : undefined;

  return (
    <>
      <PageHeader
        title="Collections"
        subtitle="Daily dues, overdue follow-up and field routes"
        actions={
          <>
            {tab !== "collected" && list.length > 0 && (
              <button className="btn-ghost" onClick={() => setQueueOpen(true)}>
                <Send size={16} /> Remind all ({list.length})
              </button>
            )}
            {routeUrl && tab !== "collected" && (
              <a href={routeUrl} target="_blank" rel="noreferrer" className="btn-ghost">
                <Route size={16} /> Route ({stops.length} stops)
              </a>
            )}
            <button className="btn-primary" onClick={() => setPayLoan("")}>
              <HandCoins size={16} /> Collect payment
            </button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="To collect today" value={inr(dueToday.reduce((s, r) => s + (r.s.overdueAmount || r.s.nextDue!.amount - r.s.nextDue!.paid), 0))} hint={`${dueToday.length} customers`} tone="blue" />
        <Stat label="Collected today" value={inr(collected.reduce((s, p) => s + p.amount, 0))} hint={`${collected.length} receipts`} tone="green" />
        <Stat label="Overdue" value={inr(overdue.reduce((s, r) => s + r.s.overdueAmount, 0))} hint={`${overdue.length} loans`} tone="red" />
        <Stat label="Next 7 days" value={inr(week.reduce((s, r) => s + r.s.nextDue!.amount, 0))} hint={`${week.length} loans`} tone="purple" />
      </div>

      <div className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "today", label: "To collect", count: dueToday.length },
              { value: "overdue", label: "Overdue", count: overdue.length },
              { value: "week", label: "Next 7 days", count: week.length },
              { value: "collected", label: "Collected today", count: collected.length },
            ]}
          />
          {tab === "overdue" && (
            <select className="input w-auto py-2" value={bucket} onChange={(e) => setBucket(e.target.value)}>
              <option value="">All ages</option>
              {buckets.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          )}
        </div>

        {tab === "collected" ? (
          collected.length === 0 ? (
            <Empty icon={<HandCoins size={22} />} title="No collections recorded today" />
          ) : (
            <div className="divide-y divide-line/70">
              {collected.map((p) => {
                const l = db.loans.find((x) => x.id === p.loanId)!;
                const c = customer(l.customerId)!;
                return (
                  <Link key={p.id} href={`/receipt/${p.id}`} className="flex items-center gap-3 py-3 hover:bg-shell/50">
                    <Avatar name={c.name} photo={c.photo} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block">{c.name}</span>
                      <span className="text-xs text-muted">
                        {p.receiptNo} · {l.code} · {p.mode.toUpperCase()} {p.collectedBy ? `· ${p.collectedBy}` : ""}
                      </span>
                    </span>
                    <span className="font-semibold text-[#0f9a5a]">{inr(p.amount)}</span>
                  </Link>
                );
              })}
            </div>
          )
        ) : list.length === 0 ? (
          <Empty icon={<HandCoins size={22} />} title="Nothing here" text="All caught up for this list." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {list.map(({ l, s, c }) => {
              const due = s.nextDue!;
              const amt = s.overdueAmount || due.amount - due.paid;
              const late = s.maxDaysOverdue;
              const n = diffDays(due.dueDate, today);
              const addr = `${c.address}, ${c.area}, ${c.city}`;
              return (
                <div key={l.id} className={clsx("rounded-3xl p-4 ring-1", late ? "bg-overdue/5 ring-overdue/20" : "bg-shell/60 ring-line/60")}>
                  <div className="flex items-start gap-3">
                    <Avatar name={c.name} photo={c.photo} size={46} />
                    <Link href={`/loans/${l.id}`} className="min-w-0 flex-1">
                      <p className="truncate">{c.name}</p>
                      <p className="truncate text-xs text-muted">
                        {LOAN_TYPES[l.type].label} · {l.code} · {c.area}
                      </p>
                    </Link>
                    <div className="text-right">
                      <p className="font-semibold">{inr(amt)}</p>
                      {late ? <Badge tone="red">{late}d late</Badge> : <Badge tone={n === 0 ? "blue" : "gray"}>{n === 0 ? "Today" : fmtDate(due.dueDate, { day: "numeric", month: "short" })}</Badge>}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <a href={`tel:${c.phone}`} className="icon-btn size-9" aria-label="Call">
                      <Phone size={15} />
                    </a>
                    <a
                      href={whatsappLink(c.phone, `Dear ${c.name}, your ${LOAN_TYPES[l.type].label} (${l.code}) payment of ${inr(amt)} is ${late ? `overdue by ${late} days` : "due"}. Kindly pay. Thank you.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="icon-btn size-9 text-[#25d366]"
                      aria-label="WhatsApp reminder"
                    >
                      <MessageCircle size={15} />
                    </a>
                    <a href={directionsLink(c.location, addr)} target="_blank" rel="noreferrer" className="icon-btn size-9" aria-label="Navigate">
                      <Navigation size={15} />
                    </a>
                    <button className="icon-btn size-9" aria-label="Add follow-up" title="Call / visit / promise" onClick={() => setFuLoan(l.id)}>
                      <MessageSquarePlus size={15} />
                    </button>
                    <button
                      className="btn-ghost ml-auto px-3 py-2"
                      aria-label="Pay by QR"
                      title="Pay by QR"
                      onClick={() => {
                        setPayMode("upi");
                        setPayLoan(l.id);
                      }}
                    >
                      <QrCode size={15} />
                    </button>
                    <button
                      className="btn-primary py-2"
                      onClick={() => {
                        setPayMode("cash");
                        setPayLoan(l.id);
                      }}
                    >
                      Collect
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <PaymentModal loanId={payLoan || undefined} open={payLoan !== undefined} initialMode={payMode} onClose={() => setPayLoan(undefined)} />
      <FollowUpModal loanId={fuLoan} open={!!fuLoan} onClose={() => setFuLoan(undefined)} />
      <Modal open={queueOpen} onClose={() => setQueueOpen(false)} title="WhatsApp reminder queue" wide>
        {(() => {
          const sentToday = new Set((db.followUps ?? []).filter((f) => f.type === "reminder" && f.createdAt.slice(0, 10) === today).map((f) => f.loanId));
          const done = list.filter((r) => sentToday.has(r.l.id)).length;
          return (
            <>
              <p className="text-sm text-muted">Tap Send on each row: WhatsApp opens with the message ready. Rows tick off as you go.</p>
              <div className="my-3 flex items-center gap-3 text-xs text-muted">
                <Progress value={list.length ? done / list.length : 0} />
                <span className="whitespace-nowrap">
                  {done} / {list.length} sent
                </span>
              </div>
              <div className="max-h-[55vh] divide-y divide-line/70 overflow-y-auto">
                {list.map(({ l, s, c }, i) => {
                  const amt = s.overdueAmount || s.nextDue!.amount - s.nextDue!.paid;
                  const late = s.maxDaysOverdue;
                  const msg = `Dear ${c.name}, your ${LOAN_TYPES[l.type].label} (${l.code}) payment of ${inr(amt)} is ${late ? `overdue by ${late} days` : "due"}. Kindly pay at the earliest.${
                    db.settings?.payment?.upiId ? ` UPI: ${db.settings.payment.upiId}.` : ""
                  } Thank you, ${db.settings?.name ?? ""}`;
                  const sent = sentToday.has(l.id);
                  return (
                    <div key={l.id} className="anim-fade-up flex items-center gap-3 py-2.5" style={{ "--d": `${i * 40}ms` } as React.CSSProperties}>
                      <Avatar name={c.name} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{c.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {inr(amt)} · {late ? `${late}d late` : "due"} · {c.phone}
                        </span>
                      </span>
                      {sent ? (
                        <span className="anim-pop inline-flex items-center gap-1 rounded-full bg-paid/12 px-3 py-1.5 text-xs font-medium text-[#0f9a5a]">
                          <Check size={13} /> Sent
                        </span>
                      ) : (
                        <a
                          href={whatsappLink(c.phone, msg)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => addFollowUp({ loanId: l.id, type: "reminder", note: "WhatsApp reminder" })}
                          className="btn bg-[#25d366] py-1.5 text-xs text-white"
                        >
                          <MessageCircle size={13} /> Send
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          );
        })()}
      </Modal>
    </>
  );
}
