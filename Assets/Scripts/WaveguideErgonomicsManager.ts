// Assets/Scripts/WaveguideErgonomicsManager.ts
// F-07. Palette floor, strobe label, coverage estimate, contact-flash limit, head-lock audit.
// No UIKit import and no Component.Text. The strobe string is shown by EigenFieldBenchUI.

import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import { EigenFieldSession } from "./EigenFieldSession";
import { EigenFieldBenchUI } from "./EigenFieldBenchUI";
import { MIN_CHANNEL_255, PALETTE_HEX, findInScene, maxChannel255, paletteColor } from "./EigenFieldShared";
import { SCIENCE } from "./core/constants";
import type { Instrument } from "./core/types";

const STROBE_LABEL = "Strobe view (slowed)";
const EXPECTED_HEX: Record<string, string> = {
  ELECTRIC_CYAN: "#00F0FF",
  SOLAR_AMBER: "#FFAA00",
  LUMINOUS_EMERALD: "#00FF88",
  CRISP_WHITE: "#FFFFFF",
  CORAL_FAULT: "#FF3355",
};
// SCIENCE_CONSTANTS.json layout: active_field_region_40x30 (25.85 x 5.98 deg),
// chladni_plate_24x24 (15.19 x 4.75 deg), control_deck (26.8 x 3.8 deg).
const FIELD_EXTENT = { h: 25.85, v: 5.98 };
const PLATE_EXTENT = { h: 15.19, v: 4.75 };
const DECK_EXTENT = { h: 26.8, v: 3.8 };

@component
export class WaveguideErgonomicsManager extends BaseScriptComponent {
  private session: EigenFieldSession | null = null;
  private bench: EigenFieldBenchUI | null = null;
  private lastFlashS = -10;
  private headlockViolations = 0;
  private coverage = 0;
  private lastInstrument = "";

  public allowContactFlash(nowS: number): boolean {
    if (nowS - this.lastFlashS < 1) return false;
    this.lastFlashS = nowS;
    return true;
  }

  public getCoverageFraction(): number {
    return this.coverage;
  }

  public getHeadlockViolations(): number {
    return this.headlockViolations;
  }

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
  }

  private onStart(): void {
    const root = findInScene("EigenFieldRoot");
    this.session = EigenFieldSession.instance;
    if (root) this.bench = root.getComponent(EigenFieldBenchUI.getTypeName()) as EigenFieldBenchUI;
    this.assertPalette();
    this.headlockViolations = this.countHeadlock();
    print("[EigenField][Comfort] headlock violations=" + this.headlockViolations);
    if (this.session) this.session.addStateListener(() => this.onState());
    this.onState();
  }

  private assertPalette(): void {
    const keys = Object.keys(EXPECTED_HEX);
    let floor = 255;
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const hex = EXPECTED_HEX[key];
      const shared = (PALETTE_HEX as Record<string, string>)[key];
      if (shared !== hex) print("[EigenField][Comfort] WARN palette drift " + key);
      const n = parseInt(hex.substring(1), 16);
      const channel = Math.max((n >> 16) & 255, (n >> 8) & 255, n & 255);
      if (channel < MIN_CHANNEL_255) print("[EigenField][Comfort] FAIL channel " + key + "=" + channel);
      if (channel < floor) floor = channel;
      const sample = maxChannel255(paletteColor(key as "ELECTRIC_CYAN"));
      if (sample < MIN_CHANNEL_255) print("[EigenField][Comfort] FAIL sample " + key);
    }
    print("[EigenField][Comfort] palette_ok minOfMaxChannel=" + floor);
  }

  private onState(): void {
    const g = this.session as (EigenFieldSession & { grid?: { instrument?: Instrument } }) | null;
    const instrument = g && g.grid && g.grid.instrument ? g.grid.instrument : "FIELD_LINES";
    const showStrobe = instrument === "WAVE_TANK" || instrument === "CHLADNI_PLATE";
    if (this.bench) {
      this.bench.setHonestyLabel(STROBE_LABEL, showStrobe);
    }
    if (instrument === this.lastInstrument) return;
    this.lastInstrument = instrument;
    const env = SCIENCE.FOV_DEG.h * SCIENCE.FOV_DEG.v;
    const subject =
      instrument === "CHLADNI_PLATE" ? PLATE_EXTENT.h * PLATE_EXTENT.v : FIELD_EXTENT.h * FIELD_EXTENT.v;
    this.coverage = (subject + DECK_EXTENT.h * DECK_EXTENT.v) / env;
    const pct = (this.coverage * 100).toFixed(1);
    if (this.coverage > 0.4) print("[EigenField][Comfort] FAIL coverage " + pct);
    else print("[EigenField][Comfort] coverage_pct=" + pct + " instrument=" + instrument);
  }

  private countHeadlock(): number {
    let cam: SceneObject | null = null;
    try {
      cam = WorldCameraFinderProvider.getInstance().getComponent().getSceneObject();
    } catch (_err) {
      print("[EigenField][Comfort] WARN camera missing");
      return 0;
    }
    if (!cam) return 0;
    let violations = 0;
    const n = global.scene.getRootObjectsCount();
    for (let i = 0; i < n; i++) violations += this.walk(global.scene.getRootObject(i), cam);
    return violations;
  }

  private isOurContent(obj: SceneObject): boolean {
    const n = obj.name;
    return (
      n.indexOf("Eigen") === 0 ||
      n.indexOf("ModeTick_") === 0 ||
      n === "ControlDeckFrame" ||
      n === "FrequencySlider" ||
      n === "FrequencyReadout" ||
      n === "FieldModeSwitch" ||
      n === "ExplainerBadge" ||
      n.indexOf("Button") >= 0
    );
  }

  private walk(obj: SceneObject, cam: SceneObject): number {
    let hits = 0;
    if (this.underCamera(obj, cam) && this.isOurContent(obj) && !this.underNamed(obj, "OutOfFovArrow")) hits += 1;
    const n = obj.getChildrenCount();
    for (let i = 0; i < n; i++) hits += this.walk(obj.getChild(i), cam);
    return hits;
  }

  private underCamera(obj: SceneObject, cam: SceneObject): boolean {
    let p = obj.getParent();
    while (p) {
      if (p === cam) return true;
      p = p.getParent();
    }
    return false;
  }

  private underNamed(obj: SceneObject, name: string): boolean {
    let p: SceneObject | null = obj;
    while (p) {
      if (p.name === name) return true;
      p = p.getParent();
    }
    return false;
  }
}
