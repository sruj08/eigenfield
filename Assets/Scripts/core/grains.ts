// Synced from libs/eigenfield-core - do not edit directly
// F-04.1: Langevin nodal clustering of heavy grains on the plate.
//   x <- x - eta * grad(U) * dt + sigma * sqrt(dt) * xi,   U = sum_i a_i^2 W_i^2,   xi ~ N(0, I)
//   reflecting walls: p = |p|, then p = 1 - |1 - p|   (same order as scripts/verify_science.py)
// cos(k pi u) and sin(k pi u) for k = 0..6 come from the angle-addition recurrence, so each grain costs
// four trig calls per step regardless of how many modes are active. step() allocates nothing.

import { SCIENCE } from "./constants";
import { PLATE_MODES, chladniW } from "./plate";
import { gaussian, mulberry32 } from "./rng";

const MAX_K = 6;
const MIN_ACTIVE_GAIN2 = 1e-6;

export class GrainField {
  readonly count: number;
  readonly uv: Float32Array;
  private readonly seed: number;
  private rng: () => number;
  private readonly activeIdx: Int32Array;
  private readonly activeA2: Float64Array;
  private readonly cu = new Float64Array(MAX_K + 1);
  private readonly su = new Float64Array(MAX_K + 1);
  private readonly cv = new Float64Array(MAX_K + 1);
  private readonly sv = new Float64Array(MAX_K + 1);

  constructor(count: number = SCIENCE.LANGEVIN.particles, seed: number = SCIENCE.SEED) {
    this.count = count;
    this.seed = seed;
    this.uv = new Float32Array(count * 2);
    this.activeIdx = new Int32Array(PLATE_MODES.length);
    this.activeA2 = new Float64Array(PLATE_MODES.length);
    this.rng = mulberry32(seed);
    this.reset();
  }

  /** Re-seeds the generator and scatters the grains uniformly over the plate. */
  reset(): void {
    this.rng = mulberry32(this.seed);
    for (let i = 0; i < this.uv.length; i++) this.uv[i] = this.rng();
  }

  step(amps: Float32Array, dtS: number = 1 / SCIENCE.SIM_HZ): void {
    let nActive = 0;
    for (let i = 0; i < PLATE_MODES.length; i++) {
      const a2 = amps[i] * amps[i];
      if (a2 >= MIN_ACTIVE_GAIN2) {
        this.activeIdx[nActive] = i;
        this.activeA2[nActive] = a2;
        nActive++;
      }
    }
    const eta = SCIENCE.LANGEVIN.eta;
    const noise = SCIENCE.LANGEVIN.sigma * Math.sqrt(dtS);
    const uv = this.uv;
    const cu = this.cu;
    const su = this.su;
    const cv = this.cv;
    const sv = this.sv;
    const rng = this.rng;
    for (let p = 0; p < this.count; p++) {
      const u = uv[2 * p];
      const v = uv[2 * p + 1];
      let gu = 0;
      let gv = 0;
      if (nActive > 0) {
        const c1u = Math.cos(Math.PI * u);
        const s1u = Math.sin(Math.PI * u);
        const c1v = Math.cos(Math.PI * v);
        const s1v = Math.sin(Math.PI * v);
        cu[0] = 1;
        su[0] = 0;
        cv[0] = 1;
        sv[0] = 0;
        for (let k = 1; k <= MAX_K; k++) {
          cu[k] = cu[k - 1] * c1u - su[k - 1] * s1u;
          su[k] = su[k - 1] * c1u + cu[k - 1] * s1u;
          cv[k] = cv[k - 1] * c1v - sv[k - 1] * s1v;
          sv[k] = sv[k - 1] * c1v + cv[k - 1] * s1v;
        }
        for (let j = 0; j < nActive; j++) {
          const md = PLATE_MODES[this.activeIdx[j]];
          const n = md.n;
          const m = md.m;
          const w = cu[n] * cv[m] - cu[m] * cv[n];
          const dwu = Math.PI * (-n * su[n] * cv[m] + m * su[m] * cv[n]);
          const dwv = Math.PI * (-m * cu[n] * sv[m] + n * cu[m] * sv[n]);
          const k2 = 2 * this.activeA2[j] * w;
          gu += k2 * dwu;
          gv += k2 * dwv;
        }
      }
      let nu = u - eta * gu * dtS + noise * gaussian(rng);
      let nv = v - eta * gv * dtS + noise * gaussian(rng);
      nu = Math.abs(nu);
      nu = 1 - Math.abs(1 - nu);
      nv = Math.abs(nv);
      nv = 1 - Math.abs(1 - nv);
      uv[2 * p] = nu;
      uv[2 * p + 1] = nv;
    }
  }

  /** Share of grains with |W_mode(u, v)| < delta (0.10). */
  lockFraction(modeIndex: number): number {
    const md = PLATE_MODES[modeIndex];
    const delta = SCIENCE.LANGEVIN.delta;
    let locked = 0;
    for (let p = 0; p < this.count; p++) {
      if (Math.abs(chladniW(md.n, md.m, this.uv[2 * p], this.uv[2 * p + 1])) < delta) locked++;
    }
    return locked / this.count;
  }
}
