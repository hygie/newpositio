import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui/section";
import { ScreenerView } from "@/components/radar/ScreenerView";
import { repository } from "@/lib/db";

export const metadata: Metadata = {
  title: "Screener COT",
  description:
    "Filtrez les marchés par alignement prix / COT, type de flux, ligne zéro, seuil 50 % et confirmation prix.",
};

export default async function ScreenerPage() {
  const rows = await repository.getScreener();

  return (
    <>
      <PageHeader
        eyebrow="Screener"
        title="Screener COT"
        description="Filtrez et triez les marchés selon la méthode prioritaire : alignement prix / COT, flux dominant, seuils zéro et 50 %, et confirmation par le prix."
      />
      <Container className="py-8">
        <ScreenerView rows={rows} />
      </Container>
    </>
  );
}
