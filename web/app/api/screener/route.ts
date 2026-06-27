import { repository } from "@/lib/db";
import { safeHandler } from "@/lib/api/response";

export const dynamic = "force-dynamic";

export function GET() {
  return safeHandler(() => repository.getScreener());
}
