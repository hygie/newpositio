import { describe, expect, it } from "vitest";
import {
  crowdingScore,
  detectDivergence,
  percentileRank,
  zscore,
} from "@/lib/cot/indicators";

describe("percentileRank", () => {
  it("returns 100 for the max value", () => {
    expect(percentileRank(10, [1, 2, 3, 10])).toBe(100);
  });
  it("returns 50 on an empty series", () => {
    expect(percentileRank(5, [])).toBe(50);
  });
});

describe("zscore", () => {
  it("is zero at the mean", () => {
    expect(zscore(2, [1, 2, 3])).toBe(0);
  });
});

describe("crowdingScore", () => {
  it("is high at an extreme percentile with a large z", () => {
    expect(crowdingScore(95, 2.5)).toBeGreaterThan(70);
  });
  it("is low near the middle", () => {
    expect(crowdingScore(50, 0)).toBe(0);
  });
});

describe("detectDivergence", () => {
  it("returns false when price is unavailable", () => {
    expect(detectDivergence(1000, null)).toBe(false);
  });
  it("flags opposite signs", () => {
    expect(detectDivergence(1000, -5)).toBe(true);
  });
  it("does not flag aligned moves", () => {
    expect(detectDivergence(1000, 5)).toBe(false);
  });
});
