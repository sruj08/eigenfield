// Assets/Scripts/EigenFieldControlStripUI.ts
// System3 Control Deck UI: binds buttons, slider, switch, FrequencyReadout, and ModeTick_00..13.

import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { Slider } from "UIKit.lspkg/Scripts/Components/Slider/Slider";
import { Switch } from "UIKit.lspkg/Scripts/Components/Switch/Switch";
import { Frame } from "UIKit.lspkg/Scripts/Components/Frame/Frame";
import { ElementContent } from "UIKit.lspkg/Scripts/Components/Content/ElementContent";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { InteractionManager } from "InteractionKit.lspkg/Core/InteractionManager/InteractionManager";
import { findDescendant, paletteColor } from "./EigenFieldShared";
import { SCIENCE } from "./core/constants";
import { PLATE_MODES } from "./core/plate";
import type { Instrument } from "./core/types";

export interface DeckHandlers {
  onRecalibrate(): void;
  onInstrument(instrument: Instrument): void;
  onFieldMode(isB: boolean): void;
  onSlider(t: number, released: boolean): void;
  onSliderGrab(): void;
  onSweep(): void;
  onFlip(): void;
  onReset(): void;
  onStartChallenge(): void;
}

interface EventHub {
  add(cb: (...args: unknown[]) => void): void;
}

const BUTTONS: ReadonlyArray<{
  name: string;
  label: string;
  x: number;
  y: number;
  w: number;
  textSize: number;
  instrument?: Instrument;
  toggleable?: boolean;
}> = [
  { name: "RecalibrateButton", label: "Recalibrate", x: -13.2, y: 2.35, w: 6.8, textSize: 22 },
  { name: "FieldLinesButton", label: "Field", x: -4.4, y: 2.35, w: 6.8, textSize: 24, instrument: "FIELD_LINES", toggleable: true },
  { name: "WaveTankButton", label: "Tank", x: 4.4, y: 2.35, w: 6.8, textSize: 24, instrument: "WAVE_TANK", toggleable: true },
  { name: "ChladniPlateButton", label: "Plate", x: 13.2, y: 2.35, w: 6.8, textSize: 24, instrument: "CHLADNI_PLATE", toggleable: true },
  { name: "SweepModeButton", label: "Sweep", x: 1.5, y: -2.15, w: 4.0, textSize: 22, toggleable: true },
  { name: "FlipPolarityButton", label: "Flip", x: 6.1, y: -2.15, w: 4.0, textSize: 22 },
  { name: "ResetFieldButton", label: "Reset", x: 10.7, y: -2.15, w: 4.0, textSize: 22 },
  { name: "StartChallengeButton", label: "Start", x: 15.3, y: -2.15, w: 4.0, textSize: 22 },
];

const SLIDER_CENTER_X = -9.5;
const SLIDER_Y = -2.15;
const SLIDER_WIDTH_CM = 16.0;

