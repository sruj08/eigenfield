import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { CHALLENGE_DURATION_S, ChallengeEngine, starsFor } from "../src/challenges";

const DT = 1 / 60;

function thresholds(stars: Record<string, string>): number[] {
  return ["1", "2", "3"].map((k) => Number(/([0-9]*\.[0-9]+)/.exec(stars[k])![1]));
}

describe("star thresholds come from the ledger", () => {
  it("Challenge 1 (R, lower is better)", () => {
    const [t1, t2, t3] = thresholds(ledger.wave_tank.challenge_1_levitation.stars);
    expect([t1, t2, t3]).toEqual([0.5, 0.25, 0.1]);
    expect(starsFor(1, t1 + 1e-9)).toBe(0);
    expect(starsFor(1, t1)).toBe(1);
    expect(starsFor(1, t2)).toBe(2);
    expect(starsFor(1, t3)).toBe(3);
    expect(starsFor(1, 0)).toBe(3);
  });

  it("Challenge 2 (S, higher is better)", () => {
    const [t1, t2, t3] = thresholds(ledger.wave_tank.challenge_2_double_slit.stars);
    expect([t1, t2, t3]).toEqual([0.6, 0.8, 0.95]);
    expect(starsFor(2, t1 - 1e-9)).toBe(0);
    expect(starsFor(2, t1)).toBe(1);
    expect(starsFor(2, t2)).toBe(2);
    expect(starsFor(2, t3)).toBe(3);
  });

  it("Challenge 3 (lock fraction)", () => {
    const [t1, t2, t3] = thresholds(ledger.challenge_3_chladni_lock.stars);
    expect([t1, t2, t3]).toEqual([0.7, 0.85, 0.92]);
    expect(starsFor(3, 0.69)).toBe(0);
    expect(starsFor(3, t1)).toBe(1);
    expect(starsFor(3, t2)).toBe(2);
    expect(starsFor(3, t3)).toBe(3);
    expect(starsFor(3, Number.NaN)).toBe(0);
  });
});

describe("ChallengeEngine", () => {
  it("is idle until started", () => {
    const e = new ChallengeEngine();
    expect(e.update(0.99, 0)).toEqual({ id: 0, stars: 0, done: false, timeLeftS: 0 });
  });

  it("requires R <= 0.10 to be held for 1.0 s before awarding 3 stars", () => {
    const e = new ChallengeEngine();
    e.start(1, 10);
    let r = e.update(0.05, 10);
    expect(r.stars).toBe(2);
    for (let i = 1; i < 60; i++) r = e.update(0.05, 10 + i * DT);
    expect(r.stars).toBe(2);
    expect(r.done).toBe(false);
    r = e.update(0.05, 10 + 60 * DT);
    expect(r.stars).toBe(3);
    expect(r.done).toBe(true);
  });

  it("resets the hold when R leaves the 3-star band", () => {
    const e = new ChallengeEngine();
    e.start(1, 0);
    for (let i = 0; i < 50; i++) e.update(0.05, i * DT);
    e.update(0.2, 50 * DT);
    let r = e.update(0.05, 51 * DT);
    for (let i = 52; i < 100; i++) r = e.update(0.05, i * DT);
    expect(r.stars).toBe(2);
  });

  it("keeps the best stars, counts down 30 s and finishes on timeout", () => {
    const e = new ChallengeEngine();
    e.start(3, 5);
    expect(e.update(0.86, 5).stars).toBe(2);
    let r = e.update(0.1, 6);
    expect(r.stars).toBe(2);
    expect(r.timeLeftS).toBeCloseTo(CHALLENGE_DURATION_S - 1, 9);
    r = e.update(0.1, 5 + CHALLENGE_DURATION_S);
    expect(r.done).toBe(true);
    expect(r.timeLeftS).toBe(0);
    expect(e.update(0.99, 40).stars).toBe(2); // frozen after done
  });

  it("finishes immediately at 3 stars for challenges 2 and 3, and stop() clears", () => {
    const e = new ChallengeEngine();
    e.start(2, 0);
    expect(e.update(0.96, 0.5)).toMatchObject({ id: 2, stars: 3, done: true });
    e.stop();
    expect(e.update(0.96, 1).id).toBe(0);
  });
});
