"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from "recharts";
import { formatPrice } from "@/lib/format";
import type { CandlePointDTO } from "@/lib/api/dto";

export function MiniChart({ data }: { data: CandlePointDTO[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-xs text-muted-foreground">
        Pas de données de prix.
      </div>
    );
  }
  const points = data.map((c) => ({ t: c.openTime, close: c.close }));
  const first = points[0]!.close;
  const last = points[points.length - 1]!.close;
  const up = last >= first;
  const color = up ? "hsl(212 70% 58%)" : "hsl(28 80% 56%)";

  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis
            domain={["dataMin", "dataMax"]}
            hide
            width={0}
          />
          <Tooltip
            contentStyle={{
              background: "hsl(222 16% 10%)",
              border: "1px solid hsl(222 12% 18%)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelFormatter={() => ""}
            formatter={(v: number) => [formatPrice(v), "Clôture H1"]}
          />
          <Area
            type="monotone"
            dataKey="close"
            stroke={color}
            strokeWidth={1.5}
            fill="url(#g)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
