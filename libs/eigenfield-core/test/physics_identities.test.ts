import { describe, expect, it } from "vitest";
import { SCIENCE } from "../src/constants";
import { fieldAt, fieldMagnitude, potentialAt } from "../src/fields";
import { PLATE_MODES, chladniLawNumber, resonanceBandwidthHz } from "../src/plate";
import { tankEnvelope, tankHeight, wavelengthCm } from "../src/tank";
import type { Source } from "../src/types";

const dipole: Source[] = [
  { x: -8, z: 0, strength: 1, phaseRad: 0 },
  { x: 8, z: 0, strength: -1, phaseRad: 0 },
];

describe("analytical physics & mathematical identities", () => {
  it("E = -grad V (Plummer scalar potential matches softened Coulomb field)", () => {
    const h = 1e-4;
    const f = new Float32Array(2);
    for (const [x, z] of [
      [-2.4, 3.1],
      [0.0, 5.0],
      [6.5, -4.2],
    ]) {
      fieldAt("E", x, z, dipole, f);
      const exNum = -(potentialAt("E", x + h, z, dipole) - potentialAt("E", x - h, z, dipole)) / (2 * h);
      const ezNum = -(potentialAt("E", x, z + h, dipole) - potentialAt("E", x, z - h, dipole)) / (2 * h);
      expect(Math.abs(f[0] - exNum)).toBeLessThan(1e-6);
      expect(Math.abs(f[1] - ezNum)).toBeLessThan(1e-6);
      expect(fieldMagnitude("E", x, z, dipole)).toBeCloseTo(Math.hypot(f[0], f[1]), 10);
    }
  });

  it("B = curl(Ay y_hat) = (-dAy/dz, dAy/dx) analytically", () => {
    const h = 1e-4;
    const f = new Float32Array(2);
    for (const [x, z] of [
      [-5.1, 2.3],
      [1.2, -3.4],
      [7.8, 1.9],
    ]) {
      fieldAt("B", x, z, dipole, f);
      const bxNum = -(potentialAt("B", x, z + h, dipole) - potentialAt("B", x, z - h, dipole)) / (2 * h);
      const bzNum = (potentialAt("B", x + h, z, dipole) - potentialAt("B", x - h, z, dipole)) / (2 * h);
      expect(Math.abs(f[0] - bxNum)).toBeLessThan(1e-6);
      expect(Math.abs(f[1] - bzNum)).toBeLessThan(1e-6);
    }
  });

  it("Chladni's Law n^2 + m^2 guarantees exact 2:1 octave between (2,3) and (1,5)", () => {
    const m23 = PLATE_MODES.find((m) => m.n === 2 && m.m === 3)!;
    const m15 = PLATE_MODES.find((m) => m.n === 1 && m.m === 5)!;
    expect(chladniLawNumber(2, 3)).toBe(13);
    expect(chladniLawNumber(1, 5)).toBe(26);
    expect(m15.fHz / m23.fHz).toBeCloseTo(2.0, 6);
    expect(resonanceBandwidthHz(m23.fHz, SCIENCE.Q)).toBeCloseTo(m23.fHz / 60, 6);
  });

  it("wave tank wavelength and envelope |psi| bound instantaneous height", () => {
    expect(wavelengthCm(3430)).toBeCloseTo(10.0, 6);
    expect(wavelengthCm(1715)).toBeCloseTo(20.0, 6);
    for (const t of [0, 0.25, 0.5, 0.9]) {
      const h = Math.abs(tankHeight(3.2, -4.7, dipole, 3430, t, null));
      const env = tankEnvelope(3.2, -4.7, dipole, 3430, null);
      expect(env).toBeGreaterThanOrEqual(h - 1e-9);
    }
  });
});
