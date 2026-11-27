import type { PaymentSettings } from "./types";

/** Standard UPI deep link (NPCI). Any UPI app (GPay, PhonePe, Paytm, BHIM) can scan its QR. */
export function upiLink(p: PaymentSettings, amount?: number, note?: string) {
  if (!p.upiId) return undefined;
  const q = new URLSearchParams({ pa: p.upiId.trim(), pn: (p.payeeName || "").trim(), cu: "INR" });
  if (amount && amount > 0) q.set("am", amount.toFixed(2));
  if (note) q.set("tn", note.slice(0, 50));
  return `upi://pay?${q.toString().replace(/\+/g, "%20")}`;
}

export const validUpi = (id?: string) => !!id && /^[\w.\-]{2,256}@[a-zA-Z][a-zA-Z0-9]{2,64}$/.test(id.trim());
