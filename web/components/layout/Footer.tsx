import Link from "next/link";
import { Container } from "@/components/ui/section";
import { DISCLAIMER, NAV_LINKS, SITE } from "@/lib/constants/site";

export function Footer() {
  return (
    <footer className="mt-16 border-t bg-surface">
      <Container className="py-10">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <p className="font-semibold tracking-tight">{SITE.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{SITE.tagline}</p>
            <p className="text-sm text-muted-foreground">{SITE.subtagline}</p>
          </div>
          <nav className="flex flex-col gap-2 text-sm">
            <span className="section-label">Navigation</span>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-muted-foreground hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <Link href="/fr/methode" className="text-muted-foreground hover:text-foreground">
              Méthodologie
            </Link>
          </nav>
        </div>
        <p className="mt-8 border-t pt-6 text-xs leading-relaxed text-muted-foreground">
          {DISCLAIMER}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {SITE.name}. Tous droits réservés.
        </p>
      </Container>
    </footer>
  );
}
