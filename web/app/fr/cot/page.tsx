import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui/section";
import { RadarView } from "@/components/radar/RadarView";
import { MethodFirstExplainer } from "@/components/cot/MethodFirstExplainer";
import { repository } from "@/lib/db";
import { MOCK_LATEST_REPORT_DATE } from "@/lib/cot/mock";
import { formatDate } from "@/lib/formatters";

export const metadata: Metadata = {
  title: "Radar COT",
  description:
    "Radar multi-actifs du positionnement COT : alignement prix / COT, flux dominant, seuils zéro et 50 %, régime et crowding.",
};

export default async function RadarPage() {
  const items = await repository.getRadar();

  return (
    <>
      <PageHeader
        eyebrow="Radar multi-actifs"
        title="Radar COT"
        description={
          <>
            Chaque marché est lu en priorité par l&apos;alignement prix / COT et le type de
            flux dominant. Le régime classique reste une étiquette de synthèse secondaire.
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Dernier rapport : {formatDate(MOCK_LATEST_REPORT_DATE)} ·{" "}
          <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">
            données de démonstration
          </span>
        </p>
      </PageHeader>

      <Container className="py-8">
        <div className="mb-6">
          <MethodFirstExplainer compact />
        </div>
        <RadarView items={items} />
      </Container>
    </>
  );
}
