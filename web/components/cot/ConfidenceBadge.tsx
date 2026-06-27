import { Badge } from "@/components/ui/badge";
import type { Confidence } from "@/lib/cot/types";
import type { Tone } from "@/lib/tone";

const LABELS: Record<Confidence, string> = {
  low: "Confiance faible",
  medium: "Confiance modérée",
  high: "Confiance élevée",
};

const TONES: Record<Confidence, Tone> = {
  low: "zinc",
  medium: "indigo",
  high: "emerald",
};

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  return <Badge tone={TONES[confidence]}>{LABELS[confidence]}</Badge>;
}
