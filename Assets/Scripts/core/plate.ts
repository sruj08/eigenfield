// Synced from libs/eigenfield-core - do not edit directly
// M-02 (plate): free-edge cosine-basis Chladni modes of the 240 mm x 1 mm aluminium plate (Tuan et al. 2015).
//   f(n, m) = C pi^2 (n^2 + m^2) / a^2,  C = 0.222 m^2/s,  a = 0.24 m
//   W(n, m; u, v) = cos(n pi u) cos(m pi v) - cos(m pi u) cos(n pi v),  u, v in [0, 1],  n != m
//   L(f; f0, Q) = 1 / (Q sqrt((1 - r^2)^2 + (r / Q)^2)),  r = f / f0  (1 at resonance)
// The basis is truncated at n, m <= 6 exactly as in scripts/verify_science.py (14 modes in 100-2000 Hz).

import { SCIENCE } from "./constants";

export interface PlateMode {
  n: number;
  m: number;
  fHz: number;
}

const PLATE_A_M = SCIENCE.PLATE_SIDE_CM / 100;
const MAX_INDEX = 6;

export function plateModeFrequencyHz(n: number, m: number): number {
  return (SCIENCE.PLATE_C_M2_S * Math.PI * Math.PI * (n * n + m * m)) / (PLATE_A_M * PLATE_A_M);
}

function buildModes(): PlateMode[] {
  const modes: PlateMode[] = [];
  for (let n = 1; n <= MAX_INDEX; n++) {
    for (let m = n + 1; m <= MAX_INDEX; m++) {
      const fHz = plateModeFrequencyHz(n, m);
      if (fHz >= SCIENCE.PLATE_HZ[0] && fHz <= SCIENCE.PLATE_HZ[1]) modes.push({ n, m, fHz });
    }
  }
  modes.sort((a, b) => a.fHz - b.fHz);
  return modes;
}

/** The 14 in-range modes, ascending frequency. Index into this array is the "mode index" used everywhere. */
export const PLATE_MODES: readonly PlateMode[] = buildModes();

export function chladniW(n: number, m: number, u: number, v: number): number {
  const pu = Math.PI * u;
  const pv = Math.PI * v;
  return Math.cos(n * pu) * Math.cos(m * pv) - Math.cos(m * pu) * Math.cos(n * pv);
}

/** out[0] = dW/du, out[1] = dW/dv. */
export function chladniGradW(n: number, m: number, u: number, v: number, out: Float32Array): void {
  const pu = Math.PI * u;
  const pv = Math.PI * v;
  const cnu = Math.cos(n * pu);
  const snu = Math.sin(n * pu);
  const cmu = Math.cos(m * pu);
  const smu = Math.sin(m * pu);
  const cnv = Math.cos(n * pv);
  const snv = Math.sin(n * pv);
  const cmv = Math.cos(m * pv);
  const smv = Math.sin(m * pv);
  out[0] = Math.PI * (-n * snu * cmv + m * smu * cnv);
  out[1] = Math.PI * (-m * cnu * smv + n * cmu * snv);
}

export function lorentzGain(fHz: number, f0Hz: number, q: number = SCIENCE.Q): number {
  const r = fHz / f0Hz;
  const a = 1 - r * r;
  const b = r / q;
  return 1 / (q * Math.sqrt(a * a + b * b));
}

/** Fills out[0..13] with the Lorentzian gain of every in-range mode; returns the index of the largest. */
export function modeAmplitudes(fHz: number, out: Float32Array): number {
  let best = 0;
  let bestGain = -1;
  for (let i = 0; i < PLATE_MODES.length; i++) {
    const g = lorentzGain(fHz, PLATE_MODES[i].fHz);
    out[i] = g;
    if (g > bestGain) {
      bestGain = g;
      best = i;
    }
  }
  return best;
}

/** F-04.2: within +/-2% of a mode frequency the drive springs to that mode. modeIndex is -1 when not snapped. */
export function snapToDetent(fHz: number): { fHz: number; snapped: boolean; modeIndex: number } {
  let best = -1;
  let bestRel = Infinity;
  for (let i = 0; i < PLATE_MODES.length; i++) {
    const rel = Math.abs(fHz - PLATE_MODES[i].fHz) / PLATE_MODES[i].fHz;
    if (rel < bestRel) {
      bestRel = rel;
      best = i;
    }
  }
  if (best >= 0 && bestRel <= SCIENCE.DETENT_FRACTION) {
    return { fHz: PLATE_MODES[best].fHz, snapped: true, modeIndex: best };
  }
  return { fHz, snapped: false, modeIndex: -1 };
}

/** Plate displacement (display units) A(f) = sum_i amps[i] W_i(u, v). */
export function plateHeight(u: number, v: number, amps: Float32Array): number {
  let h = 0;
  for (let i = 0; i < PLATE_MODES.length; i++) {
    const a = amps[i];
    if (a === 0) continue;
    const md = PLATE_MODES[i];
    h += a * chladniW(md.n, md.m, u, v);
  }
  return h;
}

/** Chladni's Law topological index n^2 + m^2 (f_{n,m} is strictly proportional to n^2 + m^2). */
export function chladniLawNumber(n: number, m: number): number {
  return n * n + m * m;
}

/** Full-width half-maximum resonance bandwidth delta_f = f0 / Q (Hz). */
export function resonanceBandwidthHz(f0Hz: number, q: number = SCIENCE.Q): number {
  return f0Hz / q;
}
