import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { SCIENCE } from "../src/constants";

describe("SCIENCE constants mirror the ledger", () => {
  it("has an assertion-clean ledger fixture", () => {
    expect(ledger.schema).toBe("eigenfield.science-constants/v2");
    expect(ledger.assertions_failed).toEqual([]);
  });

  it("timing, seed and softening", () => {
    expect(SCIENCE.DEVICE_FPS).toBe(ledger.frame_budget.device_target_fps);
    expect(SCIENCE.SIM_HZ).toBe(Math.round(1 / ledger.challenge_3_chladni_lock.params.dt_s));
    expect(SCIENCE.SEED).toBe(ledger.challenge_3_chladni_lock.params.seed);
    expect(SCIENCE.EPS_CM).toBe(ledger.fields.softening_eps_cm);
    expect(SCIENCE.STROBE_HZ).toBe(ledger.frame_budget.strobe.display_oscillation_hz);
  });

  it("plate, tank and FOV", () => {
    expect(SCIENCE.PLATE_SIDE_CM).toBe(ledger.chladni.plate.side_cm);
    expect(SCIENCE.PLATE_C_M2_S).toBe(ledger.chladni.dispersion.C_empirical_m2_per_s);
    expect(SCIENCE.Q).toBe(ledger.chladni.Q);
    expect([...SCIENCE.PLATE_HZ]).toEqual(ledger.wave_tank.plate_slider_hz);
    expect([...SCIENCE.TANK_HZ]).toEqual(ledger.wave_tank.tank_slider_hz);
    expect([...SCIENCE.FIELD_REGION_CM]).toEqual(ledger.wave_tank.grid.region_cm);
    expect(SCIENCE.FOV_DEG.h).toBe(ledger.fov.design_envelope.horizontal_deg);
    expect(SCIENCE.FOV_DEG.v).toBe(ledger.fov.design_envelope.vertical_deg);
    expect(SCIENCE.C_AIR_M_S).toBe(343);
  });

  it("streamlines, Langevin, One-Euro and challenges", () => {
    const sl = ledger.fields.streamlines;
    expect(SCIENCE.STREAMLINES.maxLines).toBe(sl.max_lines);
    expect(SCIENCE.STREAMLINES.steps).toBe(sl.rk4_steps);
    expect(SCIENCE.STREAMLINES.stepCm).toBe(sl.step_cm);
    expect(SCIENCE.STREAMLINES.maxLines * SCIENCE.STREAMLINES.steps * 2).toBe(sl.ribbon_vertices);
    const lp = ledger.challenge_3_chladni_lock.params;
    expect(SCIENCE.LANGEVIN.particles).toBe(lp.particles);
    expect(SCIENCE.LANGEVIN.eta).toBe(lp.eta);
    expect(SCIENCE.LANGEVIN.sigma).toBe(lp.sigma);
    expect(SCIENCE.LANGEVIN.delta).toBe(lp.delta);
    expect(SCIENCE.ONE_EURO.minCutoffHz).toBe(ledger.one_euro.params.min_cutoff_hz);
    expect(SCIENCE.ONE_EURO.betaPerCm).toBe(ledger.one_euro.params.beta_per_cm);
    expect(SCIENCE.ONE_EURO.dCutoffHz).toBe(ledger.one_euro.params.d_cutoff_hz);
    expect(SCIENCE.CHALLENGES.levitationHz).toBe(ledger.wave_tank.challenge_1_levitation.frequency_hz);
    expect(SCIENCE.CHALLENGES.doubleSlitHz).toBe(ledger.wave_tank.challenge_2_double_slit.frequency_hz);
    expect(SCIENCE.CHALLENGES.heroHz).toBe(ledger.chladni.hero_mode.f_hz);
    expect([...SCIENCE.CHALLENGES.heroMode]).toEqual([ledger.chladni.hero_mode.n, ledger.chladni.hero_mode.m]);
  });
});
