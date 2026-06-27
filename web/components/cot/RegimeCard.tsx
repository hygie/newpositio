import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RegimeBadge } from "@/components/cot/RegimeBadge";
import { ConfidenceBadge } from "@/components/cot/ConfidenceBadge";
import { getRegime } from "@/lib/cot/regimes";
import type { CotRegime } from "@/lib/cot/types";

const RISK_LABEL = {
  low: "Risque faible",
  moderate: "Risque modéré",
  elevated: "Risque élevé",
  high: "Risque fort",
} as const;

/** Secondary, synthesis-only regime block (shown below the priority read). */
export function RegimeCard({
  regime,
  weeksInRegime,
}: {
  regime: CotRegime;
  weeksInRegime: number;
}) {
  const def = getRegime(regime.regime);
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div>
          <p className="section-label">Étiquette de synthèse (secondaire)</p>
          <CardTitle className="mt-1">Régime COT</CardTitle>
        </div>
        <ConfidenceBadge confidence={regime.confidence} />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <RegimeBadge regime={regime.regime} />
          <Badge tone="zinc">{RISK_LABEL[def.risk]}</Badge>
          <Badge tone="zinc">{weeksInRegime} sem. dans le régime</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{def.pedagogy}</p>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Vigilance
          </p>
          <p className="text-sm">{def.vigilance}</p>
        </div>
      </CardContent>
    </Card>
  );
}
