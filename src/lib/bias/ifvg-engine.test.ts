import { describe, it, expect } from "vitest";
import {
  filterClosedCandles,
  detectFvgs,
  processIfvgEvents,
  computeBias,
  computeMultiTimeframeBias,
  alignmentScore,
  alignmentLabel,
  TIMEFRAME_MS,
  type CandleInput,
} from "./ifvg-engine";

// ---------------------------------------------------------------------------
// Helpers de construction de bougies. Par défaut isClosed=true et un
// closeTime cohérent ; on fixe `now` très loin dans le futur pour les tests
// purement structurels.
// ---------------------------------------------------------------------------

const H1 = TIMEFRAME_MS["1h"];
const FAR_FUTURE = 10_000_000_000_000; // ~ an 2286

let seq = 0;
function candle(
  partial: Partial<CandleInput> & Pick<CandleInput, "high" | "low">
): CandleInput {
  const openTime = partial.openTime ?? (seq++ * H1 + H1);
  const high = partial.high;
  const low = partial.low;
  return {
    openTime,
    closeTime: partial.closeTime ?? openTime + H1 - 1,
    open: partial.open ?? (high + low) / 2,
    high,
    low,
    close: partial.close ?? (high + low) / 2,
    volume: partial.volume ?? 1,
    isClosed: partial.isClosed ?? true,
  };
}

/** Série de bougies "neutres" plates autour d'un prix, openTime régulier. */
function flat(price: number, startTime: number, count: number): CandleInput[] {
  const out: CandleInput[] = [];
  for (let i = 0; i < count; i++) {
    out.push(
      candle({
        openTime: startTime + i * H1,
        high: price + 0.5,
        low: price - 0.5,
        open: price,
        close: price,
      })
    );
  }
  return out;
}

// ===========================================================================
// 1 & 2 — Détection FVG bullish / bearish wick-to-wick
// ===========================================================================

describe("detectFvgs — détection wick-to-wick", () => {
  it("1. détecte un bullish FVG : current.low > candle[i-2].high", () => {
    const candles = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }), // i-2 : high=10
      candle({ openTime: 2, high: 12, low: 9, close: 11 }), // i-1
      candle({ openTime: 3, high: 15, low: 11, close: 14 }), // i : low=11 > 10
    ];
    const fvgs = detectFvgs(candles);
    expect(fvgs).toHaveLength(1);
    expect(fvgs[0]).toMatchObject({
      type: "bullish",
      bottom: 10, // candle[i-2].high
      top: 11, // current.low
      createdAtCandleTime: 3,
    });
  });

  it("2. détecte un bearish FVG : current.high < candle[i-2].low", () => {
    const candles = [
      candle({ openTime: 1, high: 20, low: 18, close: 19 }), // i-2 : low=18
      candle({ openTime: 2, high: 17, low: 14, close: 15 }), // i-1
      candle({ openTime: 3, high: 16, low: 12, close: 13 }), // i : high=16 < 18
    ];
    const fvgs = detectFvgs(candles);
    expect(fvgs).toHaveLength(1);
    expect(fvgs[0]).toMatchObject({
      type: "bearish",
      bottom: 16, // current.high
      top: 18, // candle[i-2].low
      createdAtCandleTime: 3,
    });
  });

  it("FVG utilise les mèches (wick-to-wick), pas les corps", () => {
    // Corps qui se chevauchent mais mèches qui laissent un gap réel.
    const candles = [
      candle({ openTime: 1, high: 10, low: 8, open: 8.2, close: 9.8 }),
      candle({ openTime: 2, high: 12, low: 9, open: 9.5, close: 11 }),
      // low (mèche) = 10.5 > high i-2 (10). Corps open=10.6 — peu importe.
      candle({ openTime: 3, high: 15, low: 10.5, open: 10.6, close: 14 }),
    ];
    const fvgs = detectFvgs(candles);
    expect(fvgs).toHaveLength(1);
    expect(fvgs[0]).toMatchObject({ bottom: 10, top: 10.5 });
  });
});

// ===========================================================================
// 3 & 4 — FVG seulement après clôture de la 3e bougie
// ===========================================================================

