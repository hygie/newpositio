import type { Metadata } from "next";
import { Bell, Download, FileText, Layers, ListChecks, Lock } from "lucide-react";
import { Container, PageHeader } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { WaitlistForm } from "@/components/pro/WaitlistForm";
import { DISCLAIMER_SHORT } from "@/lib/constants/site";

export const metadata: Metadata = {
  title: "Positio Pro",
  description:
    "La vision de Positio Pro : accès complet, historique, alertes de régime, watchlist, exports. Rejoignez la waitlist.",
};

const FEATURES = [
  { icon: Layers, title: "Tous les marchés", body: "Accès complet à toutes les familles et à l'historique." },
  { icon: Bell, title: "Alertes de régime", body: "Notifications de changement de régime et de franchissement de seuils." },
  { icon: ListChecks, title: "Watchlist", body: "Vos marchés suivis, avec lecture prioritaire personnalisée." },
  { icon: FileText, title: "Notes hebdomadaires", body: "Une synthèse sobre du positionnement multi-actifs." },
  { icon: Download, title: "Exports PDF", body: "Fiches marché exportables pour votre process." },
  { icon: Lock, title: "API privée", body: "Accès programmatique aux indicateurs (à venir)." },
];

export default function ProPage() {
  return (
    <>
      <PageHeader
        eyebrow="Version Pro"
        title="Positio Pro arrive"
        description="Positio reste sobre : pas de signaux, pas de promesses de performance. La version Pro étend la profondeur d'analyse, pas le bruit."
      />
      <Container className="py-10">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="text-lg font-semibold">Ce que prépare la version Pro</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <Card key={f.title}>
                  <CardContent className="pt-5">
                    <f.icon className="h-5 w-5 text-accent" />
                    <h3 className="mt-3 font-medium">{f.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              La version gratuite reste utile et honnête : méthode, radar et fiches marché de
              démonstration. {DISCLAIMER_SHORT}
            </p>
          </div>

          <div>
            <Card>
              <CardContent className="pt-6">
                <h2 className="text-lg font-semibold">Rejoindre la waitlist</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Soyez prévenu à l&apos;ouverture. Pas de spam, pas d&apos;engagement.
                </p>
                <div className="mt-5">
                  <WaitlistForm />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </>
  );
}
