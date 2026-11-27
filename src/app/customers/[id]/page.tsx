"use client";

import clsx from "clsx";
import { Banknote, Check, FileText, Copy, ExternalLink, MapPin, MessageCircle, Navigation, Pencil, Phone, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { whatsappLink } from "@/components/PaymentModal";
import { HealthBadge, KycBadge, RiskBadge } from "@/components/status";
import { Avatar, Card, Empty, MapFrame, Progress, confirmDialog } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import { LOAN_TYPES, inr } from "@/lib/finance";
import { kycChecklist } from "@/lib/kyc";
import { directionsLink, embedSrc, fmtCoords, mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";
import { can } from "@/lib/auth";

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { customer, loansOf, summaries, db, deleteCustomer, me } = useStore();
  const [copied, setCopied] = useState(false);
  const c = customer(id);
  if (!c) return <p className="p-10 text-center text-muted">Customer not found</p>;

  const loans = loansOf(c.id);
  const loanIds = new Set(loans.map((l) => l.id));
  const payments = db.payments.filter((p) => loanIds.has(p.loanId)).sort((a, b) => b.date.localeCompare(a.date));
  const fullAddress = [c.address, c.area, c.city, c.pincode].filter(Boolean).join(", ");
  const link = mapsLink(c.location, fullAddress)!;
  const embed = embedSrc(c.location, fullAddress);
  const k = kycChecklist(c);
  const active = loans.filter((l) => l.status === "active");
  const outstanding = active.reduce((s, l) => s + summaries[l.id].outstanding, 0);
  const overdue = active.reduce((s, l) => s + summaries[l.id].overdueAmount, 0);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const remove = async () => {
    if (await confirmDialog(`Delete ${c.name} and all their loans & payments? This cannot be undone.`, { ok: "Delete" })) {
      deleteCustomer(c.id);
      router.push("/customers");
    }
  };

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Profile header */}
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar name={c.name} photo={c.photo} size={88} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{c.code} · Customer since {fmtDate(c.createdAt)}</p>
            <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{c.name}</h1>
            <p className="mt-1 text-sm text-muted">
              {c.occupation || "—"}
              {c.monthlyIncome ? ` · ${inr(c.monthlyIncome)}/month` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <KycBadge status={c.kycStatus} />
              <RiskBadge risk={c.risk} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`tel:${c.phone}`} className="icon-btn" aria-label="Call">
              <Phone size={18} />
            </a>
            <a href={whatsappLink(c.phone, `Hello ${c.name},`)} target="_blank" rel="noreferrer" className="icon-btn text-[#25d366]" aria-label="WhatsApp">
              <MessageCircle size={18} />
            </a>
            <Link href={`/customers/${c.id}/statement`} className="btn-ghost">
              <FileText size={15} /> Statement
            </Link>
            <Link href={`/customers/${c.id}/edit`} className="btn-ghost">
              <Pencil size={15} /> Edit
            </Link>
            {can(me?.role, "createLoan") && (
              <Link href={`/loans/new?customer=${c.id}`} className="btn-primary">
                <Plus size={16} /> New Loan
              </Link>
            )}
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["Active loans", String(active.length)],
            ["Outstanding", inr(outstanding)],
            ["Overdue", inr(overdue)],
            ["Total paid", inr(payments.reduce((s, p) => s + p.amount, 0))],
          ].map(([l, v]) => (
            <div key={l} className={clsx("rounded-2xl bg-shell px-4 py-3", l === "Overdue" && overdue > 0 && "bg-overdue/10")}>
              <p className="text-xs text-muted">{l}</p>
              <p className={clsx("text-lg font-semibold", l === "Overdue" && overdue > 0 && "text-overdue")}>{v}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_400px] lg:gap-5">
        <div className="space-y-4 lg:space-y-5">
          {/* Loans */}
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-xl font-medium">Loans</h2>
            {loans.length === 0 ? (
              <Empty icon={<Banknote size={22} />} title="No loans yet" action={<Link href={`/loans/new?customer=${c.id}`} className="btn-primary">Create loan</Link>} />
            ) : (
              <div className="space-y-3">
                {loans.map((l) => {
                  const s = summaries[l.id];
                  return (
                    <Link key={l.id} href={`/loans/${l.id}`} className="block rounded-3xl bg-shell/70 p-4 ring-1 ring-line/60 transition hover:bg-shell">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="size-10 rounded-2xl" style={{ background: `${LOAN_TYPES[l.type].color}22`, boxShadow: `inset 0 0 0 1px ${LOAN_TYPES[l.type].color}44` }}>
                            <Banknote size={18} className="m-[11px]" style={{ color: LOAN_TYPES[l.type].color }} />
                          </span>
                          <div>
                            <p className="font-medium">{LOAN_TYPES[l.type].label}</p>
                            <p className="text-xs text-muted">
                              {l.code} · {inr(l.principal)} @ {l.rate}% · {l.tenure} {l.frequency} EMIs of {inr(s.emi)}
                            </p>
                          </div>
                        </div>
                        <HealthBadge s={s} />
                      </div>
                      <div className="mt-3 flex items-center gap-3 text-xs text-muted">
                        <Progress value={s.progress} tone={s.health === "overdue" ? "red" : "green"} />
                        <span className="whitespace-nowrap">
                          {inr(s.paid)} / {inr(s.totalPayable)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Payment history */}
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-xl font-medium">Payment history</h2>
            {payments.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">No payments yet</p>
            ) : (
              <div className="max-h-[420px] divide-y divide-line/70 overflow-y-auto">
                {payments.map((p) => (
                  <Link key={p.id} href={`/receipt/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-shell/50">
                    <span>
                      <span className="block">{inr(p.amount)}</span>
                      <span className="text-xs text-muted">
                        {p.receiptNo} · {db.loans.find((l) => l.id === p.loanId)?.code} · {p.mode.toUpperCase()}
                      </span>
                    </span>
                    <span className="text-xs text-muted">{fmtDate(p.date)}</span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4 lg:space-y-5">
          {/* Location */}
          <Card className="overflow-hidden">
            <MapFrame src={embed} href={link} className="h-56 w-full" />
            <div className="p-5">
              <p className="flex items-start gap-2 text-sm">
                <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
                {fullAddress}
              </p>
              {fmtCoords(c.location) && <p className="mt-1 pl-6 text-xs text-muted">{fmtCoords(c.location)}</p>}
              {!c.location && <p className="mt-1 pl-6 text-xs text-amber-700">No pin saved — showing address search. Edit to add exact location.</p>}
              <div className="mt-4 grid grid-cols-3 gap-2">
                <a href={link} target="_blank" rel="noreferrer" className="btn-ghost px-2 py-2 text-xs">
                  <ExternalLink size={14} /> Open
                </a>
                <a href={directionsLink(c.location, fullAddress)} target="_blank" rel="noreferrer" className="btn-primary px-2 py-2 text-xs">
                  <Navigation size={14} /> Navigate
                </a>
                <button onClick={copy} className="btn-ghost px-2 py-2 text-xs">
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy link"}
                </button>
              </div>
            </div>
          </Card>

          {/* Contact & KYC */}
          <Card className="p-5">
            <h2 className="mb-3 text-lg font-medium">Contact & KYC</h2>
            <dl className="space-y-2 text-sm">
              {[
                ["Phone", c.phone],
                ["Alt. phone", c.altPhone],
                ["Email", c.email],
                ["Date of birth", c.dob && fmtDate(c.dob)],
                ["Aadhaar", c.aadhaar],
                ["PAN", c.pan],
              ].map(([k2, v]) => (
                <div key={k2} className="flex justify-between gap-3">
                  <dt className="text-muted">{k2}</dt>
                  <dd className="text-right">{v || "—"}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {k.items.map(([label, ok]) => (
                <span key={label} className={clsx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px]", ok ? "bg-paid/12 text-[#0f9a5a]" : "bg-shell text-muted")}>
                  {ok ? <Check size={12} /> : <X size={12} />} {label}
                </span>
              ))}
            </div>
          </Card>

          {c.guarantor && (
            <Card className="p-5">
              <h2 className="mb-3 text-lg font-medium">Guarantor</h2>
              <div className="flex items-center gap-3">
                <Avatar name={c.guarantor.name} size={44} />
                <div className="min-w-0 flex-1">
                  <p>{c.guarantor.name}</p>
                  <p className="text-xs text-muted">
                    {c.guarantor.relation} · {c.guarantor.address}
                  </p>
                </div>
                <a href={`tel:${c.guarantor.phone}`} className="icon-btn size-9" aria-label="Call guarantor">
                  <Phone size={15} />
                </a>
                <a href={mapsLink(c.guarantor.location, c.guarantor.address)} target="_blank" rel="noreferrer" className="icon-btn size-9" aria-label="Guarantor location">
                  <MapPin size={15} />
                </a>
              </div>
            </Card>
          )}

          {c.notes && (
            <Card className="p-5">
              <h2 className="mb-2 text-lg font-medium">Notes</h2>
              <p className="whitespace-pre-wrap text-sm text-muted">{c.notes}</p>
            </Card>
          )}

          {can(me?.role, "delete") && (
            <button onClick={remove} className="btn-danger w-full">
              <Trash2 size={15} /> Delete customer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