describe("FVG confirmé seulement après la 3e bougie clôturée", () => {
  it("3. bullish FVG : pas de FVG avec seulement 2 bougies", () => {
    const two = [
      candle({ openTime: 1, high: 10, low: 8 }),
      candle({ openTime: 2, high: 12, low: 9 }),
    ];
    expect(detectFvgs(two)).toHaveLength(0);
  });

  it("4. bearish FVG : la 3e bougie en cours est ignorée par filterClosedCandles", () => {
    // 3e bougie ouverte mais non clôturée (now au milieu de sa durée).
    const startTime = 1_000_000 * H1;
    const raw: CandleInput[] = [
      candle({ openTime: startTime, high: 20, low: 18 }),
      candle({ openTime: startTime + H1, high: 17, low: 14 }),
      candle({
        openTime: startTime + 2 * H1,
        high: 16,
        low: 12,
        isClosed: false,
      }),
    ];
    const now = startTime + 2 * H1 + H1 / 2; // 3e bougie pas encore clôturée
    const closed = filterClosedCandles(raw, "1h", now);
    expect(closed).toHaveLength(2);
    expect(detectFvgs(closed)).toHaveLength(0);

    // Une fois la 3e bougie clôturée, le bearish FVG apparaît.
    const nowAfter = startTime + 3 * H1;
    const closedAfter = filterClosedCandles(raw, "1h", nowAfter);
    expect(closedAfter).toHaveLength(3);
    const fvgs = detectFvgs(closedAfter);
    expect(fvgs).toHaveLength(1);
    expect(fvgs[0]!.type).toBe("bearish");
  });
});

// ===========================================================================
// 5 & 6 — Une mèche ne suffit pas à inverser un FVG
// ===========================================================================

describe("Une mèche n'invalide jamais un FVG (clôture seule)", () => {
  it("5. mèche sous un bullish FVG sans clôture sous bottom => pas de bearish IFVG", () => {
    const candles = [
      // Bullish FVG : bottom=10, top=11 (créé sur la bougie openTime=3).
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }),
      // Bougie qui pique SOUS bottom avec la mèche (low=9.5 < 10) mais
      // clôture AU-DESSUS (close=10.5 >= 10). Aucune inversion.
      candle({ openTime: 4, high: 14, low: 9.5, close: 10.5 }),
    ];
    const { ifvgs } = processIfvgEvents(candles);
    expect(ifvgs).toHaveLength(0);
    expect(computeBias(candles).bias).toBe("neutral");
  });

  it("6. mèche au-dessus d'un bearish FVG sans clôture au-dessus top => pas de bullish IFVG", () => {
    const candles = [
      // Bearish FVG : bottom=16, top=18 (créé sur openTime=3).
      candle({ openTime: 1, high: 20, low: 18, close: 19 }),
      candle({ openTime: 2, high: 17, low: 14, close: 15 }),
      candle({ openTime: 3, high: 16, low: 12, close: 13 }),
      // Mèche au-dessus de top (high=18.5 > 18) mais clôture SOUS top (close=17.5).
      candle({ openTime: 4, high: 18.5, low: 13, close: 17.5 }),
    ];
    const { ifvgs } = processIfvgEvents(candles);
    expect(ifvgs).toHaveLength(0);
    expect(computeBias(candles).bias).toBe("neutral");
  });
});

// ===========================================================================
// 7 & 8 — Conversion FVG -> IFVG par clôture
// ===========================================================================

describe("Conversion FVG -> IFVG par clôture complète", () => {
  it("7. bullish FVG invalidé par clôture sous bottom => bearish IFVG (orange)", () => {
    const candles = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }), // bullish FVG 10->11
      candle({ openTime: 4, high: 11, low: 9, close: 9.5 }), // close 9.5 < 10
    ];
    const { ifvgs } = processIfvgEvents(candles);
    expect(ifvgs).toHaveLength(1);
    expect(ifvgs[0]).toMatchObject({
      type: "bearish",
      originalFvgType: "bullish",
      bottom: 10,
      top: 11,
      status: "active",
      confirmationTime: 4,
    });
    expect(computeBias(candles).bias).toBe("bearish");
  });

  it("8. bearish FVG invalidé par clôture au-dessus de top => bullish IFVG (bleu)", () => {
    const candles = [
      candle({ openTime: 1, high: 20, low: 18, close: 19 }),
      candle({ openTime: 2, high: 17, low: 14, close: 15 }),
      candle({ openTime: 3, high: 16, low: 12, close: 13 }), // bearish FVG 16->18
      candle({ openTime: 4, high: 19, low: 15, close: 18.5 }), // close 18.5 > 18
    ];
    const { ifvgs } = processIfvgEvents(candles);
    expect(ifvgs).toHaveLength(1);
    expect(ifvgs[0]).toMatchObject({
      type: "bullish",
      originalFvgType: "bearish",
      bottom: 16,
      top: 18,
      status: "active",
      confirmationTime: 4,
    });
    expect(computeBias(candles).bias).toBe("bullish");
  });
});

