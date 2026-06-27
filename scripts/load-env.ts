/**
 * load-env.ts — Chargeur minimal de .env pour les scripts CLI (tsx) qui ne
 * passent pas par le runtime Next.js. Évite une dépendance supplémentaire.
 * N'écrase pas les variables déjà présentes dans l'environnement.
 */
import fs from "node:fs";
import path from "node:path";

export function loadEnv(file = ".env"): void {
  const full = path.join(process.cwd(), file);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, "utf-8");
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnv();
