// Assets/Scripts/EigenFieldBenchUI.ts
// UI view component for the pre-calibration Stand-In button and bench labels.
// Passive view: holds no physics state; controllers call its setters and subscribe to onCalibratePressed.
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import Event from "InteractionKit.lspkg/Utils/Event";
import {
  CriticalSpring1D,
  CriticalSpringVec3,
  PaletteName,
  faceRotation,
  findDescendant,
  findInScene,
  paletteColor,
} from "./EigenFieldShared";

const STAND_IN_WORLD_CM: number[] = [0, -28, -78];
const STAND_IN_SIZE_CM: number[] = [22, 4.5, 1];
const STAND_IN_LABEL = "Calibrate Tabletop (Stand-In)";
const STAND_IN_SUBTITLE = "Preview desk stand-in at 1.0 m · keep hands low";
const BADGE_LOCAL_CM: number[] = [15.5, 5.2, -7.5];
const HONESTY_LOCAL_CM: number[] = [-15.5, 5.2, -7.5];
const BANNER_LOCAL_CM: number[] = [0, 9.5, -4];
const CHIP_DEFAULT_LOCAL_CM: number[] = [0, 5.2, 0];
const PLATE_LOCK_LOCAL_CM: number[] = [0, 2.2, 13.0];
const DOCK_END_SCALE = 0.25;
const DOCK_POS_EPS_CM = 0.05;

@component
export class EigenFieldBenchUI extends BaseScriptComponent {
  @input badgeTextSize: number = 36;
  @input chipTextSize: number = 30;
  @input bannerTextSize: number = 44;
  @input honestyTextSize: number = 28;

  public readonly onCalibratePressed: Event<string> = new Event<string>();

  private badgeObj!: SceneObject;
  private badgeText!: Text;
  private chipObj!: SceneObject;
  private chipText!: Text;
  private bannerObj!: SceneObject;
  private bannerText!: Text;
  private honestyObj!: SceneObject;
  private honestyText!: Text;
  private puckLabelAObj!: SceneObject;
  private puckLabelAText!: Text;
  private puckLabelBObj!: SceneObject;
  private puckLabelBText!: Text;
  private probeLabelObj!: SceneObject;
  private probeLabelText!: Text;
  private plateLockObj!: SceneObject;
  private plateLockText!: Text;
  private standInSubtitleObj: SceneObject | null = null;
  private standInDock: SceneObject | null = null;
  private camWorld: vec3 = new vec3(0, 0, 0);
  private dockPos: CriticalSpringVec3 | null = null;
  private dockScale: CriticalSpring1D | null = null;
  private chipHideAtS = 0;
  private bannerHideAtS = 0;
  private badgeWanted = false;
  private honestyWanted = false;
  private puckLabelsWanted = false;
  private probeLabelWanted = false;
  private plateLockWanted = false;
  private declutter = false;

  onAwake(): void {
    this.badgeObj = this.ensureHost("ExplainerBadge", BADGE_LOCAL_CM);
    this.badgeText = this.ensureText(this.badgeObj, this.badgeTextSize, "CRISP_WHITE");
    this.chipObj = this.ensureHost("BiomechChip", CHIP_DEFAULT_LOCAL_CM);
    this.chipText = this.ensureText(this.chipObj, this.chipTextSize, "ELECTRIC_CYAN");
    this.bannerObj = this.ensureHost("ChallengeBanner", BANNER_LOCAL_CM);
    this.bannerText = this.ensureText(this.bannerObj, this.bannerTextSize, "LUMINOUS_EMERALD");
    this.honestyObj = this.ensureHost("HonestyLabel", HONESTY_LOCAL_CM);
    this.honestyText = this.ensureText(this.honestyObj, this.honestyTextSize, "CRISP_WHITE");
    if (this.honestyText.textFill) {
      this.honestyText.textFill.color = paletteColor("CRISP_WHITE", 0.78);
    }
    this.puckLabelAObj = this.ensureHost("PuckLabel_A", [-8, 3.3, 0]);
    this.puckLabelAText = this.ensureText(this.puckLabelAObj, 24, "ELECTRIC_CYAN");
    this.puckLabelBObj = this.ensureHost("PuckLabel_B", [8, 3.3, 0]);
    this.puckLabelBText = this.ensureText(this.puckLabelBObj, 24, "SOLAR_AMBER");
    this.probeLabelObj = this.ensureHost("ProbeMaxwellReadout", [0, 3.6, -8]);
    this.probeLabelText = this.ensureText(this.probeLabelObj, 24, "CRISP_WHITE");
    this.plateLockObj = this.ensureHost("PlateLockReadout", PLATE_LOCK_LOCAL_CM);
    this.plateLockText = this.ensureText(this.plateLockObj, 28, "CRISP_WHITE");
    this.applyVisibility();
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
    this.createEvent("UpdateEvent").bind(() => {
      this.onUpdate();
    });
  }

