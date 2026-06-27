import { Check, Minus, X, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type {
  ChecklistStatus,
  DxyValidationChecklist as Checklist,
  UsdRead,
} from "@/lib/cot/special-reads";
import type { Tone } from "@/lib/tone";

const ICON: Record<ChecklistStatus, typeof Check> = {
  confirms: Check,
  contradicts: X,
  neutral: Minus,
};
const ICON_TONE: Record<ChecklistStatus, string> = {
  confirms: "text-emerald-600",
  contradicts: "text-rose-600",
  neutral: "text-zinc-400",
};

const VERDICT: Record<Checklist["verdict"], { label: string; tone: Tone }> = {
  credible_bullish_usd: { label: "Lecture bullish dollar crédible", tone: "indigo" },
  credible_bearish_usd: { label: "Lecture bearish dollar crédible", tone: "graphite" },
  suspect: { label: "Lecture suspecte", tone: "amber" },
  mixed: { label: "Lecture mitigée", tone: "zinc" },
};

export function DxyValidationChecklist({
  checklist,
  usdRead,
}: {
  checklist: Checklist;
  usdRead: UsdRead;
}) {
  const verdict = VERDICT[checklist.verdict];
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle>Validation panier dollar (DXY)</CardTitle>
        <Badge tone={verdict.tone} dot>
          {verdict.label}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="rounded-md bg-muted/50 p-3 text-sm">{usdRead.text}</p>
        <ul className="space-y-2">
          {checklist.items.map((item) => {
            const Icon = ICON[item.status];
            return (
              <li key={item.label} className="flex items-start gap-2 text-sm">
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_TONE[item.status]}`} />
                <span>
                  <span className="font-medium">{item.label}</span>{" "}
                  <span className="text-muted-foreground">— {item.note}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {checklist.warning}
        </p>
      </CardContent>
    </Card>
  );
}
