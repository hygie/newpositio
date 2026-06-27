/**
 * http.ts — fetch JSON avec timeout, retry et backoff exponentiel. Utilisé
 * par les clients Hyperliquid et CoinGecko. Respecte les codes 429 (rate
 * limit) en backoff, sans marteler les API publiques.
 */

export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: string
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export interface FetchJsonOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
  /** Backoff de base en ms (doublé à chaque tentative). */
  backoffMs?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchJson<T>(
  url: string,
  options: FetchJsonOptions = {}
): Promise<T> {
  const {
    timeoutMs = 20_000,
    retries = 4,
    backoffMs = 800,
    ...init
  } = options;

  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);

      if (res.status === 429 || res.status >= 500) {
        // Rate limit / erreur serveur : on retente avec backoff.
        const retryAfter = Number(res.headers.get("retry-after"));
        const wait =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : backoffMs * Math.pow(2, attempt);
        if (attempt < retries) {
          await sleep(wait);
          continue;
        }
        const body = await res.text().catch(() => "");
        throw new HttpError(
          `HTTP ${res.status} after ${attempt + 1} attempts`,
          res.status,
          body
        );
      }

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new HttpError(`HTTP ${res.status}`, res.status, body);
      }

      return (await res.json()) as T;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      // Erreurs réseau / abort : retry avec backoff.
      if (attempt < retries) {
        await sleep(backoffMs * Math.pow(2, attempt));
        continue;
      }
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error(`fetchJson failed: ${String(lastErr)}`);
}
