import {
  Crosshair,
  Layers,
  GitBranch,
  Gauge,
  LineChart,
  Globe2,
  Flag,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfidenceBadge } from "@/components/cot/ConfidenceBadge";
import { PriceCotAlignmentBadge } from "@/components/cot/PriceCotAlignmentBadge";
import type { PriceCotAlignment, PriorityInstitutionalRead as Read } from "@/lib/cot/types";

const STEPS: { key: keyof Read; label: string; icon: typeof Crosshair }[] = [
  { key: "keyPriceLevel", label: "1. Niveau prix clé", icon: Crosshair },
  { key: "institutionalParticipation", label: "2. Participation institutionnelle", icon: Layers },
  { key: "flowDecomposition", label: "3. Décomposition du mouvement", icon: GitBranch },
  { key: "regimeThresholds", label: "4. Seuils de régime (zéro / 50 %)", icon: Gauge },
  { key: "priceCotAlignment", label: "5. Alignement prix / COT", icon: LineChart },
  { key: "macroConfirmation", label: "6. Confirmation macro", icon: Globe2 },
];

/**
 * "Lecture institutionnelle prioritaire" — the headline Price First block.
 * Rendered ABOVE the classic regime, as required by the UI hierarchy.
 */
export function PriorityInstitutionalRead({
  read,
  alignment,
}: {
  read: Read;
  alignment: PriceCotAlignment;
}) {
  return (
    <Card className="border-accent/30 ring-1 ring-accent/10">
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <p className="section-label text-accent">Méthode prioritaire · Price First</p>
          <CardTitle className="mt-1">Lecture institutionnelle prioritaire</CardTitle>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <PriceCotAlignmentBadge alignment={alignment} />
          <ConfidenceBadge confidence={read.confidence} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="space-y-3">
          {STEPS.map(({ key, label, icon: Icon }) => (
            <li key={key} className="flex gap-3">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </p>
                <p className="text-sm leading-relaxed">{read[key] as string}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="rounded-md border bg-muted/40 p-4">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-accent" />
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              7. Conclusion (contexte, pas signal)
            </p>
          </div>
          <p className="mt-2 text-sm leading-relaxed">{read.conclusion}</p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Risque principal</dt>
              <dd>{read.dominantRisk}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Ce qui invaliderait la lecture</dt>
              <dd>{read.invalidation}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted-foreground">À surveiller ensuite</dt>
              <dd>{read.whatToWatchNext}</dd>
            </div>
          </dl>
        </div>
      </CardContent>
    </Card>
  );
}
