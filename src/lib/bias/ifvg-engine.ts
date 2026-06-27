/**
 * ifvg-engine.ts — Moteur pur (sans I/O, sans DB) de détection FVG / IFVG
 * et de calcul de biais HTF multi-timeframe.
 *
 * RÈGLES FONDAMENTALES (non négociables) :
 *  - FVG détectés sur 3 bougies CLÔTURÉES, wick-to-wick (jamais body-to-body).
 *  - Un FVG n'existe qu'après clôture confirmée de la 3e bougie du pattern.
 *  - Un IFVG reprend EXACTEMENT les bornes du FVG d'origine et change de
 *    polarité. Aucune nouvelle zone n'est créée au moment de l'inversion.
 *  - L'inversion et l'invalidation se valident UNIQUEMENT à la clôture
 *    (champ `close`). Jamais une mèche (high/low). Jamais une bougie en cours.
 *  - Un FVG ne peut produire qu'UN seul IFVG.
 *  - L'invalidation d'un IFVG actif ne crée PAS automatiquement un IFVG opposé.
 *  - Le biais est défini par le DERNIER IFVG confirmé (pas un score de
 *    confiance). Une simple invalidation ne change pas le biais ; seul un
 *    nouvel IFVG opposé confirmé le fait basculer.
 *
 * Ce module est volontairement indépendant du dashboard et de Prisma afin
 * d'être testable unitairement (voir ifvg-engine.test.ts).
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Timeframe = "1w" | "1d" | "4h" | "1h";
export type Direction = "bullish" | "bearish";
export type Bias = "bullish" | "bearish" | "neutral";

export interface CandleInput {
  openTime: number; // ms epoch — début de bougie
  closeTime: number; // ms epoch — fin théorique de bougie
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  isClosed: boolean;
}

export interface FvgState {
  id: string;
  type: Direction;
  bottom: number;
  top: number;
  createdAtCandleTime: number;
  status: "active" | "converted";
  /** Renseigné lorsque le FVG est converti en IFVG. */
  convertedAtCandleTime?: number | null;
  convertedToIfvgType?: Direction | null;
}

export interface IfvgState {
  id: string;
  type: Direction; // polarité inversée
  originalFvgType: Direction; // polarité du FVG d'origine
  originalFvgId: string;
  bottom: number; // = bornes du FVG d'origine
  top: number;
  confirmationTime: number; // openTime de la bougie de confirmation
  status: "active" | "invalidated";
  invalidatedAtCandleTime?: number | null;
  /**
   * createdAtCandleTime du FVG d'origine. Sert de critère de départage
   * lorsque plusieurs IFVG sont confirmés sur la même bougie : le biais
   * retenu est celui issu du FVG d'origine le plus récent.
   */
  originalFvgCreatedAt: number;
}

export type IfvgEventKind =
  | "fvg_created"
  | "fvg_converted_to_ifvg"
  | "ifvg_invalidated";

export interface IfvgEvent {
  kind: IfvgEventKind;
  candleTime: number; // openTime de la bougie qui déclenche l'événement
  type: Direction; // polarité concernée (FVG ou IFVG selon kind)
  bottom: number;
  top: number;
  fvgId?: string;
  ifvgId?: string;
  close?: number;
}

export interface BiasResult {
  bias: Bias;
  lastIfvgType: Direction | null;
  lastIfvgTime: number | null;
  lastIfvgBottom: number | null;
  lastIfvgTop: number | null;
  lastIfvgStatus: "active" | "invalidated" | null;
  lastClose: number | null;
}

export interface ProcessResult {
  fvgs: FvgState[];
  ifvgs: IfvgState[];
  events: IfvgEvent[];
}

export interface MultiTfBias {
  weeklyBias: Bias;
  dailyBias: Bias;
  h4Bias: Bias;
  h1Bias: Bias;
  weekly: BiasResult;
  daily: BiasResult;
  h4: BiasResult;
  h1: BiasResult;
  alignmentScore: number;
  alignmentLabel: string;
}

// ---------------------------------------------------------------------------
// Durées de timeframe
// ---------------------------------------------------------------------------

