/**
 * GET /api/bias/:symbol — Détail complet d'un actif (panneau latéral).
 */
import { NextResponse } from "next/server";
import { getAssetDetail } from "@/lib/api/bias-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { symbol: string } }
) {
  try {
    const symbol = decodeURIComponent(params.symbol).toUpperCase();
    const detail = await getAssetDetail(symbol);
    if (!detail) {
      return NextResponse.json(
        { error: `Actif introuvable : ${symbol}` },
        { status: 404 }
      );
    }
    return NextResponse.json(detail);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
