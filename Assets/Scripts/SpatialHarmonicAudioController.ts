/**
 * SpatialHarmonicAudioController (F-06, US-04, R-02, R-03, ADR-0005)
 *
 * Owns: 14 looping plate-mode voices cross-faded by Lorentzian gain (at most maxVoices sound),
 * the (2,3) lock chord, the pinch click, and the out-of-view guard (amber chevron + chime)
 * for the grabbed or most recently moved puck.
 * Expects: EigenFieldSession on EigenFieldRoot, core modules in ./core,
 * and WAV files in Assets/Audio. Every @input is optional; empty references are
 * resolved by SceneObject name in OnStartEvent.
 * Must not: use the microphone, record or transmit audio, set playbackMode or call .add(...)
 * inside onAwake, or allocate arrays per frame.
 */
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import { EigenFieldSession } from "./EigenFieldSession";
import { SCIENCE } from "./core/constants";
import { PLATE_MODES, modeAmplitudes } from "./core/plate";
import { isOutOfView, offAxisDeg } from "./core/fov";

type TokenId = "A" | "B";

const DEG = Math.PI / 180;
const MODE_COUNT = 14;
/** (n, m) of each stem in the ascending-frequency order of PLATE_MODES (ledger audio.plate_mode_stems). */
const STEM_NM: ReadonlyArray<readonly [number, number]> = [
  [1, 2], [1, 3], [2, 3], [1, 4], [2, 4], [3, 4], [1, 5],
  [2, 5], [3, 5], [1, 6], [2, 6], [4, 5], [3, 6], [4, 6],
];
const SMOOTH_TAU_S = 0.03;
const VOICE_ON_GAIN = 0.002;
const VOICE_OFF_GAIN = 0.001;
const CHIME_DEBOUNCE_S = 1.0;
const HIDE_AFTER_IN_VIEW_S = 0.15;
const MOVE_EPS_CM = 0.05;
const ARROW_INSET_DEG = 2.0;
const MAX_ARROW_SIZE_CM = 2.5;
/** Ledger layout.gaze_pitch_deg; used only by the start-up self-check. */
const DESIGN_GAZE_PITCH_DEG = -20.22;
/** Solar Amber #FFAA00 as linear RGBA for SimpleVertexBaseColor vertices. */
const AMBER_R = 1.0;
const AMBER_G = 0.667;
const AMBER_B = 0.0;

@component
export class SpatialHarmonicAudioController extends BaseScriptComponent {
  @input
  @allowUndefined
  @hint("Puck A; resolved by the name MultipoleToken_A when empty")
  tokenA!: SceneObject;

  @input
  @allowUndefined
  @hint("Puck B; resolved by the name MultipoleToken_B when empty")
  tokenB!: SceneObject;

  @input
  @allowUndefined
  @hint("Small amber chevron shown at the view edge; resolved by the name OutOfFovArrow when empty")
  outOfFovArrow!: SceneObject;

  @input
  @allowUndefined
  @hint("Where the plate voices and lock chord are emitted; resolved by the name CymaticPlateContainer when empty")
  plateAnchor!: SceneObject;

  @input
  @allowUndefined
  @hint("Object whose RenderMeshVisual material the chevron reuses; resolved by the name FieldMeshContainer when empty")
  materialSource!: SceneObject;

  @input
  @hint("Master gain of the plate voices, 0 to 1")
  masterVolume: number = 0.6;

  @input
  @hint("Maximum plate voices sounding at once")
  maxVoices: number = 4;

  @input
  @hint("Chevron distance from the eyes in cm")
  arrowDistanceCm: number = 80;

  @input
  @hint("Chevron length in cm")
  arrowSizeCm: number = 2.0;

  private modeTracks: AudioTrackAsset[] = [];
  private chimeTrack!: AudioTrackAsset;
  private clickTrack!: AudioTrackAsset;
  private chordTrack!: AudioTrackAsset;
  private voices: AudioComponent[] = [];
  private voicePlaying: boolean[] = [];
  private chime!: AudioComponent;
  private click!: AudioComponent;
  private chord!: AudioComponent;
  private readonly targets = new Float32Array(MODE_COUNT);
  private readonly smoothed = new Float32Array(MODE_COUNT);
  private readonly scratch = new Float32Array(MODE_COUNT);