  // ---------- public view API (Channel A) ----------

  public dockStandInButton(targetWorld: vec3): void {
    if (!this.standInDock || !this.standInDock.enabled || this.dockPos) {
      return;
    }
    if (this.standInSubtitleObj) {
      this.standInSubtitleObj.enabled = false;
    }
    this.dockPos = new CriticalSpringVec3(this.standInDock.getTransform().getWorldPosition());
    this.dockPos.retarget(targetWorld);
    this.dockScale = new CriticalSpring1D(1.0);
    this.dockScale.retarget(DOCK_END_SCALE);
  }

  public isStandInVisible(): boolean {
    return this.standInDock !== null && this.standInDock.enabled;
  }

  public updatePuckLabels(
    visible: boolean,
    posA: vec3,
    labelA: string,
    posB: vec3,
    labelB: string,
    bMuted: boolean,
  ): void {
    this.puckLabelsWanted = visible;
    if (visible) {
      this.puckLabelAObj.getTransform().setLocalPosition(new vec3(posA.x, posA.y + 2.3, posA.z));
      this.puckLabelAText.text = labelA;
      this.puckLabelBObj.getTransform().setLocalPosition(new vec3(posB.x, posB.y + 2.3, posB.z));
      this.puckLabelBText.text = labelB;
      if (this.puckLabelBText.textFill) {
        this.puckLabelBText.textFill.color = bMuted
          ? paletteColor("CRISP_WHITE", 0.55)
          : paletteColor("SOLAR_AMBER");
      }
      this.faceCamera(this.puckLabelAObj);
      this.faceCamera(this.puckLabelBObj);
    }
    this.applyVisibility();
  }

  public updateProbeReadout(visible: boolean, pos: vec3, text: string, spinning: boolean): void {
    this.probeLabelWanted = visible && text.length > 0;
    if (this.probeLabelWanted) {
      this.probeLabelObj.getTransform().setLocalPosition(new vec3(pos.x, pos.y + 2.1, pos.z));
      this.probeLabelText.text = text;
      if (this.probeLabelText.textFill) {
        this.probeLabelText.textFill.color = spinning
          ? paletteColor("LUMINOUS_EMERALD")
          : paletteColor("CRISP_WHITE");
      }
      this.faceCamera(this.probeLabelObj);
    }
    this.applyVisibility();
  }

  public updatePlateLock(visible: boolean, lockFraction: number, dominantMode: [number, number], snapped: boolean): void {
    this.plateLockWanted = visible;
    if (visible) {
      const pct = Math.round(lockFraction * 100);
      const locked = lockFraction >= 0.92;
      const modePart = snapped ? " · (" + dominantMode[0] + "," + dominantMode[1] + ")" : "";
      this.plateLockText.text = "Lock " + pct + "%" + modePart;
      if (this.plateLockText.textFill) {
        this.plateLockText.textFill.color = locked
          ? paletteColor("LUMINOUS_EMERALD")
          : paletteColor("CRISP_WHITE");
      }
      this.faceCamera(this.plateLockObj);
    }
    this.applyVisibility();
  }

  public setBadge(text: string): void {
    this.badgeText.text = text;
    this.badgeWanted = text.length > 0;
    this.applyVisibility();
  }

  public getBadgeText(): string {
    return this.badgeText.text;
  }

  public showChip(text: string, localPos: vec3, seconds: number): void {
    this.chipText.text = text;
    this.chipObj.getTransform().setLocalPosition(localPos);
    this.faceCamera(this.chipObj);
    this.chipHideAtS = getTime() + seconds;
    this.applyVisibility();
  }

  public showBanner(text: string, seconds: number): void {
    this.bannerText.text = text;
    this.faceCamera(this.bannerObj);
    this.bannerHideAtS = getTime() + seconds;
    this.applyVisibility();
  }

  public isBannerVisible(): boolean {
    return this.bannerObj.enabled;
  }

  public getBannerText(): string {
    return this.bannerText.text;
  }

  public setHonestyLabel(text: string, visible: boolean): void {
    this.honestyText.text = text;
    this.honestyWanted = visible && text.length > 0;
    this.applyVisibility();
  }

  public isHonestyLabelVisible(): boolean {
    return this.honestyObj.enabled;
  }

  public setDeclutter(on: boolean): void {
    this.declutter = on;
    this.applyVisibility();
  }

  // ---------- lifecycle ----------

  private onStart(): void {
    this.camWorld = WorldCameraFinderProvider.getInstance().getComponent().getTransform().getWorldPosition();
    this.buildStandInButton();
    this.faceCamera(this.badgeObj);
    this.faceCamera(this.honestyObj);
    this.faceCamera(this.bannerObj);
    this.faceCamera(this.plateLockObj);
    this.faceCamera(this.puckLabelAObj);
    this.faceCamera(this.puckLabelBObj);
    this.faceCamera(this.probeLabelObj);
  }

