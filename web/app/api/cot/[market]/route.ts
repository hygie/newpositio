import { type NextRequest } from "next/server";
import { repository } from "@/lib/db";
import { fail, ok } from "@/lib/api/response";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { market: string } },
) {
  try {
    const snapshot = await repository.getSnapshot(params.market);
    if (!snapshot) return fail(404, "Marché introuvable.");
    return ok(snapshot);
  } catch {
    return fail(500, "Erreur interne. Réessayez plus tard.");
  }
}
