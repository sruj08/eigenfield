// Assets/Tests/Scenario3_ChladniEigenmodeSweep.ts
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { SCIENCE } from "../Scripts/core/constants";
import { starsFor } from "../Scripts/core/challenges";
import { CymaticMeshGenerator } from "../Scripts/CymaticMeshGenerator";
import {
  componentOn,
  enabledInteractable,
  report,
  session,
  setDriveHz,
  waitSimSeconds,
} from "./EigenFieldLeafHelpers";

@component
export class Scenario3_ChladniEigenmodeSweep extends Scenario {
  async run(): Promise<void> {
    const name = "Scenario3_ChladniEigenmodeSweep";
    let lock = -1;
    try {
      const s = session();
      if (!s.anchor.isCalibrated) {
        const interactor = new DefaultLeafInteractor();
        await interactor.trigger(enabledInteractable("CalibrateStandInButton"));
        await sleep(200);
      }
      const interactor = new DefaultLeafInteractor();
      await interactor.trigger(enabledInteractable("ChladniPlateButton"));
      await sleep(100);
      await interactor.trigger(enabledInteractable("StartChallengeButton"));
      await sleep(100);
      expect(s.grid.instrument).toBe("CHLADNI_PLATE");
      expect(s.grid.challenge.id).toBe(3);

      setDriveHz(487);
      await sleep(400);
      const snappedHz = s.grid.frequencyHz;
      expect(snappedHz).toBeCloseTo(SCIENCE.CHALLENGES.heroHz, 1);
      expect(s.grid.dominantMode[0]).toBe(2);
      expect(s.grid.dominantMode[1]).toBe(3);

      try {
        const plate = componentOn<CymaticMeshGenerator>(CymaticMeshGenerator.getTypeName(), [
          "CymaticPlateContainer",
          "EigenFieldRoot",
        ]) as unknown as { resetGrains?: () => void };
        if (typeof plate.resetGrains === "function") {
          plate.resetGrains();
        }
      } catch (_missing) {
        // Grains reset inside startChallenge when the plate exposes no separate method.
      }

      const elapsed = await waitSimSeconds(s, 6);
      expect(elapsed).toBeGreaterThan(5.9);
      expect(elapsed).toBeLessThan(6.5);
      lock = s.grid.lockFraction;
      const stars = s.grid.challenge.stars;
      expect(lock).toBeGreaterThan(0.9199);
      expect(starsFor(3, lock)).toBe(3);
      expect(stars).toBe(3);
      report(name, true, lock);
    } catch (err) {
      report(name, false, lock);
      throw err;
    }
  }
}
