import {
  SCIENCE,
  type ChallengeId,
  type FieldMode,
  type Instrument,
  type Source,
  ChallengeEngine,
  COLLECTOR_LOCAL_CM,
  DOUBLE_SLIT,
  GrainField,
  OneEuroFilterVec3,
  PLATE_MODES,
  chladniLawNumber,
  chladniW,
  createStreamlineBuffers,
  doubleSlitScore,
  explain,
  isOutOfView,
  levitationRatio,
  modeAmplitudes,
  offAxisDeg,
  plateHeight,
  potentialAt,
  probeCurlDiv,
  resonanceBandwidthHz,
  snapToDetent,
  tankHeight,
  traceStreamlines,
  wavelengthCm,
} from "@eigenfield/core";
import { PALETTE } from "./palette";

export interface Token {
  x: number;
  z: number;
  strength: number;
  phaseRad: number;
  muted: boolean;
}

export interface ProbeState {
  x: number;
  z: number;
  angleRad: number;
  curl: number;
  div: number;
  potential: number;
  spinning: boolean;
}

export interface TwinView {
  calibrated: boolean;
  instrument: Instrument;
  fieldMode: FieldMode;
  frequencyHz: number;
  snapped: boolean;
  modeIndex: number;
  modeLabel: string;
  chladniLawN2M2: number | null;
  bandwidthHz: number | null;
  wavelengthCm: number;
  lockFraction: number;
  metricValue: number;
  explainer: string;
  stars: 0 | 1 | 2 | 3;
  challengeId: ChallengeId | 0;
  timeLeftS: number;
  baffle: boolean;
  curl: number;
  div: number;
  spinning: boolean;
  fault: boolean;
  faultColor: number;
  aColor: number;
  bColor: number;
  frameOn: boolean;
  sweepOn: boolean;
  outOfView: { out: boolean; h: number; v: number; token: "A" | "B" | null };
  probe: ProbeState;
  a: Token;
  b: Token;
}

const DT = 1 / SCIENCE.SIM_HZ;
const REST_HZ = 430.2;
const GRAB_CM = 2.4;
const HALF_X = SCIENCE.FIELD_REGION_CM[0] / 2;
const HALF_Z = SCIENCE.FIELD_REGION_CM[1] / 2;
const PLATE_N = 64;
const TANK_NX = 64;
const TANK_NZ = 48;
const DELTA = SCIENCE.LANGEVIN.delta;
const DEG = Math.PI / 180;

interface TokenHome {
  x: number;
  z: number;
  strength: number;
  phaseRad: number;
}

const HOME_A: TokenHome = { x: -10, z: 0, strength: 1, phaseRad: 0 };
const HOME_B: TokenHome = { x: 10, z: 0, strength: -1, phaseRad: 0 };
const HOME_PROBE = { x: 0, z: -8 };

function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function projectMomentum(velocity: number, decelerationRate = 0.992): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

function homeToken(h: TokenHome): Token {
  return { x: h.x, z: h.z, strength: h.strength, phaseRad: h.phaseRad, muted: false };
}

