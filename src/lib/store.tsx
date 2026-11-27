"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { todayISO } from "./dates";
import { summarize, type LoanSummary } from "./finance";
import { seedDB } from "./seed";
import type { BusinessSettings, Customer, DB, Loan, Payment } from "./types";

/**
 * Local-first data store (saved in this browser's localStorage).
 * The action API mirrors what a Supabase backend will expose later,
 * so pages won't change when the database is swapped in.
 */

const KEY = "sri-mithran-finance:v2";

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
}

const Ctx = createContext<Store | null>(null);

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));
const empty: DB = { customers: [], loans: [], payments: [], seq: { customer: 1001, loan: 2001, receipt: 5001 } };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(empty);
  const [ready, setReady] = useState(false);
  const today = todayISO();
  const ref = useRef<DB>(db);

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
    ref.current = initial;
    setDb(initial);
    setReady(true);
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

  const customer = useCallback((id: string) => db.customers.find((c) => c.id === id), [db.customers]);
  const loansOf = useCallback((cid: string) => db.loans.filter((l) => l.customerId === cid), [db.loans]);

  const addCustomer = useCallback((c: NewCustomer) => {
    const d = ref.current;
    const created: Customer = { ...c, id: uid(), code: `CUS-${d.seq.customer}`, createdAt: todayISO() };
    commit((d) => ({ ...d, customers: [created, ...d.customers], seq: { ...d.seq, customer: d.seq.customer + 1 } }));
    return created;
  }, [commit]);

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    commit((d) => ({ ...d, customers: d.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }, [commit]);

  const deleteCustomer = useCallback((id: string) => {
    commit((d) => {
      const loanIds = new Set(d.loans.filter((l) => l.customerId === id).map((l) => l.id));
      return {
        ...d,
        customers: d.customers.filter((c) => c.id !== id),
        loans: d.loans.filter((l) => !loanIds.has(l.id)),
        payments: d.payments.filter((p) => !loanIds.has(p.loanId)),
      };
    });
  }, [commit]);

  const addLoan = useCallback((l: NewLoan) => {
    const d = ref.current;
    const created: Loan = { ...l, id: uid(), code: `LN-${d.seq.loan}`, createdAt: todayISO() };
    commit((d) => ({ ...d, loans: [created, ...d.loans], seq: { ...d.seq, loan: d.seq.loan + 1 } }));
    return created;
  }, [commit]);

  const updateLoan = useCallback((id: string, patch: Partial<Loan>) => {
    commit((d) => ({ ...d, loans: d.loans.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  }, [commit]);

  const deleteLoan = useCallback((id: string) => {
    commit((d) => ({ ...d, loans: d.loans.filter((l) => l.id !== id), payments: d.payments.filter((p) => p.loanId !== id) }));
  }, [commit]);

  const addPayment = useCallback((p: NewPayment) => {
    const d = ref.current;
    const created: Payment = { ...p, id: uid(), receiptNo: `RCP-${d.seq.receipt}`, createdAt: new Date().toISOString() };
    commit((d) => ({ ...d, payments: [created, ...d.payments], seq: { ...d.seq, receipt: d.seq.receipt + 1 } }));
    return created;
  }, [commit]);

  const deletePayment = useCallback((id: string) => {
    commit((d) => ({ ...d, payments: d.payments.filter((p) => p.id !== id) }));
  }, [commit]);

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
    resetDemo: () => commit((d) => ({ ...seedDB(), settings: d.settings ? { ...seedDB().settings!, theme: d.settings.theme, payment: d.settings.payment } : seedDB().settings })),
    clearAll: () => commit(() => empty),
    importDB: (next: DB) => commit(() => next),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}
