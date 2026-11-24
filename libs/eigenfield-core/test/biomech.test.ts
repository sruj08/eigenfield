import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { percentMvc, rohmertEnduranceS, shoulderTorqueNm } from "../src/biomech";

const POSTURES: Record<string, [number, number]> = {
  tabletop_low_pinch: [0, 90],
  tabletop_reach_30deg: [30, 60],
  midair_eye_level_panel: [90, 0],
};

describe("shoulder load model (de Leva 1996, Consumed Endurance T_max)", () => {
  it("male tabletop low pinch is 10.1 +/- 0.1 % MVC and mid-air is 36.9 +/- 0.1 % MVC", () => {
    const low = percentMvc("male", shoulderTorqueNm("male", 0, 90));
    const air = percentMvc("male", shoulderTorqueNm("male", 90, 0));
    expect(Math.abs(low - 10.1)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(air - 36.9)).toBeLessThanOrEqual(0.1);
    expect(low).toBeLessThan(15);
  });

  it("reproduces every ledger posture for both sexes", () => {
    const res = ledger.biomechanics.results;
    for (const sex of ["male", "female"] as const) {
      for (const [name, [sh, el]] of Object.entries(POSTURES)) {
        const row = (res[sex] as unknown as Record<string, { torque_Nm: number; pct_mvc: number; endurance_s: number | null }>)[name];
        const t = shoulderTorqueNm(sex, sh, el);
        const pct = percentMvc(sex, t);
        expect(Math.abs(t - row.torque_Nm)).toBeLessThanOrEqual(0.006);
        expect(Math.abs(pct - row.pct_mvc)).toBeLessThanOrEqual(0.06);
        const et = rohmertEnduranceS(pct);
        if (row.endurance_s === null) expect(et).toBeNull();
        else expect(Math.abs((et as number) - row.endurance_s)).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("Rohmert endurance", () => {
  it("gives about 555 s at 18 % MVC", () => {
    expect(Math.abs((rohmertEnduranceS(18) as number) - 555)).toBeLessThan(2);
  });

  it("is unbounded (null) at or below 15 % MVC and decreasing above it", () => {
    expect(rohmertEnduranceS(15)).toBeNull();
    expect(rohmertEnduranceS(10.1)).toBeNull();
    expect(rohmertEnduranceS(20) as number).toBeGreaterThan(rohmertEnduranceS(30) as number);
  });
});
