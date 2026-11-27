"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { todayISO } from "./dates";
import { summarize, type LoanSummary } from "./finance";
import { seedDB } from "./seed";
import { demoUsers, hashPassword, randomSalt, verify } from "./auth";
import type { Activity, BusinessSettings, Customer, DB, Expense, FollowUp, Loan, Payment, Role, User } from "./types";
import { inr } from "./finance";

/**
 * Local-first data store (saved in this browser's localStorage).
 * The action API mirrors what a Supabase backend will expose later,
 * so pages won't change when the database is swapped in.
 */

const KEY = "sri-mithran-finance:v2";
const SESSION = "sri-mithran-finance:session";

export type NewUser = { name: string; username: string; role: Role; password: string; phone?: string };

type NewCustomer = Omit<Customer, "id" | "code" | "createdAt">;
type NewLoan = Omit<Loan, "id" | "code" | "createdAt">;
type NewPayment = Omit<Payment, "id" | "receiptNo" | "createdAt">;

interface Store {
  ready: boolean;
  db: DB;
  today: string;
  summaries: Record<string, LoanSummary>;
  customer: (id: string) => Customer | undefined;
  loansOf: (customerId: string) => Loan[];
  addCustomer: (c: NewCustomer) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  addLoan: (l: NewLoan) => Loan;
  updateLoan: (id: string, patch: Partial<Loan>) => void;
  deleteLoan: (id: string) => void;
  addPayment: (p: NewPayment) => Payment;
  deletePayment: (id: string) => void;
  updateSettings: (patch: Partial<BusinessSettings>) => void;
  resetDemo: () => void;
  clearAll: () => void;
  importDB: (db: DB) => void;
  addExpense: (e: Omit<Expense, "id" | "createdAt" | "by">) => void;
  deleteExpense: (id: string) => void;
  addFollowUp: (f: Omit<FollowUp, "id" | "createdAt" | "by">) => FollowUp;
  updateFollowUp: (id: string, patch: Partial<FollowUp>) => void;
  log: (action: string, detail: string, href?: string) => void;
  /** Logged-in user (undefined = show login portal). */
  me?: User;
  login: (username: string, password: string) => Promise<string | null>;
  logout: () => void;
  addUser: (u: NewUser) => Promise<string | null>;
  updateUser: (id: string, patch: Partial<Pick<User, "name" | "role" | "active" | "phone">>) => void;
  setPassword: (id: string, password: string) => Promise<void>;
  deleteUser: (id: string) => void;
}

