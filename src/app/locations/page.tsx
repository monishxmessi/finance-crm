"use client";

import clsx from "clsx";
import { Check, Copy, ExternalLink, Home, MapPin, Navigation, Search, Share2, User, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar, Badge, PageHeader, Segmented } from "@/components/ui";
import { directionsLink, embedSrc, fmtCoords, hasCoords, mapsLink } from "@/lib/maps";
import { useStore } from "@/lib/store";
import type { Location } from "@/lib/types";

interface Pin {
  key: string;
  kind: "customer" | "guarantor" | "property";
  title: string;
  sub: string;
  city: string;
  address: string;
  loc?: Location;
  href: string;
  overdue: boolean;
}

export default function LocationsPage() {
  const { db, summaries, customer, loansOf } = useStore();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | Pin["kind"] | "missing">("all");
  const [sel, setSel] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const pins = useMemo(() => {
    const out: Pin[] = [];
    for (const c of db.customers) {
      const overdue = loansOf(c.id).some((l) => l.status === "active" && summaries[l.id].overdueAmount > 0);
      const address = [c.address, c.area, c.city].filter(Boolean).join(", ");
      out.push({ key: `c-${c.id}`, kind: "customer", title: c.name, sub: `${c.area}, ${c.city}`, city: c.city, address, loc: c.location, href: `/customers/${c.id}`, overdue });
      if (c.guarantor)
        out.push({
          key: `g-${c.id}`,
          kind: "guarantor",
          title: c.guarantor.name,
          sub: `Guarantor of ${c.name}`,
          city: c.city,
          address: c.guarantor.address,
          loc: c.guarantor.location,
          href: `/customers/${c.id}`,
          overdue: false,
        });
    }
    for (const l of db.loans)
      if (l.asset?.kind === "property") {
        const c = customer(l.customerId);
        out.push({
          key: `a-${l.id}`,
          kind: "property",
          title: l.asset.description || "Property",
          sub: `${c?.name} · ${l.code}`,
          city: c?.city ?? "",
          address: [l.asset.details["Village"], c?.city].filter(Boolean).join(", "),
          loc: l.asset.location,
          href: `/loans/${l.id}`,
          overdue: summaries[l.id].overdueAmount > 0,
        });
      }
    return out;
  }, [db, summaries, customer, loansOf]);

  const term = q.trim().toLowerCase();
  const list = pins.filter((p) => {
    if (kind === "missing") {
      if (hasCoords(p.loc)) return false;
    } else if (kind !== "all" && p.kind !== kind) return false;
    return !term || [p.title, p.sub, p.address].some((v) => v.toLowerCase().includes(term));
  });
  const active = pins.find((p) => p.key === sel) ?? list[0];
  const link = active && mapsLink(active.loc, active.address);

  const cities = Object.entries(
    pins.filter((p) => p.kind === "customer").reduce<Record<string, number>>((m, p) => ((m[p.city] = (m[p.city] ?? 0) + 1), m), {}),
  ).sort((a, b) => b[1] - a[1]);

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const Icon = { customer: User, guarantor: Users, property: Home };

  return (
    <>
      <PageHeader title="Locations" subtitle={`${pins.filter((p) => hasCoords(p.loc)).length} of ${pins.length} places pinned · tap any place to open in Google Maps`} />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {cities.map(([city, n]) => (
          <button key={city} onClick={() => setQ(q === city ? "" : city)} className={clsx("pill shrink-0", q === city && "pill-active")}>
            <MapPin size={14} /> {city} <span className="text-xs text-muted">{n}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[400px_1fr] lg:gap-5">
        <div className="card flex max-h-[720px] flex-col p-3">
          <div className="relative mb-2">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-10" placeholder="Search name, area, city…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="mb-2 overflow-x-auto">
            <Segmented
              value={kind}
              onChange={setKind}
              options={[
                { value: "all", label: "All" },
                { value: "customer", label: "Customers" },
                { value: "guarantor", label: "Guarantors" },
                { value: "property", label: "Property" },
                { value: "missing", label: "No pin", count: pins.filter((p) => !hasCoords(p.loc)).length },
              ]}
            />
          </div>
          <div className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1">
            {list.map((p) => {
              const I = Icon[p.kind];
              return (
                <button
                  key={p.key}
                  onClick={() => setSel(p.key)}
                  className={clsx("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition", active?.key === p.key ? "bg-brand/10 ring-1 ring-brand/25" : "hover:bg-shell")}
                >
                  {p.kind === "customer" ? (
                    <Avatar name={p.title} size={38} />
                  ) : (
                    <span className="inline-flex size-[38px] items-center justify-center rounded-full bg-shell text-muted">
                      <I size={16} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{p.title}</span>
                    <span className="block truncate text-xs text-muted">{p.sub}</span>
                  </span>
                  {p.overdue && <span className="size-2 rounded-full bg-overdue" title="Overdue" />}
                  {!hasCoords(p.loc) && <Badge tone="amber" dot={false}>No pin</Badge>}
                </button>
              );
            })}
            {list.length === 0 && <p className="py-10 text-center text-sm text-muted">No places</p>}
          </div>
        </div>

        <div className="card overflow-hidden">
          {active ? (
            <>
              <iframe key={active.key} title="Map" src={embedSrc(active.loc, active.address)} className="h-[420px] w-full border-0 lg:h-[560px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              <div className="flex flex-wrap items-center gap-3 p-5">
                <div className="min-w-0 flex-1">
                  <Link href={active.href} className="text-lg hover:text-brand">
                    {active.title}
                  </Link>
                  <p className="text-sm text-muted">{active.address}</p>
                  {hasCoords(active.loc) ? <p className="text-xs text-muted">{fmtCoords(active.loc)}</p> : <p className="text-xs text-amber-700">No exact pin — showing address search</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={link} target="_blank" rel="noreferrer" className="btn-ghost py-2 text-xs">
                    <ExternalLink size={14} /> Open in Google Maps
                  </a>
                  <a href={directionsLink(active.loc, active.address)} target="_blank" rel="noreferrer" className="btn-primary py-2 text-xs">
                    <Navigation size={14} /> Navigate
                  </a>
                  <button onClick={copy} className="btn-ghost py-2 text-xs">
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                  </button>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`${active.title} — ${link}`)}`} target="_blank" rel="noreferrer" className="btn-ghost py-2 text-xs">
                    <Share2 size={14} /> Share
                  </a>
                </div>
              </div>
            </>
          ) : (
            <p className="p-10 text-center text-muted">Select a place</p>
          )}
        </div>
      </div>
    </>
  );
}
