import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WeeklyChangePill } from "@/components/cot/WeeklyChangePill";
import { FLOW_TYPE_LABELS } from "@/lib/cot/flow";
import { GROUP_LABELS } from "@/lib/constants/groups";
import type { CotFlowAnalysis } from "@/lib/cot/types";
import { formatNumber, formatPct1 } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const FLOW_TONE: Record<string, string> = {
  true_buying: "text-indigo-700",
  true_selling: "text-slate-700",
  short_covering: "text-zinc-600",
  deleveraging: "text-zinc-600",
  divided_market: "text-amber-700",
  reduced_participation: "text-zinc-600",
};

function Row({ flow }: { flow: CotFlowAnalysis }) {
  const d = flow.decomposition;
  return (
    <tr className="border-t">
      <td className="py-2.5 pr-3">
        <div className="font-medium">{GROUP_LABELS[flow.groupName]}</div>
        <div className={cn("text-xs", FLOW_TONE[flow.dominantFlowType])}>
          {FLOW_TYPE_LABELS[flow.dominantFlowType]}
        </div>
      </td>
      <td className="px-2 py-2.5 text-right tnum">
        {formatNumber(d.longPositions)}
        <div>
          <WeeklyChangePill value={d.longChange1w} className="mt-0.5" />
        </div>
      </td>
      <td className="px-2 py-2.5 text-right tnum">
        {formatNumber(d.shortPositions)}
        <div>
          <WeeklyChangePill value={d.shortChange1w} className="mt-0.5" />
        </div>
      </td>
      <td className="px-2 py-2.5 text-right tnum">
        {d.netPosition >= 0 ? "+" : ""}
        {formatNumber(d.netPosition)}
        <div>
          <WeeklyChangePill value={d.netChange1w} className="mt-0.5" />
        </div>
      </td>
      <td className="pl-2 py-2.5 text-right tnum">
        {formatPct1(d.bullishRatio * 100)}
        <div className="text-xs text-muted-foreground">
          {d.distanceTo50 >= 0 ? "+" : ""}
          {formatPct1(d.distanceTo50 * 100)} vs 50 %
        </div>
      </td>
    </tr>
  );
}

export function FlowDecompositionCard({ flows }: { flows: CotFlowAnalysis[] }) {
  const lead = flows[0];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Décomposition des flux</CardTitle>
        {lead && (
          <Badge tone="zinc" className="mt-1 w-fit">
            Flux dominant : {FLOW_TYPE_LABELS[lead.dominantFlowType]}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="pb-1 text-left font-medium">Groupe</th>
                <th className="px-2 pb-1 text-right font-medium">Longs</th>
                <th className="px-2 pb-1 text-right font-medium">Shorts</th>
                <th className="px-2 pb-1 text-right font-medium">Net</th>
                <th className="pl-2 pb-1 text-right font-medium">% bullish</th>
              </tr>
            </thead>
            <tbody>
              {flows.map((flow) => (
                <Row key={flow.groupName} flow={flow} />
              ))}
            </tbody>
          </table>
        </div>
        {lead && (
          <p className="mt-3 text-sm text-muted-foreground">{lead.interpretation}</p>
        )}
      </CardContent>
    </Card>
  );
}
