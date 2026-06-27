import { describe, expect, it } from "vitest";
import {
  calculateBullishRatio,
  classifyBullishRatioStatus,
  classifyDominantFlowType,
  classifyPriceCotAlignment,
  classifyZeroLineStatus,
  decomposeNetPositionChange,
} from "@/lib/cot/flow";

describe("calculateBullishRatio", () => {
  it("returns 0.5 when there are no positions", () => {
    expect(calculateBullishRatio(0, 0)).toBe(0.5);
  });
  it("computes longs / (longs + shorts)", () => {
    expect(calculateBullishRatio(60, 40)).toBeCloseTo(0.6, 5);
  });
});

describe("classifyZeroLineStatus", () => {
  it("detects a cross above zero", () => {
    expect(classifyZeroLineStatus(100, -50)).toBe("crossing_above_zero");
  });
  it("detects a cross below zero", () => {
    expect(classifyZeroLineStatus(-100, 50)).toBe("crossing_below_zero");
  });
  it("flags near zero within the band", () => {
    expect(classifyZeroLineStatus(10, 12, 10000)).toBe("near_zero");
  });
  it("reports net positive otherwise", () => {
    expect(classifyZeroLineStatus(5000, 4000, 100000)).toBe("net_positive");
  });
});

describe("classifyBullishRatioStatus", () => {
  it("detects a cross above 50 %", () => {
    expect(classifyBullishRatioStatus(0.52, 0.48)).toBe("cross_above_50");
  });
  it("detects a cross below 50 %", () => {
    expect(classifyBullishRatioStatus(0.48, 0.52)).toBe("cross_below_50");
  });
  it("labels sellers dominant below 45 %", () => {
    expect(classifyBullishRatioStatus(0.4, 0.41)).toBe("sellers_dominant");
  });
  it("labels buyers dominant above 55 %", () => {
    expect(classifyBullishRatioStatus(0.6, 0.59)).toBe("buyers_dominant");
  });
});

describe("classifyDominantFlowType", () => {
  it("true buying: longs up, shorts down", () => {
    expect(classifyDominantFlowType("up", "down")).toBe("true_buying");
  });
  it("short covering: longs flat, shorts down", () => {
    expect(classifyDominantFlowType("flat", "down")).toBe("short_covering");
  });
  it("true selling: longs down, shorts up", () => {
    expect(classifyDominantFlowType("down", "up")).toBe("true_selling");
  });
  it("deleveraging: longs down, shorts flat", () => {
    expect(classifyDominantFlowType("down", "flat")).toBe("deleveraging");
  });
  it("divided market: both up", () => {
    expect(classifyDominantFlowType("up", "up")).toBe("divided_market");
  });
  it("reduced participation: both down", () => {
    expect(classifyDominantFlowType("down", "down")).toBe("reduced_participation");
  });
});

describe("decomposeNetPositionChange", () => {
  it("identifies real accumulation when longs rise and shorts fall", () => {
    const d = decomposeNetPositionChange(12000, 8000, 10000, 9000);
    expect(d.longChange).toBe(2000);
    expect(d.shortChange).toBe(-1000);
    expect(d.netChange).toBe(3000);
    expect(d.flowType).toBe("true_buying");
  });
  it("identifies short covering when net rises mainly via shorts dropping", () => {
    const d = decomposeNetPositionChange(10050, 7000, 10000, 9000);
    expect(d.flowType).toBe("short_covering");
  });
});

describe("classifyPriceCotAlignment", () => {
  it("confirms a breakout backed by real buying and a threshold cross", () => {
    expect(
      classifyPriceCotAlignment({
        priceState: "breakout_up",
        flowType: "true_buying",
        crossedThreshold: true,
        macroContradicts: false,
        priceAvailable: true,
      }),
    ).toBe("breakout_confirmed");
  });
  it("flags a breakout without participation", () => {
    expect(
      classifyPriceCotAlignment({
        priceState: "breakout_up",
        flowType: "short_covering",
        crossedThreshold: false,
        macroContradicts: false,
        priceAvailable: true,
      }),
    ).toBe("breakout_without_participation");
  });
  it("flags COT strong but price blocked", () => {
    expect(
      classifyPriceCotAlignment({
        priceState: "blocked_resistance",
        flowType: "true_buying",
        crossedThreshold: false,
        macroContradicts: false,
        priceAvailable: true,
      }),
    ).toBe("cot_strong_price_blocked");
  });
  it("returns incomplete when price is unavailable", () => {
    expect(
      classifyPriceCotAlignment({
        priceState: "range",
        flowType: "true_buying",
        crossedThreshold: true,
        macroContradicts: false,
        priceAvailable: false,
      }),
    ).toBe("incomplete");
  });
});