export class Twin {
  calibrated = false;
  instrument: Instrument = "FIELD_LINES";
  fieldMode: FieldMode = "E";
  frequencyHz = REST_HZ;
  snapped = false;
  modeIndex = -1;
  baffle = false;
  frameOn = false;
  faultUntil = 0;
  lastFault = -1;
  stars: 0 | 1 | 2 | 3 = 0;
  challengeId: ChallengeId | 0 = 0;
  timeLeftS = 0;
  challengeDone = false;
  selectedChallenge: ChallengeId = 3;
  tSimS = 0;
  sweepOn = false;
  private sweepTravel = 0;
  private sweepHold = 0;
  private sweepSeen = -1;
  readonly tokens = { A: homeToken(HOME_A), B: homeToken(HOME_B) };
  readonly target = {
    A: { x: HOME_A.x, z: HOME_A.z },
    B: { x: HOME_B.x, z: HOME_B.z },
    PROBE: { x: HOME_PROBE.x, z: HOME_PROBE.z },
  };
  private readonly activeTarget = { A: false, B: false, PROBE: false };
  grab: "A" | "B" | "PROBE" | null = null;
  readonly probePos = { x: HOME_PROBE.x, z: HOME_PROBE.z, angleRad: 0 };
  readonly lines = createStreamlineBuffers();
  readonly grains = new GrainField();
  readonly amps = new Float32Array(PLATE_MODES.length);
  readonly platePos = new Float32Array(PLATE_N * PLATE_N * 3);
  readonly plateCol = new Float32Array(PLATE_N * PLATE_N * 3);
  private readonly plateBaseH = new Float32Array(PLATE_N * PLATE_N);
  private plateCacheHz = -1;
  private plateCacheMode = -1;
  readonly tankPos = new Float32Array(TANK_NX * TANK_NZ * 3);
  readonly tankCol = new Float32Array(TANK_NX * TANK_NZ * 3);
  readonly grainPos = new Float32Array(SCIENCE.LANGEVIN.particles * 3);
  readonly grainCol = new Float32Array(SCIENCE.LANGEVIN.particles * 3);
  private readonly filterOut = new Float32Array(3);
  private readonly filters = {
    A: new OneEuroFilterVec3(),
    B: new OneEuroFilterVec3(),
    PROBE: new OneEuroFilterVec3(),
  };
  private readonly engine = new ChallengeEngine();
  private readonly sources: [Source, Source] = [
    { x: HOME_A.x, z: HOME_A.z, strength: HOME_A.strength, phaseRad: HOME_A.phaseRad },
    { x: HOME_B.x, z: HOME_B.z, strength: HOME_B.strength, phaseRad: HOME_B.phaseRad },
  ];
  private lockCached = 0;
  private lastMoved: "A" | "B" = "A";
  private grabOffset = { x: 0, z: 0 };
  private dragVel = { x: 0, z: 0, lastT: 0, lastX: 0, lastZ: 0 };
  readonly visualOffset = { A: { x: 0, z: 0 }, B: { x: 0, z: 0 } };
  private pendingTick: "detent" | "contact" | null = null;
  reducedMotion = false;

  consumeTick(): "detent" | "contact" | null {
    const t = this.pendingTick;
    this.pendingTick = null;
    return t;
  }

  constructor() {
    this.rebuildSources();
    this.syncMeshes(1);
  }

  private band(): readonly [number, number] {
    return this.instrument === "WAVE_TANK" ? SCIENCE.TANK_HZ : SCIENCE.PLATE_HZ;
  }

  private rebuildSources(): void {
    const a = this.tokens.A;
    const b = this.tokens.B;
    const s0 = this.sources[0];
    s0.x = a.x;
    s0.z = a.z;
    s0.strength = a.muted ? 0 : a.strength;
    s0.phaseRad = a.phaseRad;
    const s1 = this.sources[1];
    s1.x = b.x;
    s1.z = b.z;
    s1.strength = b.muted ? 0 : b.strength;
    s1.phaseRad = b.phaseRad;
  }

  private markFault(): void {
    if (this.tSimS - this.lastFault < 1) return;
    this.lastFault = this.tSimS;
    this.faultUntil = this.tSimS + 0.3;
    this.pendingTick = "contact";
  }

  private clampToken(id: "A" | "B"): void {
    const t = this.tokens[id];
    const beforeX = t.x;
    const beforeZ = t.z;
    t.x = Math.min(HALF_X, Math.max(-HALF_X, t.x));
    t.z = Math.min(HALF_Z, Math.max(-HALF_Z, t.z));
    if (this.challengeId === 2 && id === "A") t.z = Math.max(2.5, t.z);
    if (t.x !== beforeX || t.z !== beforeZ) this.markFault();
  }