  private tokA: SceneObject | null = null;
  private tokB: SceneObject | null = null;
  private arrow: SceneObject | null = null;
  private plate: SceneObject | null = null;
  private matSource: SceneObject | null = null;

  private started = false;
  private spatialOk = false;
  private trackingPrimed = false;
  private readonly prevLocal = new Float32Array(6);
  private readonly wasGrabbed: boolean[] = [false, false];
  private lastMoved: TokenId | "" = "";
  private guarded: TokenId | "" = "";
  private wasLocked = false;

  private readonly camPos: number[] = [0, 0, 0];
  private readonly camF: number[] = [0, 0, -1];
  private readonly camR: number[] = [1, 0, 0];
  private readonly camU: number[] = [0, 1, 0];
  private readonly tokenPos: number[] = [0, 0, 0];
  private viewRot: quat = quat.quatIdentity();
  private overrideActive = false;
  private readonly ovPos: number[] = [0, 0, 0];
  private readonly ovF: number[] = [0, 0, -1];
  private readonly ovR: number[] = [1, 0, 0];
  private readonly ovU: number[] = [0, 1, 0];
  private ovRot: quat = quat.quatIdentity();
  private readonly localBack = new vec3(0, 0, -1);
  private readonly localRight = new vec3(1, 0, 0);
  private readonly localUp = new vec3(0, 1, 0);
  private readonly zAxis = new vec3(0, 0, 1);

  private wasOut = false;
  private arrowVisible = false;
  private inViewSince = -1;
  private lastChimeT = -1e9;
  private chimeCount = 0;
  private clickCount = 0;
  private lockChordCount = 0;
  private lastH = 0;
  private lastV = 0;

  onAwake(): void {
    // Asset handles and component creation only; playback setup waits for OnStartEvent (R-03).
    this.modeTracks = this.loadModeTracks();
    this.chimeTrack = requireAsset("../Audio/fov_chime.wav") as AudioTrackAsset;
    this.clickTrack = requireAsset("../Audio/pinch_click.wav") as AudioTrackAsset;
    this.chordTrack = requireAsset("../Audio/lock_chord.wav") as AudioTrackAsset;
    const bank = this.getSceneObject();
    for (let i = 0; i < MODE_COUNT; i++) {
      this.voices.push(this.createEmitter(bank, "PlateModeVoice_" + STEM_NM[i][0] + "_" + STEM_NM[i][1]));
      this.voicePlaying.push(false);
    }
    this.chime = this.createEmitter(bank, "FovChimeEmitter");
    this.click = this.createEmitter(bank, "PinchClickEmitter");
    this.chord = this.createEmitter(bank, "LockChordEmitter");
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
    this.createEvent("UpdateEvent").bind(() => {
      this.onUpdate();
    });
  }

  // ---------- LEAF hooks and telemetry ----------

  public __testSetViewPose(posCm: number[], yawDeg: number, pitchDeg: number): void {
    const q = quat.fromEulerAngles(pitchDeg * DEG, -yawDeg * DEG, 0);
    this.ovRot = q;
    this.fillBasis(q, new vec3(posCm[0], posCm[1], posCm[2]), this.ovPos, this.ovF, this.ovR, this.ovU);
    this.overrideActive = true;
  }

  public __testClearViewPose(): void {
    this.overrideActive = false;
  }

  public isArrowVisible(): boolean {
    return this.arrowVisible;
  }

  public getChimeCount(): number {
    return this.chimeCount;
  }

  public getSecondsSinceLastChime(): number {
    return getTime() - this.lastChimeT;
  }

  public getGuardedTokenId(): string {
    return this.guarded;
  }

  public getLastOffAxis(): { h: number; v: number } {
    return { h: this.lastH, v: this.lastV };
  }

  public getActiveVoiceCount(): number {
    let n = 0;
    for (let i = 0; i < MODE_COUNT; i++) {
      if (this.voicePlaying[i]) {
        n++;
      }
    }
    return n;
  }

  public getModeGain(i: number): number {
    return i >= 0 && i < MODE_COUNT ? this.smoothed[i] : 0;
  }

  public getLockChordCount(): number {
    return this.lockChordCount;
  }

  public getClickCount(): number {
    return this.clickCount;
  }

