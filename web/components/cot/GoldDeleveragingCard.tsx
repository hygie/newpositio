import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GoldRead, GoldReadResult } from "@/lib/cot/special-reads";
import type { Tone } from "@/lib/tone";

const TONE: Record<GoldRead, Tone> = {
  speculative_accumulation: "indigo",
  deleveraging: "zinc",
  regime_change: "rose",
  structural_support_bad_timing: "amber",
};

export function GoldDeleveragingCard({ result }: { result: GoldReadResult }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle>Or — lecture prioritaire</CardTitle>
        <Badge tone={TONE[result.read]} dot>
          {result.label}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm">{result.text}</p>
        <p className="text-xs text-muted-foreground">
          On distingue accumulation spéculative, deleveraging, changement de régime et
          soutien structurel à timing défavorable. La baisse du net ne vaut pas vente
          agressive tant que le prix ne casse pas.
        </p>
      </CardContent>
    </Card>
  );
}
