// Synced from libs/eigenfield-core - do not edit directly
// F-03.2 / F-03.3 / F-05.1: acoustic wave tank in air at true scale (c = 343 m/s), Helmholtz superposition.
//   psi(r) = sum_k A_k exp(i (k |r - r_k| + phi_k)) / sqrt(|r - r_k|^2 + eps^2),   k = 2 pi f / c
// With a baffle, points on the far side receive only the slit secondary sources (Huygens-Fresnel);
// reflections from the wall are ignored (documented simplification). Display uses a strobe phase
// omega_s = 2 pi * 0.75 Hz, because audio-rate motion sampled at 45 FPS would alias.

import { SCIENCE } from "./constants";
import type { Baffle, Source } from "./types";

const EPS2 = SCIENCE.EPS_CM * SCIENCE.EPS_CM;
const C_AIR_CM_S = SCIENCE.C_AIR_M_S * 100;
const LEVITATION_TARGET_HEIGHT_CM = 3.0;
const COLLECTOR_RADIUS_CM = 12.0;
const COLLECTOR_ANGLE_RAD = (20 * Math.PI) / 180;
const ARC_HALF_RANGE_DEG = 60;
const ARC_SAMPLES = 241;

export const DOUBLE_SLIT: Baffle = { zCm: 0, slitsXCm: [-6, 6], slitWidthCm: 3 };

/** Collector ring centre for Challenge 2, bench-local cm: (12 sin 20 deg, -12 cos 20 deg) = (4.10, -11.28). */
export const COLLECTOR_LOCAL_CM: readonly [number, number] = [
  COLLECTOR_RADIUS_CM * Math.sin(COLLECTOR_ANGLE_RAD),
  -COLLECTOR_RADIUS_CM * Math.cos(COLLECTOR_ANGLE_RAD),
];

export function waveNumberPerCm(fHz: number): number {
  return (2 * Math.PI * fHz) / C_AIR_CM_S;
}

/** Acoustic wavelength lambda = c / f in centimetres (c = 34,300 cm/s). */
export function wavelengthCm(fHz: number): number {
  return C_AIR_CM_S / fHz;
}

/** Standing-wave pressure envelope |psi(x, z)| (zero along destructive interference nodes). */
export function tankEnvelope(
  x: number,
  z: number,
  sources: readonly Source[],
  fHz: number,
  baffle: Baffle | null,
): number {
  tankComplexAt(x, z, sources, fHz, baffle, tankScratch);
  return Math.sqrt(tankScratch[0] * tankScratch[0] + tankScratch[1] * tankScratch[1]);
}

/** out[0] = Re psi, out[1] = Im psi at bench point (x, z). */
export function tankComplexAt(
  x: number,
  z: number,
  sources: readonly Source[],
  fHz: number,
  baffle: Baffle | null,
  out: Float32Array,
): void {
  const k = waveNumberPerCm(fHz);
  let re = 0;
  let im = 0;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    if (s.strength === 0) continue;
    if (baffle === null || (s.z - baffle.zCm) * (z - baffle.zCm) >= 0) {
      const dx = x - s.x;
      const dz = z - s.z;
      const r = Math.sqrt(dx * dx + dz * dz);
      const a = s.strength / Math.sqrt(r * r + EPS2);
      const ph = k * r + s.phaseRad;
      re += a * Math.cos(ph);
      im += a * Math.sin(ph);
    } else {
      const zb = baffle.zCm;
      for (let j = 0; j < baffle.slitsXCm.length; j++) {
        const sx = baffle.slitsXCm[j];
        const ix = sx - s.x;
        const iz = zb - s.z;
        const rin = Math.sqrt(ix * ix + iz * iz);
        const ain = s.strength / Math.sqrt(rin * rin + EPS2);
        const dx = x - sx;
        const dz = z - zb;
        const r = Math.sqrt(dx * dx + dz * dz);
        const a = ain / Math.sqrt(r * r + EPS2);
        const ph = k * (rin + r) + s.phaseRad;
        re += a * Math.cos(ph);
        im += a * Math.sin(ph);
      }
    }
  }
  out[0] = re;
  out[1] = im;
}

