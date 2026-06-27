# Hyperliquid HTF iFVG Bias Dashboard

> **Top Hyperliquid markets ranked by market cap, filtered through confirmed iFVG bias across W, D, H4 and H1.**

Dashboard web **read-only** qui surveille les **20 plus grosses capitalisations tradables sur Hyperliquid**, récupère leur OHLCV multi-timeframes (Weekly, Daily, H4, H1) et détermine, **pour chaque actif et chaque timeframe indépendamment**, un **biais de contexte** — Bullish, Bearish ou Neutre — basé sur la **dernière inversion IFVG confirmée à la clôture**.

Le dashboard répond à **une seule question** :

> « Quel est le biais actuel de chaque actif sur W, D, H4 et H1 selon le dernier IFVG confirmé à la clôture ? »

Il ne donne **aucun signal** d'achat/vente, aucun niveau d'entrée, stop ou take-profit. Ce n'est **pas** un système de signaux.

![Aperçu du dashboard](docs/dashboard.png)

---

## Sommaire

- [Méthode FVG / IFVG](#méthode-fvg--ifvg)
- [Règle de biais](#règle-de-biais)
- [Score d'alignement](#score-dalignement)
- [Sources de données](#sources-de-données)
- [Limites](#limites)
- [Fréquence de mise à jour](#fréquence-de-mise-à-jour)
- [Architecture](#architecture)
- [Démarrage rapide](#démarrage-rapide)
- [Variables d'environnement](#variables-denvironnement)
- [Jobs & scripts](#jobs--scripts)
- [API interne](#api-interne)
- [Tests](#tests)
- [Déploiement VPS](#déploiement-vps)
- [Contraintes de sécurité](#contraintes-de-sécurité)

---

## Méthode FVG / IFVG

### FVG (Fair Value Gap)

Les FVG sont détectés sur **3 bougies clôturées**, **wick-to-wick** (jamais body-to-body), et n'existent qu'**après clôture confirmée de la 3ᵉ bougie**.

- **Bullish FVG** si `current.low > candle[i-2].high`
  - `bottom = candle[i-2].high`, `top = current.low`
- **Bearish FVG** si `current.high < candle[i-2].low`
  - `bottom = current.high`, `top = candle[i-2].low`

### IFVG (Inverse FVG)

Un IFVG est un FVG classique **invalidé par une clôture complète de l'autre côté**. La zone **reprend exactement les bornes du FVG d'origine** et **change de polarité** — aucune nouvelle zone n'est créée.

- **Bullish FVG → Bearish IFVG (orange)** quand `close < bullishFvg.bottom`
  - ancienne zone de demande devenue supply / résistance.
- **Bearish FVG → Bullish IFVG (bleu)** quand `close > bearishFvg.top`
  - ancienne zone d'offre devenue demand / support.

### Règles strictes de validation

- Bornes **wick-to-wick** du FVG d'origine, jamais les corps.
- Validation **uniquement à la clôture** (`close`) :
  - jamais sur un `high` (bullish IFVG) ni un `low` (bearish IFVG) ;
  - une mèche qui **traverse**, **entre** ou **touche** le FVG ne suffit **pas** ;
  - il faut une **clôture complète** de l'autre côté de la borne opposée.
- **Jamais** la bougie en cours : tout est confirmé à la clôture de la timeframe.
- Un **FVG ne produit qu'un seul IFVG**.

### Comportement après inversion

Une zone IFVG **conserve les bornes** du FVG d'origine et **reste active** tant qu'elle n'est pas invalidée par une clôture de l'autre côté :

- **Bullish IFVG (bleu)** invalidé si `close < bottom`.
- **Bearish IFVG (orange)** invalidé si `close > top`.

> **Important :** l'invalidation d'un IFVG actif **ne crée pas** d'IFVG opposé : elle **désactive** seulement la zone. Un biais opposé n'apparaît que lorsqu'**un autre FVG d'origine opposée** est transformé en nouvel IFVG opposé confirmé à la clôture.

---

## Règle de biais

Pour chaque actif **et chaque timeframe indépendamment** :

- Dernier **IFVG bullish** confirmé → **biais bullish**.
- Dernier **IFVG bearish** confirmé → **biais bearish**.
- Aucun IFVG confirmé → **biais neutre / non défini**.

**Persistance :**

- Un biais persiste tant qu'aucun **IFVG opposé confirmé** n'apparaît sur la même timeframe.
- Une **simple invalidation** de la zone IFVG active **ne change pas** le biais (la zone passe `invalidated`, mais le dernier IFVG confirmé reste celui qui définit le biais).
- Le biais ne bascule **qu'à la confirmation d'un nouvel IFVG opposé**.

**Indépendance des timeframes :** un IFVG H1 ne modifie pas le biais H4 ; un IFVG H4 ne modifie pas le biais Daily ; un IFVG Daily ne modifie pas le biais Weekly. Chaque timeframe a son propre état.

Le moteur de calcul (pur, sans I/O, testé unitairement) vit dans
[`src/lib/bias/ifvg-engine.ts`](src/lib/bias/ifvg-engine.ts).

---

## Score d'alignement

Résumé de **cohérence multi-timeframe** (jamais un signal) :

| Timeframe | Bullish | Bearish | Neutre |
| --------- | ------- | ------- | ------ |
| Weekly    | +4      | −4      | 0      |
| Daily     | +3      | −3      | 0      |
| H4        | +2      | −2      | 0      |
| H1        | +1      | −1      | 0      |

Score total ∈ [−10, +10] :

- **+8 à +10** : Strong bullish alignment
- **+4 à +7** : Bullish leaning
- **−3 à +3** : Mixed / neutral
- **−4 à −7** : Bearish leaning
- **−8 à −10** : Strong bearish alignment

Le score **ne remplace jamais** le biais de chaque timeframe : les quatre biais restent lisibles séparément.

---

## Sources de données

### Hyperliquid (`POST https://api.hyperliquid.xyz/info`)

- `metaAndAssetCtxs` → univers perp tradable + mark/mid price, open interest, volume notionnel 24h.
- `candleSnapshot` → OHLCV par `coin` / `interval` (`1w`, `1d`, `4h`, `1h`), récupéré par **pagination temporelle**, avec **retry + backoff** (jamais d'hypothèse d'historique illimité).

### CoinGecko (`/coins/markets`)

- `vs_currency=usd`, `order=market_cap_desc`.
- Croisement des symboles CoinGecko avec les actifs Hyperliquid via le mapping manuel [`config/symbol-map.json`](config/symbol-map.json) (priorité) puis matching automatique par ticker (plus grosse market cap retenue).
- On garde les **20 premiers par market cap** présents sur Hyperliquid.

### Fallback ranking

Si CoinGecko n'est pas configuré, indisponible ou rate-limité, l'univers est classé par **volume notionnel 24h** (puis **open interest**) Hyperliquid, avec un **warning visible** dans l'UI :

> *Fallback ranking by Hyperliquid volume/OI, not market cap.*

---

## Limites

- **Historique minimum** chargé par timeframe (au-delà, warning *Limited history* et **aucun biais inventé**) :
  - Weekly : 120 bougies · Daily : 250 · H4 : 500 · H1 : 1000.
- L'historique réellement disponible côté Hyperliquid peut être inférieur : le calcul se fait alors **avec ce qui existe**.
- Le biais ne change qu'**après clôture** de la bougie de la timeframe concernée : aucun repaint sur bougie en cours.
- CoinGecko en mode public (sans clé) est **rate-limité** : préférer une clé Demo/Pro, sinon le fallback prend le relais.

---

## Fréquence de mise à jour

Cadence recommandée (MVP, voir [`src/lib/jobs/scheduler.ts`](src/lib/jobs/scheduler.ts)) :

| Cible                  | Intervalle |
| ---------------------- | ---------- |
| Univers / market caps  | 6 h        |
| Weekly candles         | 6 h        |
| Daily candles          | 1 h        |
| H4 candles             | 30 min     |
| H1 candles             | 15 min     |

Les changements de biais ne sont validés **qu'après clôture** de la bougie de la timeframe concernée.

---

## Architecture

```
src/
  lib/
    bias/
      ifvg-engine.ts        # Moteur pur FVG/IFVG/biais (testé)
      ifvg-engine.test.ts   # 22+ tests unitaires
      persistence.ts        # Pont moteur <-> Prisma
    hyperliquid.ts          # Client Info endpoint (univers + candles)
    coingecko.ts            # Client /coins/markets
    symbol-map.ts           # Résolution symbole HL <-> id CoinGecko
    jobs/
      refreshUniverse.ts    # Top 20 market cap (+ fallback)
      refreshCandles.ts     # OHLCV upsert (marque les bougies clôturées)
      computeBias.ts        # FVG/IFVG/biais/snapshot
      scheduler.ts          # Scheduler interne (worker)
    api/                    # DTO + accès données pour les routes
  app/
    api/                    # /assets /bias /bias/[symbol] /refresh /health
    page.tsx                # Dashboard
  components/               # Header, FilterBar, BiasTable, MatrixView, ...
prisma/schema.prisma        # Asset, Candle, Fvg, Ifvg, BiasState, BiasSnapshot, JobRun
scripts/                    # run-job, worker, seed
config/symbol-map.json      # Mapping manuel
```

**Stack :** Next.js (App Router) · TypeScript · Tailwind CSS · TanStack Query · Recharts · Zustand · Prisma · SQLite (MVP) / Postgres (VPS) · Vitest.

---

## Démarrage rapide

```bash
# 1. Dépendances
npm install

# 2. Config
cp .env.example .env        # fonctionne tel quel (fallback si pas de clé CoinGecko)

# 3. Base de données (SQLite par défaut)
npm run prisma:generate
npm run prisma:push

# 4a. Données de DÉMONSTRATION déterministes (aucun réseau requis) :
npm run db:seed

# 4b. …ou données RÉELLES Hyperliquid/CoinGecko :
npm run job:refresh

# 5. Lancer le dashboard
npm run dev                 # http://localhost:3000
```

> **Réseau restreint (proxy d'entreprise / CI) :** si `prisma generate` ne parvient pas à télécharger ses moteurs, le binaire (`debian-openssl-3.0.x`) est déjà déclaré dans `schema.prisma` ; placez-le manuellement dans `node_modules/@prisma/engines/` ou définissez `CHECKPOINT_DISABLE=1` pour éviter l'appel télémétrie qui peut bloquer.

---

## Variables d'environnement

Voir [`.env.example`](.env.example). Principales clés :

| Variable                    | Défaut                              | Rôle |
| --------------------------- | ----------------------------------- | ---- |
| `HYPERLIQUID_API_URL`       | `https://api.hyperliquid.xyz/info`  | Endpoint Info Hyperliquid |
| `COINGECKO_API_KEY`         | *(vide)*                            | Clé CoinGecko (optionnelle) |
| `COINGECKO_API_TIER`        | `demo`                              | `demo` ou `pro` |
| `COINGECKO_VS_CURRENCY`     | `usd`                               | Devise du ranking |
| `COINGECKO_ORDER`           | `market_cap_desc`                   | Tri CoinGecko |
| `DATABASE_URL`              | `file:./dev.db`                     | SQLite (MVP) ou Postgres |
| `MARKET_CAP_SOURCE`         | `coingecko`                         | `coingecko` ou `hyperliquid` (force fallback) |
| `MAX_ASSETS`                | `20`                                | Taille de l'univers |
| `ENABLE_PERPS` / `ENABLE_SPOT` | `true` / `false`                 | Marchés analysés |
| `REFRESH_INTERVAL_MINUTES`  | `15`                                | Cadence de base du worker |
| `REFRESH_TOKEN`             | *(vide)*                            | Protège `POST /api/refresh` si défini |

Le dashboard **fonctionne sans clé CoinGecko** (fallback ranking + warning).

---

## Jobs & scripts

```bash
npm run job:universe   # 1. Top 20 par market cap (ou fallback volume/OI)
npm run job:candles    # 2. OHLCV W/D/H4/H1 (upsert, marque les bougies clôturées)
npm run job:bias       # 3. FVG -> IFVG -> invalidations -> biais -> snapshot
npm run job:refresh    # enchaîne 1+2+3 (verrou anti-concurrence)

npm run worker         # scheduler de fond (cadence par timeframe)
npm run db:seed        # données de démonstration déterministes
```

Les jobs sont **idempotents** : l'état FVG/IFVG est reconstruit de façon déterministe depuis l'historique clôturé à chaque calcul.

---

## API interne

| Route                     | Description |
| ------------------------- | ----------- |
| `GET /api/assets`         | Actifs surveillés |
| `GET /api/bias`           | Tous les biais multi-timeframes (table + matrice) |
| `GET /api/bias/:symbol`   | Détail d'un actif (zones IFVG, historique, mini-chart) |
| `POST /api/refresh`       | Refresh manuel (`{ "scope": "all|universe|candles|bias" }`) |
| `GET /api/health`         | DB, Hyperliquid, CoinGecko, derniers refresh, erreurs, fraîcheur |

`GET /api/health?probe=external` interroge réellement Hyperliquid et CoinGecko (plus lent).

---

## Tests

```bash
npm test
```

22+ tests unitaires couvrant le moteur IFVG (détection wick-to-wick, confirmation à la 3ᵉ bougie, non-inversion sur mèche, conversion FVG→IFVG, conservation des bornes, unicité FVG→IFVG, invalidation, non-création d'IFVG opposé, persistance du biais, indépendance des timeframes, bougie en cours ignorée, conversions multiples sur une même bougie, neutralité par défaut, score d'alignement). Voir [`src/lib/bias/ifvg-engine.test.ts`](src/lib/bias/ifvg-engine.test.ts).

---

## Déploiement VPS

### Docker (SQLite par défaut)

```bash
docker compose up -d --build
# web  -> http://localhost:3000
# worker -> scheduler de fond
```

Le `docker-entrypoint.sh` synchronise le schéma (`prisma db push`) au démarrage. La base SQLite est persistée dans le volume `ifvg-data`.

### Postgres (recommandé en production avec worker)

1. Dans `prisma/schema.prisma`, passer `provider = "postgresql"`.
2. Décommenter le service `db` et les `depends_on` dans `docker-compose.yml`.
3. Définir `DATABASE_URL=postgresql://ifvg:ifvg@db:5432/ifvg?schema=public` pour `web` **et** `worker`.
4. `docker compose up -d --build`.

### Reverse proxy

Derrière **Caddy** :

```caddy
ifvg.example.com {
    reverse_proxy web:3000
}
```

Derrière **Nginx** : `proxy_pass http://127.0.0.1:3000;` (avec en-têtes `Host`, `X-Forwarded-*`).

### Cron alternatif (sans worker)

Planifier un appel HTTP au lieu du worker :

```cron
*/15 * * * * curl -s -X POST http://127.0.0.1:3000/api/refresh \
  -H "x-refresh-token: $REFRESH_TOKEN" -d '{"scope":"all"}'
```

---

## Contraintes de sécurité

- ❌ Pas d'exécution d'ordres · ❌ pas de connexion wallet · ❌ pas de clés privées · ❌ pas de trading automatique.
- ❌ Pas de signaux d'achat / vente, ni d'entrée / stop / take-profit.
- ✅ **Dashboard read-only** : lecture du biais HTF multi-timeframe, point.

Les « conflits de timeframes » et le score d'alignement sont des **situations à surveiller**, **jamais** des signaux.
