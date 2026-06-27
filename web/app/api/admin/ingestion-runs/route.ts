import { type NextRequest } from "next/server";
import { repository } from "@/lib/db";
import { config } from "@/lib/config";
import { fail, ok } from "@/lib/api/response";

export const dynamic = "force-dynamic";

/** Admin-only: inspect ingestion jobs. Protected by ADMIN_SECRET. */
export async function GET(request: NextRequest) {
  const secret = config.adminSecret;
  if (!secret) {
    return fail(503, "ADMIN_SECRET non configuré.");
  }
  const provided =
    request.headers.get("x-admin-secret") ??
    request.nextUrl.searchParams.get("secret");
  if (provided !== secret) {
    return fail(401, "Non autorisé.");
  }

  try {
    const runs = await repository.getIngestionRuns();
    return ok(runs);
  } catch {
    return fail(500, "Erreur interne.");
  }
}
