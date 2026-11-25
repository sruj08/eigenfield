/**
 * EigenFieldSession (E-01, E-02, E-03, R-03, ADR-0001)
 * One instance on EigenFieldRoot. Fixed 60 Hz clock, at most 4 sub-steps per frame.
 * Peer lookups and listener registration happen inside OnStartEvent.
 * __testPlaceToken writes E-02 and the token SceneObject in the same call.
 */
import { SCIENCE } from "./core/constants";
import { ChallengeEngine } from "./core/challenges";
import type { ChallengeId } from "./core/challenges";
import { explain } from "./core/explainer";
import { PLATE_MODES, modeAmplitudes, snapToDetent } from "./core/plate";
import { doubleSlitScore, levitationRatio } from "./core/tank";
import type { FieldMode, Instrument, Source } from "./core/types";

export type TokenId = "A" | "B";
export type CalibrationMode = "STAND_IN" | "WORLD_QUERY";
export type ProbeReading = "STILL" | "SPINNING" | undefined;

export interface WorkbenchAnchorState {
  anchorId: string;
  originCm: vec3;
  deskCm: vec2;
  fieldRegionCm: vec2;
  isCalibrated: boolean;
  calibrationMode: CalibrationMode;
}

export interface MultipoleEmitterNode {
  nodeId: TokenId;
  positionLocalCm: vec3;
  strength: number;
  phaseRad: number;
  polarity: "SOURCE" | "SINK";
  isGrabbed: boolean;
}

export interface EigenFieldGridState {
  instrument: Instrument;
  fieldMode: FieldMode;
  frequencyHz: number;
  dominantMode: [number, number];
  modeAmplitudes: Float32Array;
  qFactor: number;
  lockFraction: number;
  baffleEnabled: boolean;
  challenge: { id: 0 | ChallengeId; stars: 0 | 1 | 2 | 3; elapsedS: number };
}

const MAX_SUBSTEPS = 4;
const BAFFLE_MIN_Z_CM = 2.5;
const ROOT_WORLD = new vec3(0, -35, -95);

@component
export class EigenFieldSession extends BaseScriptComponent {
  static instance: EigenFieldSession | null = null;

  readonly anchor: WorkbenchAnchorState = {
    anchorId: "EigenFieldRoot",
    originCm: new vec3(0, -35, -95),
    deskCm: new vec2(80, 60),
    fieldRegionCm: new vec2(SCIENCE.FIELD_REGION_CM[0], SCIENCE.FIELD_REGION_CM[1]),
    isCalibrated: false,
    calibrationMode: "STAND_IN",
  };

  readonly tokens: MultipoleEmitterNode[] = [
    { nodeId: "A", positionLocalCm: new vec3(-8, 1, 0), strength: 1, phaseRad: 0, polarity: "SOURCE", isGrabbed: false },
    { nodeId: "B", positionLocalCm: new vec3(8, 1, 0), strength: -1, phaseRad: 0, polarity: "SINK", isGrabbed: false },
  ];

  readonly sources: Source[] = [
    { x: -8, z: 0, strength: 1, phaseRad: 0 },
    { x: 8, z: 0, strength: -1, phaseRad: 0 },
  ];

  readonly grid: EigenFieldGridState = {
    instrument: "FIELD_LINES",
    fieldMode: "E",
    frequencyHz: SCIENCE.PLATE_HZ[0],
    dominantMode: [1, 2],
    modeAmplitudes: new Float32Array(PLATE_MODES.length),
    qFactor: SCIENCE.Q,
    lockFraction: 0,
    baffleEnabled: false,
    challenge: { id: 0, stars: 0, elapsedS: 0 },
  };

  explanation = "";

  private readonly stepListeners: Array<(dtS: number, tSimS: number) => void> = [];
  private readonly stateListeners: Array<() => void> = [];
  private readonly engine = new ChallengeEngine();
  private readonly dtS = 1 / SCIENCE.SIM_HZ;
  private accumulatorS = 0;
  private tSimS = 0;
  private droppedSteps = 0;
  private lastDropLogSimS = -10;
  private challengeRunning = false;
  private probe: ProbeReading = undefined;
  private probeLocalCm: vec3 = new vec3(0, 1.5, -8);
  private readonly savedStrength: number[] = [1, -1];
  private readonly tokenMuted: boolean[] = [false, false];
  private plateApi: { getLockFraction(): number; reseedGrains(): void } | null = null;
  private tokenObjects: Array<SceneObject | null> = [null, null];
  private baffleObj: SceneObject | null = null;
  private collectorObj: SceneObject | null = null;
  private dropletObj: SceneObject | null = null;
  private probeObj: SceneObject | null = null;
  private presentationReady = false;

