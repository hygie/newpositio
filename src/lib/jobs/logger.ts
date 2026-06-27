/**
 * logger.ts — Journalisation des exécutions de jobs (table JobRun). Sert à la
 * route /api/health pour exposer la fraîcheur des données et les erreurs
 * récentes.
 */
import { prisma } from "@/lib/db";

export type JobName = "universe" | "candles" | "bias" | "refresh-all";

export async function startJobRun(job: JobName): Promise<string> {
  const run = await prisma.jobRun.create({
    data: { job, status: "running" },
  });
  return run.id;
}

export async function finishJobRun(
  id: string,
  status: "success" | "error",
  message?: string,
  meta?: Record<string, unknown>
): Promise<void> {
  await prisma.jobRun.update({
    where: { id },
    data: {
      status,
      finishedAt: new Date(),
      message: message?.slice(0, 1000),
      meta: meta ? JSON.stringify(meta) : undefined,
    },
  });
}

/** Wrapper : exécute fn en journalisant début/fin/erreur. */
export async function withJobRun<T>(
  job: JobName,
  fn: () => Promise<{ result: T; message?: string; meta?: Record<string, unknown> }>
): Promise<T> {
  const id = await startJobRun(job);
  try {
    const { result, message, meta } = await fn();
    await finishJobRun(id, "success", message, meta);
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await finishJobRun(id, "error", msg);
    throw err;
  }
}

export function log(scope: string, ...args: unknown[]): void {
  // eslint-disable-next-line no-console
  console.log(`[job:${scope}]`, ...args);
}
