import type { InstallmentStatus, LoanSummary } from "@/lib/finance";
import type { AssetStatus, KycStatus, Risk } from "@/lib/types";
import { Badge, type Tone } from "./ui";

export const INST_TONE: Record<InstallmentStatus, Tone> = { paid: "green", partial: "purple", overdue: "red", due: "blue", upcoming: "gray" };
export const INST_LABEL: Record<InstallmentStatus, string> = { paid: "Paid", partial: "Partial", overdue: "Overdue", due: "Due today", upcoming: "Upcoming" };

export function HealthBadge({ s }: { s: LoanSummary }) {
  const map: Record<LoanSummary["health"], [Tone, string]> = {
    regular: ["green", "Regular"],
    overdue: ["red", s.maxDaysOverdue ? `Overdue ${s.maxDaysOverdue}d` : "Overdue"],
    closed: ["gray", "Closed"],
    pending: ["amber", "Pending approval"],
  };
  const [tone, label] = map[s.health];
  return <Badge tone={tone}>{label}</Badge>;
}

export function KycBadge({ status }: { status: KycStatus }) {
  const map: Record<KycStatus, [Tone, string]> = { verified: ["green", "KYC verified"], pending: ["amber", "KYC pending"], rejected: ["red", "KYC rejected"] };
  return <Badge tone={map[status][0]}>{map[status][1]}</Badge>;
}

export function RiskBadge({ risk }: { risk: Risk }) {
  const map: Record<Risk, Tone> = { low: "green", medium: "amber", high: "red" };
  return <Badge tone={map[risk]}>{risk[0].toUpperCase() + risk.slice(1)} risk</Badge>;
}

export function AssetBadge({ status }: { status: AssetStatus }) {
  const map: Record<AssetStatus, Tone> = { pledged: "blue", released: "green", seized: "red", auctioned: "gray" };
  return <Badge tone={map[status]}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}
