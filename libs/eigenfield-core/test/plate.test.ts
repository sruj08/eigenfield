import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import {
  PLATE_MODES,
  chladniGradW,
  chladniW,
  lorentzGain,
  modeAmplitudes,
  plateHeight,
  plateModeFrequencyHz,
  snapToDetent,
} from "../src/plate";
import { SCIENCE } from "../src/constants";

const inRange = ledger.chladni.modes_in_order.filter((md) => md.f_hz >= 100 && md.f_hz <= 2000);

function grid(n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(i / (n - 1));
  return out;
}

describe("plate mode frequencies (f = C pi^2 (n^2 + m^2) / a^2)", () => {
  it("has exactly the 14 ledger modes in ascending order", () => {
    expect(PLATE_MODES.length).toBe(14);
    expect(inRange.length).toBe(ledger.chladni.modes_in_slider_range);
    PLATE_MODES.forEach((md, i) => {
      expect([md.n, md.m]).toEqual([inRange[i].n, inRange[i].m]);
      if (i > 0) expect(md.fHz).toBeGreaterThan(PLATE_MODES[i - 1].fHz);
    });
  });

  it("matches every ledger frequency within 0.1 Hz", () => {
    for (const md of ledger.chladni.modes_in_order) {
      expect(Math.abs(plateModeFrequencyHz(md.n, md.m) - md.f_hz)).toBeLessThan(0.1);
    }
    PLATE_MODES.forEach((md, i) => expect(Math.abs(md.fHz - inRange[i].f_hz)).toBeLessThan(0.1));
  });

  it("puts the hero mode (2,3) at 494.5 Hz and (1,5) exactly one octave above", () => {
    expect(Math.abs(plateModeFrequencyHz(2, 3) - SCIENCE.CHALLENGES.heroHz)).toBeLessThan(0.1);
    expect(plateModeFrequencyHz(1, 5)).toBeCloseTo(2 * plateModeFrequencyHz(2, 3), 9);
  });

  it("excludes (5,6) at 2320.4 Hz", () => {
    expect(PLATE_MODES.some((md) => md.n === 5 && md.m === 6)).toBe(false);
    expect(Math.abs(plateModeFrequencyHz(5, 6) - 2320.4)).toBeLessThan(0.1);
  });

  it("resolves every neighbouring mode pair at Q = 60", () => {
    for (let i = 1; i < PLATE_MODES.length; i++) {
      const gap = PLATE_MODES[i].fHz - PLATE_MODES[i - 1].fHz;
      expect(gap).toBeGreaterThan(PLATE_MODES[i].fHz / SCIENCE.Q);
      const ref = ledger.chladni.neighbour_resolution[i - 1];
      expect(ref.resolved).toBe(true);
      expect(Math.abs(gap - ref.gap_hz)).toBeLessThan(0.1);
    }
  });
});

describe("Chladni nodal function identities", () => {
  const g = grid(101);

  it("W(n,n) vanishes identically", () => {
    let worst = 0;
    for (let n = 1; n <= 6; n++) for (const u of g) for (const v of g) worst = Math.max(worst, Math.abs(chladniW(n, n, u, v)));
    expect(worst).toBeLessThan(1e-12);
  });

  it("W(n,m) = -W(m,n) and W is antisymmetric under u <-> v", () => {
    let swapNm = 0;
    let swapUv = 0;
    for (const md of PLATE_MODES) {
      for (const u of g) {
        for (const v of g) {
          const w = chladniW(md.n, md.m, u, v);
          swapNm = Math.max(swapNm, Math.abs(w + chladniW(md.m, md.n, u, v)));
          swapUv = Math.max(swapUv, Math.abs(w + chladniW(md.n, md.m, v, u)));
        }
      }
    }
    expect(swapNm).toBeLessThan(1e-12);
    expect(swapUv).toBeLessThan(1e-12);
  });

  it("analytic gradient matches central differences", () => {
    const out = new Float32Array(2);
    const h = 1e-5;
    for (const md of PLATE_MODES) {
      for (const [u, v] of [
        [0.13, 0.71],
        [0.42, 0.29],
        [0.88, 0.55],
      ]) {
        chladniGradW(md.n, md.m, u, v, out);
        const du = (chladniW(md.n, md.m, u + h, v) - chladniW(md.n, md.m, u - h, v)) / (2 * h);
        const dv = (chladniW(md.n, md.m, u, v + h) - chladniW(md.n, md.m, u, v - h)) / (2 * h);
        expect(Math.abs(out[0] - du)).toBeLessThan(1e-3 * Math.max(1, Math.abs(du)));
        expect(Math.abs(out[1] - dv)).toBeLessThan(1e-3 * Math.max(1, Math.abs(dv)));
      }
    }
  });
});