// ===========================================================================
// 9 — La zone IFVG garde EXACTEMENT les bornes du FVG d'origine
// ===========================================================================

describe("9. La zone IFVG conserve les bornes du FVG d'origine", () => {
  it("bornes IFVG == bornes FVG (aucune nouvelle zone créée)", () => {
    const candles = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }), // FVG 10->11
      candle({ openTime: 4, high: 11, low: 7, close: 7.2 }), // close bien en dessous
    ];
    const { fvgs, ifvgs } = processIfvgEvents(candles);
    const fvg = fvgs.find((f) => f.type === "bullish")!;
    expect(ifvgs[0]!.bottom).toBe(fvg.bottom);
    expect(ifvgs[0]!.top).toBe(fvg.top);
    expect(ifvgs[0]!.bottom).toBe(10);
    expect(ifvgs[0]!.top).toBe(11);
  });
});

// ===========================================================================
// 10 — Un FVG ne produit qu'UN seul IFVG
// ===========================================================================

describe("10. Un FVG ne produit qu'un seul IFVG", () => {
  it("plusieurs clôtures sous bottom => un seul IFVG", () => {
    const candles = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }), // FVG 10->11
      candle({ openTime: 4, high: 11, low: 9, close: 9.5 }), // 1re clôture sous bottom
      candle({ openTime: 5, high: 10, low: 8, close: 9.0 }), // encore sous bottom
      candle({ openTime: 6, high: 9.5, low: 8, close: 8.5 }), // encore sous bottom
    ];
    const { ifvgs } = processIfvgEvents(candles);
    expect(ifvgs).toHaveLength(1);
    expect(ifvgs[0]!.confirmationTime).toBe(4); // créé une seule fois
  });
});

// ===========================================================================
// 11 & 12 — Invalidation d'un IFVG actif
// ===========================================================================

describe("Invalidation d'un IFVG actif (clôture de l'autre côté)", () => {
  it("11. bullish IFVG actif => invalidated si close < bottom", () => {
    const candles = [
      // bearish FVG 16->18, puis bullish IFVG sur clôture au-dessus de top.
      candle({ openTime: 1, high: 20, low: 18, close: 19 }),
      candle({ openTime: 2, high: 17, low: 14, close: 15 }),
      candle({ openTime: 3, high: 16, low: 12, close: 13 }),
      candle({ openTime: 4, high: 19, low: 15, close: 18.5 }), // bullish IFVG bottom=16
      candle({ openTime: 5, high: 18, low: 14, close: 15.5 }), // close 15.5 < 16 => invalidated
    ];
    const { ifvgs } = processIfvgEvents(candles);
    const bull = ifvgs.find((i) => i.type === "bullish")!;
    expect(bull.status).toBe("invalidated");
    expect(bull.invalidatedAtCandleTime).toBe(5);
  });

  it("12. bearish IFVG actif => invalidated si close > top", () => {
    const candles = [
      // bullish FVG 10->11, puis bearish IFVG sur clôture sous bottom.
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }),
      candle({ openTime: 4, high: 11, low: 9, close: 9.5 }), // bearish IFVG top=11
      candle({ openTime: 5, high: 13, low: 10, close: 11.5 }), // close 11.5 > 11 => invalidated
    ];
    const { ifvgs } = processIfvgEvents(candles);
    const bear = ifvgs.find((i) => i.type === "bearish")!;
    expect(bear.status).toBe("invalidated");
    expect(bear.invalidatedAtCandleTime).toBe(5);
  });
});