  private separate(): void {
    const a = this.tokens.A;
    const b = this.tokens.B;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    const min = SCIENCE.HARD_SPHERE_CM;
    if (d >= min) return;
    this.markFault();
    const nx = d < 1e-6 ? 1 : dx / d;
    const nz = d < 1e-6 ? 0 : dz / d;
    const push = (min - d) / 2;
    a.x -= nx * push;
    a.z -= nz * push;
    b.x += nx * push;
    b.z += nz * push;
    this.clampToken("A");
    this.clampToken("B");
    if (this.grab !== "A") {
      this.target.A.x = a.x;
      this.target.A.z = a.z;
      this.activeTarget.A = false;
    }
    if (this.grab !== "B") {
      this.target.B.x = b.x;
      this.target.B.z = b.z;
      this.activeTarget.B = false;
    }
  }

  private teleport(id: "A" | "B", x: number, z: number): void {
    this.tokens[id].x = x;
    this.tokens[id].z = z;
    this.clampToken(id);
    this.target[id].x = this.tokens[id].x;
    this.target[id].z = this.tokens[id].z;
    this.activeTarget[id] = false;
    this.filters[id].reset();
    this.filters[id].filter(this.tokens[id].x, 0, this.tokens[id].z, this.tSimS, this.filterOut);
  }

  setTokenPosition(id: "A" | "B", xCm: number, zCm: number): void {
    this.lastMoved = id;
    this.teleport(id, xCm, zCm);
    this.separate();
    this.rebuildSources();
  }

  pointerDown(xCm: number, zCm: number): void {
    let best: "A" | "B" | "PROBE" | null = null;
    let bestD = GRAB_CM;
    for (const id of ["A", "B"] as const) {
      const t = this.tokens[id];
      const d = Math.hypot(t.x - xCm, t.z - zCm);
      if (d <= bestD) {
        best = id;
        bestD = d;
      }
    }
    if (this.instrument === "FIELD_LINES") {
      const dp = Math.hypot(this.probePos.x - xCm, this.probePos.z - zCm);
      if (dp <= bestD) {
        best = "PROBE";
        bestD = dp;
      }
    }
    this.grab = best;
    if (best === "A" || best === "B") {
      this.lastMoved = best;
      const cur = this.tokens[best];
      // Preserve grab offset from where the user pinched (§2 Direct manipulation).
      this.grabOffset.x = cur.x - xCm;
      this.grabOffset.z = cur.z - zCm;
      this.dragVel.x = 0;
      this.dragVel.z = 0;
      this.dragVel.lastX = cur.x;
      this.dragVel.lastZ = cur.z;
      this.dragVel.lastT = this.tSimS;
      this.filters[best].reset();
      this.filters[best].filter(cur.x, 0, cur.z, this.tSimS, this.filterOut);
    } else if (best === "PROBE") {
      this.grabOffset.x = this.probePos.x - xCm;
      this.grabOffset.z = this.probePos.z - zCm;
      this.filters.PROBE.reset();
      this.filters.PROBE.filter(this.probePos.x, 0, this.probePos.z, this.tSimS, this.filterOut);
    }
  }

  pointerMove(xCm: number, zCm: number): void {
    if (!this.grab) return;
    const tx = xCm + this.grabOffset.x;
    const tz = zCm + this.grabOffset.z;
    const dt = this.tSimS - this.dragVel.lastT;
    if (dt > 1e-4 && (this.grab === "A" || this.grab === "B")) {
      const vx = (tx - this.dragVel.lastX) / dt;
      const vz = (tz - this.dragVel.lastZ) / dt;
      this.dragVel.x = this.dragVel.x * 0.5 + vx * 0.5;
      this.dragVel.z = this.dragVel.z * 0.5 + vz * 0.5;
      this.dragVel.lastX = tx;
      this.dragVel.lastZ = tz;
      this.dragVel.lastT = this.tSimS;
    }
    this.target[this.grab].x = tx;
    this.target[this.grab].z = tz;
    this.activeTarget[this.grab] = true;
  }

