import * as React from "react";
import { cn } from "@/lib/utils";

export function Container({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("container", className)} {...props} />;
}

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, description, children }: PageHeaderProps) {
  return (
    <header className="border-b bg-surface">
      <Container className="py-10 sm:py-12">
        {eyebrow && <p className="section-label mb-2">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && (
          <div className="mt-3 max-w-2xl text-muted-foreground">{description}</div>
        )}
        {children && <div className="mt-6">{children}</div>}
      </Container>
    </header>
  );
}

export function SectionHeading({
  label,
  title,
  hint,
  className,
}: {
  label?: string;
  title: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-3", className)}>
      {label && <p className="section-label">{label}</p>}
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
