"use client";

import clsx from "clsx";
import { CalendarClock, HandCoins, MessageCircle, MessageSquarePlus, Phone } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FU_META, FollowUpModal, promiseState } from "@/components/FollowUps";
import { PaymentModal, whatsappLink } from "@/components/PaymentModal";
import { Avatar, Badge, Empty, PageHeader, Segmented, Stat } from "@/components/ui";
import { addDays, diffDays, fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";

type Tab = "promises" | "broken" | "untouched" | "recent";

export default function FollowUpsPage() {
  const { db, summaries, customer, today } = useStore();
  const [tab, setTab] = useState<Tab>("promises");
  const [fuLoan, setFuLoan] = useState<string | undefined>();
  const [payLoan, setPayLoan] = useState<string | undefined>();
  const fus = useMemo(() => db.followUps ?? [], [db.followUps]);
  const loanById = (id: string) => db.loans.find((l) => l.id === id);

  const promises = fus.filter((f) => promiseState(f, today) === "open").sort((a, b) => (a.promiseDate ?? "").localeCompare(b.promiseDate ?? ""));
  const broken = fus.filter((f) => promiseState(f, today) === "broken");
  const weekAgo = addDays(today, -7);
  const untouched = db.loans
    .filter((l) => l.status === "active" && summaries[l.id].overdueAmount > 0)
    .filter((l) => !fus.some((f) => f.loanId === l.id && f.createdAt.slice(0, 10) >= weekAgo))
    .sort((a, b) => summaries[b.id].maxDaysOverdue - summaries[a.id].maxDaysOverdue);
  const recent = fus.slice(0, 40);
  const promisedTotal = promises.filter((f) => f.promiseDate! <= addDays(today, 7)).reduce((s, f) => s + (f.promiseAmount ?? 0), 0);

  const Row = ({ loanId, children, right }: { loanId: string; children: React.ReactNode; right?: React.ReactNode }) => {
    const l = loanById(loanId);
    const c = l && customer(l.customerId);
    if (!l || !c) return null;
    const s = summaries[l.id];
    return (
      <div className="anim-fade-up flex flex-wrap items-center gap-3 rounded-3xl bg-shell/60 p-4 ring-1 ring-line/60">
        <Avatar name={c.name} photo={c.photo} size={44} />
        <Link href={`/loans/${l.id}`} className="min-w-[180px] flex-1">
          <p className="truncate">{c.name}</p>
          <p className="truncate text-xs text-muted">
            {LOAN_TYPES[l.type].label} · {l.code} · overdue {inr(s.overdueAmount)}
            {s.maxDaysOverdue ? ` (${s.maxDaysOverdue}d)` : ""}
          </p>
          {children}
        </Link>
        {right}
        <div className="flex gap-1.5">
          <a href={`tel:${c.phone}`} className="icon-btn size-9" aria-label="Call">
            <Phone size={15} />
          </a>
          <a
            href={whatsappLink(c.phone, `Dear ${c.name}, your payment of ${inr(s.overdueAmount || s.emi)} for ${l.code} is pending. Kindly pay at the earliest. Thank you.`)}
            target="_blank"
            rel="noreferrer"
            className="icon-btn size-9 text-[#25d366]"
            aria-label="WhatsApp"
          >
            <MessageCircle size={15} />
          </a>
          <button className="icon-btn size-9" aria-label="Add follow-up" onClick={() => setFuLoan(l.id)}>
            <MessageSquarePlus size={15} />
          </button>
          <button className="btn-primary py-2" onClick={() => setPayLoan(l.id)}>
            <HandCoins size={15} /> Collect
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader title="Follow-ups" subtitle="Promises to pay, broken promises and overdue customers nobody has contacted" />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Promises waiting" value={promises.length} hint={`${promises.filter((f) => f.promiseDate === today).length} due today`} tone="blue" delay={0} />
        <Stat label="Promised in next 7 days" value={inr(promisedTotal)} tone="green" delay={60} />
        <Stat label="Broken promises" value={broken.length} tone="red" delay={120} />
        <Stat label="Overdue, no contact in 7 days" value={untouched.length} tone="amber" delay={180} />
      </div>

      <div className="card p-4 sm:p-5">
        <div className="mb-4 overflow-x-auto">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "promises", label: "Promises", count: promises.length },
              { value: "broken", label: "Broken", count: broken.length },
              { value: "untouched", label: "Not contacted", count: untouched.length },
              { value: "recent", label: "Recent activity", count: recent.length },
            ]}
          />
        </div>

        <div className="space-y-2.5">
          {tab === "promises" &&
            (promises.length ? (
              promises.map((f) => {
                const n = diffDays(f.promiseDate!, today);
                return (
                  <Row
                    key={f.id}
                    loanId={f.loanId}
                    right={
                      <div className="text-right">
                        <p className="font-semibold">{f.promiseAmount ? inr(f.promiseAmount) : "—"}</p>
                        <Badge tone={n === 0 ? "blue" : "gray"}>{n === 0 ? "Today" : n === 1 ? "Tomorrow" : fmtDate(f.promiseDate, { day: "numeric", month: "short" })}</Badge>
                      </div>
                    }
                  >
                    {f.note && <p className="mt-1 text-xs italic text-muted">“{f.note}”</p>}
                  </Row>
                );
              })
            ) : (
              <Empty icon={<CalendarClock size={22} />} title="No open promises" text="Record a promise to pay from a loan or from here." />
            ))}

          {tab === "broken" &&
            (broken.length ? (
              broken.map((f) => (
                <Row key={f.id} loanId={f.loanId} right={<Badge tone="red">Promised {fmtDate(f.promiseDate, { day: "numeric", month: "short" })}</Badge>}>
                  <p className="mt-1 text-xs text-overdue">
                    Promised {f.promiseAmount ? inr(f.promiseAmount) : "payment"}, not received{f.by ? ` · noted by ${f.by}` : ""}
                  </p>
                </Row>
              ))
            ) : (
              <Empty icon={<CalendarClock size={22} />} title="No broken promises" />
            ))}

          {tab === "untouched" &&
            (untouched.length ? (
              untouched.map((l) => {
                const last = fus.find((f) => f.loanId === l.id);
                return (
                  <Row key={l.id} loanId={l.id}>
                    <p className="mt-1 text-xs text-amber-700">{last ? `Last contact ${fmtDate(last.createdAt.slice(0, 10))}` : "Never contacted"}</p>
                  </Row>
                );
              })
            ) : (
              <Empty icon={<CalendarClock size={22} />} title="Every overdue customer was contacted this week" />
            ))}

          {tab === "recent" &&
            (recent.length ? (
              recent.map((f) => {
                const M = FU_META[f.type];
                const l = loanById(f.loanId);
                const c = l && customer(l.customerId);
                const ps = promiseState(f, today);
                return (
                  <Link key={f.id} href={`/loans/${f.loanId}`} className="anim-fade-up flex items-start gap-3 rounded-2xl px-3 py-2.5 hover:bg-shell">
                    <span className={clsx("mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand")}>
                      <M.icon size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm">
                        <b className="font-medium">{M.label}</b> · {c?.name} · {l?.code}
                        {ps && <span className={clsx("ml-1.5 text-xs", ps === "broken" ? "text-overdue" : ps === "kept" ? "text-[#0f9a5a]" : "text-muted")}>({ps})</span>}
                      </span>
                      <span className="block text-xs text-muted">
                        {fmtDate(f.createdAt.slice(0, 10))}
                        {f.by ? ` · ${f.by}` : ""}
                        {f.note ? ` · ${f.note}` : ""}
                      </span>
                    </span>
                  </Link>
                );
              })
            ) : (
              <Empty icon={<CalendarClock size={22} />} title="No follow-ups yet" />
            ))}
        </div>
      </div>

      <FollowUpModal loanId={fuLoan} open={!!fuLoan} onClose={() => setFuLoan(undefined)} />
      <PaymentModal loanId={payLoan} open={!!payLoan} onClose={() => setPayLoan(undefined)} />
    </>
  );
}