  private onUpdate(): void {
    if (this.dockPos && this.dockScale && this.standInDock) {
      const dt = getDeltaTime();
      const p = this.dockPos.step(dt);
      const s = this.dockScale.step(dt);
      const t = this.standInDock.getTransform();
      t.setWorldPosition(p);
      t.setLocalScale(new vec3(s, s, s));
      if (this.dockPos.isSettled(DOCK_POS_EPS_CM, 0.5) && this.dockScale.isSettled(0.01, 0.1)) {
        this.standInDock.enabled = false;
        this.dockPos = null;
        this.dockScale = null;
        print("[EigenField][StandIn] docked into Control Deck");
      }
    }
    const now = getTime();
    let changed = false;
    if (this.chipHideAtS > 0 && now >= this.chipHideAtS) {
      this.chipHideAtS = 0;
      changed = true;
    }
    if (this.bannerHideAtS > 0 && now >= this.bannerHideAtS) {
      this.bannerHideAtS = 0;
      changed = true;
    }
    if (changed) {
      this.applyVisibility();
    }
  }

  // ---------- construction ----------

  private buildStandInButton(): void {
    let buttonObj = findInScene("CalibrateStandInButton");
    const dock = global.scene.createSceneObject("StandInDock");
    if (buttonObj) {
      dock.layer = buttonObj.layer;
    }
    const pos = new vec3(STAND_IN_WORLD_CM[0], STAND_IN_WORLD_CM[1], STAND_IN_WORLD_CM[2]);
    dock.getTransform().setWorldPosition(pos);
    dock.getTransform().setWorldRotation(faceRotation(pos, this.camWorld));
    if (buttonObj) {
      buttonObj.setParent(dock);
    } else {
      buttonObj = createChildSceneObjectWithParentLayer("CalibrateStandInButton", dock);
    }
    const bt = buttonObj.getTransform();
    bt.setLocalPosition(vec3.zero());
    bt.setLocalRotation(quat.quatIdentity());
    bt.setLocalScale(vec3.one());

    let button = buttonObj.getComponent(Button.getTypeName()) as Button;
    if (!button) {
      button = buttonObj.createComponent(Button.getTypeName()) as Button;
      button.setVariant({ theme: "System3", shape: "Capsule", style: "Primary" });
      button.size = new vec3(STAND_IN_SIZE_CM[0], STAND_IN_SIZE_CM[1], STAND_IN_SIZE_CM[2]);
      button.initialize();
      addContentToElement(buttonObj, { text: STAND_IN_LABEL, textSize: 34 });
    }
    button.onTriggerUp.add(() => {
      this.onCalibratePressed.invoke("STAND_IN_BUTTON");
    });
    const sub = createChildSceneObjectWithParentLayer("StandInSubtitle", dock);
    sub.getTransform().setLocalPosition(new vec3(0, -3.75, 0));
    const subText = this.ensureText(sub, 28, "CRISP_WHITE");
    subText.text = STAND_IN_SUBTITLE;
    this.standInSubtitleObj = sub;
    this.standInDock = dock;
    print("[EigenField][StandIn] button ready at (0, -28, -78)");
  }

  private ensureHost(name: string, local: number[]): SceneObject {
    let host = findDescendant(this.sceneObject, name);
    if (!host) {
      host = createChildSceneObjectWithParentLayer(name, this.sceneObject);
    }
    host.getTransform().setLocalPosition(new vec3(local[0], local[1], local[2]));
    return host;
  }

  private ensureText(host: SceneObject, size: number, color: PaletteName): Text {
    let text = host.getComponent("Component.Text") as Text;
    if (!text) {
      text = host.createComponent("Component.Text") as Text;
    }
    text.size = size;
    text.depthTest = true;
    text.horizontalAlignment = HorizontalAlignment.Center;
    text.verticalAlignment = VerticalAlignment.Center;
    text.textFill.color = paletteColor(color);
    text.text = "";
    return text;
  }

  private faceCamera(obj: SceneObject): void {
    const t = obj.getTransform();
    t.setWorldRotation(faceRotation(t.getWorldPosition(), this.camWorld));
  }

  private applyVisibility(): void {
    const now = getTime();
    this.badgeObj.enabled = this.badgeWanted && !this.declutter;
    this.honestyObj.enabled = this.honestyWanted && !this.declutter;
    this.chipObj.enabled = this.chipHideAtS > now && !this.declutter;
    this.bannerObj.enabled = this.bannerHideAtS > now;
    this.puckLabelAObj.enabled = this.puckLabelsWanted && !this.declutter;
    this.puckLabelBObj.enabled = this.puckLabelsWanted && !this.declutter;
    this.probeLabelObj.enabled = this.probeLabelWanted && !this.declutter;
    this.plateLockObj.enabled = this.plateLockWanted && !this.declutter;
  }
}
