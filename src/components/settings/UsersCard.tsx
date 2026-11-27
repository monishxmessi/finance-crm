"use client";

import clsx from "clsx";
import { KeyRound, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";
import { useState } from "react";
import { ROLE_HINT, ROLE_LABEL } from "@/lib/auth";
import { fmtDate } from "@/lib/dates";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Avatar, Badge, Card, Field, Modal, confirmDialog } from "../ui";

const ROLE_TONE = { admin: "purple", manager: "blue", agent: "green" } as const;

/** Admin-only: add staff logins, set roles, reset passwords, disable or remove accounts. */
export function UsersCard() {
  const { db, me, addUser, updateUser, setPassword, deleteUser } = useStore();
  const users = db.users ?? [];
  const [adding, setAdding] = useState(false);
  const [pwFor, setPwFor] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", username: "", role: "agent" as Role, password: "", phone: "" });
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const admins = users.filter((u) => u.role === "admin" && u.active).length;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setErr("Enter the staff member's name");
    const res = await addUser({ ...form, phone: form.phone || undefined });
    if (res) return setErr(res);
    setAdding(false);
    setForm({ name: "", username: "", role: "agent", password: "", phone: "" });
    setErr("");
  };

  return (
    <Card className="p-5 sm:p-6 lg:col-span-2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-medium">
            <UserCog size={18} className="text-brand" /> Users & roles
          </h2>
          <p className="text-sm text-muted">Staff log in with their own username. Each role sees only what it needs.</p>
        </div>
        <button className="btn-primary" onClick={() => (setAdding(true), setErr(""))}>
          <Plus size={16} /> Add user
        </button>
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
          <div key={r} className="rounded-2xl bg-shell px-4 py-3 ring-1 ring-line">
            <Badge tone={ROLE_TONE[r]}>{ROLE_LABEL[r]}</Badge>
            <p className="mt-1.5 text-xs text-muted">{ROLE_HINT[r]}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="py-2 font-medium">User</th>
              <th className="py-2 font-medium">Role</th>
              <th className="py-2 font-medium">Last login</th>
              <th className="py-2 font-medium">Status</th>
              <th className="py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => {
              const self = u.id === me?.id;
              const lastAdmin = u.role === "admin" && admins <= 1;
              return (
                <tr key={u.id} className="anim-fade-up border-t border-line/70" style={{ "--d": `${i * 50}ms` } as React.CSSProperties}>
                  <td className="py-2.5">
                    <span className="flex items-center gap-3">
                      <Avatar name={u.name} size={36} />
                      <span>
                        <span className="block">
                          {u.name} {self && <span className="text-xs text-muted">(you)</span>}
                        </span>
                        <span className="text-xs text-muted">@{u.username}</span>
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5">
                    <select
                      className="input w-auto py-1.5 text-xs"
                      value={u.role}
                      disabled={self || lastAdmin}
                      onChange={(e) => updateUser(u.id, { role: e.target.value as Role })}
                      aria-label={`Role for ${u.name}`}
                    >
                      {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 text-xs text-muted">{u.lastLogin ? fmtDate(u.lastLogin.slice(0, 10)) : "Never"}</td>
                  <td className="py-2.5">
                    <button
                      disabled={self || lastAdmin}
                      onClick={() => updateUser(u.id, { active: !u.active })}
                      className={clsx("rounded-full px-2.5 py-1 text-[11px] font-medium disabled:opacity-60", u.active ? "bg-paid/12 text-[#0f9a5a]" : "bg-slate-500/10 text-slate-600")}
                    >
                      {u.active ? "Active" : "Disabled"}
                    </button>
                  </td>
                  <td className="py-2.5 text-right">
                    <span className="inline-flex gap-1.5">
                      <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => (setPwFor(u.id), setPw(""), setErr(""))}>
                        <KeyRound size={13} /> Password
                      </button>
                      {!self && !lastAdmin && (
                        <button
                          className="btn-danger px-3 py-1.5 text-xs"
                          aria-label={`Remove ${u.name}`}
                          onClick={async () => (await confirmDialog(`Remove ${u.name}'s login? Their recorded payments stay.`, { ok: "Remove" })) && deleteUser(u.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted">
        <ShieldCheck size={13} className="mt-0.5 shrink-0" /> Passwords are stored hashed on this device. Logins become fully secure (server-checked, shared across phones) when the cloud database is added.
      </p>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add user">
        <form onSubmit={create} className="space-y-3">
          <Field label="Full name">
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Username">
              <input className="input" autoCapitalize="none" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} />
            </Field>
            <Field label="Phone">
              <input className="input" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
          </div>
          <Field label="Role">
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}: {ROLE_HINT[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Password (min 6 characters)">
            <input className="input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          {err && <p className="rounded-xl bg-overdue/10 px-3 py-2 text-xs text-overdue">{err}</p>}
          <button className="btn-primary w-full py-3">Create login</button>
        </form>
      </Modal>

      <Modal open={!!pwFor} onClose={() => setPwFor(null)} title="Set new password">
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pw.length < 6) return setErr("Password must be at least 6 characters");
            await setPassword(pwFor!, pw);
            setPwFor(null);
          }}
        >
          <p className="text-sm text-muted">For {users.find((u) => u.id === pwFor)?.name}</p>
          <Field label="New password">
            <input className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          {err && <p className="rounded-xl bg-overdue/10 px-3 py-2 text-xs text-overdue">{err}</p>}
          <button className="btn-primary w-full py-3">Save password</button>
        </form>
      </Modal>
    </Card>
  );
}