  onAwake(): void {
    EigenFieldSession.instance = this;
    this.refreshExplanation();
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
  }

  addStepListener(fn: (dtS: number, tSimS: number) => void): void {
    this.stepListeners.push(fn);
  }

  addStateListener(fn: () => void): void {
    this.stateListeners.push(fn);
  }

  getDroppedStepCount(): number {
    return this.droppedSteps;
  }

  getSimTimeS(): number {
    return this.tSimS;
  }

  getProbeLocalCm(): vec3 {
    return this.probeLocalCm;
  }

  setProbePosition(xCm: number, zCm: number): void {
    const halfX = SCIENCE.FIELD_REGION_CM[0] * 0.5;
    const halfZ = SCIENCE.FIELD_REGION_CM[1] * 0.5;
    const x = xCm < -halfX ? -halfX : xCm > halfX ? halfX : xCm;
    const z = zCm < -halfZ ? -halfZ : zCm > halfZ ? halfZ : zCm;
    this.probeLocalCm = new vec3(x, 1.5, z);
    if (this.probeObj) {
      this.probeObj.getTransform().setLocalPosition(this.probeLocalCm);
    }
  }

  setCalibrated(mode: CalibrationMode): void {
    this.anchor.isCalibrated = true;
    this.anchor.calibrationMode = mode;
    this.sceneObject.getTransform().setWorldPosition(ROOT_WORLD);
    this.sceneObject.getTransform().setWorldRotation(quat.quatIdentity());
    this.notify();
  }

  setInstrument(i: Instrument): void {
    this.grid.instrument = i;
    if (i !== "FIELD_LINES") {
      this.probe = undefined;
    }
    this.setFrequency(this.grid.frequencyHz);
  }

  setFieldMode(m: FieldMode): void {
    this.grid.fieldMode = m;
    this.notify();
  }

  setFrequency(fHz: number): void {
    const g = this.grid;
    const band = g.instrument === "WAVE_TANK" ? SCIENCE.TANK_HZ : SCIENCE.PLATE_HZ;
    let f = fHz < band[0] ? band[0] : fHz > band[1] ? band[1] : fHz;
    if (g.instrument === "CHLADNI_PLATE") {
      const snapped = snapToDetent(f);
      f = snapped.fHz;
      const idx = modeAmplitudes(f, g.modeAmplitudes);
      g.dominantMode = [PLATE_MODES[idx].n, PLATE_MODES[idx].m];
    }
    g.frequencyHz = f;
    this.notify();
  }

  flipPolarity(): void {
    if (this.grid.instrument === "WAVE_TANK") {
      let phase = this.tokens[1].phaseRad + Math.PI;
      if (phase > Math.PI) phase -= 2 * Math.PI;
      this.setPhase(1, phase);
    } else {
      this.setStrength(1, -this.tokens[1].strength);
    }
    this.notify();
  }

  resetField(): void {
    this.stopChallenge();
    const g = this.grid;
    g.challenge.id = 0;
    g.challenge.stars = 0;
    g.challenge.elapsedS = 0;
    g.fieldMode = "E";
    g.baffleEnabled = false;
    g.lockFraction = 0;
    this.tokenMuted[0] = false;
    this.tokenMuted[1] = false;
    this.savedStrength[0] = 1;
    this.savedStrength[1] = -1;
    this.writeToken(0, -8, 1, 0, true);
    this.writeToken(1, 8, 1, 0, true);
    this.setStrength(0, 1);
    this.setStrength(1, -1);
    this.setPhase(0, 0);
    this.setPhase(1, 0);
    this.probe = undefined;
    this.setProbePosition(0, -8);
    const fallback = g.instrument === "WAVE_TANK" ? SCIENCE.TANK_HZ[0] : SCIENCE.PLATE_HZ[0];
    this.setFrequency(fallback);
  }

  setBaffle(enabled: boolean): void {
    this.grid.baffleEnabled = enabled;
    this.notify();
  }

  /** D6. Mute stores the current strength and writes 0. Unmute restores it. */
  setTokenMuted(id: TokenId, muted: boolean): void {
    this.applyMute(id === "A" ? 0 : 1, muted);
    this.notify();
  }

  /** Live plate lock. Falls back to the last value the plate wrote on `grid`. */
  getLockFraction(): number {
    return this.plateApi ? this.plateApi.getLockFraction() : this.grid.lockFraction;
  }

  /** Reseeds the plate `GrainField`. No-op until `CymaticMeshGenerator` has bound itself. */
  reseedGrains(): void {
    if (this.plateApi) this.plateApi.reseedGrains();
  }

