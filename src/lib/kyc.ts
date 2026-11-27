import type { Customer } from "./types";

export function kycChecklist(c: Customer) {
  const items: [string, boolean][] = [
    ["Phone", !!c.phone],
    ["Aadhaar", !!c.aadhaar],
    ["PAN", !!c.pan],
    ["Photo", !!c.photo],
    ["Location", !!(c.location?.lat || c.location?.url)],
    ["Verified", c.kycStatus === "verified"],
  ];
  return { items, done: items.filter(([, v]) => v).length, total: items.length };
}
