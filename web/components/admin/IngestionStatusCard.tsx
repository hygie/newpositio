import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { IngestionRun } from "@/lib/cot/types";
import { formatDateTime } from "@/lib/formatters";
import type { Tone } from "@/lib/tone";

const STATUS: Record<IngestionRun["status"], { label: string; tone: Tone }> = {
  success: { label: "Succès", tone: "emerald" },
  running: { label: "En cours", tone: "indigo" },
  error: { label: "Erreur", tone: "rose" },
};

export function IngestionStatusCard({ runs }: { runs: IngestionRun[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Derniers jobs d&apos;ingestion</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {runs.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucun job enregistré.</p>
        )}
        {runs.map((run) => {
          const s = STATUS[run.status];
          return (
            <div key={run.id} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{run.jobName}</span>
                  <Badge tone={s.tone}>{s.label}</Badge>
                  <Badge tone="zinc">{run.mode}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Rapport {run.sourceReportDate ?? "—"} · {run.startedAt && formatDateTime(run.startedAt)}
                </p>
              </div>
              <div className="text-right text-xs tnum text-muted-foreground">
                <div>{run.rowsInserted} insérées</div>
                <div>{run.rowsUpdated} mises à jour</div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
