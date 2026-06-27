# Positio — COT methodology

> The COT is fuel, not a trigger.

This document defines how Positio reads the Commitments of Traders. The primary
method is **Price First / COT Confirmation**. The classic COT regimes are
secondary synthesis labels.

## 1. Editorial rules

- An extreme can last. A consensus can continue as long as price confirms it.
- Risk begins when **price stops validating** the positioning.
- A strong read must always mention what would invalidate it.
- A weak read is owned as weak.
- Missing data stays visible, never hidden.
- Net position alone can mislead — always decompose it.

Never say: *buy / sell / long here / short here / it's a signal / it's
guaranteed*. Prefer: *context, read, vigilance, regime, confirmation,
invalidation of the read*.

## 2. Price First — mandatory reading order

```
Price → Key level → Institutionals → Longs/Shorts → Zero / 50% → Macro → Scenario
```

The COT answers one question: *when price reaches an important technical level,
do the institutionals accompany, contradict or trap the move?*

```
COT  = context / participation / institutional validation
Price = validation
Setup = optional entry, outside Positio
```

1. **Read price first** — trend, breakout/rejection, support/resistance, range.
2. **Identify the key level** — weekly resistance/support, prior range, failure zone.
3. **Read priority COT groups** (see §3).
4. **Show separately** — gross longs, gross shorts, net, % bullish, zero line, 50 %.
5. **Decompose the net change** — *why* did net move? (see §4)
6. **Read the zero line** — net > 0 buyers dominant; crossing = potential side change *if price confirms*.
7. **Read the 50 % threshold** — % bullish = longs / (longs + shorts).
8. **Compare price and COT** — confirmed / fragile / divergent / contradictory / incomplete.
9. **Add macro** — DXY, US 2Y/10Y, real rates, Fed/ECB/BoJ, CPI/PCE, oil, gold, China, geopolitics, volatility, liquidity.
10. **Conclude in a scenario, never a signal** — bias, confirmation level, main risk, invalidation, what to watch next.

## 3. Priority groups

**FX / indices (TFF):** Asset Managers (structural, slow, validates durable
trends) + Leveraged Funds (tactical, sometimes early, useful for reversals and
squeezes). Composite institutional = Asset Managers + Leveraged Funds, shown
separately and combined.

**Commodities (Disaggregated):** Managed Money (tactical speculative),
Producer/Merchant (commercial hedging), Swap Dealers (intermediation). Composite
speculative = Managed Money + Other Reportables.

## 4. Net decomposition (FlowDecompositionCard)

The same net change can mean very different things:

| Longs | Shorts | Read |
| ----- | ------ | ---- |
| ↑ strong | ↓/flat | **True buying** (real accumulation) |
| flat | ↓ | **Short covering** (weaker than real buying) |
| ↓/flat | ↑ strong | **True selling** (real pressure) |
| ↓ | flat | **Deleveraging / profit taking** (not aggressive selling) |
| ↑ | ↑ | **Divided market** (disagreement, volatility) |
| ↓ | ↓ | **Reduced participation** (lower leverage) |

Implemented in `classify_dominant_flow_type` /
`decompose_net_position_change`.

## 5. Zero line & 50 %

- **Zero line status:** net positive / negative / crossing above / crossing
  below / near zero (`classify_zero_line_status`).
- **Bullish ratio status:** < 45 % sellers dominant; 45–55 % transition; > 55 %
  buyers dominant; cross above/below 50 % (`classify_bullish_ratio_status`).

A cross of zero or 50 % is **not a standalone signal** — it must be validated by
a technical breakout, price confirmation and a coherent macro backdrop.

## 6. Price / COT alignment (`classify_price_cot_alignment`)

1. **Breakout confirmed by COT** — price breaks, real participation in the
   break's direction, threshold crossed, macro not contradictory.
2. **Breakout without participation** — break is technical but COT doesn't confirm.
3. **COT strong but price blocked** — directional COT, price stuck (trap / crowded risk).
4. **Bearish COT but price holds** — pressure builds yet support holds (divergence).
5. **Bullish COT but price fails** — buying not yet enough to break.
6. **Profit taking / deleveraging** — net drop looks like risk reduction, not selling.
7. **Aggressive short build** — shorts rise, longs fall, price breaks down.
8. **Aggressive long build** — longs rise, shorts fall, price breaks up.

`incomplete` is returned when price is unavailable — the read stays honest.

## 7. FX & the dollar

EUR/USD normal read: long EUR/USD = long euro / short dollar. To reason about
the dollar, invert (`invert_fx_read_for_usd`): rising net EUR/USD = dollar under
pressure.

The DXY is read as a **basket**, not via EUR/USD alone
(`build_dxy_validation_checklist`): a credible bullish-USD read needs DXY
breaking resistance, EUR/USD breaking support **via real shorts** (not just long
reduction), and USD/JPY / GBP/USD confirming. Warning: *the DXY does not capture
the whole global dollar dynamic, notably versus the yuan and Asian currencies.*

## 8. Gold (`build_gold_deleveraging_read`)

Distinguish: speculative accumulation; deleveraging (profit taking, not
aggressive selling); regime change (longs down + shorts up + price breaks
support, confirmed by rates/dollar); structural support but bad timing
(central-bank demand present, but futures unwinding while price breaks).

## 9. Confidence & data hygiene

- **Confidence** (low/medium/high) blends positioning intensity (|z|), data
  quality and price availability.
- **Data quality** blends group completeness, history depth and price
  availability. Warnings are surfaced, not hidden.

## 10. Regimes (secondary)

Crowded Longs/Shorts, Long/Short Build-up, Long Unwind, Short Covering,
Balanced, Divergent, Transition. Each has a sober tone, risk level, pedagogy and
vigilance note. They summarise — they are **not** the method.
