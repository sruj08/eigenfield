// Assets/Tests/Scenario4_VoiceAndButtonParity.ts
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import {
  enabledInteractable,
  interactableOrNull,
  report,
  session,
  setDriveHz,
  signature,
  sweepingNow,
  voice,
} from "./EigenFieldLeafHelpers";

/**
 * Five voice phrases and the button that must produce the same E-01..E-03 change.
 * "Calibrate" also matches CalibrateStandInButton when that button is still enabled.
 * Preview may have no microphone, so the voice side calls the handler directly.
 */
const PAIRS: Array<[string, string]> = [
  ["Calibrate", "RecalibrateButton"],
  ["Sweep Mode", "SweepModeButton"],
  ["Flip Polarity", "FlipPolarityButton"],
  ["Reset Field", "ResetFieldButton"],
  ["Start Challenge", "StartChallengeButton"],
];

@component
export class Scenario4_VoiceAndButtonParity extends Scenario {
  async run(): Promise<void> {
    const name = "Scenario4_VoiceAndButtonParity";
    let matches = 0;
    try {
      const s = session();
      const interactor = new DefaultLeafInteractor();
      for (let i = 0; i < PAIRS.length; i++) {
        const phrase = PAIRS[i][0];
        const button = PAIRS[i][1];
        await this.prepare(phrase);
        await interactor.trigger(enabledInteractable(button));
        await sleep(100);
        const viaButton = signature(s, sweepingNow());
        await this.prepare(phrase);
        voice(phrase);
        await sleep(100);
        const viaVoice = signature(s, sweepingNow());
        const same = viaButton === viaVoice;
        expect(same).toBe(true);
        if (phrase === "Calibrate") {
          const standIn = interactableOrNull("CalibrateStandInButton");
          if (standIn) {
            await this.prepare(phrase);
            await interactor.trigger(standIn);
            await sleep(100);
            const viaStandIn = signature(s, sweepingNow());
            await this.prepare(phrase);
            voice(phrase);
            await sleep(100);
            expect(viaStandIn === signature(s, sweepingNow())).toBe(true);
          }
        }
        matches += same ? 1 : 0;
      }
      expect(matches).toBe(5);
      report(name, true, matches);
    } catch (err) {
      report(name, false, matches);
      throw err;
    }
  }

  private async prepare(phrase: string): Promise<void> {
    const s = session();
    const interactor = new DefaultLeafInteractor();
    if (phrase !== "Reset Field") {
      await interactor.trigger(enabledInteractable("ResetFieldButton"));
      await sleep(100);
    }
    if (phrase === "Reset Field") {
      s.setTokenPosition("A", -12, 0);
      setDriveHz(800);
      await sleep(100);
    }
    if (phrase === "Start Challenge") {
      await interactor.trigger(enabledInteractable("ChladniPlateButton"));
      await sleep(100);
    }
  }
}
