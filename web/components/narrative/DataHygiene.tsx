import { ShieldCheck, TriangleAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataQualityBadge, PriceStatusBadge } from "@/components/cot/DataQualityBadge";
import type { CotIndicators } from "@/lib/cot/types";
import { formatDate } from "@/lib/formatters";

export function DataHygiene({
  indicators,
  warnings,
}: {
  indicators: CotIndicators;
  warnings: string[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hygiène des données</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <DataQualityBadge score={indicators.dataQualityScore} />
          <PriceStatusBadge status={indicators.priceDataStatus} />
        </div>
        <p className="text-xs text-muted-foreground">
          Rapport COT au {formatDate(indicators.reportDate)}.
        </p>
        {warnings.length > 0 ? (
          <ul className="space-y-1.5">
            {warnings.map((w) => (
              <li key={w} className="flex items-start gap-2 text-sm text-amber-800">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {w}
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-sm text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Aucune alerte de données sur ce marché.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Les données manquantes restent visibles, jamais cachées.
        </p>
      </CardContent>
    </Card>
  );
}