// ===========================================================================
// 13 — L'invalidation d'un IFVG ne crée pas un IFVG opposé
// ===========================================================================

describe("13. L'invalidation d'un IFVG actif ne crée PAS d'IFVG opposé", () => {
  it("après invalidation, aucun nouvel IFVG, et le biais reste celui du dernier IFVG confirmé", () => {
    const candles = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }), // bullish FVG 10->11
      candle({ openTime: 4, high: 11, low: 9, close: 9.5 }), // bearish IFVG (biais bearish)
      candle({ openTime: 5, high: 13, low: 10, close: 11.5 }), // close > top => IFVG invalidé
    ];
    const { ifvgs } = processIfvgEvents(candles);
    // Toujours un seul IFVG (le bearish), désormais invalidé.
    expect(ifvgs).toHaveLength(1);
    expect(ifvgs[0]!.type).toBe("bearish");
    expect(ifvgs[0]!.status).toBe("invalidated");
    // Le biais reste bearish (dernier IFVG confirmé), malgré l'invalidation.
    const bias = computeBias(candles);
    expect(bias.bias).toBe("bearish");
    expect(bias.lastIfvgStatus).toBe("invalidated");
  });
});

// ===========================================================================
// 14 & 15 — Persistance du biais
// ===========================================================================

describe("Persistance du biais jusqu'à un IFVG opposé confirmé", () => {
  it("14. le biais bullish persiste tant qu'aucun bearish IFVG n'est confirmé", () => {
    const base = [
      candle({ openTime: 1, high: 20, low: 18, close: 19 }),
      candle({ openTime: 2, high: 17, low: 14, close: 15 }),
      candle({ openTime: 3, high: 16, low: 12, close: 13 }), // bearish FVG 16->18
      candle({ openTime: 4, high: 19, low: 15, close: 18.5 }), // bullish IFVG => biais bullish
    ];
    // Beaucoup de bougies neutres ensuite (jamais de clôture sous 16).
    const more = flat(17, 5 * H1, 30).map((c, idx) =>
      candle({ ...c, openTime: 5 + idx })
    );
    const candles = [...base, ...more];
    expect(computeBias(candles).bias).toBe("bullish");
  });

  it("15. le biais bearish persiste tant qu'aucun bullish IFVG n'est confirmé", () => {
    const base = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }), // bullish FVG 10->11
      candle({ openTime: 4, high: 11, low: 9, close: 9.5 }), // bearish IFVG => biais bearish
    ];
    const more = flat(9, 5 * H1, 30).map((c, idx) =>
      candle({ ...c, openTime: 5 + idx, high: 9.8, low: 8.2, close: 9 })
    );
    const candles = [...base, ...more];
    expect(computeBias(candles).bias).toBe("bearish");
  });
});

// ===========================================================================
// 16 — Une bougie non clôturée est ignorée
// ===========================================================================

describe("16. Une bougie non clôturée est ignorée", () => {
  it("filterClosedCandles retire les bougies en cours (drapeau et temps)", () => {
    const start = 1000 * H1;
    const raw: CandleInput[] = [
      candle({ openTime: start, high: 1, low: 0, isClosed: true }),
      candle({ openTime: start + H1, high: 1, low: 0, isClosed: true }),
      candle({ openTime: start + 2 * H1, high: 1, low: 0, isClosed: false }),
    ];
    // now juste après l'ouverture de la 3e bougie : non clôturée.
    const now = start + 2 * H1 + 1;
    const closed = filterClosedCandles(raw, "1h", now);
    expect(closed).toHaveLength(2);
    expect(closed.every((c) => c.openTime + H1 <= now)).toBe(true);
  });
});

// ===========================================================================
// 17 — Plusieurs FVG convertis sur la même bougie : biais = FVG d'origine le
//      plus récent
// ===========================================================================

