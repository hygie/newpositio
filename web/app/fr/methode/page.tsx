import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { MethodFirstExplainer } from "@/components/cot/MethodFirstExplainer";
import { RegimeBadge } from "@/components/cot/RegimeBadge";
import { REGIMES, REGIME_ORDER } from "@/lib/cot/regimes";
import { DISCLAIMER } from "@/lib/constants/site";

export const metadata: Metadata = {
  title: "Méthode",
  description:
    "La méthode Positio : commencer par le prix, lire la participation institutionnelle, décomposer les flux, puis conclure en scénario.",
};

function Section({
  id,
  label,
  title,
  children,
}: {
  id: string;
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <p className="section-label">{label}</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

export default function MethodePage() {
  return (
    <>
      <PageHeader
        eyebrow="Méthodologie"
        title="Comment lire le COT avec Positio"
        description="Positio ne cherche pas à vous faire cliquer plus vite. Il vous aide à mieux penser le marché. La méthode prioritaire commence toujours par le prix."
      />

      <Container className="grid gap-12 py-10 lg:grid-cols-[220px_1fr]">
        {/* TOC */}
        <nav className="hidden lg:block">
          <div className="sticky top-20 space-y-1 text-sm">
            <p className="section-label mb-2">Sommaire</p>
            {[
              ["price-first", "Toujours commencer par le prix"],
              ["cot", "Ce qu'est le COT"],
              ["not-cot", "Ce que le COT n'est pas"],
              ["acteurs", "Groupes d'acteurs"],
              ["extremes", "Extrêmes & consensus"],
              ["pieges", "Pièges de lecture"],
              ["price-vs", "Prix vs positionnement"],
              ["regimes", "Régimes"],
              ["confidence", "Confidence"],
              ["hygiene", "Hygiène des données"],
              ["routine", "Routine d'utilisation"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="block rounded px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>

        <div className="max-w-2xl space-y-12">
          <div id="price-first" className="scroll-mt-20 space-y-4">
            <MethodFirstExplainer />
            <div className="rounded-lg border bg-surface p-5 text-sm leading-relaxed">
              <p className="font-medium">Quatre situations de référence :</p>
              <ul className="mt-2 space-y-1.5 text-muted-foreground">
                <li>• COT aligné + prix confirmé + macro cohérente = <strong className="text-foreground">contexte fort</strong>.</li>
                <li>• COT aligné mais prix non confirmé = <strong className="text-foreground">surveillance</strong>.</li>
                <li>• COT contradictoire + prix sur niveau clé = <strong className="text-foreground">prudence</strong>.</li>
                <li>• COT extrême + prix bloqué = <strong className="text-foreground">risque de squeeze / reversal</strong>.</li>
              </ul>
            </div>
          </div>

          <Section id="cot" label="Définition" title="Ce qu'est le COT">
            <p>
              Le rapport COT (Commitments of Traders) de la CFTC publie chaque semaine le
              positionnement des grandes catégories d&apos;acteurs sur les marchés à terme
              américains. C&apos;est un outil de <strong className="text-foreground">contexte</strong>,
              un révélateur de consensus, un outil de lecture des excès et d&apos;hygiène de marché.
            </p>
            <p>Le COT est du carburant, pas un déclencheur.</p>
          </Section>

          <Section id="not-cot" label="Limites" title="Ce que le COT n'est pas">
            <p>
              Le COT n&apos;est pas un signal d&apos;entrée. Il ne dit pas « acheter » ni « vendre ».
              Il est publié avec décalage, et la position nette seule peut mentir : une hausse du net
              peut venir d&apos;un vrai achat comme d&apos;un simple rachat de shorts.
            </p>
          </Section>

          <Section id="acteurs" label="Acteurs" title="Groupes d'acteurs">
            <p>Pour le FX et les indices (rapport TFF) :</p>
            <ul className="space-y-1.5">
              <li>• <strong className="text-foreground">Asset Managers</strong> : structurels, lents, moyen / long terme — valident une tendance durable.</li>
              <li>• <strong className="text-foreground">Leveraged Funds</strong> : tactiques, spéculatifs, parfois précoces — utiles pour retournements et squeeze.</li>
              <li>• <strong className="text-foreground">Composite institutionnel</strong> = Asset Managers + Leveraged Funds.</li>
            </ul>
            <p>Pour les matières premières (rapport Disaggregated) : Managed Money (spéculatif), Producer / Merchant (couverture), Swap Dealers (intermédiation).</p>
          </Section>

          <Section id="extremes" label="Excès" title="Extrêmes & consensus">
            <p>
              Un extrême peut durer. Un consensus peut continuer tant que le prix le confirme. Le
              risque commence quand le prix cesse de valider le positionnement. Positio situe le
              positionnement par percentiles (52 / 156 / 260 semaines) et z-score.
            </p>
          </Section>

          <Section id="pieges" label="Vigilance" title="Pièges de lecture">
            <ul className="space-y-1.5">
              <li>• Confondre short covering et vraie accumulation acheteuse.</li>
              <li>• Confondre deleveraging / prise de profit et vente agressive.</li>
              <li>• Lire le net sans décomposer longs et shorts bruts.</li>
              <li>• Conclure sur un franchissement de zéro ou 50 % sans confirmation prix.</li>
              <li>• Lire le dollar via EUR/USD seul, sans valider le panier (DXY).</li>
            </ul>
          </Section>

          <Section id="price-vs" label="Confirmation" title="Prix vs positionnement">
            <p>
              Positio compare systématiquement le prix et le positionnement : cassure confirmée par
              le COT, cassure sans participation, COT fort mais prix bloqué, COT baissier mais prix
              qui tient… Une divergence n&apos;est pas un signal de retournement : c&apos;est une
              tension à surveiller.
            </p>
          </Section>

          <Section id="regimes" label="Synthèse" title="Régimes (étiquettes secondaires)">
            <p>
              Les régimes classiques sont des étiquettes de synthèse, présentées <em>après</em> la
              lecture prioritaire :
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {REGIME_ORDER.map((key) => {
                const r = REGIMES[key];
                return (
                  <Card key={key}>
                    <CardContent className="pt-4">
                      <RegimeBadge regime={key} />
                      <p className="mt-2 text-sm text-muted-foreground">{r.pedagogy}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </Section>

          <Section id="confidence" label="Confiance" title="Confidence">
            <p>
              Chaque lecture porte un niveau de confiance (faible / modérée / élevée), fonction de
              l&apos;intensité du positionnement, de la qualité des données et de la disponibilité du
              prix. Une lecture faible est assumée comme faible.
            </p>
          </Section>

          <Section id="hygiene" label="Données" title="Hygiène des données">
            <p>
              Les données manquantes restent visibles, jamais cachées. Quand le prix n&apos;est pas
              branché, l&apos;alignement prix / COT est marqué « incomplet » plutôt que forcé.
            </p>
          </Section>

          <Section id="routine" label="Pratique" title="Routine d'utilisation">
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Lire le prix et identifier le niveau technique clé.</li>
              <li>Lire la participation institutionnelle (composite + composantes).</li>
              <li>Décomposer le mouvement du net (longs / shorts bruts).</li>
              <li>Situer net vs zéro et % bullish vs 50 %.</li>
              <li>Évaluer l&apos;alignement prix / COT.</li>
              <li>Ajouter la confirmation macro.</li>
              <li>Conclure en scénario, jamais en signal.</li>
            </ol>
          </Section>

          <p className="rounded-lg border bg-surface p-5 text-xs leading-relaxed text-muted-foreground">
            {DISCLAIMER}
          </p>
        </div>
      </Container>
    </>
  );
}
