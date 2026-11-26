// Assets/Tests/Scenario1_StandInCalibration.ts
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import {
  enabledInteractable,
  interactableOrNull,
  report,
  requireSceneObject,
  session,
} from "./EigenFieldLeafHelpers";

@component
export class Scenario1_StandInCalibration extends Scenario {
  async run(): Promise<void> {
    const name = "Scenario1_StandInCalibration";
    let offsetCm = -1;
    try {
      await sleep(1500);
      const s = session();
      const interactor = new DefaultLeafInteractor();
      const standIn = interactableOrNull("CalibrateStandInButton");
      const target = standIn ? standIn : enabledInteractable("RecalibrateButton");
      await interactor.trigger(target);
      await sleep(300);
      const p = requireSceneObject("EigenFieldRoot").getTransform().getWorldPosition();
      offsetCm = Math.max(Math.abs(p.x), Math.abs(p.y + 35), Math.abs(p.z + 95));
      const calibrated = s.anchor.isCalibrated === true;
      expect(calibrated).toBe(true);
      expect(offsetCm).toBeLessThan(0.01);
      report(name, true, offsetCm);
    } catch (err) {
      report(name, false, offsetCm);
      throw err;
    }
  }
}
