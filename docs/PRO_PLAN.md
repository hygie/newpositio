# Positio — Pro plan

Pro extends depth, not noise. Positio stays sober: no signals, no performance
promises, even in Pro.

## Free vs Pro

| Capability | Free / Public | Pro (future) |
| ---------- | ------------- | ------------ |
| Homepage, methodology | ✅ | ✅ |
| Radar | Limited / delayed, a few markets | Full, all markets |
| Market sheets | Limited | Full + complete history |
| Screener | ✅ (current) | ✅ + saved screens |
| Regime-change alerts | — | ✅ |
| Personal watchlist | — | ✅ |
| PDF exports | — | ✅ |
| Weekly notes | — | ✅ |
| Cross-market comparisons | — | ✅ |
| API access | — | ✅ (future) |
| Priority on new families | — | ✅ |

## Feature flags

Disabled in Phase 1 (`.env`):

```
ENABLE_AUTH=false
ENABLE_BILLING=false
ENABLE_PRO=false
ENABLE_ALERTS=false
ENABLE_PDF_EXPORT=false
ENABLE_PRICE_PROVIDER=false
```

Read in `web/lib/config.ts` (`features`). Scaffolded pages (`/fr/login`,
`/fr/account`) and DB tables (`users`, `subscriptions`, `user_watchlists`,
`alerts`) exist but are inert until flags flip.

## Auth (Phase 4)

Email-based accounts; session via secure cookies. `users.plan` gates Pro
features server-side. No auth code path is active while `ENABLE_AUTH=false`.

## Billing (Phase 4)

Stripe (or equivalent). `subscriptions` tracks status/provider. A `/fr/pricing`
page is planned. No payment is implemented in Phase 1.

## Alerts (Phase 4)

Regime changes, zero / 50 % crossings confirmed by price, crowding extremes.
Delivered by email (Resend) and/or in-app. Backed by `alerts` + the weekly job.

## Exports (Phase 4)

Per-market PDF of the priority read + charts, for the user's own process.

## Pricing hypotheses (non-binding)

- Free: methodology, delayed/limited radar, sample sheets.
- Pro monthly / annual: full access, alerts, watchlist, exports, notes.

## Non-goals

- No signals, entries, or managed portfolios.
- No reselling of user data.
- No performance guarantees.