function bindEvent(host: object, names: readonly string[], cb: (...args: unknown[]) => void): string {
  const rec = host as Record<string, EventHub | undefined>;
  for (let i = 0; i < names.length; i++) {
    const hub = rec[names[i]];
    if (hub && typeof hub.add === "function") {
      hub.add(cb);
      return names[i];
    }
  }
  return "";
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

@component
export class EigenFieldControlStripUI extends BaseScriptComponent {
  private handlers: DeckHandlers | null = null;
  private ready = false;
  private pushing = false;
  private t = 0;
  private sliderEvent = "";
  private sliderGrabActive = false;
  private releaseCheckEvent: DelayedCallbackEvent | null = null;
  private holdUntil = 0;
  private holdFault = false;
  private liveText = "";
  private readout: Text | null = null;
  private sliderObj: SceneObject | null = null;
  private sliderComp: Slider | null = null;
  private switchObj: SceneObject | null = null;
  private switchComp: Switch | null = null;
  private readonly buttons = new Map<string, Button>();
  private readonly contents = new Map<string, ElementContent>();
  private readonly dimmedButtons = new Map<string, boolean>();
  private readonly highlightedButtons = new Map<string, boolean>();
  private readonly ticks: SceneObject[] = [];

  public isReady(): boolean {
    return this.ready;
  }

  public setHandlers(handlers: DeckHandlers): void {
    this.handlers = handlers;
  }

  public getNormalized(): number {
    return this.t;
  }

  public setNormalized(t: number): void {
    this.pushing = true;
    this.t = clamp01(t);
    this.writeSliderValue(this.t);
    this.pushing = false;
  }

  public setReadout(text: string): void {
    this.liveText = text;
    if (getTime() >= this.holdUntil) {
      this.holdFault = false;
      this.applyReadout(text, false);
    }
  }

  public holdReadout(text: string, seconds: number, faultTint: boolean = false): void {
    this.holdUntil = getTime() + seconds;
    this.holdFault = faultTint;
    this.applyReadout(text, faultTint);
  }

  public setInstrumentHighlight(selected: Instrument): void {
    const names = ["FieldLinesButton", "WaveTankButton", "ChladniPlateButton"];
    const instruments: Instrument[] = ["FIELD_LINES", "WAVE_TANK", "CHLADNI_PLATE"];
    for (let i = 0; i < names.length; i++) {
      this.style(names[i], instruments[i] === selected ? "Primary" : "Secondary");
    }
  }

  public setSweepHighlighted(on: boolean): void {
    this.style("SweepModeButton", on ? "Primary" : "Secondary");
  }

  public setFieldModeVisible(on: boolean): void {
    if (this.switchObj) {
      this.switchObj.enabled = on;
      if (on && this.switchComp && this.switchComp.interactable) {
        InteractionManager.getInstance().refreshInteractable(this.switchComp.interactable);
      }
    }
  }

  public setSliderVisible(on: boolean): void {
    if (this.sliderObj) {
      this.sliderObj.enabled = on;
      if (on && this.sliderComp && this.sliderComp.interactable) {
        InteractionManager.getInstance().refreshInteractable(this.sliderComp.interactable);
      }
    }
  }

  public setTicksVisible(on: boolean): void {
    for (let i = 0; i < this.ticks.length; i++) this.ticks[i].enabled = on;
  }

  public setSwitchIsB(isB: boolean): void {
    if (!this.switchObj) return;
    const sw = this.switchComp ?? (this.switchObj.getComponent(Switch.getTypeName()) as Switch | null);
    if (!sw) return;
    this.pushing = true;
    try {
      sw.resetToValue(isB ? 1 : 0);
    } finally {
      this.pushing = false;
    }
  }

  public setDimmed(name: string, dimmed: boolean): void {
    this.dimmedButtons.set(name, dimmed);
    this.applyButtonVisualState(name);
  }

  onAwake(): void {
    this.releaseCheckEvent = this.createEvent("DelayedCallbackEvent");
    this.releaseCheckEvent.bind(() => {
      this.finishPendingSliderRelease();
    });
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
    this.createEvent("UpdateEvent").bind(() => {
      this.onUpdate();
    });
  }

  private onStart(): void {
    const deck =
      this.sceneObject.name === "ControlDeckFrame"
        ? this.sceneObject
        : findDescendant(this.sceneObject, "ControlDeckFrame");
    const host = deck ? deck : this.sceneObject;
    for (let i = 0; i < BUTTONS.length; i++) {
      const b = BUTTONS[i];
      this.buildButton(host, b.name, b.label, b.x, b.y, b.w, b.textSize, b.toggleable === true);
    }
    this.buildSlider(host);
    this.buildSwitch(host);
    this.buildReadout(host);
    this.buildTicks();
    this.buildFrame(host);
    this.setInstrumentHighlight("FIELD_LINES");
    this.ready = true;
    print("[EigenField][Deck] ready buttons=8 slider=1 switch=1");
  }

  private onUpdate(): void {
    if (this.holdUntil > 0 && getTime() >= this.holdUntil) {
      this.holdUntil = 0;
      this.holdFault = false;
      this.applyReadout(this.liveText, false);
    }
    if (this.sliderEvent === "") this.pollSlider();
  }

  private buildFrame(host: SceneObject): void {
    let frame = host.getComponent(Frame.getTypeName()) as Frame | null;
    if (!frame) {
      frame = host.createComponent(Frame.getTypeName()) as Frame;
    }
    frame.setThemeOverride("System3");
    frame.autoScaleContent = false;
    frame.allowTranslation = false;
    frame.interactionPlaneEnabled = false;
    const f = frame;
    frame.onInitialized.add(() => {
      f.minimumSize = new vec2(4, 4);
      f.innerSize = new vec2(37.5, 8.2);
      f.interactionPlaneEnabled = false;
      f.setInteractionSuppressed(true);
      const cols = host.getComponents("Physics.ColliderComponent") as ColliderComponent[];
      for (let i = 0; i < cols.length; i++) {
        cols[i].enabled = false;
      }
      const hostScripts = host.getComponents("Component.ScriptComponent") as ScriptComponent[];
      for (let i = 0; i < hostScripts.length; i++) {
        const tn = hostScripts[i].getTypeName();
        if (tn.indexOf("Billboard") >= 0 || tn.indexOf("Interactable") >= 0) {
          hostScripts[i].enabled = false;
        }
      }
      const ipr = findDescendant(host, "InteractionPlaneColliderRoot");
      if (ipr) ipr.enabled = false;
      const im = InteractionManager.getInstance();
      this.buttons.forEach((btn) => {
        if (btn.interactable) im.refreshInteractable(btn.interactable);
      });
      if (this.sliderComp && this.sliderComp.interactable) {
        im.refreshInteractable(this.sliderComp.interactable);
      }
      if (this.switchComp && this.switchComp.interactable) {
        im.refreshInteractable(this.switchComp.interactable);
      }
      print("[EigenField][Deck] frame initialized 37.5x7.2");
    });
  }

  private buildButton(
    host: SceneObject,
    name: string,
    label: string,
    x: number,
    y: number,
    w: number,
    textSize: number,
    toggleable: boolean,
  ): void {
    const obj = findDescendant(host, name);
    if (!obj) {
      print("[EigenField][Deck] ERROR missing " + name);
      return;
    }
    obj.getTransform().setLocalPosition(new vec3(x, y, 0.16));
    let button = obj.getComponent(Button.getTypeName()) as Button | null;
    let content = obj.getComponent(ElementContent.getTypeName()) as ElementContent | null;
    if (!button) {
      button = obj.createComponent(Button.getTypeName()) as Button;
      button.setVariant({ theme: "System3", shape: "Rectangle", style: "Secondary" });
      if (toggleable) {
        button.setIsToggleable(true);
        button.isOn = name === "FieldLinesButton";
      }
      button.size = new vec3(w, 2.4, 0.35);
      button.initialize();
      content = addContentToElement(obj, { text: label, textSize: textSize });
      content.padding = { top: 0.1, right: 0.1, bottom: 0.1, left: 0.1 };
      const text = obj.getComponent("Component.Text") as Text | null;
      if (text) text.size = textSize;
      if (button.interactable) {
        button.interactable.targetingMode = 3;
      }
    }
    this.buttons.set(name, button);
    if (content) this.contents.set(name, content);
    this.highlightedButtons.set(name, name === "FieldLinesButton");
    this.dimmedButtons.set(name, false);
    button.onTriggerUp.add(() => this.dispatch(name));
  }

  private buildSlider(host: SceneObject): void {
    const obj = findDescendant(host, "FrequencySlider");
    if (!obj) {
      print("[EigenField][Deck] ERROR missing FrequencySlider");
      return;
    }
    obj.getTransform().setLocalPosition(new vec3(SLIDER_CENTER_X, SLIDER_Y, 0.16));
    this.sliderObj = obj;
    let slider = obj.getComponent(Slider.getTypeName()) as Slider | null;
    if (!slider) {
      slider = obj.createComponent(Slider.getTypeName()) as Slider;
      slider.setThemeOverride("System3");
      slider.size = new vec3(SLIDER_WIDTH_CM, 2.4, 1.0);
      slider.initialize();
      if (slider.interactable) {
        InteractionManager.getInstance().refreshInteractable(slider.interactable);
      }
    }
    this.sliderComp = slider;

    // UIKit 4.0 Slider: onKnobMoved fires during live drag while isDragging is true;
    // onValueChange fires on release commit (isDragging is false).
    this.sliderEvent = bindEvent(slider as unknown as object, ["onKnobMoved"], (value: unknown) => {
      if (this.pushing || typeof value !== "number") return;
      if (!slider || !slider.isDragging) return;
      if (!this.sliderGrabActive) {
        this.sliderGrabActive = true;
        if (this.handlers) this.handlers.onSliderGrab();
      }
      this.t = clamp01(value);
      if (this.handlers) this.handlers.onSlider(this.t, false);
    });

    bindEvent(slider as unknown as object, ["onTriggerDown", "onTriggerStart"], () => {
      if (this.pushing) return;
      this.sliderGrabActive = true;
      if (this.handlers) this.handlers.onSliderGrab();
    });

    bindEvent(slider as unknown as object, ["onValueChange", "onValueChanged"], (value: unknown) => {
      if (this.pushing || typeof value !== "number") return;
      this.t = clamp01(value);
      if (slider && slider.isDragging) {
        if (this.handlers) this.handlers.onSlider(this.t, false);
        return;
      }
      this.sliderGrabActive = false;
      if (this.releaseCheckEvent) this.releaseCheckEvent.enabled = false;
      if (this.handlers) this.handlers.onSlider(this.t, true);
    });

    // Fallback when a grab ends at the exact starting value (where writeCurrentValue skips onValueChange).
    const scheduleReleaseFallback = () => {
      if (!this.sliderGrabActive || !this.releaseCheckEvent) return;
      this.releaseCheckEvent.enabled = true;
      this.releaseCheckEvent.reset(0);
    };
    bindEvent(slider as unknown as object, ["onTriggerUp"], scheduleReleaseFallback);
    bindEvent(slider as unknown as object, ["onTriggerEndOutside"], scheduleReleaseFallback);
    bindEvent(slider as unknown as object, ["onTriggerCanceled"], scheduleReleaseFallback);

    if (this.sliderEvent === "") print("[EigenField][Deck] WARN slider event unbound; polling value");
  }

  private finishPendingSliderRelease(): void {
    if (!this.sliderGrabActive) return;
    if (this.sliderComp && this.sliderComp.isDragging) return;
    this.sliderGrabActive = false;
    if (this.sliderComp) this.t = clamp01(this.sliderComp.knobValue);
    if (this.handlers) this.handlers.onSlider(this.t, true);
  }

  private buildSwitch(host: SceneObject): void {
    let obj = findDescendant(host, "FieldModeSwitch");
    if (!obj) {
      print("[EigenField][Deck] ERROR FieldModeSwitch missing; expected at (-10, -1.75, 0.16)");
      obj = createChildSceneObjectWithParentLayer("FieldModeSwitch", host);
      obj.getTransform().setLocalRotation(quat.quatIdentity());
      obj.getTransform().setLocalScale(vec3.one());
    }
    obj.getTransform().setLocalPosition(new vec3(SLIDER_CENTER_X, SLIDER_Y, 0.2));
    this.switchObj = obj;
    let sw = obj.getComponent(Switch.getTypeName()) as Switch | null;
    if (!sw) {
      sw = obj.createComponent(Switch.getTypeName()) as Switch;
      sw.setThemeOverride("System3");
      sw.size = new vec3(6.5, 2.4, 0.25);
      sw.initialize();
    }
    this.switchComp = sw;
    const bound = bindEvent(sw as unknown as object, ["onValueChange", "onToggle", "onSwitch"], (value: unknown) => {
      if (this.pushing) return;
      const isB = sw ? sw.isOn : value === true || value === 1;
      if (this.handlers) this.handlers.onFieldMode(isB);
    });
    if (bound === "") print("[EigenField][Deck] WARN switch_unbound");
    obj.enabled = true;
  }

  private buildReadout(host: SceneObject): void {
    let obj = findDescendant(host, "FrequencyReadout");
    if (!obj) {
      obj = createChildSceneObjectWithParentLayer("FrequencyReadout", host);
      obj.getTransform().setLocalRotation(quat.quatIdentity());
      obj.getTransform().setLocalScale(vec3.one());
    }
    obj.getTransform().setLocalPosition(new vec3(0, 0.2, 0.24));
    let text = obj.getComponent("Component.Text") as Text | null;
    if (!text) text = obj.createComponent("Component.Text") as Text;
    text.size = 30;
    text.depthTest = true;
    text.horizontalAlignment = HorizontalAlignment.Center;
    text.verticalAlignment = VerticalAlignment.Center;
    if (text.textFill) text.textFill.color = paletteColor("CRISP_WHITE");
    text.text = "";
    this.readout = text;
  }

  private buildTicks(): void {
    if (!this.sliderObj) return;
    const fmin = SCIENCE.PLATE_HZ[0];
    const fmax = SCIENCE.PLATE_HZ[1];
    const span = Math.log(fmax / fmin);
    for (let i = 0; i < PLATE_MODES.length; i++) {
      const md = PLATE_MODES[i];
      const isHero = md.n === SCIENCE.CHALLENGES.heroMode[0] && md.m === SCIENCE.CHALLENGES.heroMode[1];
      const name = "ModeTick_" + (i < 10 ? "0" : "") + i;
      let tick = findDescendant(this.sliderObj, name);
      if (!tick) {
        tick = createChildSceneObjectWithParentLayer(name, this.sliderObj);
        const t = Math.log(md.fHz / fmin) / span;
        tick.getTransform().setLocalPosition(new vec3((t - 0.5) * SLIDER_WIDTH_CM, 0.98, 0.08));
        let text = tick.getComponent("Component.Text") as Text | null;
        if (!text) text = tick.createComponent("Component.Text") as Text;
        text.size = isHero ? 32 : 28;
        text.depthTest = true;
        text.horizontalAlignment = HorizontalAlignment.Center;
        text.verticalAlignment = VerticalAlignment.Center;
        text.text = isHero ? "◆" : "|";
        if (text.textFill) {
          text.textFill.color = isHero ? paletteColor("SOLAR_AMBER") : paletteColor("LUMINOUS_EMERALD");
        }
      }
      tick.enabled = false;
      this.ticks.push(tick);
    }
  }

  private dispatch(name: string): void {
    const h = this.handlers;
    if (!h) return;
    if (name === "RecalibrateButton") h.onRecalibrate();
    else if (name === "FieldLinesButton") h.onInstrument("FIELD_LINES");
    else if (name === "WaveTankButton") h.onInstrument("WAVE_TANK");
    else if (name === "ChladniPlateButton") h.onInstrument("CHLADNI_PLATE");
    else if (name === "SweepModeButton") h.onSweep();
    else if (name === "FlipPolarityButton") h.onFlip();
    else if (name === "ResetFieldButton") h.onReset();
    else if (name === "StartChallengeButton") h.onStartChallenge();
  }

  private style(name: string, style: "Primary" | "Secondary"): void {
    const button = this.buttons.get(name);
    if (!button) return;
    const active = style === "Primary";
    this.highlightedButtons.set(name, active);
    try {
      button.setVariant({ theme: "System3", shape: "Rectangle", style: style });
    } catch (_err) {
      print("[EigenField][Deck] WARN setVariant once-only");
    }
    if (
      name === "FieldLinesButton" ||
      name === "WaveTankButton" ||
      name === "ChladniPlateButton" ||
      name === "SweepModeButton"
    ) {
      button.isOn = active;
    }
    this.applyButtonVisualState(name);
  }

  private applyButtonVisualState(name: string): void {
    const active = this.highlightedButtons.get(name) === true;
    const dimmed = this.dimmedButtons.get(name) === true && !active;
    const content = this.contents.get(name);
    if (content) {
      content.opacity = dimmed ? 0.48 : 1.0;
      content.useTextColorOverride = true;
      content.textColorOverride = active
        ? name === "SweepModeButton"
          ? paletteColor("LUMINOUS_EMERALD")
          : paletteColor("ELECTRIC_CYAN")
        : name === "StartChallengeButton" && !dimmed
          ? paletteColor("LUMINOUS_EMERALD")
          : name === "RecalibrateButton"
            ? paletteColor("CRISP_WHITE", 0.85)
            : paletteColor("CRISP_WHITE");
    }
    const button = this.buttons.get(name);
    if (!button) return;
    const text = button.getSceneObject().getComponent("Component.Text") as Text | null;
    if (text && text.textFill) {
      const col = active
        ? name === "SweepModeButton"
          ? paletteColor("LUMINOUS_EMERALD")
          : paletteColor("ELECTRIC_CYAN")
        : name === "StartChallengeButton" && !dimmed
          ? paletteColor("LUMINOUS_EMERALD")
          : paletteColor("CRISP_WHITE", dimmed ? 0.48 : 1.0);
      text.textFill.color = col;
    }
  }

  private writeSliderValue(t: number): void {
    if (!this.sliderObj) return;
    const slider = this.sliderComp ?? (this.sliderObj.getComponent(Slider.getTypeName()) as Slider | null);
    if (!slider) return;
    slider.resetToValue(t);
  }

  private pollSlider(): void {
    if (!this.sliderObj || this.pushing) return;
    const slider = this.sliderComp ?? (this.sliderObj.getComponent(Slider.getTypeName()) as Slider | null);
    if (!slider) return;
    const v = slider.currentValue;
    if (typeof v !== "number" || v === this.t) return;
    this.t = clamp01(v);
    if (this.handlers) this.handlers.onSlider(this.t, !slider.isDragging);
  }

  private applyReadout(text: string, fault: boolean): void {
    if (!this.readout) return;
    if (this.readout.textFill) {
      this.readout.textFill.color = fault ? paletteColor("CORAL_FAULT") : paletteColor("CRISP_WHITE");
    }
    this.readout.text = text;
  }
}
