import { NextResponse } from "next/server";

// ===========================================================================
// API helpers: typed JSON responses, never leak stack traces in production.
// ===========================================================================

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(status: number, error: string): NextResponse {
  return NextResponse.json({ ok: false, error }, { status });
}

const isProd = process.env.NODE_ENV === "production";

/** Wraps a handler, returning a clean 500 instead of a stack trace. */
export async function safeHandler<T>(
  fn: () => Promise<T> | T,
): Promise<NextResponse> {
  try {
    const data = await fn();
    return ok(data);
  } catch (err) {
    if (!isProd) {
      console.error("[api] handler error:", err);
    }
    return fail(500, "Erreur interne. Réessayez plus tard.");
  }
}
