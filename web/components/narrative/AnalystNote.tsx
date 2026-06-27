import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DISCLAIMER_SHORT } from "@/lib/constants/site";
import type { MarketNarrative } from "@/lib/cot/types";

const BLOCKS: { key: keyof MarketNarrative; label: string }[] = [
  { key: "summary", label: "Contexte" },
  { key: "positioningRead", label: "Lecture du positionnement" },
  { key: "pricePositioningRead", label: "Prix / positionnement" },
  { key: "trappedRead", label: "Qui est exposé" },
  { key: "dominantRisk", label: "Risque dominant" },
  { key: "whatToWatchNext", label: "À surveiller ensuite" },
];

export function AnalystNote({ narrative }: { narrative: MarketNarrative }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Note d&apos;analyste</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {BLOCKS.map(({ key, label }) => (
          <div key={key}>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            <p className="text-sm leading-relaxed">{narrative[key]}</p>
          </div>
        ))}
        <p className="rounded-md border-l-2 border-amber-300 bg-amber-50/60 px-3 py-2 text-sm text-amber-900">
          {narrative.cautionNote}
        </p>
        <p className="text-xs text-muted-foreground">{DISCLAIMER_SHORT}</p>
      </CardContent>
    </Card>
  );
}