  /** Frame-synced detent/contact click triggered from controllers on the causal frame. */
  public playDetentClick(at?: vec3): void {
    if (!this.started || !this.click || !this.clickTrack) return;
    const pos = at ? at : this.plate !== null ? this.plate.getTransform().getWorldPosition() : this.getSceneObject().getTransform().getWorldPosition();
    this.playOneShot(this.click, pos, 0.55);
    this.clickCount++;
  }

  // ---------- lifecycle ----------

  private loadModeTracks(): AudioTrackAsset[] {
    return [
      requireAsset("../Audio/plate_mode_1_2.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_1_3.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_2_3.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_1_4.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_2_4.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_3_4.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_1_5.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_2_5.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_3_5.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_1_6.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_2_6.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_4_5.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_3_6.wav") as AudioTrackAsset,
      requireAsset("../Audio/plate_mode_4_6.wav") as AudioTrackAsset,
    ];
  }

  private createEmitter(parent: SceneObject, name: string): AudioComponent {
    const so = global.scene.createSceneObject(name);
    so.setParent(parent);
    return so.createComponent("Component.AudioComponent") as AudioComponent;
  }

  private onStart(): void {
    if (!(this.arrowDistanceCm > 0)) {
      this.arrowDistanceCm = 80;
    }
    if (!(this.arrowSizeCm > 0)) {
      this.arrowSizeCm = 2.0;
    }
    if (this.arrowSizeCm > MAX_ARROW_SIZE_CM) {
      this.arrowSizeCm = MAX_ARROW_SIZE_CM;
    }
    if (!(this.maxVoices > 0)) {
      this.maxVoices = 4;
    }
    if (typeof this.masterVolume !== "number" || isNaN(this.masterVolume)) {
      this.masterVolume = 0.6;
    }
    this.ensureAudioListener();
    this.resolveReferences();
    for (let i = 0; i < MODE_COUNT; i++) {
      this.configure(this.voices[i], this.modeTracks[i]);
    }
    this.configure(this.chime, this.chimeTrack);
    this.configure(this.click, this.clickTrack);
    this.configure(this.chord, this.chordTrack);
    this.buildChevronIfMissing();
    this.setArrowVisible(false);
    this.started = true;
    this.printSelfCheck();
  }

  private ensureAudioListener(): void {
    const cam = WorldCameraFinderProvider.getInstance().getComponent();
    if (!cam) {
      return;
    }
    const camObj = cam.getSceneObject();
    if (!camObj.getComponent("Component.AudioListenerComponent")) {
      camObj.createComponent("Component.AudioListenerComponent");
    }
  }

  private configure(c: AudioComponent, track: AudioTrackAsset): void {
    c.playbackMode = Audio.PlaybackMode.LowLatency;
    c.audioTrack = track;
    c.volume = 0;
    this.spatialOk = this.enableSpatial(c) || this.spatialOk;
  }

  private enableSpatial(c: AudioComponent): boolean {
    const holder = c as unknown as { spatialAudio?: { enabled: boolean } };
    if (holder.spatialAudio) {
      holder.spatialAudio.enabled = true;
      return true;
    }
    return false;
  }

  private onUpdate(): void {
    if (!this.started) {
      return;
    }
    const session = EigenFieldSession.instance;
    const dt = Math.min(0.1, Math.max(0, getDeltaTime()));
    const now = getTime();
    this.trackTokens(session);
    this.updateVoices(session, dt);
    this.updateLockChord(session);
    this.updateGuard(session, now);
  }

  // ---------- pucks: click on grab, choose the guarded puck ----------

  private trackTokens(session: EigenFieldSession | null): void {
    let grabbed: TokenId | "" = "";
    for (let k = 0; k < 2; k++) {
      const so = k === 0 ? this.tokA : this.tokB;
      const id: TokenId = k === 0 ? "A" : "B";
      if (!so) {
        continue;
      }
      const p = so.getTransform().getLocalPosition();
      const o = 3 * k;
      if (this.trackingPrimed) {
        const moved =
          Math.abs(p.x - this.prevLocal[o]) > MOVE_EPS_CM ||
          Math.abs(p.y - this.prevLocal[o + 1]) > MOVE_EPS_CM ||
          Math.abs(p.z - this.prevLocal[o + 2]) > MOVE_EPS_CM;
        if (moved) {
          this.lastMoved = id;
        }
      }
      this.prevLocal[o] = p.x;
      this.prevLocal[o + 1] = p.y;
      this.prevLocal[o + 2] = p.z;

      const node = session !== null ? session.tokens[k] : undefined;
      const isGrabbed = node !== undefined && node.isGrabbed === true;
      if (isGrabbed && !this.wasGrabbed[k]) {
        this.playOneShot(this.click, so.getTransform().getWorldPosition(), 0.7);
        this.clickCount++;
      }
      this.wasGrabbed[k] = isGrabbed;
      if (isGrabbed) {
        grabbed = id;
      }
    }
    this.trackingPrimed = true;
    const next: TokenId | "" = grabbed !== "" ? grabbed : this.lastMoved;
    if (next !== this.guarded) {
      this.guarded = next;
      this.wasOut = false;
      this.inViewSince = -1;
      this.setArrowVisible(false);
    }
  }

