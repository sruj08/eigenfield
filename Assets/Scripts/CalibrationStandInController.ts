// Assets/Scripts/CalibrationStandInController.ts
// F-01 Preview Stand-In calibration (API-01 handle: calibrateWorkbench). No UIKit here (Hard Rule 3):
// the button lives in EigenFieldBenchUI and reaches this controller through onCalibratePressed.
import { EigenFieldSession } from "./EigenFieldSession";
import { EigenFieldBenchUI } from "./EigenFieldBenchUI";
import { findDescendant } from "./EigenFieldShared";

export type CalibrationMode = "STAND_IN" | "WORLD_QUERY";

// Ledger coordinate_system: bench centre (0, -35, -95) cm; layout.control_deck.world_centre_cm.
const BENCH_ORIGIN_CM: number[] = [0, -35, -95];
const DECK_FALLBACK_WORLD_CM: number[] = [0, -33.8, -68.29];
const TOGGLED_OBJECTS: string[] = ["FieldRegionFrame", "MultipoleToken_A", "MultipoleToken_B"];
const VISUAL_CONTAINERS: string[] = ["FieldMeshContainer", "CymaticPlateContainer"];

@component
export class CalibrationStandInController extends BaseScriptComponent {
  @input @allowUndefined benchUI!: EigenFieldBenchUI;

  private session: EigenFieldSession | null = null;
  private sessionBound = false;
  private contentVisible = true;
  private hiddenVisuals: RenderMeshVisual[] = [];
  private docked = false;
  private calibrationCount = 0;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
    this.createEvent("UpdateEvent").bind(() => {
      this.bindSessionWhenReady();
    });
  }

  public calibrateWorkbench(mode: CalibrationMode = "STAND_IN"): EigenFieldSession["anchor"] | null {
    const s = this.session ? this.session : EigenFieldSession.instance;
    if (!s) {
      print("[EigenField][Calibration] ERROR EigenFieldSession not ready; calibration skipped");
      return null;
    }
    this.session = s;
    const t = this.sceneObject.getTransform();
    t.setWorldPosition(new vec3(BENCH_ORIGIN_CM[0], BENCH_ORIGIN_CM[1], BENCH_ORIGIN_CM[2]));
    t.setWorldRotation(quat.quatIdentity());
    s.setCalibrated(mode);
    this.setContentVisible(true);
    if (!this.docked && this.benchUI) {
      this.benchUI.dockStandInButton(this.recalibrateSlotWorld());
      this.docked = true;
    }
    this.calibrationCount += 1;
    print("[EigenField][Calibration] calibrated=true mode=" + mode);
    return s.anchor;
  }

  public getCalibrationCount(): number {
    return this.calibrationCount;
  }

  public isContentVisible(): boolean {
    return this.contentVisible;
  }

  private onStart(): void {
    if (!this.benchUI) {
      this.benchUI = this.sceneObject.getComponent(EigenFieldBenchUI.getTypeName()) as EigenFieldBenchUI;
    }
    if (this.benchUI) {
      this.benchUI.onCalibratePressed.add(() => {
        this.calibrateWorkbench("STAND_IN");
      });
    } else {
      print("[EigenField][Calibration] ERROR EigenFieldBenchUI not found on EigenFieldRoot");
    }
    this.bindSessionWhenReady();
  }

  private bindSessionWhenReady(): void {
    if (this.sessionBound) {
      return;
    }
    const s = EigenFieldSession.instance;
    if (!s) {
      return;
    }
    this.session = s;
    this.sessionBound = true;
    if (!s.anchor.isCalibrated) {
      this.setContentVisible(false);
    }
    s.addStateListener(() => {
      this.onSessionState();
    });
  }

  private onSessionState(): void {
    if (this.session && this.session.anchor.isCalibrated && !this.contentVisible) {
      this.setContentVisible(true);
    }
  }

  private setContentVisible(on: boolean): void {
    if (on === this.contentVisible) {
      return;
    }
    this.contentVisible = on;
    for (let i = 0; i < TOGGLED_OBJECTS.length; i++) {
      const obj = findDescendant(this.sceneObject, TOGGLED_OBJECTS[i]);
      if (obj) {
        obj.enabled = on;
      }
    }
    if (!on) {
      this.hiddenVisuals = [];
      for (let i = 0; i < VISUAL_CONTAINERS.length; i++) {
        const container = findDescendant(this.sceneObject, VISUAL_CONTAINERS[i]);
        if (container) {
          this.hideVisualsUnder(container);
        }
      }
    } else {
      for (let i = 0; i < this.hiddenVisuals.length; i++) {
        this.hiddenVisuals[i].enabled = true;
      }
      this.hiddenVisuals = [];
    }
  }

  private hideVisualsUnder(obj: SceneObject): void {
    const visuals = obj.getComponents("Component.RenderMeshVisual") as RenderMeshVisual[];
    for (let i = 0; i < visuals.length; i++) {
      if (visuals[i].enabled) {
        visuals[i].enabled = false;
        this.hiddenVisuals.push(visuals[i]);
      }
    }
    const n = obj.getChildrenCount();
    for (let i = 0; i < n; i++) {
      this.hideVisualsUnder(obj.getChild(i));
    }
  }

  private recalibrateSlotWorld(): vec3 {
    const slot = findDescendant(this.sceneObject, "RecalibrateButton");
    if (slot) {
      return slot.getTransform().getWorldPosition();
    }
    const deck = findDescendant(this.sceneObject, "ControlDeckFrame");
    if (deck) {
      return deck.getTransform().getWorldPosition();
    }
    return new vec3(DECK_FALLBACK_WORLD_CM[0], DECK_FALLBACK_WORLD_CM[1], DECK_FALLBACK_WORLD_CM[2]);
  }
}