export const TIMEFRAME_MS: Record<Timeframe, number> = {
  "1w": 7 * 24 * 60 * 60 * 1000,
  "1d": 24 * 60 * 60 * 1000,
  "4h": 4 * 60 * 60 * 1000,
  "1h": 60 * 60 * 1000,
};

export function timeframeDurationMs(timeframe: Timeframe): number {
  return TIMEFRAME_MS[timeframe];
}

// ---------------------------------------------------------------------------
// 1. filterClosedCandles
// ---------------------------------------------------------------------------

/**
 * Ne conserve que les bougies CLÔTURÉES, triées par openTime croissant.
 *
 * Une bougie est clôturée si et seulement si (définition du cahier des
 * charges, basée UNIQUEMENT sur le temps) :
 *     candle.openTime + timeframeDuration <= now
 *
 * Le champ `isClosed` de la source reste informatif : la vérité unique de
 * clôture dans le moteur est ce test temporel, afin de ne jamais dépendre
 * d'un drapeau de source potentiellement incohérent.
 */
export function filterClosedCandles(
  candles: CandleInput[],
  timeframe: Timeframe,
  now: number
): CandleInput[] {
  const duration = timeframeDurationMs(timeframe);
  return candles
    .filter((c) => c.openTime + duration <= now)
    .slice()
    .sort((a, b) => a.openTime - b.openTime);
}

// ---------------------------------------------------------------------------
// 2. detectFvgs
// ---------------------------------------------------------------------------

function fvgId(type: Direction, createdAtCandleTime: number): string {
  return `fvg_${type}_${createdAtCandleTime}`;
}

function ifvgIdFor(fvg: FvgState): string {
  return `ifvg_from_${fvg.id}`;
}

/**
 * Détecte tous les FVG (bullish & bearish) wick-to-wick sur une série de
 * bougies supposées déjà clôturées et triées chronologiquement.
 *
 * Bullish FVG (déséquilibre haussier) :
 *     candles[i].low > candles[i-2].high
 *     bottom = candles[i-2].high
 *     top    = candles[i].low
 *
 * Bearish FVG (déséquilibre baissier) :
 *     candles[i].high < candles[i-2].low
 *     bottom = candles[i].high
 *     top    = candles[i-2].low
 *
 * Le FVG est daté sur la 3e bougie (candles[i].openTime) : il n'existe
 * qu'après clôture confirmée de cette bougie.
 */
