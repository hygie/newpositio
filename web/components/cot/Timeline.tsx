import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WeeklyChangePill } from "@/components/cot/WeeklyChangePill";
import type { CotHistoryPoint } from "@/lib/cot/types";
import { formatDate, formatSigned } from "@/lib/formatters";

/** Recent weekly net positioning timeline (most recent first). */
export function Timeline({ history }: { history: CotHistoryPoint[] }) {
  const recent = history.slice(-8).reverse();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Timeline du positionnement</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-0">
          {recent.map((p, i) => {
            const prev = recent[i + 1];
            const change = prev ? p.net - prev.net : 0;
            return (
              <li
                key={p.reportDate}
                className="flex items-center justify-between border-b py-2 text-sm last:border-0"
              >
                <span className="text-muted-foreground">{formatDate(p.reportDate)}</span>
                <span className="flex items-center gap-3">
                  <span className="tnum font-medium">{formatSigned(p.net)}</span>
                  {prev && <WeeklyChangePill value={change} />}
                </span>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