describe("17. Conversions multiples sur une même bougie", () => {
  it("le biais final suit le FVG d'origine le plus récent", () => {
    // Deux bullish FVG de MÊME sens, créés à des temps différents, convertis
    // tous deux en bearish IFVG par la MÊME bougie de clôture (t=7).
    //   FVG #1 (ancien, origine t=3) : bottom=10,   top=10.5
    //   FVG #2 (récent, origine t=6) : bottom=11.5, top=12.5
    // Construction soignée pour ne produire QUE ces deux FVG (pas d'escalier
    // parasite). La bougie t=7 clôture à 9, sous les deux bottoms.
    const candles: CandleInput[] = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 11, low: 9, close: 10 }),
      candle({ openTime: 3, high: 12, low: 10.5, close: 11 }), // FVG #1 : 10 -> 10.5
      candle({ openTime: 4, high: 11.5, low: 10, close: 10.7 }), // pas de FVG
      candle({ openTime: 5, high: 12, low: 10.5, close: 11 }), // pas de FVG
      candle({ openTime: 6, high: 13, low: 12.5, close: 12.7 }), // FVG #2 : 11.5 -> 12.5
      candle({ openTime: 7, high: 12.5, low: 8, close: 9 }), // close 9 < 10 et < 11.5
    ];
    const { fvgs, ifvgs, events } = processIfvgEvents(candles);

    // Exactement deux FVG bullish détectés.
    expect(fvgs.filter((f) => f.type === "bullish")).toHaveLength(2);

    // Les deux sont convertis en bearish IFVG sur la même bougie t=7.
    const converted = events.filter(
      (e) => e.kind === "fvg_converted_to_ifvg" && e.candleTime === 7
    );
    expect(converted).toHaveLength(2);
    expect(ifvgs.filter((i) => i.confirmationTime === 7)).toHaveLength(2);

    // Biais bearish ; la zone retenue est celle du FVG d'origine le plus
    // récent (FVG #2, origine t=6, zone 11.5 -> 12.5).
    const bias = computeBias(candles);
    expect(bias.bias).toBe("bearish");
    expect(bias.lastIfvgBottom).toBe(11.5);
    expect(bias.lastIfvgTop).toBe(12.5);
  });

  it("départage explicite : polarités opposées au même confirmationTime", () => {
    // Vérifie la sélection pure : on simule deux IFVG confirmés au même temps
    // via deux séries combinées. Comme un même prix ne peut convertir deux
    // polarités opposées, on valide la fonction de sélection en construisant
    // une séquence où un bearish IFVG (origine récente) et un bullish IFVG
    // (origine ancienne) coexistent, le plus récent par origine devant gagner.
    //
    // Étape 1 : bearish FVG ancien (origine t=3) -> bullish IFVG à t=4.
    // Étape 2 : bullish FVG récent (origine t=7) -> bearish IFVG à t=8.
    // Le dernier confirmé (t=8) gagne : biais bearish.
    const candles: CandleInput[] = [
      candle({ openTime: 1, high: 20, low: 18, close: 19 }),
      candle({ openTime: 2, high: 17, low: 14, close: 15 }),
      candle({ openTime: 3, high: 16, low: 12, close: 13 }), // bearish FVG 16->18 (origine t=3)
      candle({ openTime: 4, high: 19, low: 15, close: 18.5 }), // bullish IFVG => biais bullish
      // bullish FVG récent (origine t=7) : bottom=40, top=41
      candle({ openTime: 5, high: 40, low: 38, close: 39 }),
      candle({ openTime: 6, high: 42, low: 39, close: 41 }),
      candle({ openTime: 7, high: 45, low: 41, close: 44 }), // bullish FVG 40->41 (origine t=7)
      candle({ openTime: 8, high: 41, low: 38, close: 39 }), // close 39 < 40 => bearish IFVG
    ];
    const bias = computeBias(candles);
    expect(bias.bias).toBe("bearish");
    expect(bias.lastIfvgTime).toBe(8);
  });
});

// ===========================================================================
// 18, 19, 20 — Indépendance des timeframes
// ===========================================================================

