# Positio

> **Market theses for serious traders. No signals. No hype. Just context, positioning and risk.**
>
> *Des thèses de marché pour traders sérieux. Pas de signaux. Pas de promesses. Du contexte, du positionnement et du risque.*

Positio is a COT (Commitments of Traders) analysis platform for serious traders,
independent analysts and active investors. It turns CFTC positioning data into a
readable market context: extremes, who is trapped, squeeze risk, price /
positioning divergence, market regime and a per-market analyst read.

Positio is **not** a signal provider. It never says *buy* or *sell*. It helps you
think about the market, not click faster.

> **The COT is fuel, not a trigger.**

## Interpretation method — Price First / COT Confirmation

Positio's primary reading method always starts with price:

```
Price → Key level → Institutionals → Longs/Shorts → Zero / 50% → Macro → Scenario
```

The COT answers one question: *when price reaches an important technical level, do
the institutionals accompany, contradict or trap the move?* See
[`docs/COT_METHODOLOGY.md`](docs/COT_METHODOLOGY.md).

## Repository layout

```
positio/
  web/        Next.js App Router front-end (TypeScript strict, Tailwind, Recharts)
  pipeline/   Python COT pipeline (ingestion, indicators, regimes, narratives)
  infra/      Docker, docker-compose, Caddy, Postgres init
  scripts/    deploy / backup / restore / weekly ingestion / healthcheck
  docs/       SPEC, ARCHITECTURE, DATA_MODEL, COT_METHODOLOGY, ROADMAP, ...
```

## Quick start (Phase 1 — free MVP, mock data)

The web app is fully self-contained in Phase 1: it serves a deterministic, credible
mock dataset and needs **no database and no API key**.

```bash
cd web
npm install
npm run dev
# open http://localhost:3000  (redirects to /fr)
```

Pipeline (optional in Phase 1, required from Phase 2 onward):

```bash
cd pipeline
python -m venv .venv
source .venv/bin/activate
pip install -e .
positio db migrate
positio db seed-markets
positio ingest --mock
positio compute
positio generate-narratives
```

## Docker

```bash
docker compose -f infra/docker-compose.yml up -d --build

docker compose -f infra/docker-compose.yml exec pipeline positio db migrate
docker compose -f infra/docker-compose.yml exec pipeline positio db seed-markets
docker compose -f infra/docker-compose.yml exec pipeline positio ingest --mock
docker compose -f infra/docker-compose.yml exec pipeline positio compute
docker compose -f infra/docker-compose.yml exec pipeline positio generate-narratives
```

## Roadmap

| Phase | Goal | Data |
| ----- | ---- | ---- |
| 1 | Free MVP / premium demo | Credible mock data |
| 2 | Real free CFTC | CFTC Socrata / public API |
| 3 | Futures prices / price-vs-positioning | Pluggable price provider |
| 4 | Pro | Accounts, alerts, exports, billing (scaffolded, disabled) |

See [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Disclaimer

The information presented by Positio is provided for educational and informational
purposes only. It is not investment advice, a buy or sell recommendation, or an
incentive to trade financial markets.

## License

Proprietary — all rights reserved.
