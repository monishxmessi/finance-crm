export type LoanType = "gold" | "vehicle" | "personal" | "property" | "business" | "daily";
export type Frequency = "daily" | "weekly" | "monthly";
export type InterestMethod = "flat" | "reducing";
export type KycStatus = "verified" | "pending" | "rejected";
export type Risk = "low" | "medium" | "high";
export type PayMode = "cash" | "upi" | "bank" | "cheque" | "card";
export type LoanStatus = "pending" | "active" | "closed";
export type AssetKind = "gold" | "vehicle" | "property" | "other";
export type AssetStatus = "pledged" | "released" | "seized" | "auctioned";

export interface Location {
  lat?: number;
  lng?: number;
  /** Original Google Maps link (may be a short link that can't be parsed). */
  url?: string;
}

export interface Guarantor {
  name: string;
  phone: string;
  relation: string;
  address: string;
  location?: Location;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  phone: string;
  altPhone?: string;
  email?: string;
  dob?: string;
  gender?: "male" | "female" | "other";
  occupation?: string;
  monthlyIncome?: number;
  address: string;
  area: string;
  city: string;
  pincode?: string;
  location?: Location;
  aadhaar?: string;
  pan?: string;
  photo?: string;
  kycStatus: KycStatus;
  risk: Risk;
  guarantor?: Guarantor;
  notes?: string;
  createdAt: string;
}

export interface Asset {
  kind: AssetKind;
  description: string;
  value: number;
  status: AssetStatus;
  /** Gold: weight/purity. Vehicle: reg no, chassis, insurance expiry. Property: survey no. */
  details: Record<string, string>;
  location?: Location;
}

export interface Loan {
  id: string;
  code: string;
  customerId: string;
  type: LoanType;
  principal: number;
  /** Annual interest rate in percent. */
  rate: number;
  method: InterestMethod;
  frequency: Frequency;
  /** Number of installments. */
  tenure: number;
  startDate: string;
  processingFee: number;
  status: LoanStatus;
  asset?: Asset;
  notes?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  receiptNo: string;
  loanId: string;
  amount: number;
  date: string;
  mode: PayMode;
  note?: string;
  collectedBy?: string;
  /** GPS where the payment was collected (field agent check-in). */
  location?: Location;
  /** UPI / bank UTR, card approval code or cheque number. */
  reference?: string;
  createdAt: string;
}

export interface ThemeSettings {
  preset: string;
  brand: string;
  brandDeep: string;
  gold: string;
  canvas: string;
  animations: boolean;
  /** Light, dark, or follow the device. */
  mode?: "light" | "dark" | "system";
}

export type Role = "admin" | "manager" | "agent";

export interface User {
  id: string;
  name: string;
  username: string;
  role: Role;
  /** SHA-256 of salt + password (device-local login; real auth comes with the cloud backend). */
  passHash: string;
  salt: string;
  phone?: string;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface PaymentSettings {
  upiId?: string;
  payeeName?: string;
  /** Uploaded shop QR (PhonePe / GPay / Paytm business QR) as a data URL. */
  qrImage?: string;
  bankName?: string;
  accountName?: string;
  accountNo?: string;
  ifsc?: string;
  branch?: string;
}

export interface BusinessSettings {
  name: string;
  address: string;
  phone: string;
  gstin?: string;
  theme?: ThemeSettings;
  payment?: PaymentSettings;
}

export type ExpenseCategory = "salary" | "rent" | "fuel" | "electricity" | "stationery" | "commission" | "bank" | "other";

export interface Expense {
  id: string;
  /** expense (default) = cost; capital = owner/investor money in; drawing = owner takes money out. Capital and drawings are not profit or loss. */
  kind?: "expense" | "capital" | "drawing";
  date: string;
  category: ExpenseCategory;
  amount: number;
  mode: PayMode;
  note?: string;
  by?: string;
  createdAt: string;
}

export type FollowUpType = "call" | "visit" | "promise" | "reminder" | "note";

export interface FollowUp {
  id: string;
  loanId: string;
  type: FollowUpType;
  note?: string;
  /** For promise-to-pay: when and how much the customer promised. */
  promiseDate?: string;
  promiseAmount?: number;
  status?: "open" | "kept" | "broken";
  by?: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  at: string;
  userId?: string;
  userName?: string;
  action: string;
  detail: string;
  href?: string;
}

export interface DB {
  settings?: BusinessSettings;
  users?: User[];
  expenses?: Expense[];
  followUps?: FollowUp[];
  activity?: Activity[];
  customers: Customer[];
  loans: Loan[];
  payments: Payment[];
  seq: { customer: number; loan: number; receipt: number };
}