  pointerUp(): void {
    if ((this.grab === "A" || this.grab === "B") && !this.reducedMotion) {
      // Apple momentum projection (§6) clamped cleanly into the field region.
      const g = this.grab;
      const projX = this.tokens[g].x + Math.max(-4, Math.min(4, projectMomentum(this.dragVel.x, 0.985)));
      const projZ = this.tokens[g].z + Math.max(-4, Math.min(4, projectMomentum(this.dragVel.z, 0.985)));
      this.target[g].x = Math.min(HALF_X, Math.max(-HALF_X, projX));
      this.target[g].z = Math.min(HALF_Z, Math.max(-HALF_Z, projZ));
      this.activeTarget[g] = true;
    }
    this.grab = null;
  }

  setFrequency(fHz: number, snap: boolean): void {
    const band = this.band();
    const lo = band[0];
    const hi = band[1];
    let f = Math.min(hi, Math.max(lo, fHz));
    const wasSnapped = this.snapped;
    const prevMode = this.modeIndex;
    this.snapped = false;
    this.modeIndex = -1;
    if (snap && this.instrument === "CHLADNI_PLATE") {
      const hit = snapToDetent(f);
      f = hit.fHz;
      this.snapped = hit.snapped;
      this.modeIndex = hit.modeIndex;
      if (this.snapped && (!wasSnapped || prevMode !== this.modeIndex)) {
        this.pendingTick = "detent";
      }
    }
    this.frequencyHz = f;
    if (this.instrument === "CHLADNI_PLATE") {
      const dom = modeAmplitudes(this.frequencyHz, this.amps);
      if (this.modeIndex < 0) this.modeIndex = dom;
    }
  }

  setInstrument(instrument: Instrument): void {
    this.instrument = instrument;
    this.sweepOn = false;
    if (instrument !== "FIELD_LINES") this.fieldMode = "E";
    const band = this.band();
    const lo = band[0];
    const hi = band[1];
    if (this.frequencyHz < lo || this.frequencyHz > hi) this.frequencyHz = lo;
    if (instrument === "CHLADNI_PLATE") {
      this.modeIndex = modeAmplitudes(this.frequencyHz, this.amps);
      this.snapped = snapToDetent(this.frequencyHz).snapped;
    }
  }

  setFieldMode(mode: FieldMode): void {
    if (this.instrument === "FIELD_LINES") this.fieldMode = mode;
  }

  flipPolarity(): void {
    const b = this.tokens.B;
    if (this.instrument === "WAVE_TANK") b.phaseRad += Math.PI;
    else b.strength = -b.strength;
    this.rebuildSources();
  }

  resetField(): void {
    this.instrument = "FIELD_LINES";
    this.fieldMode = "E";
    this.frequencyHz = REST_HZ;
    this.snapped = false;
    this.modeIndex = -1;
    this.baffle = false;
    this.sweepOn = false;
    this.grab = null;
    this.tokens.A = homeToken(HOME_A);
    this.tokens.B = homeToken(HOME_B);
    this.target.A.x = HOME_A.x;
    this.target.A.z = HOME_A.z;
    this.target.B.x = HOME_B.x;
    this.target.B.z = HOME_B.z;
    this.probePos.x = HOME_PROBE.x;
    this.probePos.z = HOME_PROBE.z;
    this.probePos.angleRad = 0;
    this.target.PROBE.x = HOME_PROBE.x;
    this.target.PROBE.z = HOME_PROBE.z;
    this.activeTarget.A = false;
    this.activeTarget.B = false;
    this.activeTarget.PROBE = false;
    this.filters.A.reset();
    this.filters.B.reset();
    this.filters.PROBE.reset();
    this.engine.stop();
    this.challengeId = 0;
    this.stars = 0;
    this.timeLeftS = 0;
    this.challengeDone = false;
    this.grains.reset();
    this.lockCached = 0;
    this.rebuildSources();
    this.syncMeshes(1);
  }

