"use client";

import clsx from "clsx";
import { Car, Download, Gem, Home, MapPin, Package } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AssetBadge } from "@/components/status";
import { Badge, Empty, PageHeader, Segmented, Stat } from "@/components/ui";
import { downloadCSV } from "@/lib/csv";
import { diffDays, fmtDate } from "@/lib/dates";
import { inr } from "@/lib/finance";
import { mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";
import type { AssetKind, AssetStatus } from "@/lib/types";

const ICON: Record<AssetKind, typeof Gem> = { gold: Gem, vehicle: Car, property: Home, other: Package };
const TINT: Record<AssetKind, string> = { gold: "#f59e0b", vehicle: "#3b82f6", property: "#0ea5e9", other: "#64748b" };

export default function AssetsPage() {
  const { db, summaries, customer, today } = useStore();
  const [kind, setKind] = useState<AssetKind | "all">("all");
  const [status, setStatus] = useState<AssetStatus | "all">("pledged");

  const all = db.loans.filter((l) => l.asset).map((l) => ({ l, a: l.asset!, c: customer(l.customerId)!, s: summaries[l.id] }));
  const list = all.filter((r) => (kind === "all" || r.a.kind === kind) && (status === "all" || r.a.status === status));
  const pledged = all.filter((r) => r.a.status === "pledged");
  const goldGrams = pledged.filter((r) => r.a.kind === "gold").reduce((s, r) => s + (parseFloat(r.a.details["Weight"] ?? "") || 0), 0);
  const expiring = all.filter((r) => {
    const e = r.a.details["Insurance expiry"];
    return e && diffDays(e, today) <= 30;
  });

  return (
    <>
      <PageHeader
        title="Assets & Collateral"
        subtitle="Gold, vehicles and property held against loans"
        actions={
          <button
            className="btn-ghost"
            onClick={() =>
              downloadCSV(
                "assets.csv",
                list.map(({ l, a, c, s }) => ({
                  Loan: l.code,
                  Customer: c.name,
                  Type: a.kind,
                  Description: a.description,
                  Value: a.value,
                  Status: a.status,
                  "Loan outstanding": s.outstanding,
                  ...a.details,
                  Location: mapsLink(a.location),
                })),
              )
            }
          >
            <Download size={16} /> Export
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Pledged assets" value={pledged.length} icon={<Package size={18} />} tone="blue" />
        <Stat label="Pledged value" value={inr(pledged.reduce((s, r) => s + r.a.value, 0), { compact: true })} icon={<Home size={18} />} tone="purple" />
        <Stat label="Gold held" value={`${goldGrams.toFixed(1)} g`} icon={<Gem size={18} />} tone="amber" />
        <Stat label="Insurance expiring" value={expiring.length} hint="within 30 days" icon={<Car size={18} />} tone="red" />
      </div>

      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <Segmented
          value={kind}
          onChange={setKind}
          options={(["all", "gold", "vehicle", "property", "other"] as const).map((k) => ({ value: k, label: k === "all" ? "All" : k[0].toUpperCase() + k.slice(1), count: all.filter((r) => k === "all" || r.a.kind === k).length }))}
        />
        <Segmented
          value={status}
          onChange={setStatus}
          options={(["all", "pledged", "released", "seized", "auctioned"] as const).map((k) => ({ value: k, label: k[0].toUpperCase() + k.slice(1) }))}
        />
      </div>

      {list.length === 0 ? (
        <div className="card">
          <Empty icon={<Package size={22} />} title="No assets in this view" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map(({ l, a, c, s }) => {
            const Icon = ICON[a.kind];
            const exp = a.details["Insurance expiry"];
            const expDays = exp ? diffDays(exp, today) : null;
            return (
              <Link key={l.id} href={`/loans/${l.id}`} className="card p-5 transition hover:-translate-y-0.5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex size-12 items-center justify-center rounded-2xl" style={{ background: `${TINT[a.kind]}1f`, color: TINT[a.kind] }}>
                    <Icon size={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{a.description || a.kind}</p>
                    <p className="truncate text-xs text-muted">
                      {c.name} · {l.code}
                    </p>
                  </div>
                  <AssetBadge status={a.status} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                  {Object.entries(a.details)
                    .filter(([, v]) => v)
                    .slice(0, 4)
                    .map(([k, v]) => (
                      <div key={k} className="min-w-0">
                        <dt className="text-muted">{k}</dt>
                        <dd className="truncate">{k.toLowerCase().includes("expiry") ? fmtDate(v) : v}</dd>
                      </div>
                    ))}
                </dl>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-shell px-3 py-2 text-sm">
                  <span>
                    <span className="block text-[11px] text-muted">Value</span>
                    {inr(a.value)}
                  </span>
                  <span className="text-right">
                    <span className="block text-[11px] text-muted">Loan due</span>
                    <span className={clsx(s.overdueAmount > 0 && "text-overdue")}>{inr(s.outstanding)}</span>
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {expDays !== null && expDays <= 30 && <Badge tone={expDays < 0 ? "red" : "amber"}>{expDays < 0 ? "Insurance expired" : `Insurance in ${expDays}d`}</Badge>}
                  {s.maxDaysOverdue > 90 && <Badge tone="red">NPA — consider seizure</Badge>}
                  {a.location && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-brand-deep">
                      <MapPin size={12} /> Has location
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
