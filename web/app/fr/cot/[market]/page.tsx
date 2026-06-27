import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RegimeBadge } from "@/components/cot/RegimeBadge";
import { PriceCotAlignmentBadge } from "@/components/cot/PriceCotAlignmentBadge";
import { PriceStatusBadge } from "@/components/cot/DataQualityBadge";
import { PriorityInstitutionalRead } from "@/components/cot/PriorityInstitutionalRead";
import { FlowDecompositionCard } from "@/components/cot/FlowDecompositionCard";
import { ZeroLineStatusCard } from "@/components/cot/ZeroLineStatusCard";
import { BullishRatioCard } from "@/components/cot/BullishRatioCard";
import { WhoIsTrappedCard } from "@/components/cot/WhoIsTrappedCard";
import { InstitutionalParticipationCard } from "@/components/cot/InstitutionalParticipationCard";
import { PositioningBalanceSheet } from "@/components/cot/PositioningBalanceSheet";
import { RegimeCard } from "@/components/cot/RegimeCard";
import { Timeline } from "@/components/cot/Timeline";
import { DxyValidationChecklist } from "@/components/cot/DxyValidationChecklist";
import { GoldDeleveragingCard } from "@/components/cot/GoldDeleveragingCard";
import { PercentileBar } from "@/components/cot/PercentileBar";
import { AnalystNote } from "@/components/narrative/AnalystNote";
import { DataHygiene } from "@/components/narrative/DataHygiene";
import { PricePositioningChart } from "@/components/charts/PricePositioningChart";
import { repository } from "@/lib/db";
import { ALIGNMENT_READS } from "@/lib/cot/flow";
import { buildDxyChecklist, buildGoldRead, buildUsdRead } from "@/lib/cot/derived";
import { MARKETS, FAMILY_LABELS } from "@/lib/constants/markets";
import { DISCLAIMER_SHORT } from "@/lib/constants/site";
import { formatChangePct, formatDate } from "@/lib/formatters";