  /** Called from `CymaticMeshGenerator.onStart`. */
  bindPlate(plate: { getLockFraction(): number; reseedGrains(): void }): void {
    this.plateApi = plate;
  }

  getProbeReading(): ProbeReading {
    return this.probe;
  }

  startChallenge(id: ChallengeId): void {
    this.resetField();
    const g = this.grid;
    if (id === 1) {
      g.instrument = "WAVE_TANK";
      this.writeToken(0, -12, 1, 0, true);
      this.writeToken(1, 7, 1, 5, true);
      this.setStrength(0, 1);
      this.setStrength(1, 1);
      this.setPhase(0, 0);
      this.setPhase(1, 0);
      this.setFrequency(SCIENCE.CHALLENGES.levitationHz);
    } else if (id === 2) {
      g.instrument = "WAVE_TANK";
      g.baffleEnabled = true;
      this.writeToken(0, 0, 1, 10, true);
      this.writeToken(1, 16, 1, 12, true);
      this.setStrength(0, 1);
      this.applyMute(1, true);
      this.setPhase(0, 0);
      this.setPhase(1, 0);
      this.setFrequency(SCIENCE.CHALLENGES.doubleSlitHz);
    } else {
      g.instrument = "CHLADNI_PLATE";
      this.setFrequency(g.frequencyHz);
    }
    g.challenge.id = id;
    this.engine.start(id, this.tSimS);
    this.challengeRunning = true;
    this.notify();
  }

