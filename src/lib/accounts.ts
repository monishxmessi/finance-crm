import type { ExpenseCategory } from "./types";

export const EXPENSE_LABEL: Record<ExpenseCategory, string> = {
  salary: "Salary",
  rent: "Rent",
  fuel: "Fuel / travel",
  electricity: "Electricity",
  stationery: "Stationery",
  commission: "Commission",
  bank: "Bank charges",
  other: "Other",
};
