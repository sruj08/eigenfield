import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { isOutOfView, offAxisDeg } from "../src/fov";

const ANCHOR = [0, -35, -95];

function basisToward(target: number[]): { f: number[]; r: number[]; u: number[] } {
  const len = Math.hypot(target[0], target[1], target[2]);
  const f = target.map((c) => c / len);
  let r = [-f[2], 0, f[0]]; // f x (0, 1, 0)
  const rl = Math.hypot(r[0], r[1], r[2]);
  r = r.map((c) => c / rl);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { f, r, u };
}

describe("out-of-view guard", () => {
  it("uses the +/-16 deg x +/-13 deg envelope", () => {
    expect(ledger.layout.out_of_fov_thresholds_deg).toEqual({ h: 16, v: 13 });
    expect(isOutOfView(16, 13)).toBe(false);
    expect(isOutOfView(16.01, 0)).toBe(true);
    expect(isOutOfView(0, -13.01)).toBe(true);
    expect(isOutOfView(-15.9, 12.9)).toBe(false);
  });

  it("bench centre is on-axis when gazing at the bench; the field-region corners stay inside", () => {
    const { f, r, u } = basisToward(ANCHOR);
    const c = offAxisDeg([0, 0, 0], f, r, u, ANCHOR);
    expect(Math.abs(c.h)).toBeLessThan(1e-9);
    expect(Math.abs(c.v)).toBeLessThan(1e-9);
    for (const [dx, dz] of [
      [-20, -15],
      [20, -15],
      [-20, 15],
      [20, 15],
    ]) {
      const p = offAxisDeg([0, 0, 0], f, r, u, [dx, -35, -95 + dz]);
      expect(isOutOfView(p.h, p.v)).toBe(false);
    }
  });

  it("LEAF hook position: token A at bench-local (45, 1, 0) is ~25 deg off-axis and out of view", () => {
    const p = [45, -34, -95];
    const fwd = offAxisDeg([0, 0, 0], [0, 0, -1], [1, 0, 0], [0, 1, 0], p);
    expect(fwd.h).toBeCloseTo((Math.atan2(45, 95) * 180) / Math.PI, 9);
    expect(fwd.h).toBeGreaterThan(24);
    expect(isOutOfView(fwd.h, 0)).toBe(true);
    const { f, r, u } = basisToward(ANCHOR);
    const gaze = offAxisDeg([0, 0, 0], f, r, u, p);
    expect(gaze.h).toBeGreaterThan(23);
    expect(isOutOfView(gaze.h, gaze.v)).toBe(true);
  });

  it("reports the bench centre 20.2 deg below a level forward camera (gaze pitch)", () => {
    const p = offAxisDeg([0, 0, 0], [0, 0, -1], [1, 0, 0], [0, 1, 0], ANCHOR);
    expect(Math.abs(p.v - ledger.layout.gaze_pitch_deg)).toBeLessThan(0.01);
  });
});