  // ---------- plate voices ----------

  private updateVoices(session: EigenFieldSession | null, dt: number): void {
    if (session !== null && session.anchor.isCalibrated && session.grid.instrument === "CHLADNI_PLATE") {
      modeAmplitudes(session.grid.frequencyHz, this.targets);
      for (let i = 0; i < MODE_COUNT; i++) {
        this.targets[i] = Math.min(1, Math.abs(this.targets[i]));
      }
      this.keepLoudest(Math.max(1, Math.min(MODE_COUNT, Math.round(this.maxVoices))));
    } else {
      this.targets.fill(0);
    }
    const alpha = dt > 0 ? 1 - Math.exp(-dt / SMOOTH_TAU_S) : 0;
    const master = Math.min(1, Math.max(0, this.masterVolume));
    for (let i = 0; i < MODE_COUNT; i++) {
      const g = this.smoothed[i] + (this.targets[i] - this.smoothed[i]) * alpha;
      this.smoothed[i] = g;
      const v = this.voices[i];
      if (!this.voicePlaying[i] && g > VOICE_ON_GAIN) {
        v.volume = master * g;
        v.play(-1);
        this.voicePlaying[i] = true;
      } else if (this.voicePlaying[i] && g < VOICE_OFF_GAIN && this.targets[i] < VOICE_OFF_GAIN) {
        v.stop(false);
        this.voicePlaying[i] = false;
      }
      if (this.voicePlaying[i]) {
        v.volume = master * g;
      }
    }
  }

  private keepLoudest(k: number): void {
    if (k >= MODE_COUNT) {
      return;
    }
    const s = this.scratch;
    for (let i = 0; i < MODE_COUNT; i++) {
      s[i] = this.targets[i];
    }
    for (let i = 1; i < MODE_COUNT; i++) {
      const x = s[i];
      let j = i - 1;
      while (j >= 0 && s[j] < x) {
        s[j + 1] = s[j];
        j--;
      }
      s[j + 1] = x;
    }
    const floor = s[k - 1];
    for (let i = 0; i < MODE_COUNT; i++) {
      if (this.targets[i] < floor) {
        this.targets[i] = 0;
      }
    }
  }

  private updateLockChord(session: EigenFieldSession | null): void {
    const locked = session !== null && session.grid.challenge.id === 3 && session.grid.challenge.stars === 3;
    if (locked && !this.wasLocked) {
      const host = this.plate !== null ? this.plate : this.getSceneObject();
      this.playOneShot(this.chord, host.getTransform().getWorldPosition(), 0.8);
      this.lockChordCount++;
    }
    this.wasLocked = locked;
  }

  // ---------- out-of-view guard ----------

  private updateGuard(session: EigenFieldSession | null, now: number): void {
    const so = this.guarded === "A" ? this.tokA : this.guarded === "B" ? this.tokB : null;
    if (so === null || !so.isEnabledInHierarchy || session === null || !session.anchor.isCalibrated) {
      this.wasOut = false;
      this.inViewSince = -1;
      this.setArrowVisible(false);
      return;
    }
    this.readViewBasis();
    const wp = so.getTransform().getWorldPosition();
    this.tokenPos[0] = wp.x;
    this.tokenPos[1] = wp.y;
    this.tokenPos[2] = wp.z;
    const off = offAxisDeg(this.camPos, this.camF, this.camR, this.camU, this.tokenPos);
    this.lastH = off.h;
    this.lastV = off.v;
    const out = isOutOfView(off.h, off.v);
    if (out) {
      this.inViewSince = -1;
      if (!this.wasOut) {
        if (now - this.lastChimeT >= CHIME_DEBOUNCE_S) {
          this.playOneShot(this.chime, wp, 0.9);
          this.chimeCount++;
          this.lastChimeT = now;
        }
        print("[F-06] out-of-view token=" + this.guarded + " h=" + off.h.toFixed(1) + " v=" + off.v.toFixed(1));
      }
      this.placeArrow(off.h, off.v);
      this.setArrowVisible(true);
    } else {
      if (this.wasOut) {
        this.inViewSince = now;
      }
      if (this.arrowVisible && this.inViewSince >= 0 && now - this.inViewSince >= HIDE_AFTER_IN_VIEW_S) {
        this.setArrowVisible(false);
        this.inViewSince = -1;
      }
    }
    this.wasOut = out;
  }

