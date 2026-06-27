import Link from "next/link";
import { Container } from "@/components/ui/section";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="section-label">Erreur 404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Page introuvable</h1>
      <p className="mt-2 max-w-md text-muted-foreground">
        Cette page n&apos;existe pas ou a été déplacée. Revenez au radar pour explorer les
        marchés.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/fr">
          <Button variant="outline">Accueil</Button>
        </Link>
        <Link href="/fr/cot">
          <Button>Radar COT</Button>
        </Link>
      </div>
    </Container>
  );
}
