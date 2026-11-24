import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { SCIENCE } from "../src/constants";
import { createStreamlineBuffers, fieldAt, integrateStep, probeCurlDiv, traceStreamlines } from "../src/fields";
import type { Source } from "../src/types";

const EPS2 = SCIENCE.EPS_CM * SCIENCE.EPS_CM;
const dipole: Source[] = [
  { x: -6, z: 0, strength: 1, phaseRad: 0 },
  { x: 6, z: 0, strength: -1, phaseRad: 0 },
];
const defaultPucks: Source[] = [
  { x: -8, z: 0, strength: 1, phaseRad: 0 },
  { x: 8, z: 0, strength: -1, phaseRad: 0 },
];

function numericCurlDiv2D(mode: "E" | "B", x: number, z: number, src: Source[]): { curl: number; div2: number } {
  const h = 1e-3;
  const a = new Float32Array(2);
  const b = new Float32Array(2);
  const f64 = (out: Float32Array) => [out[0], out[1]];
  fieldAt(mode, x + h, z, src, a);
  fieldAt(mode, x - h, z, src, b);
  const [axp, azp] = f64(a);
  const [axm, azm] = f64(b);
  fieldAt(mode, x, z + h, src, a);
  fieldAt(mode, x, z - h, src, b);
  const [bxp, bzp] = f64(a);
  const [bxm, bzm] = f64(b);
  const dFzdx = (azp - azm) / (2 * h);
  const dFxdx = (axp - axm) / (2 * h);
  const dFxdz = (bxp - bxm) / (2 * h);
  const dFzdz = (bzp - bzm) / (2 * h);
  return { curl: dFzdx - dFxdz, div2: dFxdx + dFzdz };
}

describe("softened Coulomb E field", () => {
  const probes: [number, number][] = [
    [1.3, -2.1],
    [0.4, 3.7],
    [-9.5, 5.2],
    [12.0, -8.0],
  ];

  it("is curl-free at every probe (analytic and numeric)", () => {
    for (const [x, z] of probes) {
      expect(Math.abs(probeCurlDiv("E", x, z, dipole).curl)).toBeLessThan(1e-6);
      expect(Math.abs(numericCurlDiv2D("E", x, z, dipole).curl)).toBeLessThan(1e-3);
    }
  });

  it("has div E = sum 3 q eps^2 / (r^2 + eps^2)^(5/2) within 1e-4 relative", () => {
    for (const [x, z] of probes) {
      let expected = 0;
      for (const s of dipole) {
        const r2 = (x - s.x) ** 2 + (z - s.z) ** 2;
        expected += (3 * s.strength * EPS2) / Math.pow(r2 + EPS2, 2.5);
      }
      const got = probeCurlDiv("E", x, z, dipole).div;
      expect(Math.abs(got - expected)).toBeLessThanOrEqual(1e-4 * Math.abs(expected));
    }
  });

  it("reproduces the ledger's 3D divergence identity at the ledger probe", () => {
    // Ledger probe (1.3, 0.7, -2.1) is off the bench plane; recompute the same closed form there.
    const p = [1.3, 0.7, -2.1];
    let div = 0;
    for (const [q, cx] of [
      [1, -6],
      [-1, 6],
    ]) {
      const r2 = (p[0] - cx) ** 2 + p[1] ** 2 + p[2] ** 2;
      div += (3 * q * EPS2) / Math.pow(r2 + EPS2, 2.5);
    }
    const ref = ledger.fields.numeric_check.div_analytic;
    expect(Math.abs(div - ref)).toBeLessThan(1e-4 * Math.abs(ref));
  });
});

describe("line-current B field", () => {
  it("has div B = 0 and curl B = 2 I eps^2 / (r^2 + eps^2)^2", () => {
    const wire: Source[] = [{ x: 0, z: 0, strength: 1, phaseRad: 0 }];
    for (const [x, z] of [
      [0.5, 0.2],
      [1.5, -1.0],
      [4.0, 3.0],
    ]) {
      const r2 = x * x + z * z;
      const p = probeCurlDiv("B", x, z, wire);
      expect(Math.abs(p.div)).toBeLessThan(1e-12);
      const expected = (2 * EPS2) / (r2 + EPS2) ** 2;
      expect(Math.abs(p.curl - expected)).toBeLessThan(1e-9);
      const num = numericCurlDiv2D("B", x, z, wire);
      expect(Math.abs(num.curl - expected)).toBeLessThan(1e-3);
      expect(Math.abs(num.div2)).toBeLessThan(1e-3);
    }
  });
});

