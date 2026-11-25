// Assets/Scripts/FrequencySliceController.ts
// F-05, F-05.2, F-04.2. Slider law, detent spring, sweep, and the five voice/button handlers.
// No UIKit import. Transcripts are function locals and are never stored.

import { EigenFieldSession } from "./EigenFieldSession";
import { EigenFieldControlStripUI, DeckHandlers } from "./EigenFieldControlStripUI";
import { ChallengeController } from "./ChallengeController";
import { CalibrationStandInController } from "./CalibrationStandInController";
import { WaveguideErgonomicsManager } from "./WaveguideErgonomicsManager";
import { SpatialHarmonicAudioController } from "./SpatialHarmonicAudioController";
import { CriticalSpring1D, MOTION, findInScene } from "./EigenFieldShared";
import { SCIENCE } from "./core/constants";
import { PLATE_MODES, snapToDetent, modeAmplitudes } from "./core/plate";
import type { FieldMode, Instrument } from "./core/types";

interface GridView {
  instrument: Instrument;
  fieldMode: FieldMode;
  frequencyHz: number;
  dominantMode: [number, number];
  modeAmplitudes: Float32Array;
  baffleEnabled: boolean;
}

const SWEEP_TRAVEL_S = 12;
const SWEEP_HOLD_S = 1.5;

@component
export class FrequencySliceController extends BaseScriptComponent {
  private session: EigenFieldSession | null = null;
  private strip: EigenFieldControlStripUI | null = null;
  private challenge: ChallengeController | null = null;
  private comfort: WaveguideErgonomicsManager | null = null;
  private audioBank: SpatialHarmonicAudioController | null = null;
  private bound = false;
  private bindAttempts = 0;
  private useFrameClock = false;
  private publishing = false;
  private instrument: Instrument = "FIELD_LINES";
  private fieldMode: FieldMode = "E";
  private hz: number = SCIENCE.PLATE_HZ[0];
  private dragging = false;
  private detent = false;
  private sweeping = false;
  private sweepU = 0;
  private sweepHold = 0;
  private sweepHz = 0;
  private voiceNoted = false;
  private pendingVoiceOffBanner = false;
  // Verified from CLAD specs-asr skill: "Internet required (streaming transcription)" (D13).
  private asrOnDevice: "yes" | "no" | "unconfirmed" = "no";
  private readonly spring = new CriticalSpring1D(SCIENCE.PLATE_HZ[0], MOTION.RESPONSE_S);
  private readonly amps = new Float32Array(PLATE_MODES.length);
  private readonly handlers: DeckHandlers = {
    onRecalibrate: () => this.onRecalibrate(),
    onInstrument: (instrument) => this.onInstrument(instrument),
    onFieldMode: (isB) => this.onFieldMode(isB),
    onSlider: (t, released) => this.onSlider(t, released),
    onSliderGrab: () => this.onSliderGrab(),
    onSweep: () => this.onSweep(),
    onFlip: () => this.onFlip(),
    onReset: () => this.onReset(),
    onStartChallenge: () => this.onStartChallenge(),
  };

  public isSweeping(): boolean {
    return this.sweeping;
  }

  public getPresentedHz(): number {
    return this.hz;
  }

  public getAsrOnDevice(): "yes" | "no" | "unconfirmed" {
    return this.asrOnDevice;
  }

  /** Programmatic slider entry (used by LEAF Scenario3_ChladniEigenmodeSweep). */
  public setSliderFrequency(hz: number): void {
    this.onSlider(this.toT(hz), true);
  }

