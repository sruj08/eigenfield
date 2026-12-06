import { describe, expect, it } from "vitest";
import { SCIENCE, plateModeFrequencyHz } from "@eigenfield/core";
import { PALETTE } from "./palette";
import { Twin } from "./twin";

describe("Twin", () => {
  it("snaps 487 Hz to the hero mode on the plate", () => {
    const twin = new Twin();
    twin.calibrate();
    twin.setInstrument("CHLADNI_PLATE");
    twin.setFrequency(487, true);
    expect(twin.frequencyHz).toBeCloseTo(plateModeFrequencyHz(2, 3), 9);
    expect(twin.frequencyHz).toBeCloseTo(SCIENCE.CHALLENGES.heroHz, 1);
    expect(twin.snapped).toBe(true);
    expect(twin.view().modeLabel).toBe("(2,3)");
  });

  it("moves token A when the pointer drags it", () => {
    const twin = new Twin();
    twin.calibrate();
    const start = twin.tokens.A.x;
    twin.pointerDown(twin.tokens.A.x, twin.tokens.A.z);
    twin.pointerMove(start + 6, 0);
    for (let i = 0; i < 90; i++) twin.step();
    twin.pointerUp();
    expect(twin.tokens.A.x).toBeGreaterThan(start + 1);
  });

  it("reaches three stars on challenge 3 at the hero frequency", () => {
    const twin = new Twin();
    twin.selectedChallenge = 3;
    twin.startChallenge(3);
    expect(twin.frequencyHz).toBeCloseTo(plateModeFrequencyHz(2, 3), 9);
    expect(twin.frequencyHz).toBeCloseTo(SCIENCE.CHALLENGES.heroHz, 1);
    const steps = Math.round(6 * SCIENCE.SIM_HZ);
    for (let i = 0; i < steps; i++) twin.step();
    const view = twin.view();
    expect(view.stars).toBe(3);
    expect(view.explainer).toContain("★★★");
  });

  it("opens the baffle only for challenge 2 and clears it on reset", () => {
    const twin = new Twin();
    twin.startChallenge(2);
    expect(twin.baffle).toBe(true);
    expect(twin.tokens.B.muted).toBe(true);
    expect(twin.tokens.A.z).toBeGreaterThanOrEqual(2.5);
    twin.resetField();
    expect(twin.baffle).toBe(false);
    expect(twin.view().instrument).toBe("FIELD_LINES");
  });

  it("enforces hard-sphere separation, Coral Fault flash cooldown, and curl E = 0", () => {
    const twin = new Twin();
    twin.calibrate();
    expect(Math.abs(twin.view().curl)).toBeLessThan(1e-6);
    twin.setTokenPosition("B", -10, 0);
    const sep = Math.hypot(twin.tokens.B.x - twin.tokens.A.x, twin.tokens.B.z - twin.tokens.A.z);
    expect(sep).toBeGreaterThanOrEqual(SCIENCE.HARD_SPHERE_CM - 1e-6);
    expect(twin.view().fault).toBe(true);
    expect(twin.view().faultColor).toBe(PALETTE.fault);
    for (let i = 0; i < 20; i++) twin.step();
    expect(twin.view().fault).toBe(false);
    // Within 1 s cooldown, another contact does not re-flash
    twin.setTokenPosition("A", 25, 0);
    expect(twin.tokens.A.x).toBe(20);
    expect(twin.view().fault).toBe(false);
  });

  it("applies D5 asymmetric Challenge 1 setup and Flip Polarity phase/sign rules", () => {
    const twin = new Twin();
    twin.startChallenge(1);
    expect(twin.instrument).toBe("WAVE_TANK");
    expect(twin.tokens.A.x).toBe(-12);
    expect(twin.tokens.B.x).toBe(7);
    expect(twin.tokens.B.z).toBe(5);
    expect(twin.tokens.B.phaseRad).toBe(0);
    twin.flipPolarity();
    expect(twin.tokens.B.phaseRad).toBeCloseTo(Math.PI, 6);
    twin.resetField();
    expect(twin.tokens.B.strength).toBe(-1);
    twin.flipPolarity();
    expect(twin.tokens.B.strength).toBe(1);
  });

  it("preserves grab offset, rubber-bands past boundaries, and emits frame-synced audio ticks", () => {
    const twin = new Twin();
    twin.calibrate();
    // Grab off-center (+1.2 cm from puck A center) and confirm puck does not snap on grab.
    const startX = twin.tokens.A.x;
    twin.pointerDown(startX + 1.2, 0);
    twin.step();
    expect(Math.abs(twin.tokens.A.x - startX)).toBeLessThan(0.05);

    // Drag past x = -20 cm edge: physics stays clamped at -20 while visualOffset rubber-bands smoothly.
    twin.pointerMove(-28, 0);
    for (let i = 0; i < 45; i++) twin.step();
    expect(twin.tokens.A.x).toBe(-20);
    expect(twin.visualOffset.A.x).toBeLessThan(0);
    expect(twin.visualOffset.A.x).toBeGreaterThan(-1.0);
    twin.pointerUp();

    // Detent snap emits frame-synced 'detent' tick.
    twin.setInstrument("CHLADNI_PLATE");
    twin.setFrequency(487, true);
    expect(twin.consumeTick()).toBe("detent");
  });
});
