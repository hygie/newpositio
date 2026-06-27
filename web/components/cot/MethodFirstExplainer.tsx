import { Card, CardContent } from "@/components/ui/card";
import { PRICE_FIRST_FORMULA } from "@/lib/constants/site";

const STEPS = [
  "Le COT ne donne pas l'entrée.",
  "Le prix définit le niveau.",
  "Le COT dit qui participe.",
  "Les longs et shorts bruts expliquent la qualité du mouvement.",
  "La position nette seule peut mentir.",
  "Le seuil zéro montre le camp dominant.",
  "Le seuil 50 % montre la majorité institutionnelle.",
  "Le contexte macro évite les lectures isolées.",
];

/** Compact "Toujours commencer par le prix" explainer. */
export function MethodFirstExplainer({ compact = false }: { compact?: boolean }) {
  return (
    <Card className="border-accent/30 bg-accent/[0.03]">
      <CardContent className="pt-5">
        <p className="section-label text-accent">Méthode prioritaire</p>
        <h3 className="mt-1 text-lg font-semibold">Toujours commencer par le prix</h3>
        <div className="mt-3 rounded-md bg-surface px-4 py-3 font-mono text-sm shadow-card">
          {PRICE_FIRST_FORMULA}
        </div>
        {!compact && (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {STEPS.map((s) => (
              <li key={s} className="flex gap-2 text-sm text-muted-foreground">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {s}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm font-medium text-foreground">
          Le COT est du carburant, pas un déclencheur.
        </p>
      </CardContent>
    </Card>
  );
}