describe("RK4 field-line integrator", () => {
  const wire: Source[] = [{ x: 0, z: 0, strength: 1, phaseRad: 0 }];

  function runCircle(method: "RK4" | "EULER"): number {
    const out = new Float64Array(2);
    let x = 6;
    let z = 0;
    for (let i = 0; i < 24; i++) {
      expect(integrateStep("B", wire, x, z, 1.0, method, out)).toBe(true);
      x = out[0];
      z = out[1];
    }
    return Math.abs(Math.hypot(x, z) - 6) / 6;
  }

  it("keeps a 6 cm wire circle within 1e-3 after 24 x 1 cm steps, Euler > 50x worse", () => {
    const errRk4 = runCircle("RK4");
    const errEuler = runCircle("EULER");
    expect(errRk4).toBeLessThan(1e-3);
    expect(errEuler).toBeGreaterThan(50 * errRk4);
    expect(Math.abs(errRk4 - ledger.fields.streamlines.relative_radius_error_rk4)).toBeLessThan(1e-5);
    expect(Math.abs(errEuler - ledger.fields.streamlines.relative_radius_error_euler)).toBeLessThan(1e-3);
  });

  it("traceStreamlines uses the same RK4 path (B ring at 6 cm)", () => {
    const buf = createStreamlineBuffers();
    const lines = traceStreamlines("B", wire, buf);
    expect(lines).toBe(32);
    // ring j = 2 is seeded at 3 + 1.5 * 2 = 6 cm; circumference 37.7 cm > 24 cm so it never closes
    expect(buf.counts[2]).toBe(24);
    const base = 2 * buf.steps * 2;
    for (let k = 0; k < 24; k++) {
      const r = Math.hypot(buf.points[base + 2 * k], buf.points[base + 2 * k + 1]);
      expect(Math.abs(r - 6) / 6).toBeLessThan(1e-3);
    }
  });
});

describe("traceStreamlines", () => {
  it("writes 32 lines for the default puck pair in both modes", () => {
    const buf = createStreamlineBuffers();
    expect(buf.points.length).toBe(32 * 24 * 2);
    expect(traceStreamlines("E", defaultPucks, buf)).toBe(32);
    expect(traceStreamlines("B", defaultPucks, buf)).toBe(32);
  });

  it("E lines start 1 cm beyond the 3 cm seed circle and stay inside the field region", () => {
    const buf = createStreamlineBuffers();
    traceStreamlines("E", defaultPucks, buf);
    let reachedSink = 0;
    for (let i = 0; i < 32; i++) {
      const n = buf.counts[i];
      expect(n).toBeGreaterThan(0);
      const base = i * buf.steps * 2;
      const r0 = Math.hypot(buf.points[base] + 8, buf.points[base + 1]);
      expect(r0).toBeGreaterThan(3.5);
      expect(r0).toBeLessThan(4.5);
      for (let k = 0; k < n; k++) {
        expect(Math.abs(buf.points[base + 2 * k])).toBeLessThanOrEqual(20);
        expect(Math.abs(buf.points[base + 2 * k + 1])).toBeLessThanOrEqual(15);
      }
      const lx = buf.points[base + 2 * (n - 1)];
      const lz = buf.points[base + 2 * (n - 1) + 1];
      if (Math.hypot(lx - 8, lz) <= SCIENCE.STREAMLINES.sinkRadiusCm) reachedSink++;
    }
    expect(reachedSink).toBeGreaterThan(0);
  });

  it("traces negative-only charges backwards and returns 0 with no sources", () => {
    const buf = createStreamlineBuffers();
    expect(traceStreamlines("E", [{ x: 0, z: 0, strength: -1, phaseRad: 0 }], buf)).toBe(32);
    const base = 0;
    const r0 = Math.hypot(buf.points[base], buf.points[base + 1]);
    expect(r0).toBeGreaterThan(3.5); // moving away from the sink when traced backwards
    expect(traceStreamlines("E", [], buf)).toBe(0);
    expect(traceStreamlines("E", [{ x: 0, z: 0, strength: 0, phaseRad: 0 }], buf)).toBe(0);
  });

  it("is deterministic", () => {
    const a = createStreamlineBuffers();
    const b = createStreamlineBuffers();
    traceStreamlines("E", defaultPucks, a);
    traceStreamlines("E", defaultPucks, b);
    expect(Array.from(a.points)).toEqual(Array.from(b.points));
    expect(Array.from(a.counts)).toEqual(Array.from(b.counts));
  });
});
