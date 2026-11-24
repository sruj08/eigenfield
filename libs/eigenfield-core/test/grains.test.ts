import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { GrainField } from "../src/grains";
import { PLATE_MODES, lorentzGain, modeAmplitudes } from "../src/plate";

// The TypeScript generator (mulberry32 + Box-Muller) differs from NumPy's, so these tests assert the
// ledger's thresholds, not its exact fractions.
const c3 = ledger.challenge_3_chladni_lock;
const STEPS = Math.round(c3.params.seconds / c3.params.dt_s); // 360
const HERO = PLATE_MODES.findIndex((md) => md.n === 2 && md.m === 3);

function run(amps: Float32Array, steps: number = STEPS): GrainField {
  const g = new GrainField();
  for (let i = 0; i < steps; i++) g.step(amps);
  return g;
}

describe("Langevin nodal clustering (600 grains, seed 20261124)", () => {
  it("uses the ledger particle count and runs 360 steps of 1/60 s", () => {
    expect(new GrainField().count).toBe(c3.params.particles);
    expect(STEPS).toBe(360);
    expect(HERO).toBe(2);
  });

  it("starts near the uniform baseline", () => {
    const g = new GrainField();
    expect(Math.abs(g.lockFraction(HERO) - c3.uniform_baseline_fraction)).toBeLessThan(0.04);
  });

  it("locks >= 0.92 on resonance (full 14-mode drive at 494.5 Hz)", () => {
    const amps = new Float32Array(14);
    modeAmplitudes(c3.frequency_hz, amps);
    const g = run(amps);
    expect(g.lockFraction(HERO)).toBeGreaterThanOrEqual(0.92);
  });

  it("locks >= 0.92 on resonance (single-mode drive, as in the ledger)", () => {
    const amps = new Float32Array(14);
    amps[HERO] = 1;
    expect(run(amps).lockFraction(HERO)).toBeGreaterThanOrEqual(0.92);
  });

  it("stays <= 0.40 off resonance at 430.2 Hz (single-mode amplitude from the ledger)", () => {
    const amps = new Float32Array(14);
    amps[HERO] = lorentzGain(c3.off_resonance_test_hz, c3.frequency_hz);
    expect(run(amps).lockFraction(HERO)).toBeLessThanOrEqual(0.4);
  });

  it("stays <= 0.40 off resonance at 430.2 Hz (full 14-mode drive)", () => {
    const amps = new Float32Array(14);
    modeAmplitudes(c3.off_resonance_test_hz, amps);
    expect(run(amps).lockFraction(HERO)).toBeLessThanOrEqual(0.4);
  });

  it("keeps every grain on the plate (reflecting walls)", () => {
    const amps = new Float32Array(14);
    amps[HERO] = 1;
    const g = run(amps, 120);
    for (let i = 0; i < g.uv.length; i++) {
      expect(g.uv[i]).toBeGreaterThanOrEqual(0);
      expect(g.uv[i]).toBeLessThanOrEqual(1);
    }
  });

  it("is deterministic and reset() replays the same trajectory", () => {
    const amps = new Float32Array(14);
    modeAmplitudes(494.5, amps);
    const a = run(amps, 60);
    const b = run(amps, 60);
    expect(Array.from(a.uv)).toEqual(Array.from(b.uv));
    a.reset();
    for (let i = 0; i < 60; i++) a.step(amps);
    expect(Array.from(a.uv)).toEqual(Array.from(b.uv));
  });
});