const tankScratch = new Float32Array(2);

/** Strobe-view surface height Re(psi exp(-i omega_s t)), omega_s = 2 pi * 0.75 rad/s (display units). */
export function tankHeight(
  x: number,
  z: number,
  sources: readonly Source[],
  fHz: number,
  tSimS: number,
  baffle: Baffle | null,
): number {
  tankComplexAt(x, z, sources, fHz, baffle, tankScratch);
  const w = 2 * Math.PI * SCIENCE.STROBE_HZ * tSimS;
  return tankScratch[0] * Math.cos(w) + tankScratch[1] * Math.sin(w);
}

/**
 * Challenge 1 metric R = |p_total(target)| / mean(|p_a|, |p_b|) at the target 3 cm above the bench centre.
 * R = 0 is a perfect pressure node. Returns 1 when both sources are silent.
 */
export function levitationRatio(a: Source, b: Source, fHz: number = SCIENCE.CHALLENGES.levitationHz): number {
  const k = waveNumberPerCm(fHz);
  const h2 = LEVITATION_TARGET_HEIGHT_CM * LEVITATION_TARGET_HEIGHT_CM;
  const r1 = Math.sqrt(a.x * a.x + a.z * a.z + h2);
  const r2 = Math.sqrt(b.x * b.x + b.z * b.z + h2);
  const amp1 = a.strength / Math.sqrt(r1 * r1 + EPS2);
  const amp2 = b.strength / Math.sqrt(r2 * r2 + EPS2);
  const ph1 = k * r1 + a.phaseRad;
  const ph2 = k * r2 + b.phaseRad;
  const re = amp1 * Math.cos(ph1) + amp2 * Math.cos(ph2);
  const im = amp1 * Math.sin(ph1) + amp2 * Math.sin(ph2);
  const mean = 0.5 * (Math.abs(amp1) + Math.abs(amp2));
  if (mean === 0) return 1;
  return Math.sqrt(re * re + im * im) / mean;
}

function slitIntensity(sx0: number, sz0: number, strength: number, k: number, px: number, pz: number): number {
  const slits = DOUBLE_SLIT.slitsXCm;
  const zb = DOUBLE_SLIT.zCm;
  let re = 0;
  let im = 0;
  for (let j = 0; j < slits.length; j++) {
    const ix = slits[j] - sx0;
    const iz = zb - sz0;
    const rin = Math.sqrt(ix * ix + iz * iz);
    const ain = strength / Math.sqrt(rin * rin + EPS2);
    const dx = px - slits[j];
    const dz = pz - zb;
    const r = Math.sqrt(dx * dx + dz * dz);
    const a = ain / Math.sqrt(r * r + EPS2);
    const ph = k * (rin + r);
    re += a * Math.cos(ph);
    im += a * Math.sin(ph);
  }
  return re * re + im * im;
}

/**
 * Challenge 2 metric S = I(collector) / max I on the R = 12 cm arc, theta in [-60, 60] deg (241 samples).
 * Always uses the slit path; the session keeps sources on the near side of the baffle.
 */
export function doubleSlitScore(source: Source, fHz: number = SCIENCE.CHALLENGES.doubleSlitHz): number {
  if (source.strength === 0) return 0;
  const k = waveNumberPerCm(fHz);
  const iColl = slitIntensity(source.x, source.z, source.strength, k, COLLECTOR_LOCAL_CM[0], COLLECTOR_LOCAL_CM[1]);
  let iMax = 0;
  for (let i = 0; i < ARC_SAMPLES; i++) {
    const deg = -ARC_HALF_RANGE_DEG + (2 * ARC_HALF_RANGE_DEG * i) / (ARC_SAMPLES - 1);
    const t = (deg * Math.PI) / 180;
    const ii = slitIntensity(source.x, source.z, source.strength, k, COLLECTOR_RADIUS_CM * Math.sin(t), -COLLECTOR_RADIUS_CM * Math.cos(t));
    if (ii > iMax) iMax = ii;
  }
  return iMax > 0 ? iColl / iMax : 0;
}
