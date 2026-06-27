# Positio — Product specification

## What Positio is

Positio is a COT (Commitments of Traders) analysis platform for serious traders,
independent analysts and active investors. It turns CFTC positioning data into a
readable market context.

**Positioning:** *Market theses for serious traders. No signals. No hype. Just
context, positioning and risk.*

Positio is **not** a signal provider. It never says buy or sell, never promises
performance, and never references a person or external influence.

## Who it is for

- Serious discretionary traders who build theses, not click signals.
- Independent analysts and researchers who need positioning context.
- Active investors tracking institutional positioning across asset classes.

## Core principle

> The COT is fuel, not a trigger.

The COT is treated as a tool of context, a revealer of consensus, a reader of
excess and market hygiene — never as an entry trigger.

## Primary method — Price First / COT Confirmation

Reading order (always): **Price → Key level → Institutionals → Longs/Shorts →
Zero / 50 % → Macro → Scenario.** This method is more prominent than the classic
COT regimes, which become secondary synthesis labels. See
[`COT_METHODOLOGY.md`](COT_METHODOLOGY.md).

## Pages (Phase 1)

| Page | Route | Purpose |
| ---- | ----- | ------- |
| Homepage | `/fr` | Premium hero, problem/solution, method, sample cards, CTA |
| Radar | `/fr/cot` | Multi-asset COT radar (cards + table, family filter) |
| Market sheet | `/fr/cot/[market]` | Full Price First read per market |
| Screener | `/fr/screener` | Filter/sort by alignment, flow, thresholds |
| Method | `/fr/methode` | Pedagogical methodology |
| Pro | `/fr/pro` | Waitlist + Pro vision |
| Health | `/api/health` | Liveness |

Scaffolded (Phase 4, disabled): `/fr/login`, `/fr/account`, admin ingestion API.

## Features (Phase 1)

- Deterministic, credible mock data engine (no DB / API key required to run).
- Per-market: priority institutional read, price/COT alignment, flow
  decomposition, zero line & 50 % thresholds, who-is-trapped, balance sheet,
  price-vs-positioning chart, secondary regime, analyst note, timeline, data
  hygiene.
- Market-specific reads: USD inversion + DXY basket checklist (EUR/USD), Gold
  deleveraging read.
- Radar, screener, methodology, waitlist.
- Internal JSON API, admin ingestion endpoint (ADMIN_SECRET).

## Limits (Phase 1)

- Data is mock (clearly labelled "données de démonstration").
- Prices are not wired in the web demo for the rates family (data hygiene demo).
- No accounts, billing, alerts or exports (scaffolded, disabled by flags).

## Non-goals

- No trading signals, entries, or buy/sell calls.
- No performance promises or backtests presented as advice.
- No references to personalities or external inspirations.
- Not a charting platform or an execution tool.
