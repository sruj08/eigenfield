import { describe, expect, it } from "vitest";
import { gaussian, mulberry32 } from "../src/rng";
import { SCIENCE } from "../src/constants";

describe("seeded RNG", () => {
  it("mulberry32 is deterministic and uniform on [0, 1)", () => {
    const a = mulberry32(SCIENCE.SEED);
    const b = mulberry32(SCIENCE.SEED);
    let sum = 0;
    let mismatches = 0;
    let lo = 1;
    let hi = 0;
    for (let i = 0; i < 20000; i++) {
      const x = a();
      if (x !== b()) mismatches++;
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
      sum += x;
    }
    expect(mismatches).toBe(0);
    expect(lo).toBeGreaterThanOrEqual(0);
    expect(hi).toBeLessThan(1);
    expect(Math.abs(sum / 20000 - 0.5)).toBeLessThan(0.01);
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it("gaussian has mean ~0 and variance ~1 and is reproducible", () => {
    const r = mulberry32(7);
    let s = 0;
    let s2 = 0;
    let nonFinite = 0;
    const n = 40000;
    for (let i = 0; i < n; i++) {
      const g = gaussian(r);
      if (!Number.isFinite(g)) nonFinite++;
      s += g;
      s2 += g * g;
    }
    expect(nonFinite).toBe(0);
    const mean = s / n;
    expect(Math.abs(mean)).toBeLessThan(0.02);
    expect(Math.abs(s2 / n - mean * mean - 1)).toBeLessThan(0.03);
    const r1 = mulberry32(11);
    const r2 = mulberry32(11);
    const seq1 = [gaussian(r1), gaussian(r1), gaussian(r1)];
    const seq2 = [gaussian(r2), gaussian(r2), gaussian(r2)];
    expect(seq1).toEqual(seq2);
  });
});
