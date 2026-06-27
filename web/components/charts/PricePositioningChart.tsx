"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CotHistoryPoint } from "@/lib/cot/types";

/**
 * Net positioning (area, left axis) vs price (line, right axis). When price is
 * unavailable, the price line simply does not render and a note is shown.
 */
export function PricePositioningChart({
  history,
  hasPrice,
}: {
  history: CotHistoryPoint[];
  hasPrice: boolean;
}) {
  const data = history.map((p) => ({
    date: p.reportDate.slice(5),
    net: p.net,
    price: p.price,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="netFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(226 57% 33%)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="hsl(226 57% 33%)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(214 20% 92%)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "hsl(215 16% 47%)" }}
            tickLine={false}
            axisLine={{ stroke: "hsl(214 20% 90%)" }}
            minTickGap={28}
          />
          <YAxis
            yAxisId="net"
            tick={{ fontSize: 11, fill: "hsl(215 16% 47%)" }}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
          />
          {hasPrice && (
            <YAxis
              yAxisId="price"
              orientation="right"
              tick={{ fontSize: 11, fill: "hsl(215 16% 47%)" }}
              tickLine={false}
              axisLine={false}
              width={44}
              domain={["dataMin", "dataMax"]}
            />
          )}
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid hsl(214 20% 90%)",
              fontSize: 12,
              boxShadow: "0 4px 12px -2px rgb(15 23 42 / 0.08)",
            }}
            formatter={(value: number, name: string) => [
              Math.round(value).toLocaleString("fr-FR"),
              name === "net" ? "Net" : "Prix (base 100)",
            ]}
          />
          <ReferenceLine yAxisId="net" y={0} stroke="hsl(215 16% 60%)" strokeDasharray="3 3" />
          <Area
            yAxisId="net"
            type="monotone"
            dataKey="net"
            stroke="hsl(226 57% 33%)"
            strokeWidth={1.6}
            fill="url(#netFill)"
            name="net"
          />
          {hasPrice && (
            <Line
              yAxisId="price"
              type="monotone"
              dataKey="price"
              stroke="hsl(222 30% 25%)"
              strokeWidth={1.6}
              dot={false}
              name="price"
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