  private readViewBasis(): void {
    if (this.overrideActive) {
      for (let i = 0; i < 3; i++) {
        this.camPos[i] = this.ovPos[i];
        this.camF[i] = this.ovF[i];
        this.camR[i] = this.ovR[i];
        this.camU[i] = this.ovU[i];
      }
      this.viewRot = this.ovRot;
      return;
    }
    const t = WorldCameraFinderProvider.getInstance().getComponent().getTransform();
    const q = t.getWorldRotation();
    this.viewRot = q;
    this.fillBasis(q, t.getWorldPosition(), this.camPos, this.camF, this.camR, this.camU);
  }

  private fillBasis(q: quat, p: vec3, pos: number[], f: number[], r: number[], u: number[]): void {
    const fv = q.multiplyVec3(this.localBack);
    const rv = q.multiplyVec3(this.localRight);
    const uv = q.multiplyVec3(this.localUp);
    pos[0] = p.x;
    pos[1] = p.y;
    pos[2] = p.z;
    f[0] = fv.x;
    f[1] = fv.y;
    f[2] = fv.z;
    r[0] = rv.x;
    r[1] = rv.y;
    r[2] = rv.z;
    u[0] = uv.x;
    u[1] = uv.y;
    u[2] = uv.z;
  }

  private placeArrow(h: number, v: number): void {
    if (this.arrow === null) {
      return;
    }
    const edgeH = SCIENCE.FOV_DEG.h / 2 - ARROW_INSET_DEG;
    const edgeV = SCIENCE.FOV_DEG.v / 2 - ARROW_INSET_DEG;
    let s = 1;
    if (Math.abs(h) > 1e-3) {
      s = Math.min(s, edgeH / Math.abs(h));
    }
    if (Math.abs(v) > 1e-3) {
      s = Math.min(s, edgeV / Math.abs(v));
    }
    const th = Math.tan(h * s * DEG);
    const tv = Math.tan(v * s * DEG);
    const dx = this.camF[0] + th * this.camR[0] + tv * this.camU[0];
    const dy = this.camF[1] + th * this.camR[1] + tv * this.camU[1];
    const dz = this.camF[2] + th * this.camR[2] + tv * this.camU[2];
    const k = this.arrowDistanceCm / Math.sqrt(dx * dx + dy * dy + dz * dz);
    const tr = this.arrow.getTransform();
    tr.setWorldPosition(new vec3(this.camPos[0] + dx * k, this.camPos[1] + dy * k, this.camPos[2] + dz * k));
    tr.setWorldRotation(this.viewRot.multiply(quat.angleAxis(Math.atan2(v, h), this.zAxis)));
  }

  private setArrowVisible(visible: boolean): void {
    this.arrowVisible = visible;
    if (this.arrow !== null && this.arrow.enabled !== visible) {
      this.arrow.enabled = visible;
    }
  }

  private playOneShot(c: AudioComponent, at: vec3, volume: number): void {
    c.getSceneObject().getTransform().setWorldPosition(at);
    c.volume = volume;
    c.play(1);
  }

  // ---------- one-time setup helpers ----------

  private resolveReferences(): void {
    this.tokA = this.tokenA ? this.tokenA : this.findByName("MultipoleToken_A");
    this.tokB = this.tokenB ? this.tokenB : this.findByName("MultipoleToken_B");
    this.arrow = this.outOfFovArrow ? this.outOfFovArrow : this.findByName("OutOfFovArrow");
    this.plate = this.plateAnchor ? this.plateAnchor : this.findByName("CymaticPlateContainer");
    this.matSource = this.materialSource ? this.materialSource : this.findByName("FieldMeshContainer");
    if (this.tokA === null || this.tokB === null || this.arrow === null) {
      print("[F-06] WARNING missing scene object tokenA=" + (this.tokA !== null) + " tokenB=" + (this.tokB !== null) + " arrow=" + (this.arrow !== null));
    }
  }

