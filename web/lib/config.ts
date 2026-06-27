// ===========================================================================
// Runtime configuration & feature flags. Phase 4 features are scaffolded but
// disabled by default. Reads from env, with safe Phase-1 defaults.
// ===========================================================================

function flag(name: string, fallback = false): boolean {
  const value = process.env[name];
  if (value === undefined) return fallback;
  return value === "true" || value === "1";
}

export const features = {
  auth: flag("ENABLE_AUTH"),
  billing: flag("ENABLE_BILLING"),
  pro: flag("ENABLE_PRO"),
  alerts: flag("ENABLE_ALERTS"),
  pdfExport: flag("ENABLE_PDF_EXPORT"),
  priceProvider: flag("ENABLE_PRICE_PROVIDER"),
} as const;

export type DataSource = "mock" | "db";

export const config = {
  dataSource: (process.env.DATA_SOURCE as DataSource) ?? "mock",
  databaseUrl: process.env.DATABASE_URL ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  adminSecret: process.env.ADMIN_SECRET ?? "",
  priceProvider: process.env.PRICE_PROVIDER ?? "none",
} as const;

export type Features = typeof features;