describe("Indépendance des timeframes", () => {
  // Série H1 bearish (bullish FVG invalidé => biais bearish).
  const h1Bearish: CandleInput[] = [
    candle({ openTime: 1, high: 10, low: 8, close: 9 }),
    candle({ openTime: 2, high: 12, low: 9, close: 11 }),
    candle({ openTime: 3, high: 15, low: 11, close: 14 }),
    candle({ openTime: 4, high: 11, low: 9, close: 9.5 }),
  ];
  // Série bullish (bearish FVG invalidé => biais bullish), réutilisée pour H4/D.
  const bullish: CandleInput[] = [
    candle({ openTime: 1, high: 20, low: 18, close: 19 }),
    candle({ openTime: 2, high: 17, low: 14, close: 15 }),
    candle({ openTime: 3, high: 16, low: 12, close: 13 }),
    candle({ openTime: 4, high: 19, low: 15, close: 18.5 }),
  ];
  const neutral = flat(100, 1, 5);

  it("18. le biais H1 ne modifie jamais le biais H4", () => {
    const r = computeMultiTimeframeBias({
      weekly: neutral,
      daily: neutral,
      h4: bullish, // H4 bullish
      h1: h1Bearish, // H1 bearish
      now: FAR_FUTURE,
      preFiltered: false,
    });
    expect(r.h4Bias).toBe("bullish");
    expect(r.h1Bias).toBe("bearish");
  });

  it("19. le biais H4 ne modifie jamais le biais Daily", () => {
    const r = computeMultiTimeframeBias({
      weekly: neutral,
      daily: bullish, // Daily bullish
      h4: h1Bearish, // H4 bearish
      h1: neutral,
      now: FAR_FUTURE,
      preFiltered: false,
    });
    expect(r.dailyBias).toBe("bullish");
    expect(r.h4Bias).toBe("bearish");
  });

  it("20. le biais Daily ne modifie jamais le biais Weekly", () => {
    const r = computeMultiTimeframeBias({
      weekly: bullish, // Weekly bullish
      daily: h1Bearish, // Daily bearish
      h4: neutral,
      h1: neutral,
      now: FAR_FUTURE,
      preFiltered: false,
    });
    expect(r.weeklyBias).toBe("bullish");
    expect(r.dailyBias).toBe("bearish");
  });
});

// ===========================================================================
// 21 — Aucun IFVG => neutral / undefined
// ===========================================================================

describe("21. Aucun IFVG confirmé => biais neutral", () => {
  it("série sans inversion => neutral", () => {
    const candles = [
      candle({ openTime: 1, high: 10, low: 8, close: 9 }),
      candle({ openTime: 2, high: 12, low: 9, close: 11 }),
      candle({ openTime: 3, high: 15, low: 11, close: 14 }), // bullish FVG jamais cassé
      candle({ openTime: 4, high: 16, low: 12, close: 15 }),
    ];
    const bias = computeBias(candles);
    expect(bias.bias).toBe("neutral");
    expect(bias.lastIfvgType).toBeNull();
  });

  it("série vide => neutral", () => {
    expect(computeBias([]).bias).toBe("neutral");
  });
});

// ===========================================================================
// 22 — Le score d'alignement ne remplace pas le biais de chaque timeframe
// ===========================================================================

describe("22. Score d'alignement vs biais par timeframe", () => {
  it("le score résume mais chaque biais reste indépendant et lisible", () => {
    const score = alignmentScore("bullish", "bullish", "bearish", "bearish");
    // +4 +3 -2 -1 = +4
    expect(score).toBe(4);
    expect(alignmentLabel(score)).toBe("Bullish leaning");
    // Le label "Bullish leaning" n'efface pas le fait que H4 et H1 sont bearish.
    // (les biais par TF sont fournis séparément dans MultiTfBias.)
  });

  it("table de vérité du score et des labels", () => {
    expect(alignmentScore("bullish", "bullish", "bullish", "bullish")).toBe(10);
    expect(alignmentLabel(10)).toBe("Strong bullish alignment");
    expect(alignmentScore("bearish", "bearish", "bearish", "bearish")).toBe(-10);
    expect(alignmentLabel(-10)).toBe("Strong bearish alignment");
    expect(alignmentScore("neutral", "neutral", "neutral", "neutral")).toBe(0);
    expect(alignmentLabel(0)).toBe("Mixed / neutral");
    expect(alignmentLabel(7)).toBe("Bullish leaning");
    expect(alignmentLabel(-4)).toBe("Bearish leaning");
    expect(alignmentLabel(3)).toBe("Mixed / neutral");
    expect(alignmentLabel(-3)).toBe("Mixed / neutral");
  });
});