export function detectFvgs(candles: CandleInput[]): FvgState[] {
  const out: FvgState[] = [];
  for (let i = 2; i < candles.length; i++) {
    const first = candles[i - 2];
    const current = candles[i];
    if (!first || !current) continue;

    if (current.low > first.high) {
      out.push({
        id: fvgId("bullish", current.openTime),
        type: "bullish",
        bottom: first.high,
        top: current.low,
        createdAtCandleTime: current.openTime,
        status: "active",
        convertedAtCandleTime: null,
        convertedToIfvgType: null,
      });
    } else if (current.high < first.low) {
      out.push({
        id: fvgId("bearish", current.openTime),
        type: "bearish",
        bottom: current.high,
        top: first.low,
        createdAtCandleTime: current.openTime,
        status: "active",
        convertedAtCandleTime: null,
        convertedToIfvgType: null,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. processIfvgEvents — moteur stateful chronologique
// ---------------------------------------------------------------------------

/**
 * Rejoue chronologiquement les bougies clôturées et entretient l'état des
 * FVG et IFVG.
 *
 * Pour chaque bougie (par ordre croissant d'openTime) :
 *   1. Vérifie les FVG ACTIFS formés AVANT cette bougie : si la clôture passe
 *      complètement de l'autre côté de la borne opposée, le FVG est converti
 *      en IFVG (mêmes bornes, polarité inversée).
 *   2. Vérifie les IFVG ACTIFS confirmés AVANT cette bougie : si la clôture
 *      passe de l'autre côté de leur borne de protection, ils sont invalidés
 *      (mais ne créent aucun IFVG opposé).
 *   3. Détecte le nouveau FVG éventuellement formé sur cette bougie
 *      (triplet i-2, i-1, i).
 *
 * Démonstration de l'ordre : une bougie qui forme un FVG ne peut jamais
 * convertir CE FVG (sa clôture est, par construction, du bon côté), ni
 * invalider un IFVG qu'elle vient de créer. L'ordre ci-dessus est donc sûr.
 */
export function processIfvgEvents(candles: CandleInput[]): ProcessResult {
  const fvgs: FvgState[] = [];
  const ifvgs: IfvgState[] = [];
  const events: IfvgEvent[] = [];

  for (let i = 0; i < candles.length; i++) {
    const candle = candles[i];
    if (!candle) continue;
    const close = candle.close;
    const t = candle.openTime;

    // --- 1. Conversion des FVG actifs (formés avant cette bougie) ----------
    for (const fvg of fvgs) {
      if (fvg.status !== "active") continue;
      if (fvg.createdAtCandleTime >= t) continue; // FVG trop récent / actuel

      if (fvg.type === "bullish" && close < fvg.bottom) {
        // Bullish FVG cassé par le bas (clôture sous bottom) => bearish IFVG.
        fvg.status = "converted";
        fvg.convertedAtCandleTime = t;
        fvg.convertedToIfvgType = "bearish";
        const ifvg: IfvgState = {
          id: ifvgIdFor(fvg),
          type: "bearish",
          originalFvgType: "bullish",
          originalFvgId: fvg.id,
          bottom: fvg.bottom,
          top: fvg.top,
          confirmationTime: t,
          status: "active",
          invalidatedAtCandleTime: null,
          originalFvgCreatedAt: fvg.createdAtCandleTime,
        };
        ifvgs.push(ifvg);
        events.push({
          kind: "fvg_converted_to_ifvg",
          candleTime: t,
          type: "bearish",
          bottom: ifvg.bottom,
          top: ifvg.top,
          fvgId: fvg.id,
          ifvgId: ifvg.id,
          close,
        });
      } else if (fvg.type === "bearish" && close > fvg.top) {
        // Bearish FVG cassé par le haut (clôture au-dessus de top) => bullish IFVG.
        fvg.status = "converted";
        fvg.convertedAtCandleTime = t;
        fvg.convertedToIfvgType = "bullish";
        const ifvg: IfvgState = {
          id: ifvgIdFor(fvg),
          type: "bullish",
          originalFvgType: "bearish",
          originalFvgId: fvg.id,
          bottom: fvg.bottom,
          top: fvg.top,
          confirmationTime: t,
          status: "active",
          invalidatedAtCandleTime: null,
          originalFvgCreatedAt: fvg.createdAtCandleTime,
        };
        ifvgs.push(ifvg);
        events.push({
          kind: "fvg_converted_to_ifvg",
          candleTime: t,
          type: "bullish",
          bottom: ifvg.bottom,
          top: ifvg.top,
          fvgId: fvg.id,
          ifvgId: ifvg.id,
          close,
        });
      }
    }

    // --- 2. Invalidation des IFVG actifs (confirmés avant cette bougie) -----
    for (const ifvg of ifvgs) {
      if (ifvg.status !== "active") continue;
      if (ifvg.confirmationTime >= t) continue; // IFVG créé sur cette bougie

      if (ifvg.type === "bullish" && close < ifvg.bottom) {
        ifvg.status = "invalidated";
        ifvg.invalidatedAtCandleTime = t;
        events.push({
          kind: "ifvg_invalidated",
          candleTime: t,
          type: "bullish",
          bottom: ifvg.bottom,
          top: ifvg.top,
          ifvgId: ifvg.id,
          close,
        });
      } else if (ifvg.type === "bearish" && close > ifvg.top) {
        ifvg.status = "invalidated";
        ifvg.invalidatedAtCandleTime = t;
        events.push({
          kind: "ifvg_invalidated",
          candleTime: t,
          type: "bearish",
          bottom: ifvg.bottom,
          top: ifvg.top,
          ifvgId: ifvg.id,
          close,
        });
      }
    }

    // --- 3. Détection d'un nouveau FVG formé sur cette bougie ---------------
    if (i >= 2) {
      const first = candles[i - 2];
      if (first) {
        if (candle.low > first.high) {
          const fvg: FvgState = {
            id: fvgId("bullish", t),
            type: "bullish",
            bottom: first.high,
            top: candle.low,
            createdAtCandleTime: t,
            status: "active",
            convertedAtCandleTime: null,
            convertedToIfvgType: null,
          };
          fvgs.push(fvg);
          events.push({
            kind: "fvg_created",
            candleTime: t,
            type: "bullish",
            bottom: fvg.bottom,
            top: fvg.top,
            fvgId: fvg.id,
          });
        } else if (candle.high < first.low) {
          const fvg: FvgState = {
            id: fvgId("bearish", t),
            type: "bearish",
            bottom: candle.high,
            top: first.low,
            createdAtCandleTime: t,
            status: "active",
            convertedAtCandleTime: null,
            convertedToIfvgType: null,
          };
          fvgs.push(fvg);
          events.push({
            kind: "fvg_created",
            candleTime: t,
            type: "bearish",
            bottom: fvg.bottom,
            top: fvg.top,
            fvgId: fvg.id,
          });
        }
      }
    }
  }

  return { fvgs, ifvgs, events };
}

// ---------------------------------------------------------------------------
// 4. computeBias
// ---------------------------------------------------------------------------

const NEUTRAL_RESULT: BiasResult = {
  bias: "neutral",
  lastIfvgType: null,
  lastIfvgTime: null,
  lastIfvgBottom: null,
  lastIfvgTop: null,
  lastIfvgStatus: null,
  lastClose: null,
};

/**
 * Sélectionne l'IFVG « le plus récent confirmé » qui détermine le biais.
 * Critère principal : confirmationTime le plus grand. Départage (même bougie
 * de confirmation) : createdAtCandleTime du FVG d'origine le plus récent.
 */
function pickDeterminingIfvg(ifvgs: IfvgState[]): IfvgState | null {
  if (ifvgs.length === 0) return null;
  let best: IfvgState | null = null;
  for (const ifvg of ifvgs) {
    if (!best) {
      best = ifvg;
      continue;
    }
    if (ifvg.confirmationTime > best.confirmationTime) {
      best = ifvg;
    } else if (
      ifvg.confirmationTime === best.confirmationTime &&
      ifvg.originalFvgCreatedAt > best.originalFvgCreatedAt
    ) {
      best = ifvg;
    }
  }
  return best;
}

/**
 * Calcule le biais courant à partir des bougies CLÔTURÉES (déjà filtrées et
 * triées). Le biais est la polarité du dernier IFVG confirmé. Une zone IFVG
 * invalidée conserve son rôle de « dernier IFVG confirmé » : le biais ne
 * bascule que lorsqu'un IFVG opposé est confirmé.
 */
export function computeBias(candles: CandleInput[]): BiasResult {
  const lastClose =
    candles.length > 0 ? candles[candles.length - 1]!.close : null;

  const { ifvgs } = processIfvgEvents(candles);
  const determining = pickDeterminingIfvg(ifvgs);

  if (!determining) {
    return { ...NEUTRAL_RESULT, lastClose };
  }

  return {
    bias: determining.type,
    lastIfvgType: determining.type,
    lastIfvgTime: determining.confirmationTime,
    lastIfvgBottom: determining.bottom,
    lastIfvgTop: determining.top,
    lastIfvgStatus: determining.status,
    lastClose,
  };
}

export interface BiasDetail {
  result: BiasResult;
  /** IFVG qui détermine le biais courant (dernier confirmé), ou null. */
  determiningIfvg: IfvgState | null;
  fvgs: FvgState[];
  ifvgs: IfvgState[];
  events: IfvgEvent[];
  /** Nombre de bougies clôturées effectivement utilisées. */
  closedCount: number;
}

/**
 * Comme computeBias, mais renvoie aussi tout l'état (FVG, IFVG, événements) et
 * l'IFVG déterminant — utile pour la persistance et l'affichage détaillé.
 * Les bougies sont supposées déjà clôturées et triées.
 */
export function computeBiasDetailed(candles: CandleInput[]): BiasDetail {
  const lastClose =
    candles.length > 0 ? candles[candles.length - 1]!.close : null;
  const { fvgs, ifvgs, events } = processIfvgEvents(candles);
  const determining = pickDeterminingIfvg(ifvgs);

  const result: BiasResult = determining
    ? {
        bias: determining.type,
        lastIfvgType: determining.type,
        lastIfvgTime: determining.confirmationTime,
        lastIfvgBottom: determining.bottom,
        lastIfvgTop: determining.top,
        lastIfvgStatus: determining.status,
        lastClose,
      }
    : { ...NEUTRAL_RESULT, lastClose };

  return {
    result,
    determiningIfvg: determining,
    fvgs,
    ifvgs,
    events,
    closedCount: candles.length,
  };
}

/**
 * Variante pratique : filtre les bougies non clôturées puis calcule le biais.
 */
export function computeBiasFromRaw(
  candles: CandleInput[],
  timeframe: Timeframe,
  now: number
): BiasResult {
  return computeBias(filterClosedCandles(candles, timeframe, now));
}

// ---------------------------------------------------------------------------
// 5. computeMultiTimeframeBias + score d'alignement
// ---------------------------------------------------------------------------

export interface MultiTfCandles {
  weekly: CandleInput[];
  daily: CandleInput[];
  h4: CandleInput[];
  h1: CandleInput[];
  now: number;
  /** Si true, les bougies sont déjà filtrées/triées (clôturées). */
  preFiltered?: boolean;
}

const BIAS_WEIGHTS: Record<Timeframe, number> = {
  "1w": 4,
  "1d": 3,
  "4h": 2,
  "1h": 1,
};

function biasContribution(bias: Bias, timeframe: Timeframe): number {
  if (bias === "neutral") return 0;
  const weight = BIAS_WEIGHTS[timeframe];
  return bias === "bullish" ? weight : -weight;
}

/**
 * Score d'alignement multi-timeframe (−10..+10). Résumé de cohérence
 * uniquement — JAMAIS un signal de trading.
 */
export function alignmentScore(
  weekly: Bias,
  daily: Bias,
  h4: Bias,
  h1: Bias
): number {
  return (
    biasContribution(weekly, "1w") +
    biasContribution(daily, "1d") +
    biasContribution(h4, "4h") +
    biasContribution(h1, "1h")
  );
}

export function alignmentLabel(score: number): string {
  if (score >= 8) return "Strong bullish alignment";
  if (score >= 4) return "Bullish leaning";
  if (score >= -3) return "Mixed / neutral";
  if (score >= -7) return "Bearish leaning";
  return "Strong bearish alignment";
}

/**
 * Calcule le biais des 4 timeframes INDÉPENDAMMENT, puis le score et le label
 * d'alignement. Chaque timeframe possède son propre état : un IFVG H1
 * n'influence jamais le biais H4, etc.
 */
export function computeMultiTimeframeBias(input: MultiTfCandles): MultiTfBias {
  const prep = (candles: CandleInput[], tf: Timeframe) =>
    input.preFiltered
      ? candles
      : filterClosedCandles(candles, tf, input.now);

  const weekly = computeBias(prep(input.weekly, "1w"));
  const daily = computeBias(prep(input.daily, "1d"));
  const h4 = computeBias(prep(input.h4, "4h"));
  const h1 = computeBias(prep(input.h1, "1h"));

  const score = alignmentScore(weekly.bias, daily.bias, h4.bias, h1.bias);

  return {
    weeklyBias: weekly.bias,
    dailyBias: daily.bias,
    h4Bias: h4.bias,
    h1Bias: h1.bias,
    weekly,
    daily,
    h4,
    h1,
    alignmentScore: score,
    alignmentLabel: alignmentLabel(score),
  };
}

/**
 * Variante consommant directement 4 BiasResult déjà calculés (utile côté
 * serveur quand chaque timeframe est calculée puis persistée séparément).
 */
export function combineMultiTimeframeBias(
  weekly: BiasResult,
  daily: BiasResult,
  h4: BiasResult,
  h1: BiasResult
): Omit<MultiTfBias, never> {
  const score = alignmentScore(weekly.bias, daily.bias, h4.bias, h1.bias);
  return {
    weeklyBias: weekly.bias,
    dailyBias: daily.bias,
    h4Bias: h4.bias,
    h1Bias: h1.bias,
    weekly,
    daily,
    h4,
    h1,
    alignmentScore: score,
    alignmentLabel: alignmentLabel(score),
  };
}
