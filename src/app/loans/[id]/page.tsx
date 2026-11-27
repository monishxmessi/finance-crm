"use client";

import clsx from "clsx";
import { BellRing, CheckCircle2, ExternalLink, FileCheck2, FileSignature, FileText, HandCoins, Lock, MapPin, MessageSquarePlus, QrCode, Trash2 } from "lucide-react";
import { FollowUpModal, FollowUpTimeline } from "@/components/FollowUps";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { PaymentModal, whatsappLink } from "@/components/PaymentModal";
import { AssetBadge, HealthBadge, INST_LABEL, INST_TONE } from "@/components/status";
import { Avatar, Badge, Card, Progress, Segmented, confirmDialog } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import { FREQ_LABEL, LOAN_TYPES, inr, overdueBucket } from "@/lib/finance";
import { mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";
import { can } from "@/lib/auth";
import type { AssetStatus } from "@/lib/types";

export default function LoanDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { db, summaries, customer, updateLoan, deleteLoan, deletePayment, today, me } = useStore();
  const role = me?.role;
  const [pay, setPay] = useState<false | "cash" | "upi">(false);
  const [tab, setTab] = useState<"schedule" | "payments" | "followups">("schedule");
  const [fuOpen, setFuOpen] = useState(false);

  const loan = db.loans.find((l) => l.id === id);
  if (!loan) return <p className="p-10 text-center text-muted">Loan not found</p>;
  const s = summaries[loan.id];
  const c = customer(loan.customerId)!;
  const t = LOAN_TYPES[loan.type];
  const payments = db.payments.filter((p) => p.loanId === loan.id).sort((a, b) => b.date.localeCompare(a.date));

  const reminder =
    s.overdueAmount > 0
      ? `Dear ${c.name}, your ${t.label} (${loan.code}) has an overdue amount of ${inr(s.overdueAmount)} (${s.maxDaysOverdue} days). Please pay at the earliest. Thank you.`
      : `Dear ${c.name}, your ${t.label} (${loan.code}) EMI of ${inr(s.nextDue ? s.nextDue.amount - s.nextDue.paid : s.emi)} is due on ${fmtDate(s.nextDue?.dueDate)}. Thank you.`;

  const setAssetStatus = (st: AssetStatus) => loan.asset && updateLoan(loan.id, { asset: { ...loan.asset, status: st } });

  return (
    <div className="space-y-4 lg:space-y-5">
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full blur-3xl" style={{ background: `${t.color}26` }} />
        <div className="relative flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full px-3 py-1 text-xs font-medium text-white" style={{ background: t.color }}>
                {t.label}
              </span>
              <HealthBadge s={s} />
              {s.maxDaysOverdue > 0 && <Badge tone="red">{overdueBucket(s.maxDaysOverdue)}</Badge>}
            </div>
            <h1 className="mt-2 text-3xl font-medium tracking-tight sm:text-4xl">{loan.code}</h1>
            <Link href={`/customers/${c.id}`} className="mt-2 inline-flex items-center gap-2 text-sm hover:text-brand">
              <Avatar name={c.name} photo={c.photo} size={28} /> {c.name} · {c.phone}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {loan.status === "pending" && can(role, "approveLoan") && (
              <button className="btn-primary" onClick={() => updateLoan(loan.id, { status: "active", startDate: today })}>
                <CheckCircle2 size={16} /> Approve & disburse
              </button>
            )}
            {loan.status === "active" && (
              <>
                <a className="btn-ghost" href={whatsappLink(c.phone, reminder)} target="_blank" rel="noreferrer">
                  <BellRing size={16} /> Send reminder
                </a>
                <button className="btn-ghost" onClick={() => setPay("upi")}>
                  <QrCode size={16} /> Pay by QR
                </button>
                <button className="btn-primary" onClick={() => setPay("cash")}>
                  <HandCoins size={16} /> Collect payment
                </button>
              </>
            )}
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Principal", inr(loan.principal)],
            [`${FREQ_LABEL[loan.frequency]} EMI`, inr(s.emi)],
            ["Total payable", inr(s.totalPayable)],
            ["Paid", inr(s.paid)],
            ["Outstanding", inr(s.outstanding)],
            ["Overdue", inr(s.overdueAmount)],
          ].map(([k, v]) => (
            <div key={k} className={clsx("rounded-2xl bg-shell px-4 py-3", k === "Overdue" && s.overdueAmount > 0 && "bg-overdue/10")}>
              <p className="text-xs text-muted">{k}</p>
              <p className={clsx("text-lg font-semibold", k === "Overdue" && s.overdueAmount > 0 && "text-overdue")}>{v}</p>
            </div>
          ))}
        </div>
        <div className="relative mt-4 flex items-center gap-3 text-xs text-muted">
          <Progress value={s.progress} tone={s.health === "overdue" ? "red" : "green"} />
          <span className="whitespace-nowrap">
            {s.paidCount}/{loan.tenure} installments · {Math.round(s.progress * 100)}%
          </span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:gap-5">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-medium">{tab === "schedule" ? "Repayment schedule" : tab === "payments" ? "Payments" : "Follow-ups"}</h2>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: "schedule", label: "Schedule", count: loan.tenure },
                { value: "payments", label: "Payments", count: payments.length },
                { value: "followups", label: "Follow-ups", count: (db.followUps ?? []).filter((f) => f.loanId === loan.id).length },
              ]}
            />
          </div>
          {tab === "followups" ? (
            <div>
              <button className="btn-primary mb-4" onClick={() => setFuOpen(true)}>
                <MessageSquarePlus size={16} /> Add call / visit / promise
              </button>
              <FollowUpTimeline loanId={loan.id} />
            </div>
          ) : tab === "schedule" ? (
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="sticky top-0 bg-white text-left text-xs text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-medium">#</th>
                    <th className="py-2 pr-3 font-medium">Due date</th>
                    <th className="py-2 pr-3 text-right font-medium">Amount</th>
                    <th className="py-2 pr-3 text-right font-medium">Paid</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {s.schedule.map((i) => (
                    <tr key={i.no} className={clsx("border-t border-line/70", i.dueDate === today && "bg-brand/5")}>
                      <td className="py-2 pr-3 text-muted">{i.no}</td>
                      <td className="py-2 pr-3">{fmtDate(i.dueDate)}</td>
                      <td className="py-2 pr-3 text-right">{inr(i.amount)}</td>
                      <td className="py-2 pr-3 text-right">{i.paid ? inr(i.paid) : "—"}</td>
                      <td className="py-2">
                        <Badge tone={INST_TONE[i.status]}>{INST_LABEL[i.status]}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : payments.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No payments yet</p>
          ) : (
            <div className="max-h-[560px] divide-y divide-line/70 overflow-auto">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Link href={`/receipt/${p.id}`} className="min-w-0 flex-1 hover:text-brand">
                    <span className="block font-medium">{inr(p.amount)}</span>
                    <span className="text-xs text-muted">
                      {p.receiptNo} · {fmtDate(p.date)} · {p.mode.toUpperCase()}
                      {p.reference ? ` · ${p.reference}` : ""}
                      {p.collectedBy ? ` · ${p.collectedBy}` : ""}
                    </span>
                  </Link>
                  {p.location && (
                    <a href={mapsLink(p.location)} target="_blank" rel="noreferrer" className="text-brand" title="Collected at">
                      <MapPin size={15} />
                    </a>
                  )}
                  {can(role, "delete") && <button
                    className="text-muted hover:text-overdue"
                    aria-label="Delete payment"
                    onClick={async () => (await confirmDialog(`Delete payment ${p.receiptNo} of ${inr(p.amount)}?`, { ok: "Delete" })) && deletePayment(p.id)}
                  >
                    <Trash2 size={15} />
                  </button>}
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4 lg:space-y-5">
          <Card className="p-5">
            <h2 className="mb-3 text-lg font-medium">Loan terms</h2>
            <dl className="space-y-2 text-sm">
              {[
                ["Interest", `${loan.rate}% p.a. · ${loan.method === "flat" ? "Flat" : "Reducing"}`],
                ["Repayment", `${FREQ_LABEL[loan.frequency]} × ${loan.tenure}`],
                ["Disbursed", fmtDate(loan.startDate)],
                ["Total interest", inr(s.totalInterest)],
                ["Processing fee", inr(loan.processingFee)],
                ["Next due", loan.status === "active" && s.nextDue ? `${fmtDate(s.nextDue.dueDate)} · ${inr(s.nextDue.amount - s.nextDue.paid)}` : "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
            {loan.notes && <p className="mt-3 rounded-xl bg-shell p-3 text-xs text-muted">{loan.notes}</p>}
          </Card>

          {loan.asset && (
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-medium">Collateral</h2>
                <AssetBadge status={loan.asset.status} />
              </div>
              <p className="font-medium">{loan.asset.description || loan.asset.kind}</p>
              <p className="text-sm text-muted">
                Value {inr(loan.asset.value)} · LTV {loan.asset.value ? Math.round((loan.principal / loan.asset.value) * 100) : 0}%
              </p>
              <dl className="mt-3 space-y-1.5 text-sm">
                {Object.entries(loan.asset.details)
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-muted">{k}</dt>
                      <dd className="text-right">{k.toLowerCase().includes("expiry") ? fmtDate(v) : v}</dd>
                    </div>
                  ))}
              </dl>
              {loan.asset.location && (
                <a href={mapsLink(loan.asset.location)} target="_blank" rel="noreferrer" className="btn-ghost mt-3 w-full py-2 text-xs">
                  <ExternalLink size={14} /> Open property in Google Maps
                </a>
              )}
              <div className="mt-3 grid grid-cols-4 gap-1">
                {(["pledged", "released", "seized", "auctioned"] as AssetStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => setAssetStatus(st)}
                    className={clsx("rounded-xl py-1.5 text-[11px] capitalize ring-1", loan.asset!.status === st ? "bg-ink text-white ring-ink" : "ring-line hover:bg-shell")}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </Card>
          )}

          <Card className="space-y-2 p-5">
            <h2 className="mb-1 text-lg font-medium">Documents</h2>
            <Link href={`/loans/${loan.id}/agreement`} className="btn-ghost w-full justify-start">
              <FileSignature size={15} /> Loan agreement
            </Link>
            <Link href={`/customers/${c.id}/statement`} className="btn-ghost w-full justify-start">
              <FileText size={15} /> Customer statement
            </Link>
            {(loan.status === "closed" || s.outstanding === 0) && (
              <Link href={`/loans/${loan.id}/noc`} className="btn-ghost w-full justify-start">
                <FileCheck2 size={15} /> No-objection certificate (NOC)
              </Link>
            )}
          </Card>

          <Card className="space-y-2 p-5">
            <h2 className="mb-1 text-lg font-medium">Actions</h2>
            {loan.status === "active" && (
              <button
                className="btn-ghost w-full"
                onClick={async () => {
                  if (s.outstanding > 0 && !(await confirmDialog(`Outstanding is ${inr(s.outstanding)}. Close loan anyway (foreclosure / waiver)?`, { ok: "Close loan" }))) return;
                  updateLoan(loan.id, { status: "closed", asset: loan.asset ? { ...loan.asset, status: "released" } : undefined });
                }}
              >
                <Lock size={15} /> Close loan{loan.asset ? " & release asset" : ""}
              </button>
            )}
            {loan.status === "closed" && (
              <button className="btn-ghost w-full" onClick={() => updateLoan(loan.id, { status: "active" })}>
                Reopen loan
              </button>
            )}
            {can(role, "delete") && <button
              className="btn-danger w-full"
              onClick={async () => {
                if (await confirmDialog(`Delete ${loan.code} and its ${payments.length} payments?`, { ok: "Delete" })) {
                  deleteLoan(loan.id);
                  router.push("/loans");
                }
              }}
            >
              <Trash2 size={15} /> Delete loan
            </button>}
          </Card>
        </div>
      </div>

      <PaymentModal loanId={loan.id} open={!!pay} initialMode={pay || "cash"} onClose={() => setPay(false)} />
      <FollowUpModal loanId={loan.id} open={fuOpen} onClose={() => setFuOpen(false)} />
    </div>
  );
}
