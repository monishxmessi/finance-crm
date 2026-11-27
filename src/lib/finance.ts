import { addDays, addMonths, diffDays } from "./dates";
import type { Frequency, InterestMethod, Loan, LoanType, Payment } from "./types";

export const PERIODS_PER_YEAR: Record<Frequency, number> = { daily: 365, weekly: 52, monthly: 12 };

export const LOAN_TYPES: Record<LoanType, { label: string; color: string; defaultFreq: Frequency; defaultRate: number }> = {
  gold: { label: "Gold Loan", color: "#f59e0b", defaultFreq: "monthly", defaultRate: 12 },
  vehicle: { label: "Vehicle Loan", color: "#3b82f6", defaultFreq: "monthly", defaultRate: 14 },
  personal: { label: "Personal Loan", color: "#8b5cf6", defaultFreq: "monthly", defaultRate: 18 },
  property: { label: "Property Loan", color: "#0ea5e9", defaultFreq: "monthly", defaultRate: 13 },
  business: { label: "Business Loan", color: "#14b8a6", defaultFreq: "weekly", defaultRate: 16 },
  daily: { label: "Daily Collection", color: "#16c172", defaultFreq: "daily", defaultRate: 24 },
};

export const FREQ_LABEL: Record<Frequency, string> = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };
export const FREQ_UNIT: Record<Frequency, string> = { daily: "days", weekly: "weeks", monthly: "months" };

export function inr(n: number, opts: { compact?: boolean } = {}) {
  if (opts.compact) {
    const a = Math.abs(n);
    const sign = n < 0 ? "−" : "";
    if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(2)} Cr`;
    if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(2)} L`;
    if (a >= 1e3) return `${sign}₹${(a / 1e3).toFixed(1)}K`;
  }
  const v = Math.round(n);
  return (v < 0 ? "−₹" : "₹") + Math.abs(v).toLocaleString("en-IN");
}

export interface EmiResult {
  emi: number;
  totalInterest: number;
  totalPayable: number;
}

export function computeEmi(principal: number, rate: number, n: number, freq: Frequency, method: InterestMethod): EmiResult {
  if (!principal || !n || n < 1) return { emi: 0, totalInterest: 0, totalPayable: 0 };
  const ppy = PERIODS_PER_YEAR[freq];
  if (method === "flat") {
    const totalInterest = (principal * rate * n) / (100 * ppy);
    const totalPayable = principal + totalInterest;
    return { emi: Math.round(totalPayable / n), totalInterest: Math.round(totalInterest), totalPayable: Math.round(totalPayable) };
  }
  const i = rate / 100 / ppy;
  const emi = i === 0 ? principal / n : (principal * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1);
  const totalPayable = Math.round(emi * n);
  return { emi: Math.round(emi), totalInterest: totalPayable - principal, totalPayable };
}

export function dueDate(start: string, freq: Frequency, k: number) {
  if (freq === "daily") return addDays(start, k);
  if (freq === "weekly") return addDays(start, 7 * k);
  return addMonths(start, k);
}

export type InstallmentStatus = "paid" | "partial" | "overdue" | "due" | "upcoming";

export interface Installment {
  no: number;
  dueDate: string;
  amount: number;
  paid: number;
  status: InstallmentStatus;
}

export function buildSchedule(loan: Loan, payments: Payment[], today: string): Installment[] {
  const { emi, totalPayable } = computeEmi(loan.principal, loan.rate, loan.tenure, loan.frequency, loan.method);
  let pool = payments.filter((p) => p.loanId === loan.id).reduce((s, p) => s + p.amount, 0);
  const rows: Installment[] = [];
  for (let k = 1; k <= loan.tenure; k++) {
    // last installment absorbs rounding so the schedule sums exactly to totalPayable
    const amount = k === loan.tenure ? totalPayable - emi * (loan.tenure - 1) : emi;
    const paid = Math.min(pool, amount);
    pool -= paid;
    const due = dueDate(loan.startDate, loan.frequency, k);
    let status: InstallmentStatus;
    if (paid >= amount) status = "paid";
    else if (paid > 0) status = "partial";
    else if (due < today) status = "overdue";
    else if (due === today) status = "due";
    else status = "upcoming";
    rows.push({ no: k, dueDate: due, amount, paid, status });
  }
  return rows;
}

export interface LoanSummary {
  emi: number;
  totalPayable: number;
  totalInterest: number;
  paid: number;
  outstanding: number;
  overdueAmount: number;
  overdueCount: number;
  maxDaysOverdue: number;
  paidCount: number;
  nextDue?: Installment;
  health: "closed" | "pending" | "regular" | "overdue";
  progress: number;
  schedule: Installment[];
}

export function summarize(loan: Loan, payments: Payment[], today: string): LoanSummary {
  const r = computeEmi(loan.principal, loan.rate, loan.tenure, loan.frequency, loan.method);
  const schedule = buildSchedule(loan, payments, today);
  const paid = payments.filter((p) => p.loanId === loan.id).reduce((s, p) => s + p.amount, 0);
  const late = schedule.filter((i) => i.dueDate < today && i.paid < i.amount);
  const overdueAmount = late.reduce((s, i) => s + (i.amount - i.paid), 0);
  const maxDaysOverdue = late.length ? diffDays(today, late[0].dueDate) : 0;
  const nextDue = schedule.find((i) => i.paid < i.amount);
  const outstanding = Math.max(0, r.totalPayable - paid);
  const health: LoanSummary["health"] =
    loan.status === "pending" ? "pending" : loan.status === "closed" || outstanding === 0 ? "closed" : overdueAmount > 0 ? "overdue" : "regular";
  return {
    ...r,
    paid,
    outstanding,
    overdueAmount,
    overdueCount: late.length,
    maxDaysOverdue,
    paidCount: schedule.filter((i) => i.status === "paid").length,
    nextDue,
    health,
    progress: r.totalPayable ? Math.min(1, paid / r.totalPayable) : 0,
    schedule,
  };
}

export function overdueBucket(days: number) {
  if (days <= 0) return "Current";
  if (days <= 30) return "1–30 days";
  if (days <= 60) return "31–60 days";
  if (days <= 90) return "61–90 days";
  return "90+ days (NPA)";
}

export function loanTitle(loan: Loan) {
  return `${LOAN_TYPES[loan.type].label} · ${loan.code}`;
}
