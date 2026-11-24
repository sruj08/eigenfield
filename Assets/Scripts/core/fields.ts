// Synced from libs/eigenfield-core - do not edit directly
// M-01: Plummer-softened point charges (E) and line currents (B) on the bench plane, plus RK4 field lines.
//   E(r) = sum q_k (r - r_k) / (|r - r_k|^2 + eps^2)^(3/2)
//   B(r) = sum I_k z_hat x (r - r_k) / (|r - r_k|^2 + eps^2), written in bench (x, z) as I (-dz, dx) / (r^2 + eps^2)
// Hot functions (fieldAt, traceStreamlines, integrateStep) allocate nothing.

import { SCIENCE } from "./constants";
import type { FieldMode, Source } from "./types";

const EPS2 = SCIENCE.EPS_CM * SCIENCE.EPS_CM;
const HALF_W = SCIENCE.FIELD_REGION_CM[0] / 2;
const HALF_D = SCIENCE.FIELD_REGION_CM[1] / 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const B_RING_SPACING_CM = 1.5;
const MIN_FIELD = 1e-12;

export interface StreamlineBuffers {
  points: Float32Array; // [x, z] pairs, line i occupies points[i * steps * 2 .. (i + 1) * steps * 2)
  counts: Int32Array; // points written per line (0..steps)
  maxLines: number;
  steps: number;
}

export function createStreamlineBuffers(
  maxLines: number = SCIENCE.STREAMLINES.maxLines,
  steps: number = SCIENCE.STREAMLINES.steps,
): StreamlineBuffers {
  return { points: new Float32Array(maxLines * steps * 2), counts: new Int32Array(maxLines), maxLines, steps };
}

/** out[0] = Fx, out[1] = Fz at bench point (x, z). */
export function fieldAt(mode: FieldMode, x: number, z: number, sources: readonly Source[], out: Float32Array): void {
  let fx = 0;
  let fz = 0;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    if (s.strength === 0) continue;
    const dx = x - s.x;
    const dz = z - s.z;
    const s2 = dx * dx + dz * dz + EPS2;
    if (mode === "E") {
      const inv = s.strength / (s2 * Math.sqrt(s2));
      fx += dx * inv;
      fz += dz * inv;
    } else {
      const inv = s.strength / s2;
      fx -= dz * inv;
      fz += dx * inv;
    }
  }
  out[0] = fx;
  out[1] = fz;
}

const probe = { curl: 0, div: 0 };

/**
 * Analytic probe. `curl` is the scalar dFz/dx - dFx/dz in the bench plane. `div` is the full 3D divergence
 * (E is a 3D Coulomb field, so dEy/dy = q / s^(3/2) on the plane; B has no y component).
 * E: curl = 0, div = sum 3 q eps^2 / s^(5/2).  B: curl = sum 2 I eps^2 / s^2, div = 0.  s = r^2 + eps^2.
 * Returns a shared object that the next call overwrites.
 */
export function probeCurlDiv(mode: FieldMode, x: number, z: number, sources: readonly Source[]): { curl: number; div: number } {
  let curl = 0;
  let div = 0;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    if (s.strength === 0) continue;
    const q = s.strength;
    const dx = x - s.x;
    const dz = z - s.z;
    const s2 = dx * dx + dz * dz + EPS2;
    if (mode === "E") {
      const p3 = 1 / (s2 * Math.sqrt(s2));
      const p5 = p3 / s2;
      const dExdx = q * (p3 - 3 * dx * dx * p5);
      const dEzdz = q * (p3 - 3 * dz * dz * p5);
      const dEydy = q * p3;
      const dExdz = -3 * q * dx * dz * p5;
      const dEzdx = -3 * q * dx * dz * p5;
      curl += dEzdx - dExdz;
      div += dExdx + dEydy + dEzdz;
    } else {
      const inv2 = 1 / (s2 * s2);
      const dBxdx = 2 * q * dx * dz * inv2;
      const dBzdz = -2 * q * dx * dz * inv2;
      const dBzdx = q * (1 / s2 - 2 * dx * dx * inv2);
      const dBxdz = -q * (1 / s2 - 2 * dz * dz * inv2);
      curl += dBzdx - dBxdz;
      div += dBxdx + dBzdz;
    }
  }
  probe.curl = curl;
  probe.div = div;
  return probe;
}

const fScratch = new Float32Array(2);
let dirX = 0;
let dirZ = 0;
let stepX = 0;
let stepZ = 0;

function direction(mode: FieldMode, x: number, z: number, sources: readonly Source[], sign: number): boolean {
  fieldAt(mode, x, z, sources, fScratch);
  const fx = fScratch[0];
  const fz = fScratch[1];
  const mag = Math.sqrt(fx * fx + fz * fz);
  if (mag < MIN_FIELD) return false;
  dirX = (sign * fx) / mag;
  dirZ = (sign * fz) / mag;
  return true;
}

function rk4(mode: FieldMode, sources: readonly Source[], x: number, z: number, h: number, sign: number): boolean {
  if (!direction(mode, x, z, sources, sign)) return false;
  const k1x = dirX;
  const k1z = dirZ;
  if (!direction(mode, x + 0.5 * h * k1x, z + 0.5 * h * k1z, sources, sign)) return false;
  const k2x = dirX;
  const k2z = dirZ;
  if (!direction(mode, x + 0.5 * h * k2x, z + 0.5 * h * k2z, sources, sign)) return false;
  const k3x = dirX;
  const k3z = dirZ;
  if (!direction(mode, x + h * k3x, z + h * k3z, sources, sign)) return false;
  stepX = x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + dirX);
  stepZ = z + (h / 6) * (k1z + 2 * k2z + 2 * k3z + dirZ);
  return true;
}