export function generateStaticParams() {
  return MARKETS.filter((m) => m.active).map((m) => ({ market: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { market: string };
}): Promise<Metadata> {
  const snapshot = await repository.getSnapshot(params.market);
  if (!snapshot) return { title: "Marché introuvable" };
  return {
    title: `${snapshot.market.name} — Lecture COT`,
    description: snapshot.narrative.summary,
  };
}

export default async function MarketPage({ params }: { params: { market: string } }) {
  const snapshot = await repository.getSnapshot(params.market);
  if (!snapshot) notFound();

  const { market, indicators, regime, narrative, priorityRead, flows, priceContext } =
    snapshot;

  const isEurUsd = market.slug === "eur-usd";
  const isGold = market.slug === "gold";

  const [jpy, gbp] = isEurUsd
    ? await Promise.all([
        repository.getSnapshot("japanese-yen"),
        repository.getSnapshot("british-pound"),
      ])
    : [undefined, undefined];

  const usdRead = isEurUsd ? buildUsdRead(snapshot) : null;
  const dxyChecklist = isEurUsd
    ? buildDxyChecklist(snapshot, jpy ?? undefined, gbp ?? undefined)
    : null;
  const goldRead = isGold ? buildGoldRead(snapshot) : null;

  return (
    <>
      {/* 1. Header marché */}
      <header className="border-b bg-surface">
        <Container className="py-8">
          <Link
            href="/fr/cot"
            className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Radar COT
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="section-label">{FAMILY_LABELS[market.family]} · {market.futuresSymbol}</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                {market.name}
              </h1>
              <p className="mt-2 max-w-2xl text-muted-foreground">{market.description}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <PriceCotAlignmentBadge alignment={indicators.priceCotAlignment} />
              <RegimeBadge regime={regime.regime} />
              <PriceStatusBadge status={indicators.priceDataStatus} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Badge tone="zinc">Rapport {market.cotReportType}</Badge>
            <Badge tone="zinc">Au {formatDate(indicators.reportDate)}</Badge>
            {market.macroSensitivity.slice(0, 4).map((m) => (
              <Badge key={m} tone="zinc">
                {m}
              </Badge>
            ))}
          </div>
        </Container>
      </header>

      <Container className="grid gap-6 py-8 lg:grid-cols-[1.6fr_1fr]">
        {/* Main column */}
        <div className="space-y-6">
          {/* 2. Lecture institutionnelle prioritaire */}
          <PriorityInstitutionalRead read={priorityRead} alignment={indicators.priceCotAlignment} />

          {/* 3. Price / COT alignment (dedicated) */}
          <Card>
            <CardHeader>
              <CardTitle>Alignement prix / COT</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <PriceCotAlignmentBadge alignment={indicators.priceCotAlignment} />
                {indicators.divergenceFlag && <Badge tone="rose" dot>Divergence prix / COT</Badge>}
              </div>
              <p className="text-sm">{ALIGNMENT_READS[indicators.priceCotAlignment]}</p>
              <p className="text-sm text-muted-foreground">
                Niveau clé : {priceContext.keyLevelLabel}. Variation prix 4 sem. :{" "}
                {formatChangePct(indicators.priceChange4w)} · 12 sem. :{" "}
                {formatChangePct(indicators.priceChange12w)}.
              </p>
            </CardContent>
          </Card>

          {/* 4. Flow decomposition */}
          <FlowDecompositionCard flows={flows} />

          {/* 8. Price vs positioning chart */}
          <Card>
            <CardHeader>
              <CardTitle>Prix vs positionnement</CardTitle>
            </CardHeader>
            <CardContent>
              {priceContext.status === "available" ? (
                <PricePositioningChart history={snapshot.history} hasPrice />
              ) : (
                <div className="space-y-3">
                  <PricePositioningChart history={snapshot.history} hasPrice={false} />
                  <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    Prix non branché pour ce marché : seule la courbe de positionnement net est
                    affichée. La lecture prix / positionnement reste incomplète.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Market-specific reads */}
          {isEurUsd && dxyChecklist && usdRead && (
            <DxyValidationChecklist checklist={dxyChecklist} usdRead={usdRead} />
          )}
          {isGold && goldRead && <GoldDeleveragingCard result={goldRead} />}

          {/* 9. Régime COT (secondary) */}
          <RegimeCard regime={regime} weeksInRegime={indicators.weeksInRegime} />

          {/* 10. Analyst note */}
          <AnalystNote narrative={narrative} />
        </div>

        {/* Side column */}
        <aside className="space-y-6">
          {/* 5. Zero line & 50 % */}
          <ZeroLineStatusCard net={indicators.netPosition} status={indicators.zeroLineCross} />
          <BullishRatioCard
            ratio={indicators.institutionalBullishRatio}
            change={indicators.institutionalBullishRatioChange}
            status={indicators.fiftyPercentCross}
          />

          {/* 6. Who is trapped */}
          <WhoIsTrappedCard
            trappedSide={regime.trappedSide}
            read={narrative.trappedRead}
            crowdingScore={indicators.crowdingScore}
          />

          {/* Participation + 7. Balance sheet */}
          <InstitutionalParticipationCard flows={flows} />

          <Card>
            <CardHeader>
              <CardTitle>Percentiles du net</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <PercentileBar label="52 semaines" value={indicators.percentile52w} />
              <PercentileBar label="156 semaines" value={indicators.percentile156w} />
              <PercentileBar label="260 semaines" value={indicators.percentile260w} />
              <p className="text-xs text-muted-foreground">z-score : {indicators.zscore.toFixed(2)}</p>
            </CardContent>
          </Card>

          <PositioningBalanceSheet observations={snapshot.observations} />

          {/* 11. Timeline */}
          <Timeline history={snapshot.history} />

          {/* 12. Data hygiene */}
          <DataHygiene indicators={indicators} warnings={regime.dataWarnings} />

          <p className="px-1 text-xs text-muted-foreground">{DISCLAIMER_SHORT}</p>
        </aside>
      </Container>
    </>
  );
}
