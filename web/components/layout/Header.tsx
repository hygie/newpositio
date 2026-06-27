import Link from "next/link";
import { Activity } from "lucide-react";
import { Container } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { NAV_LINKS, SITE } from "@/lib/constants/site";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-surface/85 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
      <Container className="flex h-14 items-center justify-between">
        <Link href="/fr" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Activity className="h-4 w-4" />
          </span>
          {SITE.name}
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/fr/pro" className="hidden sm:block">
            <Button size="sm" variant="primary">
              Rejoindre la waitlist
            </Button>
          </Link>
        </div>
      </Container>
    </header>
  );
}