/**
 * One arc-length step along dr/ds = sign * F/|F|. Writes out[0] = x, out[1] = z. Returns false where |F| = 0.
 * Exposed for the RK4-versus-Euler golden test; traceStreamlines uses the same RK4 path.
 */
export function integrateStep(
  mode: FieldMode,
  sources: readonly Source[],
  x: number,
  z: number,
  h: number,
  method: "RK4" | "EULER",
  out: Float32Array | Float64Array,
  sign: number = 1,
): boolean {
  if (method === "RK4") {
    if (!rk4(mode, sources, x, z, h, sign)) return false;
    out[0] = stepX;
    out[1] = stepZ;
    return true;
  }
  if (!direction(mode, x, z, sources, sign)) return false;
  out[0] = x + h * dirX;
  out[1] = z + h * dirZ;
  return true;
}

function nearSink(x: number, z: number, sources: readonly Source[], sign: number, radius: number): boolean {
  const r2 = radius * radius;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    if (s.strength * sign >= 0) continue;
    const dx = x - s.x;
    const dz = z - s.z;
    if (dx * dx + dz * dz <= r2) return true;
  }
  return false;
}

function traceOne(
  mode: FieldMode,
  sources: readonly Source[],
  x0: number,
  z0: number,
  sign: number,
  buf: StreamlineBuffers,
  line: number,
): number {
  const h = SCIENCE.STREAMLINES.stepCm;
  const sinkR = SCIENCE.STREAMLINES.sinkRadiusCm;
  const pts = buf.points;
  const base = line * buf.steps * 2;
  let x = x0;
  let z = z0;
  let n = 0;
  if (Math.abs(x0) > HALF_W || Math.abs(z0) > HALF_D) return 0;
  for (let k = 0; k < buf.steps; k++) {
    if (!rk4(mode, sources, x, z, h, sign)) break;
    x = stepX;
    z = stepZ;
    if (Math.abs(x) > HALF_W || Math.abs(z) > HALF_D) break;
    pts[base + 2 * n] = x;
    pts[base + 2 * n + 1] = z;
    n++;
    if (mode === "E") {
      if (nearSink(x, z, sources, sign, sinkR)) break;
    } else if (n >= 6) {
      const cx = x - x0;
      const cz = z - z0;
      if (cx * cx + cz * cz < 0.25 * h * h) break; // loop closed
    }
  }
  return n;
}

/** Scalar electric potential V (E = -grad V) or magnetic vector potential Ay (B = curl (Ay y_hat)) at bench (x, z). */
export function potentialAt(mode: FieldMode, x: number, z: number, sources: readonly Source[]): number {
  let acc = 0;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    if (s.strength === 0) continue;
    const dx = x - s.x;
    const dz = z - s.z;
    const s2 = dx * dx + dz * dz + EPS2;
    if (mode === "E") {
      acc += s.strength / Math.sqrt(s2);
    } else {
      acc += 0.5 * s.strength * Math.log(s2);
    }
  }
  return acc;
}

/** Euclidean field magnitude |F(x, z)| in bench units. */
export function fieldMagnitude(mode: FieldMode, x: number, z: number, sources: readonly Source[]): number {
  fieldAt(mode, x, z, sources, fScratch);
  return Math.sqrt(fScratch[0] * fScratch[0] + fScratch[1] * fScratch[1]);
}

/**
 * Seeds and integrates field lines into `buf` (24 RK4 steps of 1 cm; point k is the position after k + 1 steps).
 * E: seeds on a 3 cm circle around every positive charge (negative charges traced backwards if no positive one);
 *    a line stops inside 1.5 cm of an opposite charge or at the 40 x 30 cm field-region edge.
 * B: per wire, rings at radius 3 + 1.5 j cm with starting angle j * golden angle; a line stops when it closes.
 * Returns the number of lines seeded (each may hold 0..steps points, see buf.counts).
 */
export function traceStreamlines(mode: FieldMode, sources: readonly Source[], buf: StreamlineBuffers): number {
  const counts = buf.counts;
  const maxLines = buf.maxLines;
  const seedR = SCIENCE.STREAMLINES.seedRadiusCm;
  for (let i = 0; i < maxLines; i++) counts[i] = 0;

  let nPos = 0;
  let nNeg = 0;
  for (let i = 0; i < sources.length; i++) {
    if (sources[i].strength > 0) nPos++;
    else if (sources[i].strength < 0) nNeg++;
  }
  const sign = mode === "E" && nPos === 0 ? -1 : 1;
  const nSeed = mode === "E" ? (nPos > 0 ? nPos : nNeg) : nPos + nNeg;
  if (nSeed === 0) return 0;

  const perSource = Math.floor(maxLines / nSeed);
  const extra = maxLines - perSource * nSeed;
  let seedIdx = 0;
  let lines = 0;
  for (let i = 0; i < sources.length && lines < maxLines; i++) {
    const s = sources[i];
    if (s.strength === 0) continue;
    if (mode === "E" && s.strength * sign < 0) continue;
    const nLines = perSource + (seedIdx < extra ? 1 : 0);
    seedIdx++;
    for (let j = 0; j < nLines && lines < maxLines; j++) {
      let sx: number;
      let sz: number;
      if (mode === "E") {
        const ang = (2 * Math.PI * (j + 0.5)) / nLines;
        sx = s.x + seedR * Math.cos(ang);
        sz = s.z + seedR * Math.sin(ang);
      } else {
        const r = seedR + B_RING_SPACING_CM * j;
        const ang = GOLDEN_ANGLE * j;
        sx = s.x + r * Math.cos(ang);
        sz = s.z + r * Math.sin(ang);
      }
      counts[lines] = traceOne(mode, sources, sx, sz, sign, buf, lines);
      lines++;
    }
  }
  return lines;
}
