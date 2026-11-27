"use client";

import clsx from "clsx";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { LocationPicker } from "@/components/LocationPicker";
import { Card, Field, PageHeader } from "@/components/ui";
import { addDays, fmtDate } from "@/lib/dates";
import { FREQ_UNIT, LOAN_TYPES, computeEmi, dueDate, inr } from "@/lib/finance";
import { useStore } from "@/lib/store";
import type { Asset, AssetKind, Frequency, InterestMethod, LoanType } from "@/lib/types";

const ASSET_FIELDS: Record<AssetKind, { key: string; type?: string; placeholder?: string }[]> = {
  gold: [{ key: "Weight", placeholder: "e.g. 24.5 g" }, { key: "Purity", placeholder: "22K (916)" }, { key: "Items", placeholder: "Chain, 2 rings" }, { key: "Packet No" }],
  vehicle: [{ key: "Reg. No", placeholder: "TN 09 AB 1234" }, { key: "Make / Model" }, { key: "Chassis" }, { key: "Engine No" }, { key: "Insurance expiry", type: "date" }],
  property: [{ key: "Survey No" }, { key: "Village" }, { key: "Patta No" }, { key: "Extent", placeholder: "1200 sq.ft / 2 acres" }],
  other: [{ key: "Details" }],
};

const TYPE_ASSET: Record<LoanType, AssetKind | null> = { gold: "gold", vehicle: "vehicle", property: "property", personal: null, business: null, daily: null };

export default function NewLoanPage() {
  return (
    <Suspense>
      <NewLoan />
    </Suspense>
  );
}

