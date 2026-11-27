import { addDays, addMonths, todayISO } from "./dates";
import { buildSchedule } from "./finance";
import { BRAND } from "./brand";
import type { Customer, DB, Expense, FollowUp, Loan, Payment } from "./types";

/** Demo data generated relative to today so the dashboard always looks alive. */
export function seedDB(): DB {
  const today = todayISO();
  const created = addDays(today, -200);

  const people: Array<[string, string, string, string, number, number, string, Customer["kycStatus"], Customer["risk"]]> = [
    ["Arun Kumar", "Auto Driver", "T. Nagar", "Chennai", 13.0418, 80.2341, "9840012345", "verified", "low"],
    ["Priya Lakshmi", "Tailoring Shop", "Gandhipuram", "Coimbatore", 11.0168, 76.9558, "9894023456", "verified", "low"],
    ["Karthik Raja", "Vegetable Vendor", "Anna Nagar", "Madurai", 9.9252, 78.1198, "9787034567", "verified", "medium"],
    ["Meena Sundaram", "Teacher", "Srirangam", "Trichy", 10.8622, 78.6937, "9944045678", "verified", "low"],
    ["Suresh Babu", "Lorry Owner", "Fairlands", "Salem", 11.6643, 78.146, "9003056789", "verified", "medium"],
    ["Divya Bharathi", "Beauty Parlour", "Velachery", "Chennai", 12.9815, 80.218, "9962067890", "pending", "low"],
    ["Ganesh Moorthy", "Kirana Store", "RS Puram", "Coimbatore", 11.0089, 76.9496, "9842078901", "verified", "high"],
    ["Lakshmi Narayanan", "Farmer", "Thiruvarur Rd", "Thanjavur", 10.787, 79.1378, "9790089012", "verified", "medium"],
    ["Rahul Venkatesh", "Software Engineer", "OMR, Sholinganallur", "Chennai", 12.901, 80.2279, "9884090123", "pending", "low"],
    ["Fathima Begum", "Textile Trader", "Town Hall", "Erode", 11.341, 77.7172, "9842101234", "verified", "low"],
  ];

  const customers: Customer[] = people.map(([name, occ, area, city, lat, lng, phone, kyc, risk], i) => ({
    id: `c${i + 1}`,
    code: `CUS-${1001 + i}`,
    name,
    phone,
    occupation: occ,
    monthlyIncome: 15000 + ((i * 7919) % 60) * 1000,
    address: `${12 + i * 3}, ${["Main Road", "Kovil Street", "Bazaar Street", "2nd Cross", "Nehru Street"][i % 5]}`,
    area,
    city,
    pincode: String(600017 + i * 1311).slice(0, 6),
    location: { lat, lng },
    aadhaar: `XXXX XXXX ${String(4321 + i * 111).slice(0, 4)}`,
    pan: kyc === "verified" ? `ABCPK${1234 + i}L` : undefined,
    kycStatus: kyc,
    risk,
    gender: i % 3 === 1 ? "female" : "male",
    guarantor:
      i % 2 === 0
        ? { name: ["Ravi", "Selvam", "Murugan", "Kannan", "Senthil"][i % 5] + " " + name.split(" ")[1], phone: `98400${10000 + i * 37}`, relation: ["Brother", "Father", "Friend"][i % 3], address: `${area}, ${city}`, location: { lat: lat + 0.004, lng: lng - 0.003 } }
        : undefined,
    createdAt: addDays(created, i * 12),
  }));

  const L = (
    i: number,
    customerId: string,
    type: Loan["type"],
    principal: number,
    rate: number,
    frequency: Loan["frequency"],
    tenure: number,
    startDate: string,
    asset?: Loan["asset"],
    status: Loan["status"] = "active",
  ): Loan => ({
    id: `l${i}`,
    code: `LN-${2000 + i}`,
    customerId,
    type,
    principal,
    rate,
    method: type === "daily" || type === "gold" || type === "business" ? "flat" : "reducing",
    frequency,
    tenure,
    startDate,
    processingFee: Math.round(principal * 0.01),
    status,
    asset,
    createdAt: startDate,
  });

  const loans: Loan[] = [
    L(1, "c1", "vehicle", 85000, 14, "monthly", 18, addDays(addMonths(today, -7), 3), {
      kind: "vehicle", description: "Bajaj RE Auto Rickshaw", value: 210000, status: "pledged",
      details: { "Reg. No": "TN 09 AX 4521", Chassis: "MD2A27AZ5KWB12345", "Insurance expiry": addDays(today, 24) },
    }),
    L(2, "c2", "gold", 120000, 12, "monthly", 12, addDays(addMonths(today, -4), -5), {
      kind: "gold", description: "Necklace + 2 bangles", value: 168000, status: "pledged",
      details: { Weight: "28.4 g", Purity: "22K (916)", "Packet No": "GP-0142" },
    }),
    L(3, "c3", "daily", 20000, 24, "daily", 100, addDays(today, -30)),
    L(4, "c4", "personal", 150000, 18, "monthly", 24, addDays(addMonths(today, -10), 9)),
    L(5, "c5", "vehicle", 650000, 13, "monthly", 36, addDays(addMonths(today, -14), -2), {
      kind: "vehicle", description: "Tata 1109 Lorry", value: 1250000, status: "pledged",
      details: { "Reg. No": "TN 30 BK 7788", Chassis: "MAT448013K1P54321", "Insurance expiry": addDays(today, 120) },
    }),
    L(6, "c6", "business", 60000, 16, "weekly", 26, addDays(today, -56)),
    L(7, "c7", "daily", 30000, 24, "daily", 100, addDays(today, -45)),
    L(8, "c8", "property", 800000, 13, "monthly", 60, addDays(addMonths(today, -9), 12), {
      kind: "property", description: "2.5 acre agricultural land", value: 2400000, status: "pledged",
      details: { "Survey No": "142/3B", Village: "Nanjikottai", "Patta No": "1187" },
      location: { lat: 10.7612, lng: 79.1101 },
    }),
    L(9, "c10", "gold", 75000, 12, "monthly", 6, addDays(addMonths(today, -6), 6), {
      kind: "gold", description: "Gold chain", value: 98000, status: "pledged",
      details: { Weight: "16.2 g", Purity: "22K (916)", "Packet No": "GP-0098" },
    }),
    L(10, "c1", "personal", 40000, 18, "monthly", 10, addDays(addMonths(today, -12), -8), undefined, "closed"),
    L(11, "c9", "personal", 200000, 16, "monthly", 24, today, undefined, "pending"),
    L(12, "c10", "daily", 25000, 24, "daily", 100, addDays(today, -12)),
  ];

  // behaviour per loan: how many past installments get paid (fraction), simulating good / late payers
  const behaviour: Record<string, number> = { l1: 1, l2: 1, l3: 0.9, l4: 1, l5: 0.85, l6: 0.7, l7: 0.65, l8: 1, l9: 0.8, l10: 1, l12: 1 };
  const modes: Payment["mode"][] = ["cash", "upi", "upi", "bank", "cash"];
  const payments: Payment[] = [];
  let receipt = 5001;

  for (const loan of loans) {
    if (loan.status === "pending") continue;
    const sched = buildSchedule(loan, [], today);
    const past = sched.filter((s) => s.dueDate <= today);
    const n = loan.status === "closed" ? sched.length : Math.floor(past.length * (behaviour[loan.id] ?? 1));
    for (let k = 0; k < n; k++) {
      const inst = sched[k];
      const partial = loan.id === "l6" && k === n - 1;
      payments.push({
        id: `p${receipt}`,
        receiptNo: `RCP-${receipt++}`,
        loanId: loan.id,
        amount: partial ? Math.round(inst.amount / 2) : inst.amount,
        date: inst.dueDate > today ? today : inst.dueDate,
        mode: loan.frequency === "daily" ? "cash" : modes[k % modes.length],
        collectedBy: loan.frequency === "daily" ? "Field Agent · Vijay" : "Office",
        createdAt: inst.dueDate,
      });
    }
  }

  // sample office expenses for the last ~2 months
  const expenses: Expense[] = [
    { id: "cap1", kind: "capital", date: addDays(today, -460), category: "other", amount: 3000000, mode: "bank", note: "Owner capital", createdAt: today },
  ];
  const monthStart = today.slice(0, 8) + "01";
  for (const m of [addMonths(monthStart, -1), monthStart]) {
    expenses.push(
      { id: `e${expenses.length}`, date: m, category: "rent", amount: 15000, mode: "bank", note: "Office rent", createdAt: m },
      { id: `e${expenses.length + 1}`, date: m, category: "salary", amount: 24000, mode: "bank", note: "Staff salary (2)", createdAt: m },
      { id: `e${expenses.length + 2}`, date: addDays(m, 6), category: "electricity", amount: 2240, mode: "upi", note: "EB bill", createdAt: m },
    );
  }
  for (let k = 1; k <= 40; k += 3) {
    const d = addDays(today, -k);
    expenses.push({ id: `ef${k}`, date: d, category: "fuel", amount: 300 + ((k * 37) % 5) * 60, mode: "cash", note: "Field agent petrol", createdAt: d });
  }
  expenses.push({ id: "es1", date: addDays(today, -9), category: "stationery", amount: 850, mode: "cash", note: "Receipt books, files", createdAt: today });

  const followUps: FollowUp[] = [
    { id: "f1", loanId: "l5", type: "promise", promiseDate: addDays(today, 1), promiseAmount: 30000, status: "open", note: "Will pay after lorry trip payment", by: "Branch Manager", createdAt: addDays(today, -2) },
    { id: "f2", loanId: "l7", type: "promise", promiseDate: addDays(today, -3), promiseAmount: 2000, status: "open", note: "Promised on Monday", by: "Vijay (Field Agent)", createdAt: addDays(today, -6) },
    { id: "f3", loanId: "l7", type: "visit", note: "Shop closed, met wife. Asked to call back", by: "Vijay (Field Agent)", createdAt: addDays(today, -1) },
    { id: "f4", loanId: "l6", type: "call", note: "Customer said business slow this week", by: "Branch Manager", createdAt: addDays(today, -4) },
    { id: "f5", loanId: "l9", type: "promise", promiseDate: today, promiseAmount: 13250, status: "open", note: "Coming to office today", by: "Owner (Admin)", createdAt: addDays(today, -1) },
  ];

  return {
    expenses,
    followUps,
    settings: { name: BRAND.name, address: "", phone: BRAND.phones.join(" / ") },
    customers,
    loans,
    payments,
    seq: { customer: 1001 + customers.length, loan: 2000 + loans.length + 1, receipt } };
}
