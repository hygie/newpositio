import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { MOCK_LATEST_REPORT_DATE } from "@/lib/cot/mock";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    ok: true,
    service: "positio-web",
    status: "healthy",
    dataSource: config.dataSource,
    latestReportDate: MOCK_LATEST_REPORT_DATE,
    time: new Date().toISOString(),
  });
}
