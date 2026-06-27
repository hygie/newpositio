import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GROUP_LABELS } from "@/lib/constants/groups";
import type { CotObservation } from "@/lib/cot/types";
import { formatNumber, formatSigned } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** Positioning Balance Sheet — raw longs / shorts / net per reporting group. */
export function PositioningBalanceSheet({
  observations,
}: {
  observations: CotObservation[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Bilan de positionnement</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="pb-2 text-left font-medium">Groupe</th>
                <th className="px-2 pb-2 text-right font-medium">Longs</th>
                <th className="px-2 pb-2 text-right font-medium">Shorts</th>
                <th className="pl-2 pb-2 text-right font-medium">Net</th>
              </tr>
            </thead>
            <tbody>
              {observations.map((o) => {
                const ratio = o.longPositions / (o.longPositions + o.shortPositions || 1);
                return (
                  <tr key={o.groupName} className="border-t">
                    <td className="py-2">{GROUP_LABELS[o.groupName]}</td>
                    <td className="px-2 py-2 text-right tnum">{formatNumber(o.longPositions)}</td>
                    <td className="px-2 py-2 text-right tnum">{formatNumber(o.shortPositions)}</td>
                    <td
                      className={cn(
                        "pl-2 py-2 text-right tnum font-medium",
                        ratio >= 0.5 ? "text-indigo-700" : "text-slate-700",
                      )}
                    >
                      {formatSigned(o.netPosition)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