  calibrate(): void {
    this.calibrated = true;
  }

  toggleFrame(): void {
    this.frameOn = !this.frameOn;
  }

  toggleSweep(): void {
    this.sweepOn = !this.sweepOn;
    this.sweepTravel = 0;
    this.sweepHold = 0;
    this.sweepSeen = -1;
    if (this.sweepOn) this.setFrequency(this.band()[0], false);
  }

  startChallenge(id: ChallengeId = this.selectedChallenge): void {
    this.calibrated = true;
    this.engine.start(id, this.tSimS);
    this.challengeId = id;
    this.stars = 0;
    this.timeLeftS = 30;
    this.challengeDone = false;
    this.baffle = false;
    this.tokens.A.muted = false;
    this.tokens.B.muted = false;
    if (id === 1) {
      this.setInstrument("WAVE_TANK");
      this.setFrequency(SCIENCE.CHALLENGES.levitationHz, false);
      this.tokens.A.strength = 1;
      this.tokens.A.phaseRad = 0;
      this.tokens.B.strength = 1;
      this.tokens.B.phaseRad = 0;
      this.teleport("A", -12, 0);
      this.teleport("B", 7, 5);
    } else if (id === 2) {
      this.setInstrument("WAVE_TANK");
      this.setFrequency(SCIENCE.CHALLENGES.doubleSlitHz, false);
      this.baffle = true;
      this.tokens.A.strength = 1;
      this.tokens.A.phaseRad = 0;
      this.tokens.B.muted = true;
      this.teleport("A", 0, 10);
      this.teleport("B", 16, 12);
    } else {
      this.setInstrument("CHLADNI_PLATE");
      this.setFrequency(SCIENCE.CHALLENGES.heroHz, true);
      this.grains.reset();
      this.modeIndex = modeAmplitudes(this.frequencyHz, this.amps);
    }
    this.rebuildSources();
  }

  private follow(id: "A" | "B"): void {
    const raw = this.target[id];
    this.filters[id].filter(raw.x, 0, raw.z, this.tSimS, this.filterOut);
    this.tokens[id].x = this.filterOut[0];
    this.tokens[id].z = this.filterOut[2];
    this.clampToken(id);
    if (this.grab === id && !this.reducedMotion) {
      // Soft rubber-band visual feedback past boundaries (§9) while physics stays strictly clamped.
      const overX = raw.x > HALF_X ? raw.x - HALF_X : raw.x < -HALF_X ? raw.x + HALF_X : 0;
      const overZ = raw.z > HALF_Z ? raw.z - HALF_Z : raw.z < -HALF_Z ? raw.z + HALF_Z : 0;
      this.visualOffset[id].x = rubberband(overX, 1.0, 0.55);
      this.visualOffset[id].z = rubberband(overZ, 1.0, 0.55);
    } else {
      this.visualOffset[id].x *= 0.7;
      this.visualOffset[id].z *= 0.7;
    }
    if (this.grab !== id) {
      const rem = Math.hypot(this.tokens[id].x - raw.x, this.tokens[id].z - raw.z);
      if (rem < 1e-3) this.activeTarget[id] = false;
    }
  }

  private followProbe(): void {
    const raw = this.target.PROBE;
    this.filters.PROBE.filter(raw.x, 0, raw.z, this.tSimS, this.filterOut);
    this.probePos.x = Math.min(HALF_X - 1.5, Math.max(-HALF_X + 1.5, this.filterOut[0]));
    this.probePos.z = Math.min(HALF_Z - 1.5, Math.max(-HALF_Z + 1.5, this.filterOut[2]));
    if (this.grab !== "PROBE") {
      const rem = Math.hypot(this.probePos.x - raw.x, this.probePos.z - raw.z);
      if (rem < 1e-3) this.activeTarget.PROBE = false;
    }
  }

