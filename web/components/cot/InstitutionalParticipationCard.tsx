import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GROUP_LABELS, GROUP_ROLES } from "@/lib/constants/groups";
import { FLOW_TYPE_LABELS } from "@/lib/cot/flow";
import type { CotFlowAnalysis } from "@/lib/cot/types";
import { formatPct1, formatSigned } from "@/lib/formatters";

/** Shows the priority groups separately + the composite, with their roles. */
export function InstitutionalParticipationCard({
  flows,
}: {
  flows: CotFlowAnalysis[];
}) {
  const composite = flows[0];
  const members = flows.slice(1);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Participation institutionnelle</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {composite && (
          <div className="rounded-md bg-muted/60 p-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">{GROUP_LABELS[composite.groupName]}</span>
              <span className="tnum text-sm font-semibold">
                {formatSigned(composite.decomposition.netPosition)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {GROUP_ROLES[composite.groupName]} · {FLOW_TYPE_LABELS[composite.dominantFlowType]}
            </p>
          </div>
        )}
        {members.map((m) => (
          <div key={m.groupName} className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-medium">{GROUP_LABELS[m.groupName]}</div>
              {GROUP_ROLES[m.groupName] && (
                <div className="text-xs text-muted-foreground">{GROUP_ROLES[m.groupName]}</div>
              )}
            </div>
            <div className="text-right">
              <div className="tnum text-sm font-medium">
                {formatSigned(m.decomposition.netPosition)}
              </div>
              <div className="tnum text-xs text-muted-foreground">
                {formatPct1(m.decomposition.bullishRatio * 100)} bullish
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
