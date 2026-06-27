import { Badge } from "@/components/ui/badge";
import type { PriceDataStatus } from "@/lib/cot/types";
import type { Tone } from "@/lib/tone";

export function DataQualityBadge({ score }: { score: number }) {
  let tone: Tone = "emerald";
  let label = "Données complètes";
  if (score < 70) {
    tone = "amber";
    label = "Données partielles";
  } else if (score < 85) {
    tone = "indigo";
    label = "Données correctes";
  }
  return <Badge tone={tone}>{label} · {score}/100</Badge>;
}

const PRICE_STATUS: Record<PriceDataStatus, { label: string; tone: Tone }> = {
  available: { label: "Prix branché", tone: "emerald" },
  partial: { label: "Prix partiel", tone: "amber" },
  unavailable: { label: "Prix indisponible", tone: "amber" },
  not_configured: { label: "Prix non configuré", tone: "zinc" },
};

export function PriceStatusBadge({ status }: { status: PriceDataStatus }) {
  const { label, tone } = PRICE_STATUS[status];
  return <Badge tone={tone}>{label}</Badge>;
}
