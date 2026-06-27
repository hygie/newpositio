import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ZERO_LINE_LABELS } from "@/lib/cot/flow";
import type { ZeroLineStatus } from "@/lib/cot/types";
import { formatSigned } from "@/lib/formatters";
import type { Tone } from "@/lib/tone";

const TONES: Record<ZeroLineStatus, Tone> = {
  net_positive: "indigo",
  net_negative: "graphite",
  crossing_above_zero: "emerald",
  crossing_below_zero: "rose",
  near_zero: "zinc",
};

export function ZeroLineStatusCard({
  net,
  status,
}: {
  net: number;
  status: ZeroLineStatus;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ligne zéro</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Position nette</span>
          <span className="tnum text-lg font-semibold">{formatSigned(net)}</span>
        </div>
        <Badge tone={TONES[status]} dot>
          {ZERO_LINE_LABELS[status]}
        </Badge>
        <p className="text-xs text-muted-foreground">
          Net &gt; 0 : institutionnels majoritairement acheteurs. Le franchissement de
          zéro ne devient un signal que validé par le prix et la macro.
        </p>
      </CardContent>
    </Card>
  );
}