  private metric(): number {
    if (this.challengeId === 1) return levitationRatio(this.sources[0], this.sources[1], this.frequencyHz);
    if (this.challengeId === 2) return doubleSlitScore(this.sources[0], this.frequencyHz);
    if (this.challengeId === 3) return this.lockCached;
    return 0;
  }

  private advanceSweep(): void {
    if (!this.sweepOn) return;
    if (this.sweepHold > 0) {
      this.sweepHold -= DT;
      return;
    }
    const band = this.band();
    const lo = band[0];
    const hi = band[1];
    this.sweepTravel += DT;
    const u = Math.min(1, this.sweepTravel / 12);
    this.setFrequency(lo * Math.pow(hi / lo, u), false);
    if (this.instrument === "CHLADNI_PLATE") {
      const hit = snapToDetent(this.frequencyHz);
      if (hit.snapped && hit.modeIndex !== this.sweepSeen) {
        this.sweepSeen = hit.modeIndex;
        this.frequencyHz = hit.fHz;
        this.snapped = true;
        this.modeIndex = hit.modeIndex;
        this.sweepHold = 1.5;
      }
    }
    if (u >= 1) this.sweepOn = false;
  }

  step(): void {
    if (!this.calibrated) return;
    this.tSimS += DT;
    this.advanceSweep();
    const moveA = this.grab === "A" || this.activeTarget.A;
    const moveB = this.grab === "B" || this.activeTarget.B;
    if (moveA || moveB) {
      if (moveA) this.follow("A");
      if (moveB) this.follow("B");
      this.separate();
    }
    if (this.grab === "PROBE" || this.activeTarget.PROBE) {
      this.followProbe();
    }
    this.rebuildSources();
    if (this.instrument === "FIELD_LINES") {
      const cd = probeCurlDiv(this.fieldMode, this.probePos.x, this.probePos.z, this.sources);
      if (this.fieldMode === "B" && Math.abs(cd.curl) > 0.08) {
        this.probePos.angleRad += 40 * cd.curl * DT;
      }
    }
    if (this.instrument === "CHLADNI_PLATE") {
      const dom = modeAmplitudes(this.frequencyHz, this.amps);
      const hit = snapToDetent(this.frequencyHz);
      this.snapped = hit.snapped;
      this.modeIndex = hit.snapped ? hit.modeIndex : dom;
      this.grains.step(this.amps, DT);
      this.lockCached = this.grains.lockFraction(Math.max(0, this.modeIndex));
    }
    if (this.challengeId !== 0 && !this.challengeDone) {
      const live = this.engine.update(this.metric(), this.tSimS);
      this.stars = live.stars;
      this.timeLeftS = live.timeLeftS;
      this.challengeDone = live.done;
    }
    this.syncMeshes(this.reducedMotion ? 1 : Math.sin(2 * Math.PI * SCIENCE.STROBE_HZ * this.tSimS));
  }

  private syncMeshes(strobe: number): void {
    if (this.instrument === "FIELD_LINES") traceStreamlines(this.fieldMode, this.sources, this.lines);
    if (this.instrument === "CHLADNI_PLATE") this.writePlate(strobe);
    if (this.instrument === "WAVE_TANK") this.writeTank();
    this.writeGrains(strobe);
  }