  setTokenPosition(id: TokenId, xCm: number, zCm: number): void {
    const i = id === "A" ? 0 : 1;
    const halfX = SCIENCE.FIELD_REGION_CM[0] * 0.5;
    const halfZ = SCIENCE.FIELD_REGION_CM[1] * 0.5;
    let x = xCm < -halfX ? -halfX : xCm > halfX ? halfX : xCm;
    let z = zCm < -halfZ ? -halfZ : zCm > halfZ ? halfZ : zCm;
    if (this.grid.baffleEnabled && i === 0 && z < BAFFLE_MIN_Z_CM) z = BAFFLE_MIN_Z_CM;
    const other = this.tokens[1 - i].positionLocalCm;
    let dx = x - other.x;
    let dz = z - other.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 1e-6) {
      x = other.x + SCIENCE.HARD_SPHERE_CM;
      z = other.z;
    } else if (d < SCIENCE.HARD_SPHERE_CM) {
      const s = SCIENCE.HARD_SPHERE_CM / d;
      x = other.x + dx * s;
      z = other.z + dz * s;
    }
    if (this.grid.baffleEnabled && i === 0 && z < BAFFLE_MIN_Z_CM) z = BAFFLE_MIN_Z_CM;
    this.writeToken(i, x, this.tokens[i].positionLocalCm.y, z, true);
    this.notify();
  }

  /** LEAF only. Bypasses clamps. Moves the SceneObject in this call. */
  __testPlaceToken(id: TokenId, local: [number, number, number]): void {
    this.writeToken(id === "A" ? 0 : 1, local[0], local[1], local[2], true);
    this.notify();
  }

  /** Solver-only. Does not notify, so a curl change does not rebuild the ribbons. */
  setProbeReading(probe: ProbeReading): void {
    if (probe === this.probe) return;
    this.probe = probe;
    this.refreshExplanation();
  }

  private onStart(): void {
    this.tokenObjects[0] = this.findNamed("MultipoleToken_A");
    this.tokenObjects[1] = this.findNamed("MultipoleToken_B");
    this.baffleObj = this.findNamed("AcousticBaffleNode");
    this.collectorObj = this.findNamed("CollectorRing");
    this.dropletObj = this.findNamed("LevitationTarget");
    this.probeObj = this.findNamed("ParticleProbe");
    this.presentationReady = true;
    this.applyPresentation();
    this.createEvent("UpdateEvent").bind(() => {
      this.advance(getDeltaTime());
    });
    print("[EigenField][Session] simHz=" + SCIENCE.SIM_HZ + " maxSubSteps=" + MAX_SUBSTEPS);
  }

  private writeToken(i: number, x: number, y: number, z: number, moveObject: boolean): void {
    this.tokens[i].positionLocalCm = new vec3(x, y, z);
    this.sources[i].x = x;
    this.sources[i].z = z;
    if (moveObject && this.tokenObjects[i]) {
      this.tokenObjects[i]!.getTransform().setLocalPosition(new vec3(x, y, z));
    }
  }

  private applyMute(i: number, muted: boolean): void {
    if (muted) {
      if (!this.tokenMuted[i]) {
        this.savedStrength[i] = this.tokens[i].strength;
        this.tokenMuted[i] = true;
      }
      this.setStrength(i, 0);
      return;
    }
    if (!this.tokenMuted[i]) return;
    this.tokenMuted[i] = false;
    const saved = this.savedStrength[i];
    this.setStrength(i, saved === 0 ? (i === 0 ? 1 : -1) : saved);
  }

  private setStrength(i: number, strength: number): void {
    this.tokens[i].strength = strength;
    this.tokens[i].polarity = strength >= 0 ? "SOURCE" : "SINK";
    this.sources[i].strength = strength;
  }

  private setPhase(i: number, phase: number): void {
    this.tokens[i].phaseRad = phase;
    this.sources[i].phaseRad = phase;
  }

  private advance(frameDtS: number): void {
    if (!this.anchor.isCalibrated || !(frameDtS > 0)) return;
    // Clamp pause/reload spikes so backgrounding Preview never triggers dropped-step storms.
    const dtWall = frameDtS > 0.25 ? this.dtS : frameDtS;
    const dt = this.dtS;
    const sum = this.accumulatorS + dtWall;
    const wanted = Math.floor(sum / dt + 1e-9);
    const run = wanted > MAX_SUBSTEPS ? MAX_SUBSTEPS : wanted;
    const droppedNow = wanted - run;
    if (droppedNow > 0) {
      this.droppedSteps += droppedNow;
      if (this.tSimS - this.lastDropLogSimS >= 5.0) {
        this.lastDropLogSimS = this.tSimS;
        print("[EigenField][Session] droppedSteps=" + this.droppedSteps);
      }
    }
    this.accumulatorS = sum - wanted * dt;
    if (this.accumulatorS < 0) this.accumulatorS = 0;
    for (let s = 0; s < run; s++) {
      this.tSimS += dt;
      const n = this.stepListeners.length;
      for (let k = 0; k < n; k++) this.stepListeners[k](dt, this.tSimS);
      this.updateChallenge();
    }
  }

  private updateChallenge(): void {
    if (!this.challengeRunning) return;
    const c = this.grid.challenge;
    let metric = this.grid.lockFraction;
    if (c.id === 1) metric = levitationRatio(this.sources[0], this.sources[1], SCIENCE.CHALLENGES.levitationHz);
    else if (c.id === 2) metric = doubleSlitScore(this.sources[0], SCIENCE.CHALLENGES.doubleSlitHz);
    const result = this.engine.update(metric, this.tSimS);
    const prevStars = c.stars;
    c.stars = result.stars;
    c.elapsedS = 30 - result.timeLeftS;
    if (result.done) {
      this.stopChallenge();
      this.notify();
    } else if (c.stars !== prevStars) {
      this.notify();
    }
  }

  private stopChallenge(): void {
    this.engine.stop();
    this.challengeRunning = false;
  }

  private notify(): void {
    this.refreshExplanation();
    this.applyPresentation();
    const n = this.stateListeners.length;
    for (let k = 0; k < n; k++) this.stateListeners[k]();
  }

  private refreshExplanation(): void {
    const g = this.grid;
    const onPlate = g.instrument === "CHLADNI_PLATE";
    const snapped = onPlate && snapToDetent(g.frequencyHz).snapped;
    this.explanation = explain({
      instrument: g.instrument,
      fieldMode: g.fieldMode,
      dominant: snapped ? g.dominantMode : undefined,
      challenge: g.challenge.id === 0 ? undefined : g.challenge.id,
      stars: g.challenge.stars,
      probe: this.probe,
      baffle: g.baffleEnabled,
    });
  }

  private applyPresentation(): void {
    if (!this.presentationReady) return;
    const g = this.grid;
    const live = this.anchor.isCalibrated;
    const showTokens = live && g.instrument !== "CHLADNI_PLATE";
    this.setEnabled(this.tokenObjects[0], showTokens);
    this.setEnabled(this.tokenObjects[1], showTokens);
    this.setEnabled(this.baffleObj, live && g.baffleEnabled);
    this.setEnabled(this.collectorObj, live && g.challenge.id === 2);
    this.setEnabled(this.dropletObj, live && g.challenge.id === 1);
    this.setEnabled(this.probeObj, live && g.instrument === "FIELD_LINES");
  }

  private setEnabled(obj: SceneObject | null, on: boolean): void {
    if (obj) obj.enabled = on;
  }

  private findNamed(name: string): SceneObject | null {
    return findChild(this.sceneObject, name);
  }
}

function findChild(root: SceneObject, name: string): SceneObject | null {
  if (root.name === name) return root;
  const n = root.getChildrenCount();
  for (let i = 0; i < n; i++) {
    const hit = findChild(root.getChild(i), name);
    if (hit) return hit;
  }
  return null;
}