  /** In-process voice command twin entry (used by AsrModule and LEAF Scenario4_VoiceAndButtonParity). */
  public handleTranscript(rawPhrase: string): boolean {
    const heard = rawPhrase.trim().toLowerCase();
    if (heard === "calibrate" || heard === "recalibrate") this.onRecalibrate();
    else if (heard === "sweep mode") this.onSweep();
    else if (heard === "flip polarity") this.onFlip();
    else if (heard === "reset field") this.onReset();
    else if (heard === "start challenge") this.onStartChallenge();
    else return false;
    print("[EigenField][Voice] command_accepted");
    return true;
  }

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
    this.createEvent("UpdateEvent").bind(() => {
      this.onUpdate();
    });
  }

  private onStart(): void {
    this.session = EigenFieldSession.instance;
    if (this.session) {
      this.session.addStepListener((dtS) => this.onSim(dtS));
      this.session.addStateListener(() => this.onSessionState());
    } else {
      this.useFrameClock = true;
      print("[EigenField][Frequency] ERROR EigenFieldSession.instance is null");
    }
    this.tryBind();
    this.startAsr();
    print("[EigenField][Frequency] lens_started");
  }

  private onUpdate(): void {
    if (!this.bound) this.tryBind();
    if (this.useFrameClock) this.onSim(getDeltaTime());
  }

  private tryBind(): void {
    if (this.bound) return;
    this.bindAttempts += 1;
    const deck = findInScene("ControlDeckFrame");
    const root = findInScene("EigenFieldRoot");
    const bank = findInScene("SpatialAudioBank");
    if (deck) this.strip = deck.getComponent(EigenFieldControlStripUI.getTypeName()) as EigenFieldControlStripUI;
    if (root) {
      this.challenge = root.getComponent(ChallengeController.getTypeName()) as ChallengeController;
      this.comfort = root.getComponent(WaveguideErgonomicsManager.getTypeName()) as WaveguideErgonomicsManager;
    }
    if (bank) {
      this.audioBank = bank.getComponent(SpatialHarmonicAudioController.getTypeName()) as SpatialHarmonicAudioController;
    }
    if (this.strip && this.strip.isReady()) {
      this.strip.setHandlers(this.handlers);
      this.bound = true;
      this.refreshChrome();
      this.publishHz(this.hz, false);
      if (this.pendingVoiceOffBanner) {
        this.pendingVoiceOffBanner = false;
        this.strip.holdReadout("Voice off: every command has a button", 4, false);
      }
    } else if (this.bindAttempts === 30) {
      print("[EigenField][Frequency] ERROR deck UI not ready");
    }
  }

  public onRecalibrate(): void {
    const root = findInScene("EigenFieldRoot");
    const cal = root ? (root.getComponent(CalibrationStandInController.getTypeName()) as CalibrationStandInController) : null;
    if (cal && typeof cal.calibrateWorkbench === "function") cal.calibrateWorkbench("STAND_IN");
    else {
      if (this.session) this.session.setCalibrated("STAND_IN");
      print("[EigenField][Frequency] WARN CalibrationStandInController missing; used session fallback");
    }
    print("[EigenField][Frequency] command=CALIBRATE");
  }

  public onInstrument(instrument: Instrument): void {
    const prev = this.instrument;
    this.instrument = instrument;
    this.stopSweep("instrument");
    this.detent = false;
    if (prev !== instrument && this.challenge) {
      this.challenge.onInstrumentSwitched(instrument);
    }
    if (this.session) this.session.setInstrument(instrument);
    if (instrument === "CHLADNI_PLATE") this.adoptHz(SCIENCE.PLATE_HZ[0]);
    else if (instrument === "WAVE_TANK") this.adoptHz(SCIENCE.CHALLENGES.doubleSlitHz);
    this.refreshChrome();
    print("[EigenField][Frequency] instrument=" + instrument);
  }

  public onFieldMode(isB: boolean): void {
    if (this.instrument !== "FIELD_LINES") return;
    this.fieldMode = isB ? "B" : "E";
    if (this.session) this.session.setFieldMode(this.fieldMode);
    this.refreshChrome();
    print("[EigenField][Frequency] fieldMode=" + this.fieldMode);
  }

  public onSliderGrab(): void {
    if (this.frequencyLocked()) {
      this.scope("Frequency is fixed for this challenge");
      return;
    }
    this.dragging = true;
    this.detent = false;
    this.spring.jumpTo(this.hz);
    this.stopSweep("grab");
  }

  public onSlider(t: number, released: boolean): void {
    if (this.frequencyLocked()) {
      this.scope("Frequency is fixed for this challenge");
      if (this.strip) this.strip.setNormalized(this.toT(this.hz));
      return;
    }
    const raw = this.fromT(t);
    if (!released) {
      this.dragging = true;
      this.detent = false;
      this.spring.jumpTo(raw);
      this.publishHz(raw, false);
      return;
    }
    this.dragging = false;
    if (this.instrument !== "CHLADNI_PLATE") {
      this.publishHz(raw, false);
      return;
    }
    const snap = snapToDetent(raw);
    if (snap.snapped) {
      this.spring.jumpTo(raw);
      this.spring.retarget(snap.fHz);
      this.detent = true;
      this.publishHz(raw, false);
      if (this.audioBank) this.audioBank.playDetentClick();
      const mode = PLATE_MODES[snap.modeIndex];
      print("[EigenField][Frequency] detent_snapped to=" + mode.fHz.toFixed(1) + " mode=(" + mode.n + "," + mode.m + ")");
    } else {
      this.detent = false;
      this.publishHz(raw, false);
    }
  }

  public onSweep(): void {
    if (this.instrument === "FIELD_LINES") {
      if (this.strip) this.strip.setSweepHighlighted(false);
      this.scope("Sweep works on Tank and Plate");
      return;
    }
    if (this.frequencyLocked()) {
      if (this.strip) this.strip.setSweepHighlighted(false);
      this.scope("Frequency is fixed for this challenge");
      return;
    }
    if (this.sweeping) {
      this.stopSweep("toggle");
      return;
    }
    this.detent = false;
    this.sweeping = true;
    this.sweepU = this.toT(this.hz);
    this.sweepHz = this.hz;
    this.sweepHold = 0;
    if (this.strip) this.strip.setSweepHighlighted(true);
    print("[EigenField][Frequency] sweep_started");
  }

  public onFlip(): void {
    if (this.instrument === "CHLADNI_PLATE") {
      this.scope("Flip works on Field and Tank");
      return;
    }
    if (this.session) this.session.flipPolarity();
    print("[EigenField][Frequency] command=FLIP");
  }

  public onReset(): void {
    const keep = this.instrument;
    this.stopSweep("reset");
    this.detent = false;
    this.dragging = false;
    if (this.session) {
      this.session.resetField();
      this.session.setInstrument(keep);
      this.session.setBaffle(false);
      if (keep === "FIELD_LINES") this.session.setFieldMode("E");
    }
    this.fieldMode = "E";
    this.instrument = keep;
    if (keep === "WAVE_TANK") this.adoptHz(SCIENCE.CHALLENGES.doubleSlitHz);
    else if (keep === "CHLADNI_PLATE") this.adoptHz(SCIENCE.PLATE_HZ[0]);
    if (this.challenge) this.challenge.resetFromDeck();
    this.refreshChrome();
    print("[EigenField][Frequency] command=RESET");
  }

  public onStartChallenge(): void {
    if (this.instrument === "FIELD_LINES") {
      this.scope("Challenges run on Tank and Plate");
      return;
    }
    if (!this.challenge) {
      print("[EigenField][Frequency] ERROR ChallengeController missing");
      return;
    }
    this.stopSweep("challenge");
    this.detent = false;
    this.challenge.startFromDeck(this.instrument);
    print("[EigenField][Frequency] command=START");
  }

  private onSim(dtS: number): void {
    const dt = dtS < 0 ? 0 : dtS > 0.1 ? 0.1 : dtS;
    if (this.sweeping) this.advanceSweep(dt);
    if (this.detent) {
      const v = this.spring.step(dt);
      this.publishHz(v, false);
      if (this.spring.isSettled(0.05, 0.5)) {
        this.detent = false;
        this.publishHz(this.spring.target, true);
      }
    }
  }

  private advanceSweep(dt: number): void {
    if (this.dragging) {
      this.stopSweep("grab");
      return;
    }
    if (this.sweepHold > 0) {
      this.sweepHold -= dt;
      return;
    }
    const prev = this.sweepHz;
    this.sweepU += dt / SWEEP_TRAVEL_S;
    if (this.sweepU >= 1) {
      this.sweepU = 1;
      this.publishHz(this.fromT(1), false);
      this.stopSweep("end");
      return;
    }
    const next = this.fromT(this.sweepU);
    if (this.instrument === "CHLADNI_PLATE") {
      for (let i = 0; i < PLATE_MODES.length; i++) {
        const mf = PLATE_MODES[i].fHz;
        if (prev < mf && next >= mf) {
          this.sweepU = this.toT(mf);
          this.sweepHz = mf;
          this.sweepHold = SWEEP_HOLD_S;
          this.publishHz(mf, true);
          return;
        }
      }
    }
    this.sweepHz = next;
    this.publishHz(next, false);
  }

  private stopSweep(reason: string): void {
    if (!this.sweeping && reason !== "reset") {
      if (this.strip) this.strip.setSweepHighlighted(false);
      return;
    }
    const was = this.sweeping;
    this.sweeping = false;
    this.sweepHold = 0;
    if (this.strip) this.strip.setSweepHighlighted(false);
    if (was) print("[EigenField][Frequency] sweep_stopped reason=" + reason);
  }

  private publishHz(hz: number, snapped: boolean): void {
    this.hz = hz;
    this.spring.target = this.detent ? this.spring.target : hz;
    if (!this.detent) this.spring.jumpTo(hz);
    this.publishing = true;
    try {
      if (this.session) this.session.setFrequency(hz);
    } finally {
      this.publishing = false;
    }
    // While actively dragging or sweeping off-detent, keep the grid 1:1 with the thumb;
    // once released inside a detent, EigenFieldSession.setFrequency holds exact mode resonance
    // while this.hz + the UI thumb glide via CriticalSpring1D (0.35 s, zeta = 1).
    if (this.dragging || !this.detent) {
      const effectiveHz = !this.dragging && snapped ? this.spring.target : hz;
      if (this.instrument !== "CHLADNI_PLATE" || this.dragging || !snapToDetent(effectiveHz).snapped) {
        this.writeGridHz(effectiveHz);
      } else {
        this.writeGridHz(snapToDetent(effectiveHz).fHz);
      }
    }
    if (this.strip) {
      this.strip.setNormalized(this.toT(hz));
      this.strip.setReadout(this.formatHz(hz));
    }
    if (snapped) {
      const snap = snapToDetent(hz);
      if (snap.snapped) {
        const mode = PLATE_MODES[snap.modeIndex];
        print("[EigenField][Frequency] frequency_set hz=" + mode.fHz.toFixed(1) + " mode=(" + mode.n + "," + mode.m + ")");
      }
    }
  }

  private adoptHz(hz: number): void {
    this.detent = false;
    this.spring.jumpTo(hz);
    this.publishHz(hz, false);
  }

  private onSessionState(): void {
    if (this.publishing) return;
    const g = this.grid();
    if (!g) return;
    let chromeDirty = false;
    if (g.instrument === "FIELD_LINES" || g.instrument === "WAVE_TANK" || g.instrument === "CHLADNI_PLATE") {
      if (g.instrument !== this.instrument) {
        this.instrument = g.instrument;
        chromeDirty = true;
      }
    }
    if (g.fieldMode === "E" || g.fieldMode === "B") {
      if (g.fieldMode !== this.fieldMode) {
        this.fieldMode = g.fieldMode;
        chromeDirty = true;
      }
    }
    if (chromeDirty) this.refreshChrome();
    if (!this.dragging && !this.detent && !this.sweeping && typeof g.frequencyHz === "number") {
      if (Math.abs(g.frequencyHz - this.hz) > 0.05) this.adoptHz(g.frequencyHz);
    }
  }

  private formatHz(hz: number): string {
    if (this.instrument === "FIELD_LINES") {
      return this.fieldMode === "B" ? "B field · ∇·B = 0" : "E field · ∇×E = 0";
    }
    if (this.instrument === "WAVE_TANK") {
      const rounded = Math.round(hz);
      const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      const lambdaCm = (SCIENCE.C_AIR_M_S * 100) / hz;
      return grouped + " Hz · λ " + lambdaCm.toFixed(1) + " cm";
    }
    const snap = snapToDetent(hz);
    if (snap.snapped) {
      const mode = PLATE_MODES[snap.modeIndex];
      const tag = mode.n === 2 && mode.m === 3 ? " ★" : mode.n === 1 && mode.m === 5 ? " 2×" : "";
      return hz.toFixed(1) + " Hz · (" + mode.n + "," + mode.m + ")" + tag;
    }
    return hz.toFixed(1) + " Hz";
  }

  private fromT(t: number): number {
    const band = this.band();
    const u = t < 0 ? 0 : t > 1 ? 1 : t;
    return band[0] * Math.pow(band[1] / band[0], u);
  }

  private toT(hz: number): number {
    const band = this.band();
    const clamped = hz < band[0] ? band[0] : hz > band[1] ? band[1] : hz;
    return Math.log(clamped / band[0]) / Math.log(band[1] / band[0]);
  }

  private band(): [number, number] {
    return this.instrument === "WAVE_TANK"
      ? [SCIENCE.TANK_HZ[0], SCIENCE.TANK_HZ[1]]
      : [SCIENCE.PLATE_HZ[0], SCIENCE.PLATE_HZ[1]];
  }

  private frequencyLocked(): boolean {
    return this.challenge !== null && this.challenge.isFrequencyLocked();
  }

  private refreshChrome(): void {
    if (!this.strip) return;
    this.strip.setInstrumentHighlight(this.instrument);
    this.strip.setFieldModeVisible(this.instrument === "FIELD_LINES");
    this.strip.setSliderVisible(this.instrument !== "FIELD_LINES");
    this.strip.setTicksVisible(this.instrument === "CHLADNI_PLATE");
    this.strip.setSwitchIsB(this.fieldMode === "B");
    this.strip.setDimmed("SweepModeButton", this.instrument === "FIELD_LINES");
    this.strip.setDimmed("FlipPolarityButton", this.instrument === "CHLADNI_PLATE");
    this.strip.setDimmed("StartChallengeButton", this.instrument === "FIELD_LINES");
    this.strip.setReadout(this.formatHz(this.hz));
  }

  private scope(message: string): void {
    const flash = this.comfort ? this.comfort.allowContactFlash(getTime()) : false;
    if (this.strip) this.strip.holdReadout(message, 3, flash);
    print("[EigenField][Frequency] inactive " + message);
  }

  private grid(): GridView | null {
    return this.session ? this.session.grid : null;
  }

  private writeGridHz(hz: number): void {
    const g = this.grid();
    if (!g) return;
    g.frequencyHz = hz;
    if (this.instrument !== "CHLADNI_PLATE") return;
    const idx = modeAmplitudes(hz, this.amps);
    void idx;
    if (g.modeAmplitudes && g.modeAmplitudes.length === this.amps.length) g.modeAmplitudes.set(this.amps);
    const snap = snapToDetent(hz);
    g.dominantMode[0] = snap.snapped ? PLATE_MODES[snap.modeIndex].n : PLATE_MODES[idx].n;
    g.dominantMode[1] = snap.snapped ? PLATE_MODES[snap.modeIndex].m : PLATE_MODES[idx].m;
  }

  private startAsr(): void {
    // Verified against CLAD specs-asr skill + Support/StudioLib.d.ts:
    // AsrModule.AsrTranscriptionOptions.create() exposes onTranscriptionUpdateEvent & onTranscriptionErrorEvent;
    // ASR requires internet streaming (asrOnDevice = "no").
    let asrModule: AsrModule | null = null;
    try {
      asrModule = require("LensStudio:AsrModule") as AsrModule;
    } catch (_err) {
      this.voiceOff("require_failed");
      return;
    }
    if (!asrModule || typeof asrModule.startTranscribing !== "function") {
      this.voiceOff("api_shape");
      return;
    }
    if (typeof AsrModule === "undefined" || !AsrModule.AsrTranscriptionOptions) {
      this.voiceOff("options_unavailable");
      return;
    }
    try {
      const options = AsrModule.AsrTranscriptionOptions.create();
      options.silenceUntilTerminationMs = 1000;
      options.mode = AsrModule.AsrMode.HighAccuracy;
      options.onTranscriptionUpdateEvent.add((ev: AsrModule.TranscriptionUpdateEvent) => {
        if (!ev || ev.isFinal !== true) return;
        const localPhrase = typeof ev.text === "string" ? ev.text : "";
        this.handleTranscript(localPhrase);
      });
      options.onTranscriptionErrorEvent.add((code: AsrModule.AsrStatusCode) => {
        this.voiceOff("asr_status_" + String(code));
      });
      asrModule.startTranscribing(options);
      print("[EigenField][Voice] asr_started on_device=" + this.asrOnDevice);
    } catch (_err) {
      this.voiceOff("start_failed");
    }
  }

  private voiceOff(reason: string): void {
    if (this.voiceNoted) return;
    this.voiceNoted = true;
    if (this.strip && this.strip.isReady()) {
      this.strip.holdReadout("Voice off: every command has a button", 4, false);
    } else {
      this.pendingVoiceOffBanner = true;
    }
    print("[EigenField][Voice] mic_unavailable reason=" + reason);
  }
}
