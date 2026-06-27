import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container, PageHeader } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { features } from "@/lib/config";

export const metadata: Metadata = { title: "Compte", robots: { index: false } };

// Phase 4 scaffold — gated by ENABLE_AUTH.
export default function AccountPage() {
  if (!features.auth) {
    redirect("/fr/login");
  }
  return (
    <>
      <PageHeader eyebrow="Compte" title="Votre espace Positio" />
      <Container className="py-8">
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Watchlist, alertes et exports apparaîtront ici en version Pro.
          </CardContent>
        </Card>
      </Container>
    </>
  );
}
