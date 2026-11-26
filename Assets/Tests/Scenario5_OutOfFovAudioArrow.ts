// Assets/Tests/Scenario5_OutOfFovAudioArrow.ts
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { SCIENCE } from "../Scripts/core/constants";
import { SpatialHarmonicAudioController } from "../Scripts/SpatialHarmonicAudioController";
import { componentOn, report, requireSceneObject, session } from "./EigenFieldLeafHelpers";

@component
export class Scenario5_OutOfFovAudioArrow extends Scenario {
  async run(): Promise<void> {
    const name = "Scenario5_OutOfFovAudioArrow";
    let metric = -1;
    try {
      const s = session();
      s.resetField();
      s.setInstrument("FIELD_LINES");
      if (!s.anchor.isCalibrated) {
        s.setCalibrated("STAND_IN");
      }
      const audio = componentOn<SpatialHarmonicAudioController>(
        SpatialHarmonicAudioController.getTypeName(),
        ["SpatialAudioBank", "EigenFieldRoot"],
      );
      // Design gaze from layout.gaze_pitch_deg. A level Preview camera already
      // looks over the bench, so the hook pins the view LEAF cannot rotate.
      audio.__testSetViewPose([0, 0, 0], 0, -20.22);
      s.__testPlaceToken("A", [-6, 1, 0]);
      await sleep(200);
      const chimesBefore = audio.getChimeCount();
      expect(audio.isArrowVisible()).toBe(false);

      s.__testPlaceToken("A", [45, 1, 0]);
      await sleep(200);
      const worldX = requireSceneObject("MultipoleToken_A").getTransform().getWorldPosition().x;
      expect(worldX).toBeCloseTo(45, 0);
      let shown = audio.isArrowVisible();
      for (let i = 0; i < 10 && !shown; i++) {
        await sleep(50);
        shown = audio.isArrowVisible();
      }
      const off = audio.getLastOffAxis();
      metric = Math.abs(off.h);
      expect(shown).toBe(true);
      expect(metric).toBeGreaterThan(SCIENCE.FOV_DEG.h / 2);
      expect(metric).toBeCloseTo(24, 0);
      expect(audio.getChimeCount() - chimesBefore).toBeGreaterThan(0);

      const t0 = getTime();
      s.__testPlaceToken("A", [-8, 1, 0]);
      let hidden = false;
      let elapsed = 0;
      for (let i = 0; i < 10; i++) {
        await sleep(50);
        elapsed = getTime() - t0;
        hidden = audio.isArrowVisible() === false;
        if (hidden) {
          break;
        }
      }
      const back = Math.abs(audio.getLastOffAxis().h);
      expect(hidden).toBe(true);
      expect(elapsed).toBeLessThan(0.5);
      expect(back).toBeLessThan(SCIENCE.FOV_DEG.h / 2);
      audio.__testClearViewPose();
      report(name, true, metric);
    } catch (err) {
      report(name, false, metric);
      throw err;
    }
  }
}
