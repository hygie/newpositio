"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PriceCotAlignmentBadge } from "@/components/cot/PriceCotAlignmentBadge";
import {
  ALIGNMENT_LABELS,
  FLOW_TYPE_LABELS,
  ZERO_LINE_LABELS,
  BULLISH_RATIO_LABELS,
} from "@/lib/cot/flow";
import { FAMILY_LABELS } from "@/lib/constants/markets";
import type { ScreenerRow } from "@/lib/db/views";
import { formatSigned } from "@/lib/formatters";

type SortKey = "name" | "netPosition" | "bullishRatio" | "crowdingScore" | "zscore" | "percentile260w";

const FLAG_FILTERS = [
  { key: "trueBuying", label: "Vraie accumulation" },
  { key: "trueSelling", label: "Vraie vente" },
  { key: "shortCovering", label: "Short covering" },
  { key: "deleveraging", label: "Deleveraging" },
  { key: "priceConfirmed", label: "Confirmé par le prix" },
] as const;

export function ScreenerView({ rows }: { rows: ScreenerRow[] }) {
  const [family, setFamily] = useState("all");
  const [alignment, setAlignment] = useState("all");
  const [flow, setFlow] = useState("all");
  const [zeroLine, setZeroLine] = useState("all");
  const [ratioStatus, setRatioStatus] = useState("all");
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({
    key: "crowdingScore",
    dir: -1,
  });

  const filtered = useMemo(() => {
    const result = rows.filter((r) => {
      if (family !== "all" && r.family !== family) return false;
      if (alignment !== "all" && r.priceCotAlignment !== alignment) return false;
      if (flow !== "all" && r.dominantFlowType !== flow) return false;
      if (zeroLine !== "all" && r.zeroLineStatus !== zeroLine) return false;
      if (ratioStatus !== "all" && r.bullishRatioStatus !== ratioStatus) return false;
      for (const f of FLAG_FILTERS) {
        if (flags[f.key] && !r[f.key]) return false;
      }
      return true;
    });
    result.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === "string" && typeof bv === "string") {
        return av.localeCompare(bv) * sort.dir;
      }
      return ((av as number) - (bv as number)) * sort.dir;
    });
    return result;
  }, [rows, family, alignment, flow, zeroLine, ratioStatus, flags, sort]);

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: -1 }));
  }

  const families = Array.from(new Set(rows.map((r) => r.family)));

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Famille">
            <Select value={family} onChange={(e) => setFamily(e.target.value)}>
              <option value="all">Toutes</option>
              {families.map((f) => (
                <option key={f} value={f}>
                  {FAMILY_LABELS[f]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Alignement prix / COT">
            <Select value={alignment} onChange={(e) => setAlignment(e.target.value)}>
              <option value="all">Tous</option>
              {Object.entries(ALIGNMENT_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Flux dominant">
            <Select value={flow} onChange={(e) => setFlow(e.target.value)}>
              <option value="all">Tous</option>
              {Object.entries(FLOW_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ligne zéro">
            <Select value={zeroLine} onChange={(e) => setZeroLine(e.target.value)}>
              <option value="all">Tous</option>
              {Object.entries(ZERO_LINE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Seuil 50 %">
            <Select value={ratioStatus} onChange={(e) => setRatioStatus(e.target.value)}>
              <option value="all">Tous</option>
              {Object.entries(BULLISH_RATIO_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {FLAG_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFlags((s) => ({ ...s, [f.key]: !s[f.key] }))}
              className="focus:outline-none"
            >
              <Badge tone={flags[f.key] ? "indigo" : "zinc"} dot={Boolean(flags[f.key])}>
                {f.label}
              </Badge>
            </button>
          ))}
        </div>
      </Card>

      <p className="text-sm text-muted-foreground">
        {filtered.length} marché{filtered.length > 1 ? "s" : ""} sur {rows.length}.
      </p>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <SortTh label="Marché" k="name" sort={sort} onSort={toggleSort} align="left" />
                <th className="px-3 py-2.5 text-left font-medium">Alignement</th>
                <th className="px-3 py-2.5 text-left font-medium">Flux</th>
                <SortTh label="Net" k="netPosition" sort={sort} onSort={toggleSort} />
                <SortTh label="% bull." k="bullishRatio" sort={sort} onSort={toggleSort} />
                <SortTh label="Pct 260s" k="percentile260w" sort={sort} onSort={toggleSort} />
                <SortTh label="z" k="zscore" sort={sort} onSort={toggleSort} />
                <SortTh label="Crowd." k="crowdingScore" sort={sort} onSort={toggleSort} />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.slug} className="border-t hover:bg-muted/40">
                  <td className="px-3 py-2.5">
                    <Link href={`/fr/cot/${r.slug}`} className="font-medium hover:underline">
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5">
                    <PriceCotAlignmentBadge alignment={r.priceCotAlignment} showDot={false} />
                  </td>
                  <td className="px-3 py-2.5">{FLOW_TYPE_LABELS[r.dominantFlowType]}</td>
                  <td className="px-3 py-2.5 text-right tnum">{formatSigned(r.netPosition)}</td>
                  <td className="px-3 py-2.5 text-right tnum">
                    {(r.bullishRatio * 100).toFixed(0)} %
                  </td>
                  <td className="px-3 py-2.5 text-right tnum">{r.percentile260w.toFixed(0)}</td>
                  <td className="px-3 py-2.5 text-right tnum">{r.zscore.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-right tnum">{r.crowdingScore}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-muted-foreground">
                    Aucun marché ne correspond à ces filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function SortTh({
  label,
  k,
  sort,
  onSort,
  align = "right",
}: {
  label: string;
  k: SortKey;
  sort: { key: SortKey; dir: 1 | -1 };
  onSort: (k: SortKey) => void;
  align?: "left" | "right";
}) {
  return (
    <th className={`px-3 py-2.5 font-medium ${align === "left" ? "text-left" : "text-right"}`}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`inline-flex items-center gap-1 hover:text-foreground ${
          sort.key === k ? "text-foreground" : ""
        }`}
      >
        {label}
        <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );
}
