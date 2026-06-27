import { type NextRequest } from "next/server";
import { repository } from "@/lib/db";
import { safeHandler } from "@/lib/api/response";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const family = request.nextUrl.searchParams.get("family");
  return safeHandler(async () => {
    const items = await repository.getRadar();
    return family ? items.filter((i) => i.family === family) : items;
  });
}
