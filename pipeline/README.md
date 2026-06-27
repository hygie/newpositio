# Positio pipeline

Python pipeline that ingests COT data, computes indicators and the Price First
flow analysis, classifies regimes and generates deterministic narratives.

The pure logic modules (`flow`, `indicators`, `regimes`, `narratives`,
`quality`, `special_reads`, `analysis`) have **no third-party dependencies** and
mirror the TypeScript implementation in `web/lib/cot`. They are unit-tested in
isolation.

## Install

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e .          # add [dev] for pytest
```

## Commands

```bash
positio db migrate              # create the schema
positio db seed-markets         # upsert the market universe
positio ingest --mock           # Phase 1: credible mock observations
positio ingest-cot-history      # Phase 2: full CFTC history (Socrata)
positio ingest-cot-latest       # Phase 2: latest CFTC report (idempotent)
positio ingest-prices           # Phase 3: EOD prices (PRICE_PROVIDER)
positio compute                 # indicators + flow analysis + regimes
positio generate-narratives     # deterministic market narratives
positio run-weekly [--mock]     # orchestrated weekly job
positio healthcheck             # DB connectivity + row counts
```

## Tests

```bash
PYTHONPATH=. pytest          # pure-logic tests need no database
```

## Modes

| Mode         | Env                                  | Data                         |
| ------------ | ------------------------------------ | ---------------------------- |
| mock         | (default)                            | Deterministic synthetic COT  |
| cftc         | `CFTC_USE_PUBLIC_API=true`           | Real free CFTC (Socrata API) |
| cftc+prices  | `PRICE_PROVIDER=mock\|databento`     | CFTC + futures EOD prices    |

See `docs/OPERATIONS.md` for switching between modes.
