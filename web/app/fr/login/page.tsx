import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Container } from "@/components/ui/section";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { features } from "@/lib/config";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

// Phase 4 scaffold. Auth is disabled by default (ENABLE_AUTH=false).
export default function LoginPage() {
  return (
    <Container className="flex min-h-[60vh] items-center justify-center py-16">
      <Card className="w-full max-w-md">
        <CardContent className="pt-8 text-center">
          <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-muted text-accent">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-xl font-semibold">Espace compte</h1>
          {features.auth ? (
            <p className="mt-2 text-sm text-muted-foreground">
              L&apos;authentification sera branchée ici (Phase 4).
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                Les comptes arrivent avec Positio Pro. En attendant, rejoignez la waitlist.
              </p>
              <Link href="/fr/pro" className="mt-5 inline-block">
                <Button>Rejoindre la waitlist</Button>
              </Link>
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