const Ctx = createContext<Store | null>(null);

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));
const empty: DB = { customers: [], loans: [], payments: [], seq: { customer: 1001, loan: 2001, receipt: 5001 } };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(empty);
  const [ready, setReady] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const today = todayISO();
  const ref = useRef<DB>(db);
  const sessionRef = useRef<string | null>(null);
  sessionRef.current = sessionId;

  /** Apply a change synchronously so callers can use the created record immediately. */
  const commit = useCallback((fn: (d: DB) => DB) => {
    const next = fn(ref.current);
    ref.current = next;
    setDb(next);
  }, []);

  useEffect(() => {
    let loaded: DB | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch {
      /* storage blocked or corrupt */
    }
    const initial = loaded ?? seedDB();
    let session: string | null = null;
    try {
      session = sessionStorage.getItem(SESSION) ?? localStorage.getItem(SESSION);
    } catch {
      /* ignore */
    }
    (async () => {
      // first run (or data from before logins existed): create the demo accounts
      if (!initial.users?.length) initial.users = await demoUsers();
      // data saved before accounts/follow-ups existed: add the sample entries once
      if (initial.expenses === undefined) {
        const sample = seedDB();
        const loanIds = new Set(initial.loans.map((l) => l.id));
        initial.expenses = sample.expenses;
        initial.followUps = (sample.followUps ?? []).filter((f) => loanIds.has(f.loanId));
      }
      ref.current = initial;
      setDb(initial);
      if (session && initial.users.some((u) => u.id === session && u.active)) setSessionId(session);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* quota exceeded — keep working in memory */
    }
  }, [db, ready]);

  const summaries = useMemo(() => {
    const out: Record<string, LoanSummary> = {};
    for (const l of db.loans) out[l.id] = summarize(l, db.payments, today);
    return out;
  }, [db.loans, db.payments, today]);

  /** Activity log entry (who did what), newest first, capped at 500. */
  const log = useCallback(
    (action: string, detail: string, href?: string) => {
      const u = ref.current.users?.find((x) => x.id === sessionRef.current);
      const entry: Activity = { id: uid(), at: new Date().toISOString(), userId: u?.id, userName: u?.name, action, detail, href };
      commit((d) => ({ ...d, activity: [entry, ...(d.activity ?? [])].slice(0, 500) }));
    },
    [commit],
  );
  const cname = (customerId: string) => ref.current.customers.find((c) => c.id === customerId)?.name ?? "customer";
  const lcode = (loanId: string) => ref.current.loans.find((l) => l.id === loanId);

  const customer = useCallback((id: string) => db.customers.find((c) => c.id === id), [db.customers]);
  const loansOf = useCallback((cid: string) => db.loans.filter((l) => l.customerId === cid), [db.loans]);

  const addCustomer = useCallback((c: NewCustomer) => {
    const d = ref.current;
    const created: Customer = { ...c, id: uid(), code: `CUS-${d.seq.customer}`, createdAt: todayISO() };
    commit((d) => ({ ...d, customers: [created, ...d.customers], seq: { ...d.seq, customer: d.seq.customer + 1 } }));
    log("Customer added", `${created.name} (${created.code})`, `/customers/${created.id}`);
    return created;
  }, [commit, log]);

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    commit((d) => ({ ...d, customers: d.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }, [commit]);

  const deleteCustomer = useCallback((id: string) => {
    log("Customer deleted", cname(id));
    commit((d) => {
      const loanIds = new Set(d.loans.filter((l) => l.customerId === id).map((l) => l.id));
      return {
        ...d,
        customers: d.customers.filter((c) => c.id !== id),
        loans: d.loans.filter((l) => !loanIds.has(l.id)),
        payments: d.payments.filter((p) => !loanIds.has(p.loanId)),
      };
    });
  }, [commit, log]);

  const addLoan = useCallback((l: NewLoan) => {
    const d = ref.current;
    const created: Loan = { ...l, id: uid(), code: `LN-${d.seq.loan}`, createdAt: todayISO() };
    commit((d) => ({ ...d, loans: [created, ...d.loans], seq: { ...d.seq, loan: d.seq.loan + 1 } }));
    log(created.status === "active" ? "Loan disbursed" : "Loan created", `${created.code} · ${inr(created.principal)} to ${cname(created.customerId)}`, `/loans/${created.id}`);
    return created;
  }, [commit, log]);

  const updateLoan = useCallback((id: string, patch: Partial<Loan>) => {
    const l = lcode(id);
    if (l && patch.status && patch.status !== l.status)
      log(patch.status === "active" ? (l.status === "pending" ? "Loan approved" : "Loan reopened") : "Loan closed", `${l.code} · ${cname(l.customerId)}`, `/loans/${id}`);
    if (l?.asset && patch.asset && patch.asset.status !== l.asset.status) log("Asset status", `${l.code}: ${l.asset.status} → ${patch.asset.status}`, `/loans/${id}`);
    commit((d) => ({ ...d, loans: d.loans.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  }, [commit, log]);

  const deleteLoan = useCallback((id: string) => {
    const l = lcode(id);
    if (l) log("Loan deleted", `${l.code} · ${cname(l.customerId)}`);
    commit((d) => ({ ...d, loans: d.loans.filter((l) => l.id !== id), payments: d.payments.filter((p) => p.loanId !== id) }));
  }, [commit, log]);

  const addPayment = useCallback((p: NewPayment) => {
    const d = ref.current;
    const created: Payment = { ...p, id: uid(), receiptNo: `RCP-${d.seq.receipt}`, createdAt: new Date().toISOString() };
    commit((d) => ({ ...d, payments: [created, ...d.payments], seq: { ...d.seq, receipt: d.seq.receipt + 1 } }));
    const l = lcode(created.loanId);
    log("Payment collected", `${inr(created.amount)} ${created.mode.toUpperCase()} · ${created.receiptNo} · ${l ? cname(l.customerId) : ""}`, `/receipt/${created.id}`);
    // a payment on or after a promise date keeps the open promise
    commit((d) => ({
      ...d,
      followUps: d.followUps?.map((f) => (f.loanId === created.loanId && f.type === "promise" && f.status === "open" ? { ...f, status: "kept" } : f)),
    }));
    return created;
  }, [commit, log]);

  const deletePayment = useCallback((id: string) => {
    const p = ref.current.payments.find((x) => x.id === id);
    if (p) log("Payment deleted", `${p.receiptNo} · ${inr(p.amount)}`, `/loans/${p.loanId}`);
    commit((d) => ({ ...d, payments: d.payments.filter((p) => p.id !== id) }));
  }, [commit, log]);

  const value: Store = {
    ready,
    db,
    today,
    summaries,
    customer,
    loansOf,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addLoan,
    updateLoan,
    deleteLoan,
    addPayment,
    deletePayment,
    updateSettings: (patch: Partial<BusinessSettings>) =>
      commit((d) => ({ ...d, settings: { ...(d.settings ?? { name: "", address: "", phone: "" }), ...patch } })),
    me: sessionId ? db.users?.find((u) => u.id === sessionId && u.active) : undefined,
    log,
    addExpense: (e) => {
      const u = ref.current.users?.find((x) => x.id === sessionRef.current);
      const exp: Expense = { ...e, id: uid(), by: u?.name, createdAt: new Date().toISOString() };
      commit((d) => ({ ...d, expenses: [exp, ...(d.expenses ?? [])] }));
      log(exp.kind === "capital" ? "Capital added" : exp.kind === "drawing" ? "Owner withdrawal" : "Expense added", `${inr(exp.amount)}${exp.kind && exp.kind !== "expense" ? "" : ` · ${exp.category}`}${exp.note ? ` · ${exp.note}` : ""}`, "/accounts");
    },
    deleteExpense: (id) => {
      const e = ref.current.expenses?.find((x) => x.id === id);
      if (e) log("Expense deleted", `${inr(e.amount)} · ${e.category}`, "/accounts");
      commit((d) => ({ ...d, expenses: d.expenses?.filter((x) => x.id !== id) }));
    },
    addFollowUp: (f) => {
      const u = ref.current.users?.find((x) => x.id === sessionRef.current);
      const fu: FollowUp = { ...f, id: uid(), by: u?.name, createdAt: new Date().toISOString(), status: f.type === "promise" ? "open" : f.status };
      commit((d) => ({ ...d, followUps: [fu, ...(d.followUps ?? [])] }));
      const l = lcode(f.loanId);
      if (f.type !== "reminder")
        log(
          f.type === "promise" ? "Promise to pay" : f.type === "visit" ? "Field visit" : f.type === "call" ? "Call logged" : "Note added",
          `${l ? `${l.code} · ${cname(l.customerId)}` : ""}${f.promiseAmount ? ` · ${inr(f.promiseAmount)} by ${f.promiseDate}` : ""}${f.note ? ` · ${f.note}` : ""}`,
          `/loans/${f.loanId}`,
        );
      return fu;
    },
    updateFollowUp: (id, patch) => commit((d) => ({ ...d, followUps: d.followUps?.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
    login: async (username, password) => {
      const u = ref.current.users?.find((x) => x.username.toLowerCase() === username.trim().toLowerCase());
      if (!u || !(await verify(u, password))) return "Wrong username or password";
      if (!u.active) return "This account is disabled. Ask the admin.";
      try {
        sessionStorage.setItem(SESSION, u.id);
        localStorage.setItem(SESSION, u.id);
      } catch {
        /* ignore */
      }
      commit((d) => ({ ...d, users: d.users?.map((x) => (x.id === u.id ? { ...x, lastLogin: new Date().toISOString() } : x)) }));
      setSessionId(u.id);
      sessionRef.current = u.id;
      log("Logged in", `${u.name} (${u.role})`);
      return null;
    },
    logout: () => {
      log("Logged out", ref.current.users?.find((x) => x.id === sessionRef.current)?.name ?? "");
      try {
        sessionStorage.removeItem(SESSION);
        localStorage.removeItem(SESSION);
      } catch {
        /* ignore */
      }
      setSessionId(null);
    },
    addUser: async ({ password, ...u }) => {
      const uname = u.username.trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,30}$/.test(uname)) return "Username: 3–30 letters, numbers, dot, dash";
      if (ref.current.users?.some((x) => x.username === uname)) return "That username is taken";
      if (password.length < 6) return "Password must be at least 6 characters";
      const salt = randomSalt();
      const user: User = { ...u, username: uname, id: uid(), salt, passHash: await hashPassword(password, salt), active: true, createdAt: todayISO() };
      commit((d) => ({ ...d, users: [...(d.users ?? []), user] }));
      log("User added", `${user.name} (@${user.username}, ${user.role})`, "/settings");
      return null;
    },
    updateUser: (id, patch) => commit((d) => ({ ...d, users: d.users?.map((u) => (u.id === id ? { ...u, ...patch } : u)) })),
    setPassword: async (id, password) => {
      const salt = randomSalt();
      const passHash = await hashPassword(password, salt);
      commit((d) => ({ ...d, users: d.users?.map((u) => (u.id === id ? { ...u, salt, passHash } : u)) }));
    },
    deleteUser: (id) => {
      log("User removed", ref.current.users?.find((u) => u.id === id)?.name ?? "", "/settings");
      commit((d) => ({ ...d, users: d.users?.filter((u) => u.id !== id) }));
    },
    resetDemo: () => commit((d) => ({ ...seedDB(), settings: d.settings ? { ...seedDB().settings!, theme: d.settings.theme, payment: d.settings.payment } : seedDB().settings, users: d.users })),
    clearAll: () => commit((d) => ({ ...empty, settings: d.settings, users: d.users, activity: d.activity })),
    importDB: (next: DB) => commit((d) => (next.users?.length ? next : { ...next, users: d.users })),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}
