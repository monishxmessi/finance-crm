"use client";

import clsx from "clsx";
import { Download, LayoutGrid, List, MapPin, Phone, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { KycBadge, RiskBadge } from "@/components/status";
import { Avatar, Badge, Empty, PageHeader, Segmented } from "@/components/ui";
import { downloadCSV } from "@/lib/csv";
import { inr } from "@/lib/finance";
import { mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";

type Filter = "all" | "overdue" | "active" | "kyc";

export default function CustomersPage() {
  const { db, summaries, loansOf } = useStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [city, setCity] = useState("");
  const [view, setView] = useState<"grid" | "table">("grid");

  const rows = useMemo(
    () =>
      db.customers.map((c) => {
        const loans = loansOf(c.id);
        const active = loans.filter((l) => l.status === "active");
        return {
          c,
          activeCount: active.length,
          outstanding: active.reduce((s, l) => s + summaries[l.id].outstanding, 0),
          overdue: active.reduce((s, l) => s + summaries[l.id].overdueAmount, 0),
        };
      }),
    [db.customers, loansOf, summaries],
  );

  const cities = [...new Set(db.customers.map((c) => c.city))].sort();
  const term = q.trim().toLowerCase();
  const list = rows.filter(({ c, activeCount, overdue }) => {
    if (term && ![c.name, c.phone, c.code, c.area, c.city, c.occupation ?? ""].some((v) => v.toLowerCase().includes(term))) return false;
    if (city && c.city !== city) return false;
    if (filter === "overdue") return overdue > 0;
    if (filter === "active") return activeCount > 0;
    if (filter === "kyc") return c.kycStatus !== "verified";
    return true;
  });

  const exportCsv = () =>
    downloadCSV(
      "customers.csv",
      list.map(({ c, outstanding, overdue }) => ({
        ID: c.code,
        Name: c.name,
        Phone: c.phone,
        Occupation: c.occupation,
        Address: c.address,
        Area: c.area,
        City: c.city,
        Pincode: c.pincode,
        "Google Maps": mapsLink(c.location),
        KYC: c.kycStatus,
        Risk: c.risk,
        Outstanding: outstanding,
        Overdue: overdue,
      })),
    );

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={`${db.customers.length} customers · ${rows.filter((r) => r.activeCount).length} with active loans`}
        actions={
          <>
            <button className="btn-ghost" onClick={exportCsv}>
              <Download size={16} /> Export
            </button>
            <Link href="/customers/new" className="btn-primary">
              <Plus size={16} /> Add Customer
            </Link>
          </>
        }
      />

      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-10" placeholder="Search name, phone, ID, area…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: rows.length },
            { value: "active", label: "Active", count: rows.filter((r) => r.activeCount).length },
            { value: "overdue", label: "Overdue", count: rows.filter((r) => r.overdue).length },
            { value: "kyc", label: "KYC pending", count: rows.filter((r) => r.c.kycStatus !== "verified").length },
          ]}
        />
        <div className="flex rounded-full bg-shell p-1 ring-1 ring-line">
          {(["grid", "table"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={clsx("rounded-full p-1.5", view === v ? "bg-white shadow-[var(--shadow-pill)]" : "text-muted")} aria-label={v}>
              {v === "grid" ? <LayoutGrid size={16} /> : <List size={16} />}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card">
          <Empty icon={<Users size={22} />} title="No customers found" text="Try a different search or add a new customer." action={<Link href="/customers/new" className="btn-primary">Add Customer</Link>} />
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map(({ c, activeCount, outstanding, overdue }) => (
            <div key={c.id} className="card group relative p-5 transition hover:-translate-y-0.5">
              <Link href={`/customers/${c.id}`} className="absolute inset-0 rounded-[var(--radius-card)]" aria-label={c.name} />
              <div className="flex items-start gap-3">
                <Avatar name={c.name} photo={c.photo} size={54} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[17px]">{c.name}</p>
                  <p className="truncate text-xs text-muted">
                    {c.code} · {c.occupation || "—"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <KycBadge status={c.kycStatus} />
                    <RiskBadge risk={c.risk} />
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-2xl bg-shell px-3 py-2">
                  <p className="text-[11px] text-muted">Outstanding</p>
                  <p className="font-medium">{inr(outstanding)}</p>
                </div>
                <div className={clsx("rounded-2xl px-3 py-2", overdue ? "bg-overdue/10" : "bg-shell")}>
                  <p className="text-[11px] text-muted">{overdue ? "Overdue" : "Active loans"}</p>
                  <p className={clsx("font-medium", overdue && "text-overdue")}>{overdue ? inr(overdue) : activeCount}</p>
                </div>
              </div>
              <div className="relative mt-3 flex gap-2">
                <a href={`tel:${c.phone}`} className="btn-ghost flex-1 py-2 text-xs">
                  <Phone size={14} /> Call
                </a>
                <a href={mapsLink(c.location, `${c.address}, ${c.area}, ${c.city}`)} target="_blank" rel="noreferrer" className="btn-ghost flex-1 py-2 text-xs">
                  <MapPin size={14} /> {c.area}
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto p-2">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="px-3 py-3 font-medium">Customer</th>
                <th className="px-3 py-3 font-medium">Phone</th>
                <th className="px-3 py-3 font-medium">Location</th>
                <th className="px-3 py-3 font-medium">KYC</th>
                <th className="px-3 py-3 text-right font-medium">Outstanding</th>
                <th className="px-3 py-3 text-right font-medium">Overdue</th>
              </tr>
            </thead>
            <tbody>
              {list.map(({ c, outstanding, overdue }) => (
                <tr key={c.id} className="border-t border-line/70 hover:bg-shell/60">
                  <td className="px-3 py-2.5">
                    <Link href={`/customers/${c.id}`} className="flex items-center gap-3">
                      <Avatar name={c.name} photo={c.photo} size={36} />
                      <span>
                        <span className="block">{c.name}</span>
                        <span className="text-xs text-muted">{c.code}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-2.5">
                    <a href={`tel:${c.phone}`} className="hover:text-brand">
                      {c.phone}
                    </a>
                  </td>
                  <td className="px-3 py-2.5">
                    <a href={mapsLink(c.location, `${c.area}, ${c.city}`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-deep hover:underline">
                      <MapPin size={13} /> {c.area}, {c.city}
                    </a>
                  </td>
                  <td className="px-3 py-2.5">
                    <KycBadge status={c.kycStatus} />
                  </td>
                  <td className="px-3 py-2.5 text-right">{inr(outstanding)}</td>
                  <td className="px-3 py-2.5 text-right">{overdue ? <Badge tone="red">{inr(overdue)}</Badge> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