  private findByName(name: string): SceneObject | null {
    const count = global.scene.getRootObjectsCount();
    for (let i = 0; i < count; i++) {
      const hit = this.searchTree(global.scene.getRootObject(i), name);
      if (hit !== null) {
        return hit;
      }
    }
    return null;
  }

  private searchTree(so: SceneObject, name: string): SceneObject | null {
    if (so.name === name) {
      return so;
    }
    const n = so.getChildrenCount();
    for (let i = 0; i < n; i++) {
      const hit = this.searchTree(so.getChild(i), name);
      if (hit !== null) {
        return hit;
      }
    }
    return null;
  }

  private buildChevronIfMissing(): void {
    if (this.arrow === null) {
      return;
    }
    let rmv = this.arrow.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (rmv && rmv.mesh) {
      return;
    }
    if (!rmv) {
      rmv = this.arrow.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    }
    const L = Math.min(MAX_ARROW_SIZE_CM, this.arrowSizeCm > 0 ? this.arrowSizeCm : 2.0);
    const mb = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "color", components: 4 },
    ]);
    mb.topology = MeshTopology.Triangles;
    mb.indexType = MeshIndexType.UInt16;
    mb.appendVerticesInterleaved([
      0.6 * L, 0, 0, AMBER_R, AMBER_G, AMBER_B, 1,
      -0.4 * L, 0.45 * L, 0, AMBER_R, AMBER_G, AMBER_B, 1,
      -0.15 * L, 0, 0, AMBER_R, AMBER_G, AMBER_B, 1,
      -0.4 * L, -0.45 * L, 0, AMBER_R, AMBER_G, AMBER_B, 1,
    ]);
    // Both windings so the chevron is visible regardless of the material's cull mode.
    mb.appendIndices([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]);
    if (mb.isValid()) {
      mb.updateMesh();
      rmv.mesh = mb.getMesh();
    }
    if (!rmv.mainMaterial && this.matSource !== null) {
      const src = this.matSource.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      if (src && src.mainMaterial) {
        rmv.mainMaterial = src.mainMaterial;
      }
    }
  }

  private printSelfCheck(): void {
    let orderErrors = 0;
    for (let i = 0; i < MODE_COUNT; i++) {
      if (PLATE_MODES[i].n !== STEM_NM[i][0] || PLATE_MODES[i].m !== STEM_NM[i][1]) {
        orderErrors++;
        print("[F-06] ERROR stem order mismatch at index " + i);
      }
    }
    const dom = modeAmplitudes(SCIENCE.CHALLENGES.heroHz, this.scratch);
    const pm = PLATE_MODES[dom];
    const pos = [0, 0, 0];
    const f = [0, 0, 0];
    const r = [0, 0, 0];
    const u = [0, 0, 0];
    this.fillBasis(quat.fromEulerAngles(DESIGN_GAZE_PITCH_DEG * DEG, 0, 0), new vec3(0, 0, 0), pos, f, r, u);
    const outRes = offAxisDeg(pos, f, r, u, [45, -34, -95]);
    const outH = outRes.h;
    const outV = outRes.v;
    const inRes = offAxisDeg(pos, f, r, u, [-8, -34, -95]);
    const inH = inRes.h;
    const inV = inRes.v;
    const lowLatency = this.voices.length > 0 && this.voices[0].playbackMode === Audio.PlaybackMode.LowLatency;
    print(
      "[F-06] SpatialHarmonicAudioController ready voices=" + this.voices.length +
        " lowLatency=" + lowLatency +
        " spatial=" + this.spatialOk +
        " stemOrderErrors=" + orderErrors +
        " dominant=(" + pm.n + "," + pm.m + ") gain=" + this.scratch[dom].toFixed(3) +
        " outCase h=" + outH.toFixed(1) + " out=" + isOutOfView(outH, outV) +
        " inCase h=" + inH.toFixed(1) + " out=" + isOutOfView(inH, inV),
    );
    this.scratch.fill(0);
  }
}
