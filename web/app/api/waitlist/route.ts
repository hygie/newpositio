import { type NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api/response";

export const dynamic = "force-dynamic";

const WaitlistSchema = z.object({
  email: z.string().email("Email invalide."),
  profile: z.string().max(80).optional().default(""),
  markets: z.string().max(300).optional().default(""),
  message: z.string().max(2000).optional().default(""),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Corps de requête invalide.");
  }

  const parsed = WaitlistSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(422, first?.message ?? "Données invalides.");
  }

  // Phase 1: persistence is a no-op (no DB dependency). Phase 2 inserts into
  // the `waitlist` table; an optional Resend notification can be wired here.
  const entry = {
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };

  if (process.env.NODE_ENV !== "production") {
    console.info("[waitlist] new entry:", entry.email, entry.profile);
  }

  return ok({ received: true });
}
