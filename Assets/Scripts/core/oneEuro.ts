// Synced from libs/eigenfield-core - do not edit directly
// M-03: One-Euro filter (Casiez, Roussel and Vogel, CHI 2012).
//   fc = minCutoff + beta * |dx/dt|,   alpha = 1 / (1 + tau / Te),   tau = 1 / (2 pi fc)
// The derivative uses the previous raw sample, so for a constant speed v the steady lag is exactly v * tau.
// Any low-pass filter adds lag; at 60 cm/s this one lags about 1.59 cm.

import { SCIENCE } from "./constants";

function alpha(teS: number, cutoffHz: number): number {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / teS);
}

export class OneEuroFilter {
  private readonly minCutoffHz: number;
  private readonly beta: number;
  private readonly dCutoffHz: number;
  private hasPrev = false;
  private xPrevRaw = 0;
  private xPrevHat = 0;
  private dxPrevHat = 0;
  private tPrev = 0;

  constructor(
    minCutoffHz: number = SCIENCE.ONE_EURO.minCutoffHz,
    beta: number = SCIENCE.ONE_EURO.betaPerCm,
    dCutoffHz: number = SCIENCE.ONE_EURO.dCutoffHz,
  ) {
    this.minCutoffHz = minCutoffHz;
    this.beta = beta;
    this.dCutoffHz = dCutoffHz;
  }

  filter(x: number, tS: number): number {
    if (!this.hasPrev) {
      this.hasPrev = true;
      this.xPrevRaw = x;
      this.xPrevHat = x;
      this.dxPrevHat = 0;
      this.tPrev = tS;
      return x;
    }
    const te = tS - this.tPrev;
    if (te <= 0) return this.xPrevHat;
    const dx = (x - this.xPrevRaw) / te;
    const ad = alpha(te, this.dCutoffHz);
    const dxHat = ad * dx + (1 - ad) * this.dxPrevHat;
    const fc = this.minCutoffHz + this.beta * Math.abs(dxHat);
    const a = alpha(te, fc);
    const xHat = a * x + (1 - a) * this.xPrevHat;
    this.xPrevRaw = x;
    this.xPrevHat = xHat;
    this.dxPrevHat = dxHat;
    this.tPrev = tS;
    return xHat;
  }

  reset(): void {
    this.hasPrev = false;
    this.xPrevRaw = 0;
    this.xPrevHat = 0;
    this.dxPrevHat = 0;
    this.tPrev = 0;
  }
}

/** 3D variant: one cutoff for all axes, driven by the speed magnitude |v|, so motion along one axis matches OneEuroFilter. */
export class OneEuroFilterVec3 {
  private readonly minCutoffHz: number;
  private readonly beta: number;
  private readonly dCutoffHz: number;
  private hasPrev = false;
  private readonly raw = new Float64Array(3);
  private readonly hat = new Float64Array(3);
  private readonly dHat = new Float64Array(3);
  private tPrev = 0;

  constructor(
    minCutoffHz: number = SCIENCE.ONE_EURO.minCutoffHz,
    beta: number = SCIENCE.ONE_EURO.betaPerCm,
    dCutoffHz: number = SCIENCE.ONE_EURO.dCutoffHz,
  ) {
    this.minCutoffHz = minCutoffHz;
    this.beta = beta;
    this.dCutoffHz = dCutoffHz;
  }

  /** Writes the filtered position to out[0..2]. */
  filter(x: number, y: number, z: number, tS: number, out: Float32Array): void {
    if (!this.hasPrev) {
      this.hasPrev = true;
      this.raw[0] = this.hat[0] = x;
      this.raw[1] = this.hat[1] = y;
      this.raw[2] = this.hat[2] = z;
      this.dHat[0] = this.dHat[1] = this.dHat[2] = 0;
      this.tPrev = tS;
      out[0] = x;
      out[1] = y;
      out[2] = z;
      return;
    }
    const te = tS - this.tPrev;
    if (te <= 0) {
      out[0] = this.hat[0];
      out[1] = this.hat[1];
      out[2] = this.hat[2];
      return;
    }
    const ad = alpha(te, this.dCutoffHz);
    const dx = ad * ((x - this.raw[0]) / te) + (1 - ad) * this.dHat[0];
    const dy = ad * ((y - this.raw[1]) / te) + (1 - ad) * this.dHat[1];
    const dz = ad * ((z - this.raw[2]) / te) + (1 - ad) * this.dHat[2];
    const speed = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const a = alpha(te, this.minCutoffHz + this.beta * speed);
    this.hat[0] = a * x + (1 - a) * this.hat[0];
    this.hat[1] = a * y + (1 - a) * this.hat[1];
    this.hat[2] = a * z + (1 - a) * this.hat[2];
    this.raw[0] = x;
    this.raw[1] = y;
    this.raw[2] = z;
    this.dHat[0] = dx;
    this.dHat[1] = dy;
    this.dHat[2] = dz;
    this.tPrev = tS;
    out[0] = this.hat[0];
    out[1] = this.hat[1];
    out[2] = this.hat[2];
  }

  reset(): void {
    this.hasPrev = false;
    this.tPrev = 0;
    for (let i = 0; i < 3; i++) {
      this.raw[i] = 0;
      this.hat[i] = 0;
      this.dHat[i] = 0;
    }
  }
}
