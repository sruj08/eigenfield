import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import {
  COLLECTOR_LOCAL_CM,
  DOUBLE_SLIT,
  doubleSlitScore,
  levitationRatio,
  tankComplexAt,
  tankHeight,
  waveNumberPerCm,
} from "../src/tank";
import { SCIENCE } from "../src/constants";
import type { Source } from "../src/types";

const src = (x: number, z: number, phaseRad = 0, strength = 1): Source => ({ x, z, strength, phaseRad });
const c1 = ledger.wave_tank.challenge_1_levitation;
const c2 = ledger.wave_tank.challenge_2_double_slit;

describe("air wavelengths at true scale", () => {
  it("matches the ledger wavelength table", () => {
    for (const [f, lam] of Object.entries(ledger.wave_tank.wavelengths_cm)) {
      const fHz = f === "494" ? 494.5 : Number(f);
      expect(Math.abs((2 * Math.PI) / waveNumberPerCm(fHz) - lam)).toBeLessThan(0.01);
    }
  });
});

describe("Challenge 1: levitation node", () => {
  it("symmetric antiphase pair gives R < 1e-9; in-phase gives an antinode", () => {
    expect(levitationRatio(src(-12, 0, 0), src(12, 0, Math.PI))).toBeLessThan(1e-9);
    const inPhase = levitationRatio(src(-12, 0, 0), src(12, 0, 0));
    expect(inPhase).toBeGreaterThan(1.9);
    expect(Math.abs(inPhase - c1.symmetric_inphase_R)).toBeLessThan(1e-3);
  });

  it("2-star lateral tolerance >= 0.4 cm and equals the ledger value", () => {
    let tol = 0;
    for (let i = 0; i < 300; i++) {
      const d = i * 0.01;
      if (levitationRatio(src(-12, 0, 0), src(12 + d, 0, Math.PI)) <= 0.25) tol = d;
      else break;
    }
    expect(tol).toBeGreaterThanOrEqual(0.4);
    expect(Math.abs(tol - c1.two_star_lateral_tolerance_cm)).toBeLessThan(0.011);
  });

  it("challenge 1 start layout (A -12,0 / B 9,4, in phase) scores 0 stars before and after a flip", () => {
    expect(levitationRatio(src(-12, 0, 0), src(9, 4, 0))).toBeGreaterThan(0.5);
    expect(levitationRatio(src(-12, 0, 0), src(9, 4, Math.PI))).toBeGreaterThan(0.5);
  });

  it("defaults to 1715 Hz (lambda = 20 cm)", () => {
    expect(SCIENCE.CHALLENGES.levitationHz).toBe(1715);
    expect(levitationRatio(src(-12, 0), src(12, 0, Math.PI), 1715)).toBe(levitationRatio(src(-12, 0), src(12, 0, Math.PI)));
  });
});

describe("Challenge 2: double-slit beam steer", () => {
  it("places the collector at (4.10, -11.28)", () => {
    expect(COLLECTOR_LOCAL_CM[0]).toBeCloseTo(c2.collector_local_cm[0], 2);
    expect(COLLECTOR_LOCAL_CM[1]).toBeCloseTo(c2.collector_local_cm[1], 2);
    expect(DOUBLE_SLIT).toEqual({ zCm: 0, slitsXCm: [-6, 6], slitWidthCm: 3 });
  });

  it("centred source scores < 0.6 (ledger 0.115)", () => {
    const s = doubleSlitScore(src(0, 10));
    expect(s).toBeLessThan(0.6);
    expect(Math.abs(s - c2.default_source_score)).toBeLessThan(1e-3);
  });

  it("a winning x exists in [5.25, 8.5] on z = +10 and the scan reproduces the ledger", () => {
    const wins: number[] = [];
    let threeStar = 0;
    for (let i = 0; i <= 152; i++) {
      const x = -19 + 0.25 * i;
      const s = doubleSlitScore(src(x, 10));
      if (s >= 0.8) wins.push(x);
      if (s >= 0.95) threeStar++;
    }
    expect(wins.length).toBeGreaterThan(0);
    expect(wins.some((x) => x >= 5.25 && x <= 8.5)).toBe(true);
    expect([Math.min(...wins), Math.max(...wins)]).toEqual(c2.winning_source_x_cm_on_z_plus10);
    expect(wins.length).toBe(c2.winning_positions_count);
    expect(threeStar).toBe(c2.three_star_positions_count);
  });

  it("score ignores source strength and phase (ratio) and is 0 for a silent source", () => {
    const a = doubleSlitScore(src(6, 10));
    expect(doubleSlitScore(src(6, 10, 1.1, 3))).toBeCloseTo(a, 9);
    expect(doubleSlitScore(src(6, 10, 0, 0))).toBe(0);
  });
});

describe("tank field", () => {
  it("far side of the baffle sees only the slit sources; the near side sees the direct wave", () => {
    const s = [src(2, 10)];
    const out = new Float32Array(2);
    const free = new Float32Array(2);
    tankComplexAt(1, 5, s, 3430, DOUBLE_SLIT, out);
    tankComplexAt(1, 5, s, 3430, null, free);
    expect(out[0]).toBeCloseTo(free[0], 6);
    expect(out[1]).toBeCloseTo(free[1], 6);
    tankComplexAt(1, -8, s, 3430, DOUBLE_SLIT, out);
    tankComplexAt(1, -8, s, 3430, null, free);
    expect(Math.abs(out[0] - free[0]) + Math.abs(out[1] - free[1])).toBeGreaterThan(1e-4);
  });

  it("strobe view repeats every 1 / 0.75 s", () => {
    const s = [src(-8, 0), src(8, 0, Math.PI)];
    const period = 1 / SCIENCE.STROBE_HZ;
    for (const t of [0, 0.3, 1.1]) {
      expect(tankHeight(3, 4, s, 1715, t, null)).toBeCloseTo(tankHeight(3, 4, s, 1715, t + period, null), 5);
    }
    const out = new Float32Array(2);
    tankComplexAt(3, 4, s, 1715, null, out);
    expect(tankHeight(3, 4, s, 1715, 0, null)).toBeCloseTo(out[0], 6);
  });
});
