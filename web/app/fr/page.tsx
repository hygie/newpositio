import Link from "next/link";
import { ArrowRight, Compass, Gauge, LineChart, ShieldQuestion } from "lucide-react";
import { Container } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MarketCard } from "@/components/market-card/MarketCard";
import { MethodFirstExplainer } from "@/components/cot/MethodFirstExplainer";
import { repository } from "@/lib/db";
import { SITE } from "@/lib/constants/site";

export default async function HomePage() {
  const radar = await repository.getRadar();
  const featured = radar.slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="border-b bg-surface">
        <Container className="py-16 sm:py-24">
          <Badge tone="indigo" className="mb-5">
            COT · Positionnement · Risque
          </Badge>
          <h1 className="max-w-3xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
            {SITE.tagline}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            {SITE.subtagline} Positio transforme les données COT en lecture de marché :
            contexte, positionnement institutionnel, extrêmes et risque de squeeze.
          </p>
          <p className="mt-3 font-medium">{SITE.principle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/fr/cot">
              <Button size="lg">
                Explorer le radar COT
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/fr/methode">
              <Button size="lg" variant="outline">
                Lire la méthode
              </Button>
            </Link>
          </div>
        </Container>
      </section>

      {/* Problem / solution */}
      <Container className="py-16">
        <div className="grid gap-6 lg:grid-cols-3">
          <FeatureCard
            icon={ShieldQuestion}
            title="Le problème"
            body="Le COT est souvent lu comme un signal : « les institutionnels achètent, donc j'achète ». C'est une erreur. Un extrême peut durer, un consensus peut continuer tant que le prix le confirme."
          />
          <FeatureCard
            icon={Compass}
            title="La solution"
            body="Positio lit le prix d'abord, puis demande au COT qui participe réellement : vraie accumulation, short covering, prise de profit ou piège. Le net seul peut mentir."
          />
          <FeatureCard
            icon={Gauge}
            title="Le résultat"
            body="Une fiche par marché : niveau clé, participation institutionnelle, décomposition des flux, seuils zéro / 50 %, alignement prix-COT, macro et scénario — jamais un ordre d'achat."
          />
        </div>
      </Container>

      {/* Method */}
      <Container className="pb-16">
        <MethodFirstExplainer />
      </Container>

      {/* Featured markets */}
      <section className="border-y bg-surface py-16">
        <Container>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="section-label">Aperçu</p>
              <h2 className="text-2xl font-semibold tracking-tight">Exemples de lecture marché</h2>
            </div>
            <Link href="/fr/cot" className="hidden sm:block">
              <Button variant="ghost" size="sm">
                Tout le radar <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          <div className="card-grid">
            {featured.map((item) => (
              <MarketCard key={item.slug} item={item} />
            ))}
          </div>
        </Container>
      </section>

      {/* CTA */}
      <Container className="py-16">
        <Card className="overflow-hidden">
          <CardContent className="flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <div className="flex items-center gap-2">
                <LineChart className="h-5 w-5 text-accent" />
                <h2 className="text-xl font-semibold tracking-tight">
                  Positio Pro arrive
                </h2>
              </div>
              <p className="mt-2 text-muted-foreground">
                Accès complet aux marchés, historique, alertes de changement de régime,
                watchlist et exports. Sobre, sans hype. Rejoignez la waitlist.
              </p>
            </div>
            <Link href="/fr/pro">
              <Button size="lg">
                Rejoindre la waitlist
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </Container>
    </>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Compass;
  title: string;
  body: string;
}) {
  return (
    <Card className="h-full">
      <CardContent className="pt-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-accent">
          <Icon className="h-5 w-5" />
        </span>
        <h3 className="mt-4 font-semibold">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
      </CardContent>
    </Card>
  );
}