  private writePlate(strobe: number): void {
    const n = PLATE_N;
    const side = SCIENCE.PLATE_SIDE_CM;
    const modeIdx = Math.max(0, this.modeIndex);
    const md = PLATE_MODES[modeIdx];
    const cacheDirty = this.plateCacheHz !== this.frequencyHz || this.plateCacheMode !== modeIdx;
    if (cacheDirty) {
      this.plateCacheHz = this.frequencyHz;
      this.plateCacheMode = modeIdx;
      for (let iz = 0; iz < n; iz++) {
        const v = iz / (n - 1);
        for (let ix = 0; ix < n; ix++) {
          const u = ix / (n - 1);
          const idx = iz * n + ix;
          const o = idx * 3;
          const hBase = plateHeight(u, v, this.amps);
          this.plateBaseH[idx] = hBase;
          this.platePos[o] = (u - 0.5) * side;
          this.platePos[o + 1] = hBase * strobe * 0.42;
          this.platePos[o + 2] = (v - 0.5) * side;
          const isEdge = ix === 0 || ix === n - 1 || iz === 0 || iz === n - 1;
          const wAbs = Math.abs(chladniW(md.n, md.m, u, v));
          // Anti-aliased Gaussian nodal contour eliminates stair-stepped triangle artifacts.
          const nodalGlow = Math.exp(-(wAbs * wAbs) / (2 * 0.068 * 0.068));
          const antinode = Math.min(1, 0.08 + 0.48 * Math.abs(hBase));
          if (isEdge) {
            this.plateCol[o] = 0.42;
            this.plateCol[o + 1] = 0.56;
            this.plateCol[o + 2] = 0.64;
          } else {
            this.plateCol[o] = 0.0;
            this.plateCol[o + 1] = 0.941 * antinode * (1 - nodalGlow) + 1.0 * nodalGlow;
            this.plateCol[o + 2] = 1.0 * antinode * (1 - nodalGlow) + 0.533 * nodalGlow;
          }
        }
      }
      return;
    }
    const scale = strobe * 0.42;
    for (let idx = 0; idx < n * n; idx++) {
      this.platePos[idx * 3 + 1] = this.plateBaseH[idx] * scale;
    }
  }

  private writeTank(): void {
    const baffle = this.baffle ? DOUBLE_SLIT : null;
    for (let iz = 0; iz < TANK_NZ; iz++) {
      const z = -HALF_Z + (iz / (TANK_NZ - 1)) * SCIENCE.FIELD_REGION_CM[1];
      for (let ix = 0; ix < TANK_NX; ix++) {
        const x = -HALF_X + (ix / (TANK_NX - 1)) * SCIENCE.FIELD_REGION_CM[0];
        const o = (iz * TANK_NX + ix) * 3;
        let h = tankHeight(x, z, this.sources, this.frequencyHz, this.tSimS, baffle);
        if (h > 1) h = 1;
        else if (h < -1) h = -1;
        this.tankPos[o] = x;
        this.tankPos[o + 1] = h * 0.65;
        this.tankPos[o + 2] = z;
        const mag = Math.abs(h);
        const s = mag * mag * (3 - 2 * mag);
        const boost = 0.14 * mag + 0.86 * Math.pow(s, 0.76);
        if (h < 0) {
          this.tankCol[o] = boost * 1.0;
          this.tankCol[o + 1] = boost * 0.667;
          this.tankCol[o + 2] = 0.0;
        } else {
          this.tankCol[o] = 0.0;
          this.tankCol[o + 1] = boost * 0.941;
          this.tankCol[o + 2] = boost * 1.0;
        }
      }
    }
  }

  private writeGrains(strobe: number): void {
    const side = SCIENCE.PLATE_SIDE_CM;
    const uv = this.grains.uv;
    const md = PLATE_MODES[Math.max(0, this.modeIndex)];
    for (let i = 0; i < this.grains.count; i++) {
      const u = uv[i * 2];
      const v = uv[i * 2 + 1];
      const o = i * 3;
      this.grainPos[o] = (u - 0.5) * side;
      this.grainPos[o + 1] = plateHeight(u, v, this.amps) * strobe * 0.42 + 0.12;
      this.grainPos[o + 2] = (v - 0.5) * side;
      const wAbs = Math.abs(chladniW(md.n, md.m, u, v));
      const lockT = wAbs < DELTA ? 1 : Math.exp(-((wAbs - DELTA) * (wAbs - DELTA)) / (2 * 0.065 * 0.065));
      this.grainCol[o] = 1 - lockT;
      this.grainCol[o + 1] = 1.0;
      this.grainCol[o + 2] = 1 - lockT * (1 - 0.533);
    }
  }

