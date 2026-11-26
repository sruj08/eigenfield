// Assets/Tests/LeafIndex.ts
import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { DefaultScenarioManager } from "Leaf.lspkg/Scenarios/scenario/manager/DefaultLeafScenarioManager";
import { LeafLifecycle } from "Leaf.lspkg/Utils/common/LeafLifecycle";
import { Scenario1_StandInCalibration } from "./Scenario1_StandInCalibration";
import { Scenario2_MultipoleDragStreamlines } from "./Scenario2_MultipoleDragStreamlines";
import { Scenario3_ChladniEigenmodeSweep } from "./Scenario3_ChladniEigenmodeSweep";
import { Scenario4_VoiceAndButtonParity } from "./Scenario4_VoiceAndButtonParity";
import { Scenario5_OutOfFovAudioArrow } from "./Scenario5_OutOfFovAudioArrow";

@component
export class LeafIndex extends BaseScriptComponent {
  @input
  @hint("Auto-run all 5 LEAF scenarios on boot (keep false for interactive demo/recording)")
  autoRunOnStart: boolean = false;

  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {
      id: "Scenario1_StandInCalibration",
      typename: Scenario1_StandInCalibration.getTypeName() as ScenarioMetadata["typename"],
    },
    {
      id: "Scenario2_MultipoleDragStreamlines",
      typename: Scenario2_MultipoleDragStreamlines.getTypeName() as ScenarioMetadata["typename"],
    },
    {
      id: "Scenario3_ChladniEigenmodeSweep",
      typename: Scenario3_ChladniEigenmodeSweep.getTypeName() as ScenarioMetadata["typename"],
    },
    {
      id: "Scenario4_VoiceAndButtonParity",
      typename: Scenario4_VoiceAndButtonParity.getTypeName() as ScenarioMetadata["typename"],
    },
    {
      id: "Scenario5_OutOfFovAudioArrow",
      typename: Scenario5_OutOfFovAudioArrow.getTypeName() as ScenarioMetadata["typename"],
    },
  ];

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      if (this.autoRunOnStart) {
        void this.runSuiteWhenIdle();
      }
    });
  }

  private async runSuiteWhenIdle(): Promise<void> {
    if (LeafLifecycle.getInstance().currentScope !== undefined) {
      return;
    }
    const manager = DefaultScenarioManager.getInstance();
    const ids = manager.listScenarioIds();
    for (let i = 0; i < ids.length; i++) {
      if (LeafLifecycle.getInstance().currentScope !== undefined) {
        return;
      }
      try {
        await manager.startScenario(ids[i]);
      } catch (_err) {
        // Scenario and DefaultScenarioManager already emitted the [LEAF] report line.
      }
    }
  }
}
