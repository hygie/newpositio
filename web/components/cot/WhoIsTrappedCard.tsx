import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CotRegime } from "@/lib/cot/types";
import { cn } from "@/lib/utils";

const SIDE_LABEL: Record<CotRegime["trappedSide"], string> = {
  longs: "Longs exposés",
  shorts: "Shorts exposés",
  none: "Pas de camp piégé",
  unclear: "Lecture ambivalente",
};

export function WhoIsTrappedCard({
  trappedSide,
  read,
  crowdingScore,
}: {
  trappedSide: CotRegime["trappedSide"];
  read: string;
  crowdingScore: number;
}) {
  const flagged = trappedSide === "longs" || trappedSide === "shorts";
  const Icon = flagged ? AlertTriangle : ShieldCheck;
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2">
        <Icon className={cn("h-4 w-4", flagged ? "text-amber-600" : "text-emerald-600")} />
        <CardTitle>Qui est piégé&nbsp;?</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{SIDE_LABEL[trappedSide]}</span>
          <span className="tnum text-xs text-muted-foreground">
            Crowding {crowdingScore}/100
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full", flagged ? "bg-amber-500" : "bg-emerald-500")}
            style={{ width: `${crowdingScore}%` }}
          />
        </div>
        <p className="text-sm text-muted-foreground">{read}</p>
      </CardContent>
    </Card>
  );
}
