import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { OneEuroFilter, OneEuroFilterVec3 } from "../src/oneEuro";

const DT = 1 / 60;

function rampLag(speed: number, seconds: number): number {
  const f = new OneEuroFilter();
  let x = 0;
  let y = 0;
  const n = Math.round(seconds / DT);
  for (let i = 0; i <= n; i++) {
    x = speed * i * DT;
    y = f.filter(x, i * DT);
  }
  return x - y;
}

describe("One-Euro filter lag (converged ramp at 60 Hz)", () => {
  it("lags 1.59 cm at 60 cm/s, within 0.05 cm of the ledger", () => {
    const row = ledger.one_euro.lag_table.find((r) => r.speed_cm_s === 60)!;
    expect(Math.abs(rampLag(60, 3) - row.steady_lag_cm)).toBeLessThan(0.05);
  });

  it("matches every row of the ledger lag table within 0.05 cm", () => {
    for (const row of ledger.one_euro.lag_table) {
      expect(Math.abs(rampLag(row.speed_cm_s, 8) - row.steady_lag_cm)).toBeLessThan(0.05);
    }
  });

  it("never has zero lag for a moving target", () => {
    expect(rampLag(10, 3)).toBeGreaterThan(0.5);
  });

  it("attenuates small 10 Hz tremor at rest to below 0.15 (ledger 0.119)", () => {
    const f = new OneEuroFilter();
    let maxOut = 0;
    for (let i = 0; i < 600; i++) {
      const t = i * DT;
      const y = f.filter(0.02 * Math.sin(2 * Math.PI * 10 * t), t);
      if (i > 300) maxOut = Math.max(maxOut, Math.abs(y));
    }
    expect(maxOut / 0.02).toBeLessThan(0.15);
    expect(ledger.one_euro.rest_gain_at_10hz).toBeLessThan(0.15);
  });

  it("passes the first sample through and reset() restarts", () => {
    const f = new OneEuroFilter();
    expect(f.filter(5, 0)).toBe(5);
    f.filter(6, DT);
    f.reset();
    expect(f.filter(-3, 1)).toBe(-3);
  });
});

describe("OneEuroFilterVec3", () => {
  it("matches the scalar filter for motion along one axis", () => {
    const s = new OneEuroFilter();
    const v = new OneEuroFilterVec3();
    const out = new Float32Array(3);
    for (let i = 0; i <= 180; i++) {
      const t = i * DT;
      const x = 30 * t;
      const ys = s.filter(x, t);
      v.filter(x, 2, -1, t, out);
      expect(Math.abs(out[0] - ys)).toBeLessThan(1e-4);
      expect(out[1]).toBeCloseTo(2, 5);
      expect(out[2]).toBeCloseTo(-1, 5);
    }
  });
});
