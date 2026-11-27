"use client";

import clsx from "clsx";
import { Activity as ActivityIcon, Download, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar, Empty, PageHeader } from "@/components/ui";
import { downloadCSV } from "@/lib/csv";
import { fmtDate } from "@/lib/dates";
import { useStore } from "@/lib/store";

const TONE: [RegExp, string][] = [
  [/deleted|removed/i, "bg-overdue"],
  [/payment collected|kept/i, "bg-paid"],
  [/logged/i, "bg-slate-400"],
  [/promise|visit|call|note/i, "bg-gold"],
];

/** Admin-only audit trail: who did what, and when. */
export default function ActivityPage() {
  const { db } = useStore();
  const [q, setQ] = useState("");
  const [user, setUser] = useState("");
  const all = db.activity ?? [];
  const users = [...new Set(all.map((a) => a.userName).filter(Boolean))] as string[];
  const term = q.trim().toLowerCase();
  const list = all.filter((a) => (!user || a.userName === user) && (!term || `${a.action} ${a.detail}`.toLowerCase().includes(term)));

  // group by day
  const groups: [string, typeof list][] = [];
  for (const a of list) {
    const d = a.at.slice(0, 10);
    if (groups[groups.length - 1]?.[0] !== d) groups.push([d, []]);
    groups[groups.length - 1][1].push(a);
  }

  return (
    <>
      <PageHeader
        title="Activity log"
        subtitle="Every login, payment, loan change and delete, with who did it"
        actions={
          <button
            className="btn-ghost"
            onClick={() => downloadCSV("activity-log.csv", list.map((a) => ({ Time: a.at.replace("T", " ").slice(0, 19), User: a.userName, Action: a.action, Detail: a.detail })))}
          >
            <Download size={16} /> Export
          </button>
        }
      />
      <div className="card mb-4 flex flex-wrap gap-2 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-10" placeholder="Search actions…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={user} onChange={(e) => setUser(e.target.value)} aria-label="Filter by user">
          <option value="">All users</option>
          {users.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </div>
      <div className="card p-4 sm:p-6">
        {groups.length === 0 ? (
          <Empty icon={<ActivityIcon size={22} />} title="No activity yet" text="Actions appear here as staff use the app." />
        ) : (
          groups.map(([d, items]) => (
            <section key={d} className="mb-5 last:mb-0">
              <h3 className="mb-2 text-sm font-medium text-muted">{fmtDate(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h3>
              <ol className="relative space-y-1 border-l-2 border-line pl-5">
                {items.map((a, i) => {
                  const dot = TONE.find(([re]) => re.test(a.action))?.[1] ?? "bg-brand";
                  const body = (
                    <>
                      <span className={clsx("absolute -left-[27px] top-3.5 size-3 rounded-full ring-4 ring-surface", dot)} />
                      <Avatar name={a.userName || "System"} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm">
                          <b className="font-medium">{a.action}</b> · {a.detail}
                        </span>
                        <span className="text-xs text-muted">
                          {a.userName || "System"} · {new Date(a.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={a.id} className="anim-fade-up relative" style={{ "--d": `${Math.min(i, 15) * 30}ms` } as React.CSSProperties}>
                      {a.href ? (
                        <Link href={a.href} className="flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-shell">
                          {body}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 px-2 py-2">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))
        )}
      </div>
    </>
  );
}
