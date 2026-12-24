import { describe, expect, it } from "vitest";

import { calculateMemberScore, describeMemberScore, moderateGroupScore, parseAdjustment } from "./member-score";

describe("member score preview", () => {
  it("reads adjustments", () => {
    expect(parseAdjustment("", 10)).toBe(0);
    expect(parseAdjustment(" +0,5 ", 10)).toBe(0.5);
    expect(parseAdjustment("-1.25", 10)).toBe(-1.25);
    expect(parseAdjustment("−1", 10)).toBe(-1);
    for (const invalid of ["10.01", "-11", "0.125", "abc", "+", "1e1"]) {
      expect(parseAdjustment(invalid, 10)).toBeNull();
    }
  });

  it("adds the adjustment last and in full", () => {
    expect(calculateMemberScore(8, 80, 0.5, 10).score).toBe(6.9);
    expect(calculateMemberScore(moderateGroupScore(8, { type: "POINTS", value: 1 }, 10), 80, 0.5, 10).score).toBe(6.1);
    expect(calculateMemberScore(moderateGroupScore(8, { type: "PERCENT", value: 50 }, 10), 80, 0.5, 10).score).toBe(3.7);
  });

  it("keeps the result between 0 and the maximum", () => {
    expect(describeMemberScore(10, 91, 2, 10)).toEqual({ formula: "10 × 91% + 2 =", note: "capped at 10", score: "10" });
    expect(describeMemberScore(5, 50, -3, 10)).toEqual({ formula: "5 × 50% − 3 =", note: "cannot go below 0", score: "0" });
    expect(describeMemberScore(8, 100, 0, 10)).toEqual({ formula: "8 × 100% =", note: null, score: "8" });
  });
});