function NewLoan() {
  const { db, addLoan, today } = useStore();
  const router = useRouter();
  const params = useSearchParams();

  const [customerId, setCustomerId] = useState(params.get("customer") ?? "");
  const [type, setType] = useState<LoanType>("personal");
  const [principal, setPrincipal] = useState("50000");
  const [rate, setRate] = useState(String(LOAN_TYPES.personal.defaultRate));
  const [method, setMethod] = useState<InterestMethod>("reducing");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [tenure, setTenure] = useState("12");
  const [startDate, setStartDate] = useState(today);
  const [fee, setFee] = useState("1");
  const [approve, setApprove] = useState(true);
  const [notes, setNotes] = useState("");
  const [assetOn, setAssetOn] = useState(false);
  const [asset, setAsset] = useState<Asset>({ kind: "other", description: "", value: 0, status: "pledged", details: {} });
  const [goldRate, setGoldRate] = useState("");
  const [err, setErr] = useState("");

  const pickType = (t: LoanType) => {
    setType(t);
    setRate(String(LOAN_TYPES[t].defaultRate));
    setFrequency(LOAN_TYPES[t].defaultFreq);
    setMethod(t === "daily" || t === "gold" || t === "business" ? "flat" : "reducing");
    setTenure(t === "daily" ? "100" : t === "business" ? "26" : "12");
    const k = TYPE_ASSET[t];
    setAssetOn(!!k);
    if (k) setAsset((a) => ({ ...a, kind: k, details: {} }));
  };

  const P = Number(principal) || 0;
  const N = Math.max(0, Math.floor(Number(tenure) || 0));
  const r = useMemo(() => computeEmi(P, Number(rate) || 0, N, frequency, method), [P, rate, N, frequency, method]);
  const feeAmt = Math.round((P * (Number(fee) || 0)) / 100);
  const ltv = assetOn && asset.value ? (P / asset.value) * 100 : 0;
  const weight = parseFloat(asset.details["Weight"] ?? "");

  const save = () => {
    if (!customerId) return setErr("Select a customer");
    if (!P || !N) return setErr("Enter amount and tenure");
    const l = addLoan({
      customerId,
      type,
      principal: P,
      rate: Number(rate) || 0,
      method,
      frequency,
      tenure: N,
      startDate,
      processingFee: feeAmt,
      status: approve ? "active" : "pending",
      asset: assetOn ? asset : undefined,
      notes: notes || undefined,
    });
    router.push(`/loans/${l.id}`);
  };

  return (
    <>
      <PageHeader title="New Loan" subtitle="Pick a loan type, set terms and see the EMI instantly" />
      <div className="grid gap-4 lg:grid-cols-[1fr_380px] lg:gap-5">
        <div className="space-y-4 lg:space-y-5">
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-medium">Loan type</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(LOAN_TYPES) as LoanType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => pickType(t)}
                  className={clsx("rounded-2xl p-3 text-left ring-1 transition", type === t ? "bg-white shadow-[var(--shadow-pill)] ring-2" : "bg-shell/70 ring-line hover:bg-shell")}
                  style={type === t ? { boxShadow: `0 0 0 2px ${LOAN_TYPES[t].color}` } : undefined}
                >
                  <span className="mb-2 block size-3 rounded-full" style={{ background: LOAN_TYPES[t].color }} />
                  <span className="block text-sm font-medium">{LOAN_TYPES[t].label}</span>
                  <span className="text-xs text-muted">
                    {LOAN_TYPES[t].defaultRate}% · {LOAN_TYPES[t].defaultFreq}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-medium">Terms</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Customer *" className="sm:col-span-2">
                <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  <option value="">Select customer…</option>
                  {db.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.code} · {c.phone}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Loan amount (₹) *">
                <input className="input text-lg font-semibold" inputMode="numeric" value={principal} onChange={(e) => setPrincipal(e.target.value.replace(/\D/g, ""))} />
              </Field>
              <Field label="Interest rate (% per year)">
                <input className="input" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))} />
              </Field>
              <Field label="Repayment">
                <select className="input" value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </Field>
              <Field label={`Tenure (${FREQ_UNIT[frequency]})`}>
                <input className="input" inputMode="numeric" value={tenure} onChange={(e) => setTenure(e.target.value.replace(/\D/g, ""))} />
              </Field>
              <Field label="Interest method">
                <select className="input" value={method} onChange={(e) => setMethod(e.target.value as InterestMethod)}>
                  <option value="flat">Flat rate</option>
                  <option value="reducing">Reducing balance</option>
                </select>
              </Field>
              <Field label="Disbursement date">
                <input className="input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </Field>
              <Field label="Processing fee (%)">
                <input className="input" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value.replace(/[^\d.]/g, ""))} />
              </Field>
              <Field label="Notes">
                <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-medium">Collateral / asset</h2>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4" checked={assetOn} onChange={(e) => setAssetOn(e.target.checked)} /> Secured loan
              </label>
            </div>
            {assetOn ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Asset type">
                  <select className="input" value={asset.kind} onChange={(e) => setAsset({ ...asset, kind: e.target.value as AssetKind, details: {} })}>
                    <option value="gold">Gold</option>
                    <option value="vehicle">Vehicle</option>
                    <option value="property">Property / land</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
                <Field label="Description">
                  <input className="input" value={asset.description} onChange={(e) => setAsset({ ...asset, description: e.target.value })} placeholder="Necklace, Honda Activa, House…" />
                </Field>
                {ASSET_FIELDS[asset.kind].map((f) => (
                  <Field key={f.key} label={f.key}>
                    <input
                      className="input"
                      type={f.type ?? "text"}
                      placeholder={f.placeholder}
                      value={asset.details[f.key] ?? ""}
                      onChange={(e) => setAsset({ ...asset, details: { ...asset.details, [f.key]: e.target.value } })}
                    />
                  </Field>
                ))}
                {asset.kind === "gold" && (
                  <Field label="Today's gold rate (₹/g) — auto value">
                    <input
                      className="input"
                      inputMode="numeric"
                      value={goldRate}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "");
                        setGoldRate(v);
                        if (weight && Number(v)) setAsset((a) => ({ ...a, value: Math.round(weight * Number(v)) }));
                      }}
                    />
                  </Field>
                )}
                <Field label="Market value (₹)">
                  <input className="input" inputMode="numeric" value={asset.value || ""} onChange={(e) => setAsset({ ...asset, value: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                </Field>
                {asset.kind === "property" && (
                  <div className="sm:col-span-2">
                    <span className="label">Property location</span>
                    <LocationPicker value={asset.location} onChange={(l) => setAsset({ ...asset, location: l })} />
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">Unsecured loan — no collateral.</p>
            )}
          </Card>
        </div>

        {/* Live calculator */}
        <div className="lg:sticky lg:top-5 lg:self-start">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-brand to-brand-deep p-6 text-white">
              <p className="text-sm opacity-80">{frequency === "daily" ? "Daily" : frequency === "weekly" ? "Weekly" : "Monthly"} installment</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight">{inr(r.emi)}</p>
              <p className="mt-1 text-sm opacity-80">
                × {N} {FREQ_UNIT[frequency]}
              </p>
            </div>
            <div className="space-y-2 p-5 text-sm">
              {[
                ["Principal", inr(P)],
                ["Total interest", inr(r.totalInterest)],
                ["Total payable", inr(r.totalPayable)],
                ["Processing fee", inr(feeAmt)],
                ["Amount in hand", inr(P - feeAmt)],
                ["First EMI", N ? fmtDate(dueDate(startDate, frequency, 1)) : "—"],
                ["Last EMI", N ? fmtDate(dueDate(startDate, frequency, N)) : "—"],
                ...(ltv ? [["Loan-to-value", `${ltv.toFixed(0)}%`]] : []),
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-muted">{k}</span>
                  <span className={clsx("font-medium", k === "Loan-to-value" && ltv > 75 && "text-overdue")}>{v}</span>
                </div>
              ))}
              {ltv > 75 && <p className="rounded-xl bg-overdue/10 px-3 py-2 text-xs text-overdue">LTV above 75% — consider a lower amount.</p>}
              {frequency === "daily" && N > 0 && <p className="text-xs text-muted">Daily collection ends around {fmtDate(addDays(startDate, N))}.</p>}
              <label className="flex items-center gap-2 pt-3">
                <input type="checkbox" className="size-4" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
                Approve &amp; disburse now
              </label>
              {err && <p className="rounded-xl bg-overdue/10 px-3 py-2 text-xs text-overdue">{err}</p>}
              <button className="btn-primary mt-2 w-full py-3" onClick={save}>
                {approve ? "Create & disburse" : "Save as pending"}
              </button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