describe("resonance response", () => {
  it("Lorentzian gain is 1 at resonance and matches the ledger off-resonance amplitude", () => {
    expect(lorentzGain(494.5, 494.5)).toBeCloseTo(1, 12);
    const c3 = ledger.challenge_3_chladni_lock;
    expect(Math.abs(lorentzGain(c3.off_resonance_test_hz, c3.frequency_hz) - c3.off_resonance_amplitude)).toBeLessThan(5e-4);
  });

  it("modeAmplitudes picks (2,3) as dominant at 494.5 Hz", () => {
    const amps = new Float32Array(14);
    const idx = modeAmplitudes(494.5, amps);
    expect([PLATE_MODES[idx].n, PLATE_MODES[idx].m]).toEqual([2, 3]);
    expect(amps[idx]).toBeGreaterThan(0.99);
    for (let i = 0; i < 14; i++) if (i !== idx) expect(amps[i]).toBeLessThan(0.1);
  });

  it("detent captures within +/-2% and releases outside", () => {
    const a = snapToDetent(487);
    expect(a.snapped).toBe(true);
    expect(Math.abs(a.fHz - 494.5)).toBeLessThan(0.1);
    expect([PLATE_MODES[a.modeIndex].n, PLATE_MODES[a.modeIndex].m]).toEqual([2, 3]);
    const b = snapToDetent(430);
    expect(b.snapped).toBe(false);
    expect(b.fHz).toBe(430);
    expect(b.modeIndex).toBe(-1);
    for (const md of PLATE_MODES) {
      expect(snapToDetent(md.fHz * 1.019).snapped).toBe(true);
      expect(snapToDetent(md.fHz * 0.981).snapped).toBe(true);
    }
  });

  it("overlap bands near 970 Hz and 1540 Hz snap to the nearest mode", () => {
    const mode = (n: number, m: number) => {
      const found = PLATE_MODES.find((row) => row.n === n && row.m === m);
      if (!found) throw new Error("missing mode");
      return found;
    };
    const assertNearest = (lowNm: [number, number], highNm: [number, number]) => {
      const low = mode(lowNm[0], lowNm[1]);
      const high = mode(highNm[0], highNm[1]);
      const boundary = (2 * low.fHz * high.fHz) / (low.fHz + high.fHz);
      const below = boundary - 0.05;
      const above = boundary + 0.05;
      for (const f of [below, above]) {
        expect(Math.abs(f - low.fHz) / low.fHz).toBeLessThanOrEqual(0.02);
        expect(Math.abs(f - high.fHz) / high.fHz).toBeLessThanOrEqual(0.02);
      }
      const snappedLow = snapToDetent(below);
      const snappedHigh = snapToDetent(above);
      expect(snappedLow.snapped).toBe(true);
      expect(snappedHigh.snapped).toBe(true);
      expect([PLATE_MODES[snappedLow.modeIndex].n, PLATE_MODES[snappedLow.modeIndex].m]).toEqual(lowNm);
      expect([PLATE_MODES[snappedHigh.modeIndex].n, PLATE_MODES[snappedHigh.modeIndex].m]).toEqual(highNm);
      expect(snappedLow.fHz).toBeCloseTo(low.fHz, 6);
      expect(snappedHigh.fHz).toBeCloseTo(high.fHz, 6);
    };
    assertNearest([3, 4], [1, 5]);
    assertNearest([2, 6], [4, 5]);
    const near970 = snapToDetent(970);
    const near1540 = snapToDetent(1540);
    expect(near970.snapped).toBe(true);
    expect(near1540.snapped).toBe(true);
    expect([PLATE_MODES[near970.modeIndex].n, PLATE_MODES[near970.modeIndex].m]).toEqual([1, 5]);
    expect([PLATE_MODES[near1540.modeIndex].n, PLATE_MODES[near1540.modeIndex].m]).toEqual([2, 6]);
  });

  it("plateHeight on resonance traces the (2,3) nodal set", () => {
    const amps = new Float32Array(14);
    const idx = modeAmplitudes(PLATE_MODES[2].fHz, amps);
    expect(idx).toBe(2);
    const single = new Float32Array(14);
    single[2] = 1;
    expect(plateHeight(0.3, 0.3, single)).toBeCloseTo(0, 12); // diagonal is always nodal
    expect(Math.abs(plateHeight(0.1, 0.6, amps) - chladniW(2, 3, 0.1, 0.6))).toBeLessThan(0.1);
  });
});