  view(): TwinView {
    const snappedMode =
      this.instrument === "CHLADNI_PLATE" && this.snapped && this.modeIndex >= 0
        ? PLATE_MODES[this.modeIndex]
        : undefined;
    const cd = probeCurlDiv(this.fieldMode, this.probePos.x, this.probePos.z, this.sources);
    const pot = potentialAt(this.fieldMode, this.probePos.x, this.probePos.z, this.sources);
    const spinning = this.fieldMode === "B" && Math.abs(cd.curl) > 0.08;
    const probeReading: "STILL" | "SPINNING" | undefined =
      this.instrument === "FIELD_LINES" ? (this.fieldMode === "E" ? "STILL" : spinning ? "SPINNING" : undefined) : undefined;
    const fault = this.tSimS < this.faultUntil;
    const faultColor = fault ? PALETTE.fault : PALETTE.cyan;
    const modeLabel = snappedMode ? `(${snappedMode.n},${snappedMode.m})` : "off resonance";

    // Out-of-view check relative to SPECS gaze (-20.22 deg pitch from (0, 35, 95) looking at (0, 0, 0))
    const p = 20.22 * DEG;
    const cp = Math.cos(p);
    const sp = Math.sin(p);
    const guardedTok = this.lastMoved === "B" ? this.tokens.B : this.tokens.A;
    const off = offAxisDeg([0, 35, 95], [0, -sp, -cp], [1, 0, 0], [0, cp, -sp], [guardedTok.x, 1, guardedTok.z]);
    const out = this.calibrated && isOutOfView(off.h, off.v);

    return {
      calibrated: this.calibrated,
      instrument: this.instrument,
      fieldMode: this.fieldMode,
      frequencyHz: this.frequencyHz,
      snapped: this.snapped,
      modeIndex: this.modeIndex,
      modeLabel,
      chladniLawN2M2: snappedMode ? chladniLawNumber(snappedMode.n, snappedMode.m) : null,
      bandwidthHz: snappedMode ? resonanceBandwidthHz(snappedMode.fHz, SCIENCE.Q) : null,
      wavelengthCm: wavelengthCm(this.frequencyHz),
      lockFraction: this.lockCached,
      metricValue: this.metric(),
      explainer: explain({
        instrument: this.instrument,
        fieldMode: this.fieldMode,
        dominant: snappedMode ? [snappedMode.n, snappedMode.m] : undefined,
        challenge: this.challengeId === 0 ? undefined : this.challengeId,
        stars: this.stars,
        probe: probeReading,
        baffle: this.baffle,
      }),
      stars: this.stars,
      challengeId: this.challengeId,
      timeLeftS: this.timeLeftS,
      baffle: this.baffle,
      curl: cd.curl,
      div: cd.div,
      spinning,
      fault,
      faultColor,
      aColor: fault ? PALETTE.fault : PALETTE.cyan,
      bColor: fault ? PALETTE.fault : this.tokens.B.muted ? 0x6b7280 : PALETTE.amber,
      frameOn: this.frameOn,
      sweepOn: this.sweepOn,
      outOfView: { out, h: off.h, v: off.v, token: out ? this.lastMoved : null },
      probe: {
        x: this.probePos.x,
        z: this.probePos.z,
        angleRad: this.probePos.angleRad,
        curl: cd.curl,
        div: cd.div,
        potential: pot,
        spinning,
      },
      a: this.tokens.A,
      b: this.tokens.B,
    };
  }
}

export const PLATE_GRID = PLATE_N;
export const TANK_GRID = { nx: TANK_NX, nz: TANK_NZ };
export const COLLECTOR_CM = COLLECTOR_LOCAL_CM;
