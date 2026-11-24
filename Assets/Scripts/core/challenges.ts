// Synced from libs/eigenfield-core - do not edit directly
// F-05.1: 3-star challenge engine. Thresholds come from .planning/SCIENCE_CONSTANTS.json:
//   1 Levitation (metric R, lower is better):  R <= 0.50 / 0.25 / 0.10 (3 stars only when held 1.0 s)
//   2 Double slit (metric S, higher is better): S >= 0.60 / 0.80 / 0.95
//   3 Chladni lock (metric lock fraction):      lock >= 0.70 / 0.85 / 0.92
// Each run lasts 30 s; stars never decrease within a run; a run ends at 3 stars or when time runs out.

export type ChallengeId = 1 | 2 | 3;
type Stars = 0 | 1 | 2 | 3;

export const CHALLENGE_DURATION_S = 30;
export const LEVITATION_HOLD_S = 1.0;

const LEVITATION_MAX_R: readonly [number, number, number] = [0.5, 0.25, 0.1];
const DOUBLE_SLIT_MIN_S: readonly [number, number, number] = [0.6, 0.8, 0.95];
const CHLADNI_MIN_LOCK: readonly [number, number, number] = [0.7, 0.85, 0.92];
const HOLD_EPS_S = 1e-6;

export function starsFor(id: ChallengeId, metric: number): 0 | 1 | 2 | 3 {
  if (!(metric === metric)) return 0; // NaN
  if (id === 1) {
    if (metric <= LEVITATION_MAX_R[2]) return 3;
    if (metric <= LEVITATION_MAX_R[1]) return 2;
    if (metric <= LEVITATION_MAX_R[0]) return 1;
    return 0;
  }
  const t = id === 2 ? DOUBLE_SLIT_MIN_S : CHLADNI_MIN_LOCK;
  if (metric >= t[2]) return 3;
  if (metric >= t[1]) return 2;
  if (metric >= t[0]) return 1;
  return 0;
}

export class ChallengeEngine {
  private id: ChallengeId | 0 = 0;
  private startS = 0;
  private best: Stars = 0;
  private finished = false;
  private holdStartS = -1;
  private timeLeft = 0;
  private readonly result: { id: ChallengeId | 0; stars: 0 | 1 | 2 | 3; done: boolean; timeLeftS: number } = {
    id: 0,
    stars: 0,
    done: false,
    timeLeftS: 0,
  };

  start(id: ChallengeId, tS: number): void {
    this.id = id;
    this.startS = tS;
    this.best = 0;
    this.finished = false;
    this.holdStartS = -1;
    this.timeLeft = CHALLENGE_DURATION_S;
  }

  stop(): void {
    this.id = 0;
    this.best = 0;
    this.finished = false;
    this.holdStartS = -1;
    this.timeLeft = 0;
  }

  /** Feed the live metric once per simulation step. Returns a shared object that the next call overwrites. */
  update(metric: number, tS: number): { id: ChallengeId | 0; stars: 0 | 1 | 2 | 3; done: boolean; timeLeftS: number } {
    const r = this.result;
    if (this.id === 0) {
      r.id = 0;
      r.stars = 0;
      r.done = false;
      r.timeLeftS = 0;
      return r;
    }
    if (!this.finished) {
      this.timeLeft = Math.max(0, CHALLENGE_DURATION_S - (tS - this.startS));
      let s = starsFor(this.id, metric);
      if (this.id === 1) {
        if (s === 3) {
          if (this.holdStartS < 0) this.holdStartS = tS;
          if (tS - this.holdStartS < LEVITATION_HOLD_S - HOLD_EPS_S) s = 2;
        } else {
          this.holdStartS = -1;
        }
      }
      if (s > this.best) this.best = s;
      if (this.best === 3 || this.timeLeft <= 0) this.finished = true;
    }
    r.id = this.id;
    r.stars = this.best;
    r.done = this.finished;
    r.timeLeftS = this.timeLeft;
    return r;
  }
}
