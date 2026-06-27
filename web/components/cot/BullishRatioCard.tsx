import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PositioningGauge } from "@/components/cot/PositioningGauge";
import { BULLISH_RATIO_LABELS } from "@/lib/cot/flow";
import type { BullishRatioStatus } from "@/lib/cot/types";
import { formatPct1 } from "@/lib/formatters";
import type { Tone } from "@/lib/tone";

const TONES: Record<BullishRatioStatus, Tone> = {
  sellers_dominant: "graphite",
  transition: "zinc",
  buyers_dominant: "indigo",
  cross_above_50: "emerald",
  cross_below_50: "rose",
};

export function BullishRatioCard({
  ratio,
  change,
  status,
}: {
  ratio: number;
  change: number;
  status: BullishRatioStatus;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Seuil 50 % — ratio acheteur institutionnel</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <PositioningGauge bullishRatio={ratio} />
        <div className="flex items-center justify-between">
          <Badge tone={TONES[status]} dot>
            {BULLISH_RATIO_LABELS[status]}
          </Badge>
          <span className="tnum text-xs text-muted-foreground">
            {change >= 0 ? "+" : ""}
            {formatPct1(change * 100)} / 1 sem.
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          % bullish = longs / (longs + shorts). Le passage au-dessus de 50 % n&apos;est
          structurel que confirmé par une cassure technique.
        </p>
      </CardContent>
    </Card>
  );
}
