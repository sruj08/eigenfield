# CLAD and Lens Studio MCP Build Script - EigenField CymaticForge Sandbox

> Project: EigenField CymaticForge Sandbox · Owner: Core TypeScript Architect (CLAD & Lens Studio MCP Lead) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [design-brief.md](design-brief.md) · [spec.md](spec.md) · Phase prompt index · [Project Brief](../docs/00-overview/PROJECT_BRIEF.md) · [Science ledger](../.planning/SCIENCE_CONSTANTS.json)


---

## 0. How to use this script

This is the condensed, single-file build script. It shows the whole build in order so a reviewer (or CLAD in one session) can see how the pieces fit. The phase prompts in `docs/03-engineering/` carry the same steps in full, one phase per fresh agent session, with their own gates and handoff blocks. When this script and a phase prompt disagree on a detail, the phase prompt wins for that phase; when either disagrees with a number in [`.planning/SCIENCE_CONSTANTS.json`](../.planning/SCIENCE_CONSTANTS.json), the ledger wins.

| Step | What it does | Phase prompt |
|---|---|---|
| 1–3 | Version probe, packages, material and audio assets, `VirtualScene` Phase A hierarchy | Milestone 02 |
| 4–5 | Core sync, `EigenFieldSession`, mesh helpers, `EigenFieldSolver`, `CymaticMeshGenerator` | Milestone 03 |
| 6 | `CalibrationStandInController`, `MultipoleTokenController` | Milestone 04 |
| 7 | `FrequencySliceController`, `EigenFieldControlStripUI`, challenges, `WaveguideErgonomicsManager` | Milestone 05 |
| 8 | `SpatialHarmonicAudioController` (plate audio, out-of-view arrow and chime) | Milestone 06 |
| 9–10 | Compile, `VirtualScene` Phase B wiring, LEAF suite, run and capture | Milestone 07 |

Run everything from repository root (the Lens Studio project folder with the `.esproj` and `.mcp.json`), with Lens Studio open on that project and the `lens-studio` MCP server connected. The CLAD skills used are `specs-experience-builder`, `specs-interaction-recipes`, `specs-package-renames` and the LEAF skills; local mirrors live in `research/00-source/track1_ls_clad_*.md` in the bible repository `[S25]`.

**Honesty rule.** No Lens code exists yet. The log lines in Step 10 are the shape the gate expects, not results. Report the real counts.

---

## 1. Contract

### 1.1 Numbers (all from the ledger)

| Quantity | Value |
|---|---|
| Units and axes | 1 scene unit = 1 cm; right-handed; camera at the origin looking down −Z |
| Bench root `EigenFieldRoot` | world (0, −35, −95) cm, no rotation; 101.2 cm from the eyes, gaze pitch −20.2° |
| Stand-in button `CalibrateStandInButton` | world (0, −28, −78) cm |
| Control Deck `ControlDeckFrame` | local (0, 1.2, 26.71) = world (0, −33.8, −68.29) cm; 36 × 7 cm; deck plane 20° above the desk, facing the viewer |
| Desk outline / field region / plate | 80 × 60 cm / 40 × 30 cm / 24 × 24 cm |
| Layout envelope | 32° wide × 26° tall (Snap's rules state about 37° tall × 32° wide; its usable-area table implies about 26° × 38°; we use the overlap) `[S10]`; out of view beyond ±16° / ±13° |
| Frame and clock | 45 FPS device target (22.2 ms) `[S323]`; fixed 60 Hz simulation, at most 4 sub-steps per frame; seed 20261124 |
| Pucks | Ø 4.0 × 2.0 cm; centres never closer than 4.0 cm; InteractionKit fingertip tolerance ~1.5 cm `[S28]` |
| Field lines | ≤ 32 lines × 24 RK4 steps of 1.0 cm; seeds on a 3.0 cm circle; sink radius 1.5 cm; softening ε = 2.5 cm `[S341]` |
| Plate | 14 modes in 100–2,000 Hz, Q = 60; hero mode (2,3) = 494.5 Hz; detent ±2% `[S329]` |
| Grains | 600; η 0.02, σ 0.010, δ 0.10; lock ≥ 0.92 within 6 s = three stars |
| Tank | c = 343 m/s; 1,000–8,000 Hz; 64 × 48 vertices; strobe 0.75 Hz on screen |
| Challenges | levitation 1,715 Hz; double slit 3,430 Hz; Chladni (2,3) 494.5 Hz |
| UIKit | `"System3"`; stacked layers +0.08 cm on +Z `[S29]` |
| Mesh material | `SimpleVertexBaseColor.lspkg`, asset UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`. D8: stride 7 (position 3 + colour 4) for ribbons, tank, plate, grains, paddlewheel and droplet; stride 10 (position 3 + normal 3 + colour 4) for pucks, the collector ring and the baffle `[S37]` |
| Palette | `#00F0FF` cyan, `#FFAA00` amber, `#00FF88` emerald, `#FF3355` coral, `#FFFFFF` white; `#000000` is only the transparent background |

### 1.2 Lifecycle rule (`R-03`)
In `onAwake()`: `getComponent`, `createComponent`, plain property assignment, buffer allocation, and `this.createEvent(...)` itself. Inside `this.createEvent("OnStartEvent").bind(() => { ... })`: every `.add(...)` on an InteractionKit, UIKit, `AsrModule` or custom event, every read of another component's state, and every `Audio.PlaybackMode.LowLatency` assignment `[S28]`. The repository's lifecycle audit parses the TypeScript below and fails on any `.add(` left directly in `onAwake()`.

### 1.3 Package lines (`ADR-0002`, `R-01.2`)
Lens Studio 5.25+ uses `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg` at 4.0.0 plus `SimpleVertexBaseColor.lspkg` `[S27]`. Lens Studio 5.23.2 (Devpost's sign-in fallback `[S322]`) uses `SpectaclesInteractionKit.lspkg` and `SpectaclesUIKit.lspkg`: rewrite the `InteractionKit.lspkg/` and `UIKit.lspkg/` import prefixes to the installed folder names, never install both lines, and never pull-update a legacy package in place.

---

## 2. Step 1 - Probe the version and install packages (Milestone 02)

1. `ListInstalledPackagesTool` - record the Lens Studio version and every installed package name and version.
2. If any legacy name is present (`SpectaclesInteractionKit`, `SpectaclesUIKit`), stay on the legacy line and apply the rename map from §1.3. Otherwise install the 4.0 line, `UIKit` first (it brings InteractionKit, Motion and Icons):

```json
{
  "tool": "InstallLensStudioPackage",
  "arguments": {
    "packages": [
      { "name": "UIKit.lspkg", "version": "4.0.0" },
      { "name": "Leaf.lspkg", "version": "4.0.0" },
      { "name": "SimpleVertexBaseColor.lspkg", "uuid": "70d03593-c7b4-410a-ae5c-75cb82ee32dc" }
    ]
  }
}
```

3. `ListInstalledPackagesTool` again: expect exactly one InteractionKit, one UIKit, one Leaf, one SimpleVertexBaseColor. Two copies of one framework is a stop-and-report condition.

**Verify:** the argument shape of `InstallLensStudioPackage` (load its schema before the first call; an `InputValidationError` means the schema was not loaded, not that the tool is missing).

## 3. Step 2 - Material and audio assets (Milestone 01 output, imported in Milestone 02)

1. `asset-graphql` - create `Assets/Materials/VertexColorAdditive.mat` from the `SimpleVertexBaseColor` shader with additive blending, so black vertices are transparent:

```json
{
  "tool": "asset-graphql",
  "arguments": {
    "query": "mutation { createMaterialFromShader(name: \"VertexColorAdditive\", shaderUuid: \"70d03593-c7b4-410a-ae5c-75cb82ee32dc\", blendMode: \"Add\") { id name } }"
  }
}
```

2. Import the audio produced by `python -B scripts/generate_procedural_assets.py` (48 kHz, 16-bit, mono, −3 dBFS peak): `plate_mode_1_2.wav` … `plate_mode_4_6.wav` (14 loops, ascending frequency), `lock_chord_2_3.wav` (494.5, 618.1, 741.8, 989.0 Hz), `chime.wav`, `contact.wav`, `click.wav`. No `.glb` files: every mesh is built at runtime.

**Verify:** the mutation name and arguments with an `asset-graphql` introspection query first; fallback is `ExecuteEditorCode` creating the material through the Editor API, then `asset-graphql` to read it back.

## 4. Step 3 - `VirtualScene` Phase A: authored hierarchy (Milestone 02)

Phase A creates every authored SceneObject with **bare** script components (no `@input` values yet). Content that appears only after calibration is created disabled. Positions are local to the parent unless marked world.

```jsonc
{
  "tool": "VirtualScene",
  "arguments": {
    "command": "apply",
    "create": [
      { "name": "CalibrateStandInButton", "worldPositionCm": [0, -28, -78],
        "components": [{ "type": "ScriptComponent", "properties": { "script": "CalibrationStandInController" } }] },
      { "name": "OutOfFovArrow", "worldPositionCm": [0, 0, -80], "enabled": false },
      { "name": "EigenFieldRoot", "worldPositionCm": [0, -35, -95], "rotationDeg": [0, 0, 0],
        "components": [
          { "type": "ScriptComponent", "properties": { "script": "EigenFieldSession" } },
          { "type": "ScriptComponent", "properties": { "script": "WaveguideErgonomicsManager" } }
        ],
        "children": [
          { "name": "WorkbenchStandIn", "localPositionCm": [0, -0.6, 0], "components": [{ "type": "RenderMeshVisual", "properties": {} }] },
          { "name": "FieldRegionFrame", "localPositionCm": [0, 0.05, 0], "enabled": false },
          { "name": "MultipoleToken_A", "localPositionCm": [-8, 1.0, 0], "enabled": false,
            "components": [
              { "type": "ColliderComponent", "properties": { "shape": "Sphere", "radius": 2.0 } },
              { "type": "Interactable", "properties": {} },
              { "type": "InteractableManipulation", "properties": {} },
              { "type": "ScriptComponent", "properties": { "script": "MultipoleTokenController" } }
            ],
            "children": [{ "name": "HoverRing_A", "enabled": false }, { "name": "ContactFlash_A", "enabled": false }] },
          { "name": "MultipoleToken_B", "localPositionCm": [8, 1.0, 0], "enabled": false,
            "components": [
              { "type": "ColliderComponent", "properties": { "shape": "Sphere", "radius": 2.0 } },
              { "type": "Interactable", "properties": {} },
              { "type": "InteractableManipulation", "properties": {} },
              { "type": "ScriptComponent", "properties": { "script": "MultipoleTokenController" } }
            ],
            "children": [{ "name": "HoverRing_B", "enabled": false }, { "name": "ContactFlash_B", "enabled": false }] },
          { "name": "ParticleProbe", "localPositionCm": [0, 1.5, -8], "enabled": false },
          { "name": "AcousticBaffleNode", "localPositionCm": [0, 2.0, 0], "enabled": false },
          { "name": "CollectorRing", "localPositionCm": [4.10, 0.2, -11.28], "enabled": false },
          { "name": "LevitationTarget", "localPositionCm": [0, 3.0, 0], "enabled": false },
          { "name": "FieldMeshContainer", "localPositionCm": [0, 0.3, 0], "enabled": false,
            "components": [{ "type": "ScriptComponent", "properties": { "script": "EigenFieldSolver" } }],
            "children": [
              { "name": "StreamlineRibbons", "components": [{ "type": "RenderMeshVisual", "properties": {} }] },
              { "name": "TankSurface", "enabled": false, "components": [{ "type": "RenderMeshVisual", "properties": {} }] }
            ] },
          { "name": "CymaticPlateContainer", "localPositionCm": [0, 0.2, 0], "enabled": false,
            "components": [{ "type": "ScriptComponent", "properties": { "script": "CymaticMeshGenerator" } }],
            "children": [
              { "name": "PlateSurface", "enabled": false, "components": [{ "type": "RenderMeshVisual", "properties": {} }] },
              { "name": "GrainQuads", "enabled": false, "components": [{ "type": "RenderMeshVisual", "properties": {} }] },
              { "name": "StrobeLabel", "localPositionCm": [0, 0.5, 13.5], "enabled": false, "components": [{ "type": "Text", "properties": { "text": "Strobe view (slowed)" } }] },
              { "name": "ModelLabel", "localPositionCm": [0, 0.5, -13.5], "enabled": false, "components": [{ "type": "Text", "properties": { "text": "Model plate: real plates differ by >10%" } }] }
            ] },
          { "name": "ExplainerBadge", "localPositionCm": [14, 4, -6], "enabled": false, "components": [{ "type": "Text", "properties": {} }] },
          { "name": "ControlDeckFrame", "localPositionCm": [0, 1.2, 26.71], "rotationDeg": [-70, 0, 0], "enabled": false,
            "components": [
              { "type": "ScriptComponent", "properties": { "script": "FrequencySliceController" } },
              { "type": "ScriptComponent", "properties": { "script": "EigenFieldControlStripUI" } }
            ],
            "children": [
              { "name": "FrequencyReadout", "components": [{ "type": "Text", "properties": {} }] },
              { "name": "RecalibrateButton" },
              { "name": "FieldLinesButton" },
              { "name": "WaveTankButton" },
              { "name": "ChladniPlateButton" },
              { "name": "FieldModeSwitch", "enabled": false },
              { "name": "FrequencySlider" },
              { "name": "SweepModeButton" },
              { "name": "FlipPolarityButton" },
              { "name": "ResetFieldButton" },
              { "name": "StartChallengeButton" }
            ] },
          { "name": "SpatialAudioBank", "localPositionCm": [0, 2, 0], "enabled": false,
            "components": [{ "type": "ScriptComponent", "properties": { "script": "SpatialHarmonicAudioController" } }] },
          { "name": "LeafTestRunnerRoot", "localPositionCm": [0, 0, 0],
            "components": [{ "type": "ScriptComponent", "properties": { "script": "LeafIndex" } }] }
        ] }
    ]
  }
}
```

The deck rotation (−70° about X) turns a UIKit surface that faces +Z into one lying 20° above the desk plane and facing the viewer; its top edge then sits 2.39 cm above the bench, below the 3.68 cm sightline to the field. `SpatialAudioBank` also receives 14 + 3 `AudioComponent`s, one per imported clip.

**Verify:** the exact instruction keys (`create`, `children`, component `type` strings) against `ls-clad/references/bootstrap-shape.md`, which `specs-experience-builder` loads; the names, parents, positions, rotations and `enabled` flags above are the contract. Then `scene-graphql` query the hierarchy and compare every name and position with this list. Budget: Phase A + Phase B + one retry = at most 3 `VirtualScene` applies; never patch a partial apply with `scene-graphql` writes.

---

## 5. Step 4 - Core sync and the session hub (Milestone 03)

1. `python -B scripts/sync_core_to_lens.py` copies `libs/eigenfield-core/src/*.ts` to `Assets/Scripts/core/`. The core has no Lens globals and was unit-tested with Vitest against the ledger first.
2. Write `EigenFieldSession.ts`: the one state hub (`E-01`, `E-02`, `E-03`) and the fixed 60 Hz sub-stepper.

```typescript
// Assets/Scripts/EigenFieldSession.ts
import { SCIENCE } from "./core/constants";
import { FieldMode, Instrument, Source } from "./core/types";
import { PLATE_MODES, modeAmplitudes, snapToDetent } from "./core/plate";
import { doubleSlitScore, levitationRatio } from "./core/tank";
import { ChallengeEngine, ChallengeId } from "./core/challenges";

export type CalibrationMode = "STAND_IN" | "WORLD_QUERY";
export type TokenId = "A" | "B";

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

const ROOT_WORLD_CM = new vec3(0, -35, -95);
const HALF_X_CM = SCIENCE.FIELD_REGION_CM[0] / 2 - SCIENCE.HARD_SPHERE_CM / 2;
const HALF_Z_CM = SCIENCE.FIELD_REGION_CM[1] / 2 - SCIENCE.HARD_SPHERE_CM / 2;
const MAX_SUBSTEPS = 4;
const CHALLENGE_S = 30;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

@component
export class EigenFieldSession extends BaseScriptComponent {
  static instance: EigenFieldSession | null = null;

  readonly anchor: WorkbenchAnchorState = {
    anchorId: "EIGENFIELD_BENCH",
    originCm: ROOT_WORLD_CM,
    deskCm: new vec2(80, 60),
    fieldRegionCm: new vec2(SCIENCE.FIELD_REGION_CM[0], SCIENCE.FIELD_REGION_CM[1]),
    isCalibrated: false,
    calibrationMode: "STAND_IN",
  };

  readonly tokens: MultipoleEmitterNode[] = [
    { nodeId: "A", positionLocalCm: new vec3(-8, 1, 0), strength: 1, phaseRad: 0, polarity: "SOURCE", isGrabbed: false },
    { nodeId: "B", positionLocalCm: new vec3(8, 1, 0), strength: -1, phaseRad: 0, polarity: "SINK", isGrabbed: false },
  ];

  /** Core-facing view of the two tokens; kept in sync by writeToken(). */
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

  private readonly stepListeners: Array<(dtS: number, tSimS: number) => void> = [];
  private readonly stateListeners: Array<() => void> = [];
  private readonly engine = new ChallengeEngine();
  private readonly dtS = 1 / SCIENCE.SIM_HZ;
  private accumulatorS = 0;
  private tSimS = 0;
  private challengeRunning = false;

  onAwake(): void {
    EigenFieldSession.instance = this;
    this.createEvent("UpdateEvent").bind(() => {
      this.advance(getDeltaTime());
    });
  }

  addStepListener(fn: (dtS: number, tSimS: number) => void): void {
    this.stepListeners.push(fn);
  }

  addStateListener(fn: () => void): void {
    this.stateListeners.push(fn);
  }

  setCalibrated(mode: CalibrationMode): void {
    this.anchor.isCalibrated = true;
    this.anchor.calibrationMode = mode;
    this.sceneObject.getTransform().setWorldPosition(ROOT_WORLD_CM);
    this.notify();
  }

  setInstrument(i: Instrument): void {
    this.grid.instrument = i;
    this.setFrequency(this.grid.frequencyHz);
  }

  setFieldMode(m: FieldMode): void {
    this.grid.fieldMode = m;
    this.notify();
  }

  setFrequency(fHz: number): void {
    const g = this.grid;
    const band = g.instrument === "WAVE_TANK" ? SCIENCE.TANK_HZ : SCIENCE.PLATE_HZ;
    let f = clamp(fHz, band[0], band[1]);
    if (g.instrument === "CHLADNI_PLATE") {
      f = snapToDetent(f).fHz;
      const idx = modeAmplitudes(f, g.modeAmplitudes);
      g.dominantMode = [PLATE_MODES[idx].n, PLATE_MODES[idx].m];
    }
    g.frequencyHz = f;
    this.notify();
  }

  /** Field Lines: toggle B's sign. Wave Tank: add π to B's phase. A is never flipped (D5). */
  flipPolarity(): void {
    const b = this.tokens[1];
    if (this.grid.instrument === "WAVE_TANK") {
      b.phaseRad += Math.PI;
      if (b.phaseRad > Math.PI) {
        b.phaseRad -= 2 * Math.PI;
      }
      this.sources[1].phaseRad = b.phaseRad;
    } else {
      b.strength = -b.strength;
      b.polarity = b.strength >= 0 ? "SOURCE" : "SINK";
      this.sources[1].strength = b.strength;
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
    this.writeToken(0, -8, 1, 0);
    this.writeToken(1, 8, 1, 0);
    this.setStrength(0, 1);
    this.setStrength(1, -1);
    this.setPhase(0, 0);
    this.setPhase(1, 0);
    this.setFrequency(g.instrument === "WAVE_TANK" ? SCIENCE.TANK_HZ[0] : SCIENCE.PLATE_HZ[0]);
  }

  setBaffle(enabled: boolean): void {
    this.grid.baffleEnabled = enabled;
    this.notify();
  }

  startChallenge(id: ChallengeId): void {
    this.resetField();
    const g = this.grid;
    if (id === 1) {
      // Asymmetric and in phase, so one Flip Polarity does not null the droplet (D5).
      g.instrument = "WAVE_TANK";
      this.setStrength(0, 1);
      this.setStrength(1, 1);
      this.setPhase(0, 0);
      this.setPhase(1, 0);
      this.writeToken(0, -12, 1, 0);
      this.writeToken(1, 7, 1, 5);
      this.setFrequency(SCIENCE.CHALLENGES.levitationHz);
    } else if (id === 2) {
      // A on the near side of the baffle; B muted. A stays at z >= 2.5 (D6).
      g.instrument = "WAVE_TANK";
      g.baffleEnabled = true;
      this.setStrength(0, 1);
      this.setStrength(1, 0);
      this.setPhase(0, 0);
      this.setPhase(1, 0);
      this.writeToken(0, 0, 1, 10);
      this.writeToken(1, 16, 1, 12);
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
    const other = this.tokens[1 - i].positionLocalCm;
    let x = clamp(xCm, -HALF_X_CM, HALF_X_CM);
    let z = clamp(zCm, -HALF_Z_CM, HALF_Z_CM);
    if (this.grid.challenge.id === 2 && id === "A") {
      z = Math.max(z, 2.5);
    }
    const dx = x - other.x;
    const dz = z - other.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 1e-6) {
      x = other.x + SCIENCE.HARD_SPHERE_CM;
      z = other.z;
    } else if (d < SCIENCE.HARD_SPHERE_CM) {
      const s = SCIENCE.HARD_SPHERE_CM / d;
      x = other.x + dx * s;
      z = other.z + dz * s;
    }
    if (this.grid.challenge.id === 2 && id === "A" && z < 2.5) {
      z = 2.5;
    }
    this.writeToken(i, x, this.tokens[i].positionLocalCm.y, z);
    this.notify();
  }

  private setPhase(i: number, phaseRad: number): void {
    this.tokens[i].phaseRad = phaseRad;
    this.sources[i].phaseRad = phaseRad;
  }

  /** LEAF only: places a token without clamps (used to push it out of view). */
  __testPlaceToken(id: TokenId, local: [number, number, number]): void {
    this.writeToken(id === "A" ? 0 : 1, local[0], local[1], local[2]);
    this.notify();
  }

  private writeToken(i: number, x: number, y: number, z: number): void {
    this.tokens[i].positionLocalCm = new vec3(x, y, z);
    this.sources[i].x = x;
    this.sources[i].z = z;
  }

  private setStrength(i: number, strength: number): void {
    this.tokens[i].strength = strength;
    this.tokens[i].polarity = strength >= 0 ? "SOURCE" : "SINK";
    this.sources[i].strength = strength;
  }

  private advance(frameDtS: number): void {
    if (!this.anchor.isCalibrated) {
      return;
    }
    this.accumulatorS = Math.min(this.accumulatorS + frameDtS, MAX_SUBSTEPS * this.dtS);
    while (this.accumulatorS >= this.dtS) {
      this.accumulatorS -= this.dtS;
      this.tSimS += this.dtS;
      for (let k = 0; k < this.stepListeners.length; k++) {
        this.stepListeners[k](this.dtS, this.tSimS);
      }
      this.updateChallenge();
    }
  }

  private updateChallenge(): void {
    if (!this.challengeRunning) {
      return;
    }
    const c = this.grid.challenge;
    let metric = this.grid.lockFraction;
    if (c.id === 1) {
      metric = levitationRatio(this.sources[0], this.sources[1], SCIENCE.CHALLENGES.levitationHz);
    } else if (c.id === 2) {
      metric = doubleSlitScore(this.sources[0], SCIENCE.CHALLENGES.doubleSlitHz);
    }
    const r = this.engine.update(metric, this.tSimS);
    c.stars = r.stars;
    c.elapsedS = CHALLENGE_S - r.timeLeftS;
    if (r.done) {
      this.stopChallenge();
      this.notify();
    }
  }

  private stopChallenge(): void {
    this.engine.stop();
    this.challengeRunning = false;
  }

  private notify(): void {
    for (let k = 0; k < this.stateListeners.length; k++) {
      this.stateListeners[k]();
    }
  }
}
```

Challenge set-ups (D5, D6): Challenge 1 starts asymmetric and in phase, A at local (−12, 1, 0) and B at (+7, 1, +5), both strength +1 and phase 0, so one Flip Polarity (which adds π to B's phase in the tank) does not null the droplet. The learner moves B. Challenge 2 starts with A at (0, 1, +10) and B parked at (+16, 1, +12) with strength 0; A is clamped to z ≥ +2.5, its side of the baffle. A centred source scores 0.115; winning positions are x ∈ [5.25, 8.5] cm on z = +10. "Start Challenge" picks 3 on the plate and alternates 1 and 2 in the tank. Reset Field clears the baffle. `snapToDetent` in the core snaps to the nearest mode by |f − f_nm| / f_nm when detent windows overlap (D1).

## 6. Step 5 - Instruments: mesh helpers, field lines, tank, plate (Milestone 03)

```typescript
// Assets/Scripts/ProceduralMeshLibrary.ts  (helpers; the Milestone 03 version also builds pucks, rings, chevron and desk outline)
export const STRIDE = 7;

export function createColorMeshBuilder(): MeshBuilder {
  const mb = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "color", components: 4 },
  ]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  return mb;
}

export function appendGrid(mb: MeshBuilder, nx: number, nz: number, widthCm: number, depthCm: number, xzOut: Float32Array): void {
  const verts: number[] = [];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i / (nx - 1) - 0.5) * widthCm;
      const z = (j / (nz - 1) - 0.5) * depthCm;
      xzOut[2 * (j * nx + i)] = x;
      xzOut[2 * (j * nx + i) + 1] = z;
      verts.push(x, 0, z, 0, 0, 0, 1);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
    }
  }
  mb.appendVerticesInterleaved(verts);
  mb.appendIndices(idx);
  mb.updateMesh();
}

export function appendRibbons(mb: MeshBuilder, lines: number, steps: number): void {
  const verts: number[] = new Array(lines * steps * 2 * STRIDE).fill(0);
  const idx: number[] = [];
  for (let l = 0; l < lines; l++) {
    for (let k = 0; k < steps - 1; k++) {
      const v = (l * steps + k) * 2;
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    }
  }
  mb.appendVerticesInterleaved(verts);
  mb.appendIndices(idx);
  mb.updateMesh();
}

export function appendQuads(mb: MeshBuilder, count: number): void {
  const verts: number[] = new Array(count * 4 * STRIDE).fill(0);
  const idx: number[] = [];
  for (let q = 0; q < count; q++) {
    const v = q * 4;
    idx.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
  }
  mb.appendVerticesInterleaved(verts);
  mb.appendIndices(idx);
  mb.updateMesh();
}

export function writeVertex(mb: MeshBuilder, i: number, s: number[], x: number, y: number, z: number, r: number, g: number, b: number): void {
  s[0] = x; s[1] = y; s[2] = z; s[3] = r; s[4] = g; s[5] = b; s[6] = 1;
  mb.setVertexInterleaved(i, s);
}
```

```typescript
// Assets/Scripts/EigenFieldSolver.ts  (F-03 field lines and wave tank; M-01, M-02; API-02)
import { SCIENCE } from "./core/constants";
import { FieldMode, Source } from "./core/types";
import { StreamlineBuffers, createStreamlineBuffers, probeCurlDiv, traceStreamlines } from "./core/fields";
import { DOUBLE_SLIT, tankHeight } from "./core/tank";
import { EigenFieldSession, MultipoleEmitterNode } from "./EigenFieldSession";
import { appendGrid, appendRibbons, createColorMeshBuilder, writeVertex } from "./ProceduralMeshLibrary";

const POINT_STRIDE = 2; // core layout: (x, z) pairs, line-major; Verify 12.3
const RIBBON_HALF_CM = 0.15;
const TANK_NX = 64;
const TANK_NZ = 48;
const TANK_DISPLAY_CM = 1.2;
const PROBE_SPIN_GAIN = 40;

@component
export class EigenFieldSolver extends BaseScriptComponent {
  @input streamlineVisual!: RenderMeshVisual;
  @input tankVisual!: RenderMeshVisual;
  @input vertexColorMaterial!: Material;
  @input probe!: SceneObject;

  private readonly lines: StreamlineBuffers = createStreamlineBuffers(SCIENCE.STREAMLINES.maxLines, SCIENCE.STREAMLINES.steps);
  private readonly scratchSources: Source[] = [
    { x: 0, z: 0, strength: 0, phaseRad: 0 },
    { x: 0, z: 0, strength: 0, phaseRad: 0 },
  ];
  private readonly vtx: number[] = [0, 0, 0, 0, 0, 0, 1];
  private readonly tankXZ = new Float32Array(TANK_NX * TANK_NZ * 2);
  private ribbon!: MeshBuilder;
  private tank!: MeshBuilder;
  private session!: EigenFieldSession;
  private dirty = true;
  private lineCount = 0;
  private lastCurl = 0;
  private probeAngleRad = 0;

  onAwake(): void {
    this.ribbon = createColorMeshBuilder();
    appendRibbons(this.ribbon, SCIENCE.STREAMLINES.maxLines, SCIENCE.STREAMLINES.steps);
    this.tank = createColorMeshBuilder();
    appendGrid(this.tank, TANK_NX, TANK_NZ, SCIENCE.FIELD_REGION_CM[0], SCIENCE.FIELD_REGION_CM[1], this.tankXZ);
    this.createEvent("OnStartEvent").bind(() => {
      this.streamlineVisual.mesh = this.ribbon.getMesh();
      this.streamlineVisual.mainMaterial = this.vertexColorMaterial;
      this.tankVisual.mesh = this.tank.getMesh();
      this.tankVisual.mainMaterial = this.vertexColorMaterial;
      this.session = EigenFieldSession.instance!;
      this.session.addStateListener(() => {
        this.dirty = true;
      });
      this.session.addStepListener((dtS: number, tSimS: number) => {
        this.step(dtS, tSimS);
      });
    });
  }

  /** API-02 */
  updateMultipoleNodes(nodes: readonly MultipoleEmitterNode[], fieldMode: FieldMode): { streamlineCount: number; curlAtProbe: number; divAtProbe: number } {
    for (let i = 0; i < 2; i++) {
      const src = this.scratchSources[i];
      src.x = nodes[i].positionLocalCm.x;
      src.z = nodes[i].positionLocalCm.z;
      src.strength = nodes[i].strength;
      src.phaseRad = nodes[i].phaseRad;
    }
    this.lineCount = traceStreamlines(fieldMode, this.scratchSources, this.lines);
    this.writeRibbons(fieldMode);
    const p = this.probe.getTransform().getLocalPosition();
    const cd = probeCurlDiv(fieldMode, p.x, p.z, this.scratchSources);
    this.lastCurl = cd.curl;
    return { streamlineCount: this.lineCount, curlAtProbe: cd.curl, divAtProbe: cd.div };
  }

  private step(dtS: number, tSimS: number): void {
    const g = this.session.grid;
    if (g.instrument === "FIELD_LINES") {
      if (this.dirty) {
        this.updateMultipoleNodes(this.session.tokens, g.fieldMode);
        this.dirty = false;
      }
      this.probeAngleRad += PROBE_SPIN_GAIN * this.lastCurl * dtS;
      this.probe.getTransform().setLocalRotation(quat.angleAxis(this.probeAngleRad, vec3.up()));
    } else if (g.instrument === "WAVE_TANK") {
      this.writeTank(g.frequencyHz, tSimS, g.baffleEnabled);
    }
  }

  private writeRibbons(fieldMode: FieldMode): void {
    const steps = this.lines.steps;
    let v = 0;
    for (let l = 0; l < this.lines.maxLines; l++) {
      const n = l < this.lineCount ? this.lines.counts[l] : 0;
      for (let k = 0; k < steps; k++) {
        const kk = n > 0 ? Math.min(k, n - 1) : 0;
        const base = (l * steps + kk) * POINT_STRIDE;
        const x = n > 0 ? this.lines.points[base] : 0;
        const z = n > 0 ? this.lines.points[base + 1] : 0;
        const u = k / (steps - 1);
        const on = n > 0 ? 1 : 0;
        // E: cyan #00F0FF at the source end to amber #FFAA00 at the sink end. B: emerald #00FF88.
        const r = on * (fieldMode === "E" ? u : 0);
        const gr = on * (fieldMode === "E" ? 0.941 - 0.274 * u : 1);
        const b = on * (fieldMode === "E" ? 1 - u : 0.533);
        writeVertex(this.ribbon, v++, this.vtx, x, RIBBON_HALF_CM, z, r, gr, b);
        writeVertex(this.ribbon, v++, this.vtx, x, -RIBBON_HALF_CM, z, r, gr, b);
      }
    }
    this.ribbon.updateMesh();
  }

  private writeTank(fHz: number, tSimS: number, baffle: boolean): void {
    const src = this.session.sources;
    const slit = baffle ? DOUBLE_SLIT : null;
    for (let i = 0; i < TANK_NX * TANK_NZ; i++) {
      const x = this.tankXZ[2 * i];
      const z = this.tankXZ[2 * i + 1];
      const h = Math.max(-1, Math.min(1, tankHeight(x, z, src, fHz, tSimS, slit)));
      // crests cyan #00F0FF, troughs amber #FFAA00, nodes dark (= transparent)
      const r = h < 0 ? -h : 0;
      const gr = h < 0 ? -0.667 * h : 0.941 * h;
      const b = h > 0 ? h : 0;
      writeVertex(this.tank, i, this.vtx, x, TANK_DISPLAY_CM * h, z, r, gr, b);
    }
    this.tank.updateMesh();
  }
}
```

```typescript
// Assets/Scripts/CymaticMeshGenerator.ts  (F-04 plate and 600 grains; M-02; API-03)
import { SCIENCE } from "./core/constants";
import { Instrument } from "./core/types";
import { PLATE_MODES, chladniW, plateHeight } from "./core/plate";
import { GrainField } from "./core/grains";
import { EigenFieldGridState, EigenFieldSession } from "./EigenFieldSession";
import { appendGrid, appendQuads, createColorMeshBuilder, writeVertex } from "./ProceduralMeshLibrary";

const N = 32;
const GRAIN_HALF_CM = 0.15;
const PLATE_DISPLAY_CM = 0.8;

@component
export class CymaticMeshGenerator extends BaseScriptComponent {
  @input plateVisual!: RenderMeshVisual;
  @input grainVisual!: RenderMeshVisual;
  @input vertexColorMaterial!: Material;

  private readonly grains = new GrainField(SCIENCE.LANGEVIN.particles, SCIENCE.SEED);
  private readonly plateXZ = new Float32Array(N * N * 2);
  private readonly plateH = new Float32Array(N * N);
  private readonly plateNodal = new Uint8Array(N * N);
  private readonly vtx: number[] = [0, 0, 0, 0, 0, 0, 1];
  private plate!: MeshBuilder;
  private grainMesh!: MeshBuilder;
  private session!: EigenFieldSession;
  private dominantIndex = 0;

  onAwake(): void {
    this.plate = createColorMeshBuilder();
    appendGrid(this.plate, N, N, SCIENCE.PLATE_SIDE_CM, SCIENCE.PLATE_SIDE_CM, this.plateXZ);
    this.grainMesh = createColorMeshBuilder();
    appendQuads(this.grainMesh, SCIENCE.LANGEVIN.particles);
    this.createEvent("OnStartEvent").bind(() => {
      this.plateVisual.mesh = this.plate.getMesh();
      this.plateVisual.mainMaterial = this.vertexColorMaterial;
      this.grainVisual.mesh = this.grainMesh.getMesh();
      this.grainVisual.mainMaterial = this.vertexColorMaterial;
      this.session = EigenFieldSession.instance!;
      this.session.addStateListener(() => {
        this.refreshShape();
      });
      this.session.addStepListener((dtS: number, tSimS: number) => {
        this.step(dtS, tSimS);
      });
    });
  }

  /** API-03 */
  setDrive(frequencyHz: number, instrument: Instrument): EigenFieldGridState {
    if (this.session.grid.instrument !== instrument) {
      this.session.setInstrument(instrument);
    }
    this.session.setFrequency(frequencyHz);
    return this.session.grid;
  }

  /** Restarts the seeded grain run from a uniform spread (challenge start, Reset Field). */
  resetGrains(): void {
    this.grains.reset();
    if (this.session) {
      this.session.grid.lockFraction = 0;
    }
  }

  private refreshShape(): void {
    const g = this.session.grid;
    if (g.instrument !== "CHLADNI_PLATE") {
      return;
    }
    for (let k = 0; k < PLATE_MODES.length; k++) {
      if (PLATE_MODES[k].n === g.dominantMode[0] && PLATE_MODES[k].m === g.dominantMode[1]) {
        this.dominantIndex = k;
      }
    }
    const dom = PLATE_MODES[this.dominantIndex];
    for (let i = 0; i < N * N; i++) {
      const u = (i % N) / (N - 1);
      const v = Math.floor(i / N) / (N - 1);
      this.plateH[i] = plateHeight(u, v, g.modeAmplitudes);
      this.plateNodal[i] = Math.abs(chladniW(dom.n, dom.m, u, v)) < SCIENCE.LANGEVIN.delta ? 1 : 0;
    }
  }

  private step(dtS: number, tSimS: number): void {
    const g = this.session.grid;
    if (g.instrument !== "CHLADNI_PLATE") {
      return;
    }
    this.grains.step(g.modeAmplitudes, dtS);
    g.lockFraction = this.grains.lockFraction(this.dominantIndex);
    const strobe = Math.cos(2 * Math.PI * SCIENCE.STROBE_HZ * tSimS);
    const resonant = g.modeAmplitudes[this.dominantIndex] > 0.5;
    for (let i = 0; i < N * N; i++) {
      const h = this.plateH[i];
      const nodal = resonant && this.plateNodal[i] === 1;
      const w = 0.35 + 0.65 * Math.min(1, Math.abs(h));
      writeVertex(this.plate, i, this.vtx, this.plateXZ[2 * i], PLATE_DISPLAY_CM * h * strobe, this.plateXZ[2 * i + 1],
        nodal ? 0 : w, nodal ? 1 : w, nodal ? 0.533 : w);
    }
    this.plate.updateMesh();
    this.writeGrains();
  }

  private writeGrains(): void {
    const dom = PLATE_MODES[this.dominantIndex];
    const side = SCIENCE.PLATE_SIDE_CM;
    for (let q = 0; q < this.grains.count; q++) {
      const u = this.grains.uv[2 * q];
      const v = this.grains.uv[2 * q + 1];
      const x = (u - 0.5) * side;
      const z = (v - 0.5) * side;
      const locked = Math.abs(chladniW(dom.n, dom.m, u, v)) < SCIENCE.LANGEVIN.delta;
      const r = locked ? 0 : 1;
      const b = locked ? 0.533 : 1;
      const base = q * 4;
      writeVertex(this.grainMesh, base, this.vtx, x - GRAIN_HALF_CM, 0.25, z - GRAIN_HALF_CM, r, 1, b);
      writeVertex(this.grainMesh, base + 1, this.vtx, x + GRAIN_HALF_CM, 0.25, z - GRAIN_HALF_CM, r, 1, b);
      writeVertex(this.grainMesh, base + 2, this.vtx, x - GRAIN_HALF_CM, 0.25, z + GRAIN_HALF_CM, r, 1, b);
      writeVertex(this.grainMesh, base + 3, this.vtx, x + GRAIN_HALF_CM, 0.25, z + GRAIN_HALF_CM, r, 1, b);
    }
    this.grainMesh.updateMesh();
  }
}
```

**Budgets to measure (not results):** field lines ≤ 1.0 ms, tank ≤ 1.5 ms, plate + grains ≤ 1.2 ms, worst active instrument 2.15 ms of the 22.2 ms frame. Measure with the Lens Studio profiler in the preview and later on device; record the numbers in the handoff ledger.

## 7. Step 6 - Stand-in and pucks (Milestone 04)

```typescript
// Assets/Scripts/CalibrationStandInController.ts  (F-01, API-01, E-01)
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { CalibrationMode, EigenFieldSession, WorkbenchAnchorState } from "./EigenFieldSession";

@component
export class CalibrationStandInController extends BaseScriptComponent {
  @input calibratedContent!: SceneObject[];

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      const button = this.sceneObject.createComponent(Button.getTypeName()) as Button;
      button.setVariant({ theme: "System3", shape: "Capsule", style: "Primary" });
      button.size = new vec3(18, 5, 1);
      button.initialize();
      addContentToElement(this.sceneObject, { text: "Calibrate Tabletop (Stand-In)" });
      button.onTriggerUp.add(() => {
        this.calibrateWorkbench("STAND_IN");
      });
    });
  }

  /** API-01. Also called by the deck's Recalibrate button and the "Calibrate" voice phrase. */
  calibrateWorkbench(mode: CalibrationMode = "STAND_IN"): WorkbenchAnchorState {
    const session = EigenFieldSession.instance!;
    session.setCalibrated(mode);
    for (let i = 0; i < this.calibratedContent.length; i++) {
      this.calibratedContent[i].enabled = true;
    }
    this.sceneObject.enabled = false;
    print("[EigenField] calibrated " + mode + " at (0, -35, -95) cm");
    return session.anchor;
  }
}
```

The controller sits on the authored `CalibrateStandInButton` SceneObject, so the UIKit `Button` (and the InteractionKit `Interactable` it creates on the same object) carries that name; LEAF finds it with `findInteractableByName("CalibrateStandInButton")`.

```typescript
// Assets/Scripts/MultipoleTokenController.ts  (F-02, F-02.1, E-02, M-03; one instance per puck)
import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { InteractableManipulation } from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation";
import { SCIENCE } from "./core/constants";
import { OneEuroFilterVec3 } from "./core/oneEuro";
import { EigenFieldSession, TokenId } from "./EigenFieldSession";

const CONTACT_FLASH_S = 0.3;

@component
export class MultipoleTokenController extends BaseScriptComponent {
  @input tokenId: string = "A";
  @input hoverRing!: SceneObject;
  @input contactFlash!: SceneObject;

  private interactable!: Interactable;
  private manipulation!: InteractableManipulation;
  private readonly filter = new OneEuroFilterVec3(SCIENCE.ONE_EURO.minCutoffHz, SCIENCE.ONE_EURO.betaPerCm, SCIENCE.ONE_EURO.dCutoffHz);
  private readonly filtered = new Float32Array(3);
  private session: EigenFieldSession | null = null;
  private grabbed = false;
  private flashUntilS = 0;

  onAwake(): void {
    this.interactable = this.sceneObject.getComponent(Interactable.getTypeName()) as Interactable;
    this.manipulation = this.sceneObject.getComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
    this.createEvent("OnStartEvent").bind(() => {
      this.session = EigenFieldSession.instance;
      this.interactable.onHoverEnter.add(() => {
        this.hoverRing.enabled = true;
      });
      this.interactable.onHoverExit.add(() => {
        this.hoverRing.enabled = false;
      });
      this.manipulation.onManipulationStart.add(() => {
        this.setGrabbed(true);
      });
      this.manipulation.onManipulationEnd.add(() => {
        this.setGrabbed(false);
      });
    });
    this.createEvent("LateUpdateEvent").bind(() => {
      this.followHand();
    });
  }

  private setGrabbed(value: boolean): void {
    this.grabbed = value;
    this.filter.reset();
    if (this.session) {
      this.session.tokens[this.index()].isGrabbed = value;
    }
  }

  private index(): number {
    return this.tokenId === "B" ? 1 : 0;
  }

  private followHand(): void {
    const s = this.session;
    if (!s) {
      return;
    }
    const i = this.index();
    const t = this.sceneObject.getTransform();
    if (this.grabbed) {
      const w = t.getWorldPosition();
      const o = s.anchor.originCm;
      this.filter.filter(w.x - o.x, w.y - o.y, w.z - o.z, getTime(), this.filtered);
      s.setTokenPosition(this.tokenId as TokenId, this.filtered[0], this.filtered[2]);
    }
    const p = s.tokens[i].positionLocalCm;
    t.setLocalPosition(p);
    const q = s.tokens[1 - i].positionLocalCm;
    const sep = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.z - q.z) * (p.z - q.z));
    if (this.grabbed && sep <= SCIENCE.HARD_SPHERE_CM + 0.01) {
      this.flashUntilS = getTime() + CONTACT_FLASH_S;
    }
    this.contactFlash.enabled = getTime() < this.flashUntilS;
  }
}
```

InteractionKit's `MouseInteractor` drives the same `Interactable` and `InteractableManipulation` events in the preview, so no manual editor mock is added (adding one would double-fire) `[S28]`. On glasses the bench is beyond seated reach, so the pucks are targeted by far-field ray pinch with the hand resting low.

## 8. Step 7 - Control Deck, voice twins and challenges (Milestone 05)

```typescript
// Assets/Scripts/FrequencySliceController.ts  (F-05, F-05.1, F-05.2, F-04.2, M-04, API-05)
import { SCIENCE } from "./core/constants";
import { snapToDetent } from "./core/plate";
import { explain } from "./core/explainer";
import { ChallengeId } from "./core/challenges";
import { EigenFieldSession } from "./EigenFieldSession";
import { CalibrationStandInController } from "./CalibrationStandInController";
import { CymaticMeshGenerator } from "./CymaticMeshGenerator";
import { EigenFieldControlStripUI } from "./EigenFieldControlStripUI";

export type DeckCommand =
  | "CALIBRATE" | "FIELD_LINES" | "WAVE_TANK" | "CHLADNI_PLATE" | "FIELD_MODE"
  | "SWEEP_MODE" | "FLIP_POLARITY" | "RESET_FIELD" | "START_CHALLENGE";

const VOICE: Array<[string, DeckCommand]> = [
  ["calibrate", "CALIBRATE"],
  ["sweep mode", "SWEEP_MODE"],
  ["flip polarity", "FLIP_POLARITY"],
  ["reset field", "RESET_FIELD"],
  ["start challenge", "START_CHALLENGE"],
];
const SWEEP_S = 12;
const PAUSE_S = 1.5;
const DETENT_OMEGA = 5.8 / 0.35; // critically damped: about 98% settled after 0.35 s

@component
export class FrequencySliceController extends BaseScriptComponent {
  @input calibration!: CalibrationStandInController;
  @input plate!: CymaticMeshGenerator;
  @input ui!: EigenFieldControlStripUI;
  @input readout!: Text;
  @input badge!: Text;

  private session!: EigenFieldSession;
  private sweeping = false;
  private sweepV = 0;
  private pauseLeftS = 0;
  private lastPausedMode = -1;
  private knobV = 0;
  private knobVel = 0;
  private targetV = 0;
  private writingSlider = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.session = EigenFieldSession.instance!;
      this.session.addStepListener((dtS: number) => {
        this.step(dtS);
      });
      this.session.addStateListener(() => {
        this.refreshText();
      });
      this.bindVoice();
    });
  }

  isSweeping(): boolean {
    return this.sweeping;
  }

  /** Called by EigenFieldControlStripUI with the slider's normalised value. */
  onSliderMoved(v: number): void {
    if (this.writingSlider) {
      return;
    }
    this.knobV = v;
    this.setSliderFrequency(this.valueToHz(v));
  }

  /** The one path from slider, sweep and LEAF into the session; the session applies the ±2% detent. */
  setSliderFrequency(fHz: number): void {
    this.session.setFrequency(fHz);
    this.targetV = this.hzToValue(this.session.grid.frequencyHz);
  }

  /** Every button and every recognised phrase lands here, so voice and buttons cannot drift apart. */
  executeCommand(cmd: DeckCommand): void {
    const s = this.session;
    switch (cmd) {
      case "CALIBRATE":
        this.calibration.calibrateWorkbench("STAND_IN");
        break;
      case "FIELD_LINES":
        s.setInstrument("FIELD_LINES");
        break;
      case "FIELD_MODE":
        if (s.grid.instrument === "FIELD_LINES") {
          s.setFieldMode(s.grid.fieldMode === "E" ? "B" : "E");
        }
        break;
      case "WAVE_TANK":
      case "CHLADNI_PLATE":
        s.setInstrument(cmd);
        break;
      case "SWEEP_MODE":
        this.sweeping = !this.sweeping;
        this.sweepV = 0;
        this.pauseLeftS = 0;
        this.lastPausedMode = -1;
        break;
      case "FLIP_POLARITY":
        s.flipPolarity();
        break;
      case "RESET_FIELD":
        this.sweeping = false;
        s.resetField();
        this.plate.resetGrains();
        break;
      case "START_CHALLENGE": {
        const g = s.grid;
        const id: ChallengeId = g.instrument === "WAVE_TANK" ? (g.challenge.id === 1 ? 2 : 1) : 3;
        s.startChallenge(id);
        this.plate.resetGrains();
        break;
      }
    }
  }

  /** Voice handler; LEAF calls it directly because the preview may have no microphone. */
  handleTranscript(text: string): DeckCommand | null {
    const t = text.toLowerCase();
    for (let i = 0; i < VOICE.length; i++) {
      if (t.indexOf(VOICE[i][0]) >= 0) {
        this.executeCommand(VOICE[i][1]);
        return VOICE[i][1];
      }
    }
    return null;
  }

  private bindVoice(): void {
    let asr: AsrModule | null = null;
    try {
      asr = require("LensStudio:AsrModule") as AsrModule;
    } catch (e) {
      asr = null;
    }
    if (!asr) {
      print("[EigenField] AsrModule unavailable; the button twins carry every command");
      return;
    }
    const options = AsrModule.AsrTranscriptionOptions.create();
    options.mode = AsrModule.AsrMode.HighAccuracy;
    options.onTranscriptionUpdateEvent.add((e: AsrModule.TranscriptionUpdateEvent) => {
      if (e.isFinal) {
        this.handleTranscript(e.text);
      }
    });
    options.onTranscriptionErrorEvent.add((code: AsrModule.AsrStatusCode) => {
      print("[EigenField] ASR error " + code);
    });
    asr.startTranscribing(options);
  }

  private step(dtS: number): void {
    const err = this.knobV - this.targetV;
    if (Math.abs(err) > 1e-4 || Math.abs(this.knobVel) > 1e-4) {
      this.knobVel += (-2 * DETENT_OMEGA * this.knobVel - DETENT_OMEGA * DETENT_OMEGA * err) * dtS;
      this.knobV += this.knobVel * dtS;
      this.writingSlider = true;
      this.ui.setSliderValue(this.knobV);
      this.writingSlider = false;
    }
    if (!this.sweeping) {
      return;
    }
    if (this.pauseLeftS > 0) {
      this.pauseLeftS -= dtS;
      return;
    }
    this.sweepV += dtS / SWEEP_S;
    if (this.sweepV >= 1) {
      this.sweeping = false;
      return;
    }
    const raw = this.valueToHz(this.sweepV);
    const d = snapToDetent(raw);
    if (this.session.grid.instrument === "CHLADNI_PLATE" && d.snapped && d.modeIndex !== this.lastPausedMode) {
      this.lastPausedMode = d.modeIndex;
      this.pauseLeftS = PAUSE_S;
    }
    this.knobV = this.sweepV;
    this.setSliderFrequency(raw);
  }

  private band(): readonly number[] {
    return this.session.grid.instrument === "WAVE_TANK" ? SCIENCE.TANK_HZ : SCIENCE.PLATE_HZ;
  }

  private valueToHz(v: number): number {
    const b = this.band();
    return b[0] * Math.pow(b[1] / b[0], Math.max(0, Math.min(1, v)));
  }

  private hzToValue(fHz: number): number {
    const b = this.band();
    return Math.log(fHz / b[0]) / Math.log(b[1] / b[0]);
  }

  private refreshText(): void {
    const g = this.session.grid;
    const mode = g.instrument === "CHLADNI_PLATE" ? "  mode (" + g.dominantMode[0] + "," + g.dominantMode[1] + ")" : "";
    this.readout.text = g.frequencyHz.toFixed(1) + " Hz" + mode;
    this.badge.text = explain({
      instrument: g.instrument,
      fieldMode: g.fieldMode,
      dominant: g.dominantMode,
      challenge: g.challenge.id === 0 ? undefined : g.challenge.id,
      stars: g.challenge.stars,
    });
  }
}
```

```typescript
// Assets/Scripts/EigenFieldControlStripUI.ts  (F-05 UIKit deck; Flex layout, +0.08 cm layers)
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { Slider } from "UIKit.lspkg/Scripts/Components/Slider/Slider";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { findSceneObjectByName } from "Leaf.lspkg/Utils/common/Utils";
import { DeckCommand, FrequencySliceController } from "./FrequencySliceController";

/** Row 1 is the instruments plus FieldModeSwitch. Row 2 is the five voice twins minus Calibrate, which lives on row 1 as Recalibrate. */
const ROW_INSTRUMENTS: Array<[string, string, DeckCommand]> = [
  ["RecalibrateButton", "Recalibrate", "CALIBRATE"],
  ["FieldLinesButton", "Field Lines", "FIELD_LINES"],
  ["WaveTankButton", "Wave Tank", "WAVE_TANK"],
  ["ChladniPlateButton", "Chladni Plate", "CHLADNI_PLATE"],
  ["FieldModeSwitch", "E / B", "FIELD_MODE"],
];
const ROW_COMMANDS: Array<[string, string, DeckCommand]> = [
  ["SweepModeButton", "Sweep Mode", "SWEEP_MODE"],
  ["FlipPolarityButton", "Flip Polarity", "FLIP_POLARITY"],
  ["ResetFieldButton", "Reset Field", "RESET_FIELD"],
  ["StartChallengeButton", "Start Challenge", "START_CHALLENGE"],
];
const LAYER_OFFSET_CM = 0.08;
const ROW_PITCH_CM = 4.0;

@component
export class EigenFieldControlStripUI extends BaseScriptComponent {
  @input deck!: FrequencySliceController;

  private slider: Slider | null = null;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.build();
    });
  }

  setSliderValue(v: number): void {
    if (this.slider) {
      this.slider.currentValue = Math.max(0, Math.min(1, v));
    }
  }

  private build(): void {
    const sliderObj = findSceneObjectByName("FrequencySlider");
    sliderObj.getTransform().setLocalPosition(new vec3(0, 0.3, LAYER_OFFSET_CM));
    const slider = sliderObj.createComponent(Slider.getTypeName()) as Slider;
    slider.initialize();
    slider.onValueChange.add((v: number) => {
      this.deck.onSliderMoved(v);
    });
    this.slider = slider;
    this.placeRow(ROW_INSTRUMENTS, 2.4, LAYER_OFFSET_CM * 2);
    this.placeRow(ROW_COMMANDS, 2.4 - ROW_PITCH_CM, LAYER_OFFSET_CM * 3);
  }

  /** Attaches UIKit to the SceneObjects Milestone 02 already created (D9). Vertical row pitch is 4.0 cm (D3). */
  private placeRow(specs: Array<[string, string, DeckCommand]>, yCm: number, zCm: number): void {
    const pitch = 36 / specs.length;
    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i];
      const obj = findSceneObjectByName(spec[0]);
      const x = (i - (specs.length - 1) / 2) * Math.max(pitch, 4.5);
      obj.getTransform().setLocalPosition(new vec3(x, yCm, zCm));
      const button = obj.createComponent(Button.getTypeName()) as Button;
      button.setVariant({ theme: "System3", shape: "Capsule", style: spec[2] === "START_CHALLENGE" ? "Primary" : "Secondary" });
      button.size = new vec3(3.0, 2.2, 1);
      button.initialize();
      addContentToElement(obj, { text: spec[1] });
      button.onTriggerUp.add(() => {
        this.deck.executeCommand(spec[2]);
      });
    }
  }
}
```

The deck is 36 × 7 cm. Two rows of 3.0 cm buttons at a true 1.5× gap would need 7.5 cm, so the row pitch stays 4.0 cm (D3): InteractionKit still picks the closest target inside its ~1.5 cm fingertip tolerance. `FieldModeSwitch` is one of the named objects from Phase A; this step only attaches its button, and the comfort guard shows it only while Field Lines is active. The deck has no backing panel: on an additive display a dark backing is invisible and a bright one would cover the field.

```typescript
// Assets/Scripts/WaveguideErgonomicsManager.ts  (F-07: one instrument at a time, labels, +0.08 cm audit)
import { EigenFieldSession } from "./EigenFieldSession";

const LAYER_OFFSET_CM = 0.08;

@component
export class WaveguideErgonomicsManager extends BaseScriptComponent {
  @input stackedLayers!: SceneObject[];
  @input fieldLinesOnly!: SceneObject[];
  @input tankOnly!: SceneObject[];
  @input plateOnly!: SceneObject[];
  @input strobeLabels!: SceneObject[];
  @input challenge1Only!: SceneObject[];
  @input challenge2Only!: SceneObject[];

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.auditLayerOffsets();
      const s = EigenFieldSession.instance!;
      s.addStateListener(() => {
        this.applyVisibility(s);
      });
      this.applyVisibility(s);
    });
  }

  private auditLayerOffsets(): void {
    for (let i = 0; i < this.stackedLayers.length; i++) {
      const t = this.stackedLayers[i].getTransform();
      const p = t.getLocalPosition();
      const minZ = (i + 1) * LAYER_OFFSET_CM;
      if (p.z < minZ) {
        t.setLocalPosition(new vec3(p.x, p.y, minZ));
      }
    }
  }

  private applyVisibility(s: EigenFieldSession): void {
    const g = s.grid;
    const on = s.anchor.isCalibrated;
    this.setAll(this.fieldLinesOnly, on && g.instrument === "FIELD_LINES");
    this.setAll(this.tankOnly, on && g.instrument === "WAVE_TANK");
    this.setAll(this.plateOnly, on && g.instrument === "CHLADNI_PLATE");
    this.setAll(this.strobeLabels, on && g.instrument !== "FIELD_LINES");
    this.setAll(this.challenge1Only, on && g.challenge.id === 1);
    this.setAll(this.challenge2Only, on && (g.challenge.id === 2 || g.baffleEnabled));
  }

  private setAll(objects: SceneObject[], enabled: boolean): void {
    for (let i = 0; i < objects.length; i++) {
      objects[i].enabled = enabled;
    }
  }
}
```

## 9. Step 8 - Plate audio and out-of-view guidance (Milestone 06)

```typescript
// Assets/Scripts/SpatialHarmonicAudioController.ts  (F-06)
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import { isOutOfView, offAxisDeg } from "./core/fov";
import { EigenFieldSession } from "./EigenFieldSession";

const LOOP_GAIN = 0.8;
const CHORD_LOCK = 0.92;
const ARROW_DISTANCE_CM = 80;
const ARROW_EDGE_H_DEG = 14;
const ARROW_EDGE_V_DEG = 11;

@component
export class SpatialHarmonicAudioController extends BaseScriptComponent {
  @input modeLoops!: AudioComponent[];
  @input lockChord!: AudioComponent;
  @input chime!: AudioComponent;
  @input arrow!: SceneObject;
  @input tokenObjects!: SceneObject[];

  arrowVisible = false;
  chimeCount = 0;
  readonly lastOffAxis = { h: 0, v: 0 };

  private session: EigenFieldSession | null = null;
  private cam: Transform | null = null;
  private chordPlayed = false;
  private readonly camPos = [0, 0, 0];
  private readonly camView = [0, 0, -1];
  private readonly camRight = [1, 0, 0];
  private readonly camUp = [0, 1, 0];
  private readonly p = [0, 0, 0];

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.session = EigenFieldSession.instance;
      this.cam = WorldCameraFinderProvider.getInstance().getComponent().getTransform();
      for (let i = 0; i < this.modeLoops.length; i++) {
        this.modeLoops[i].playbackMode = Audio.PlaybackMode.LowLatency;
        this.modeLoops[i].volume = 0;
        this.modeLoops[i].play(-1);
      }
      this.lockChord.playbackMode = Audio.PlaybackMode.LowLatency;
      this.chime.playbackMode = Audio.PlaybackMode.LowLatency;
      this.arrow.enabled = false;
    });
    this.createEvent("UpdateEvent").bind(() => {
      this.updateAudio();
      this.updateGuidance();
    });
  }

  private updateAudio(): void {
    const s = this.session;
    if (!s) {
      return;
    }
    const g = s.grid;
    const on = s.anchor.isCalibrated && g.instrument === "CHLADNI_PLATE";
    for (let i = 0; i < this.modeLoops.length; i++) {
      this.modeLoops[i].volume = on ? LOOP_GAIN * g.modeAmplitudes[i] : 0;
    }
    const heroLocked = g.dominantMode[0] === 2 && g.dominantMode[1] === 3 && g.lockFraction >= CHORD_LOCK;
    if (on && heroLocked && !this.chordPlayed) {
      this.lockChord.play(1);
      this.chordPlayed = true;
    }
    if (g.lockFraction < 0.5) {
      this.chordPlayed = false;
    }
  }

  private updateGuidance(): void {
    const s = this.session;
    const t = this.cam;
    if (!s || !t || !s.anchor.isCalibrated) {
      this.setArrow(false);
      return;
    }
    const pos = t.getWorldPosition();
    const view = t.back;
    const right = t.right;
    const up = t.up;
    this.camPos[0] = pos.x; this.camPos[1] = pos.y; this.camPos[2] = pos.z;
    this.camView[0] = view.x; this.camView[1] = view.y; this.camView[2] = view.z;
    this.camRight[0] = right.x; this.camRight[1] = right.y; this.camRight[2] = right.z;
    this.camUp[0] = up.x; this.camUp[1] = up.y; this.camUp[2] = up.z;
    let out = false;
    for (let i = 0; i < this.tokenObjects.length; i++) {
      const w = this.tokenObjects[i].getTransform().getWorldPosition();
      this.p[0] = w.x; this.p[1] = w.y; this.p[2] = w.z;
      const a = offAxisDeg(this.camPos, this.camView, this.camRight, this.camUp, this.p);
      if (i === 0) {
        this.lastOffAxis.h = a.h;
        this.lastOffAxis.v = a.v;
      }
      if (!out && isOutOfView(a.h, a.v)) {
        out = true;
        this.placeArrow(t, a.h, a.v);
      }
    }
    if (out && !this.arrowVisible) {
      this.chime.play(1);
      this.chimeCount++;
    }
    this.setArrow(out);
  }

  private placeArrow(t: Transform, h: number, v: number): void {
    const hc = (Math.max(-ARROW_EDGE_H_DEG, Math.min(ARROW_EDGE_H_DEG, h)) * Math.PI) / 180;
    const vc = (Math.max(-ARROW_EDGE_V_DEG, Math.min(ARROW_EDGE_V_DEG, v)) * Math.PI) / 180;
    const d = ARROW_DISTANCE_CM;
    const p = t.getWorldPosition()
      .add(t.back.uniformScale(d))
      .add(t.right.uniformScale(d * Math.tan(hc)))
      .add(t.up.uniformScale(d * Math.tan(vc)));
    const at = this.arrow.getTransform();
    at.setWorldPosition(p);
    at.setWorldRotation(t.getWorldRotation().multiply(quat.angleAxis(Math.atan2(v, h), vec3.forward())));
  }

  private setArrow(visible: boolean): void {
    this.arrowVisible = visible;
    this.arrow.enabled = visible;
  }
}
```

The 14 loops play continuously at zero volume and are faded by each mode's Lorentzian gain, so a slider move never waits for a clip to start. The lock chord asset exists for the hero mode (2,3) only; other modes play their own loop.

---

## 10. Step 9 - Compile, wire inputs, write the LEAF suite (Milestone 07)

1. `RecompileTypeScriptTool` - expect 0 diagnostics. Fix and recompile up to 3 times; on a fourth failure stop and write the blocker to the handoff ledger.
2. `VirtualScene` Phase B - wire every `@input` by name (`@sceneObject:<Name>` references), in one apply:

```jsonc
{
  "tool": "VirtualScene",
  "arguments": {
    "command": "apply",
    "modify": [
      { "target": "EigenFieldRoot", "script": "EigenFieldBenchUI",
        "inputs": { "badgeTextSize": 36, "chipTextSize": 30, "bannerTextSize": 44, "honestyTextSize": 28 } },
      { "target": "EigenFieldRoot", "script": "CalibrationStandInController",
        "inputs": { "benchUI": "@sceneObject:EigenFieldRoot" } },
      { "target": "EigenFieldRoot", "script": "MultipoleTokenController",
        "inputs": { "showBiomechChip": true, "benchUI": "@sceneObject:EigenFieldRoot" } },
      { "target": "SpatialAudioBank", "script": "SpatialHarmonicAudioController",
        "inputs": {
          "tokenA": "@sceneObject:MultipoleToken_A",
          "tokenB": "@sceneObject:MultipoleToken_B",
          "outOfFovArrow": "@sceneObject:OutOfFovArrow",
          "plateAnchor": "@sceneObject:CymaticPlateContainer",
          "materialSource": "@sceneObject:FieldMeshContainer",
          "masterVolume": 0.6,
          "maxVoices": 4,
          "arrowDistanceCm": 80,
          "arrowSizeCm": 2.0 } }
    ]
  }
}
```

`pinchClickAudio` on `MultipoleTokenController` stays empty (`@allowUndefined`). `PinchClickEmitter` is created in `OnStartEvent`. Milestone 03 (`EigenFieldSession`, `ProceduralMeshLibrary`, `EigenFieldSolver`, `CymaticMeshGenerator`) and Milestone 05 (`EigenFieldControlStripUI`, `FrequencySliceController`, `WaveguideErgonomicsManager`, `ChallengeController`) declare no `@input`, so they are not in `modify`. `ChallengeController` is the class Milestone 05 attaches to `EigenFieldRoot`. Deck controls, including `FieldModeSwitch` at local z 0.16, already carry their +0.08 cm layer offset from Milestone 02 `[S29]`. **Verify:** the `modify` keys and the `@sceneObject:` form against `ls-clad/references/bootstrap-shape.md`; where a reference cannot be expressed, one `scene-graphql` property set is allowed for that input only.

3. Write the LEAF suite. LEAF requires one `@component` per file; the files are shown together for review.

```typescript
// ---- Assets/Tests/EigenFieldLeafHelpers.ts ----
import { findSceneObjectByName } from "Leaf.lspkg/Utils/common/Utils";
import { EigenFieldSession } from "../Scripts/EigenFieldSession";
import { FrequencySliceController } from "../Scripts/FrequencySliceController";

export function session(): EigenFieldSession {
  const s = EigenFieldSession.instance;
  if (!s) {
    throw new Error("EigenFieldSession.instance is null; is EigenFieldRoot enabled?");
  }
  return s;
}

export function deck(): FrequencySliceController {
  return findSceneObjectByName("ControlDeckFrame").getComponent(FrequencySliceController.getTypeName()) as FrequencySliceController;
}

/** State that a command may change; frequency is left out because Sweep Mode moves it every step. */
export function signature(s: EigenFieldSession, d: FrequencySliceController): string {
  const g = s.grid;
  const a = s.tokens[0].positionLocalCm;
  return [s.anchor.isCalibrated, g.instrument, g.fieldMode, g.baffleEnabled, g.challenge.id,
    s.tokens[0].strength, s.tokens[1].strength, a.x.toFixed(2), a.z.toFixed(2), d.isSweeping()].join("|");
}

export const PARITY: Array<[string, string]> = [
  ["RecalibrateButton", "calibrate"],
  ["SweepModeButton", "sweep mode"],
  ["FlipPolarityButton", "flip polarity"],
  ["ResetFieldButton", "reset field"],
  ["StartChallengeButton", "start challenge"],
];

// ---- Assets/Tests/Scenario1_StandInCalibration.ts ----
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { session } from "./EigenFieldLeafHelpers";

@component
export class Scenario1_StandInCalibration extends Scenario {
  async run(): Promise<void> {
    await sleep(1500);
    const s = session();
    const interactor = new DefaultLeafInteractor();
    const target = s.anchor.isCalibrated ? "RecalibrateButton" : "CalibrateStandInButton";
    await interactor.trigger(findInteractableByName(target));
    await sleep(300);
    const p = findSceneObjectByName("EigenFieldRoot").getTransform().getWorldPosition();
    const offsetCm = Math.abs(p.x) + Math.abs(p.y + 35) + Math.abs(p.z + 95);
    const calibrated = s.anchor.isCalibrated;
    const docked = findSceneObjectByName("RecalibrateButton").enabled;
    expect(calibrated).toBe(true);
    expect(offsetCm).toBeLessThan(0.01);
    expect(docked).toBe(true);
  }
}

// ---- Assets/Tests/Scenario2_MultipoleDragStreamlines.ts ----
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { SCIENCE } from "../Scripts/core/constants";
import { EigenFieldSolver } from "../Scripts/EigenFieldSolver";
import { session } from "./EigenFieldLeafHelpers";

@component
export class Scenario2_MultipoleDragStreamlines extends Scenario {
  async run(): Promise<void> {
    const s = session();
    s.resetField();
    s.setInstrument("FIELD_LINES");
    await sleep(300);
    const startX = s.tokens[0].positionLocalCm.x;
    // Bench centre is ~101 cm away, past seated reach, so this drag uses DefaultLeafInteractor (D10).
    const interactor = new DefaultLeafInteractor();
    const puck = findInteractableByName("MultipoleToken_A");
    for (let attempt = 0; attempt < 3 && s.tokens[0].positionLocalCm.x - startX < 9; attempt++) {
      await interactor.drag(puck, new vec3(10 - (s.tokens[0].positionLocalCm.x - startX), 0, 0));
      await sleep(400);
    }
    const moved = s.tokens[0].positionLocalCm.x - startX;
    const solver = findSceneObjectByName("FieldMeshContainer").getComponent(EigenFieldSolver.getTypeName()) as EigenFieldSolver;
    const result = solver.updateMultipoleNodes(s.tokens, "E");
    const lineCount = result.streamlineCount;
    const absCurl = Math.abs(result.curlAtProbe);
    const b = s.tokens[1].positionLocalCm;
    s.setTokenPosition("A", b.x, b.z);
    const a = s.tokens[0].positionLocalCm;
    const separation = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z));
    expect(moved).toBeGreaterThan(8.999);
    expect(lineCount).toBe(SCIENCE.STREAMLINES.maxLines);
    expect(absCurl).toBeLessThan(0.000001);
    expect(separation).toBeGreaterThan(SCIENCE.HARD_SPHERE_CM - 0.001);
  }
}

// ---- Assets/Tests/Scenario3_ChladniEigenmodeSweep.ts ----
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, nextFrame, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { SCIENCE } from "../Scripts/core/constants";
import { CymaticMeshGenerator } from "../Scripts/CymaticMeshGenerator";
import { deck, session } from "./EigenFieldLeafHelpers";

@component
export class Scenario3_ChladniEigenmodeSweep extends Scenario {
  async run(): Promise<void> {
    const s = session();
    const plate = findSceneObjectByName("CymaticPlateContainer").getComponent(CymaticMeshGenerator.getTypeName()) as CymaticMeshGenerator;
    s.startChallenge(3);
    plate.resetGrains();
    deck().setSliderFrequency(487);
    await nextFrame();
    const snappedHz = s.grid.frequencyHz;
    const n = s.grid.dominantMode[0];
    const m = s.grid.dominantMode[1];
    await sleep(6500);
    const lock = s.grid.lockFraction;
    const stars = s.grid.challenge.stars;
    expect(snappedHz).toBeCloseTo(SCIENCE.CHALLENGES.heroHz, 1);
    expect(n).toBe(2);
    expect(m).toBe(3);
    expect(lock).toBeGreaterThan(0.919);
    expect(stars).toBe(3);
  }
}

// ---- Assets/Tests/Scenario4_VoiceAndButtonParity.ts ----
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { PARITY, deck, session, signature } from "./EigenFieldLeafHelpers";

@component
export class Scenario4_VoiceAndButtonParity extends Scenario {
  async run(): Promise<void> {
    const s = session();
    const d = deck();
    const interactor = new DefaultLeafInteractor();
    let matches = 0;
    for (let i = 0; i < PARITY.length; i++) {
      d.executeCommand("RESET_FIELD");
      await interactor.trigger(findInteractableByName(PARITY[i][0]));
      const viaButton = signature(s, d);
      d.executeCommand("RESET_FIELD");
      const recognised = d.handleTranscript(PARITY[i][1]);
      const viaVoice = signature(s, d);
      const same = viaButton === viaVoice;
      const heard = recognised !== null;
      expect(heard).toBe(true);
      expect(same).toBe(true);
      matches += same ? 1 : 0;
      await sleep(200);
    }
    d.executeCommand("RESET_FIELD");
    expect(matches).toBe(5);
  }
}

// ---- Assets/Tests/Scenario5_OutOfFovAudioArrow.ts ----
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { SCIENCE } from "../Scripts/core/constants";
import { SpatialHarmonicAudioController } from "../Scripts/SpatialHarmonicAudioController";
import { session } from "./EigenFieldLeafHelpers";

@component
export class Scenario5_OutOfFovAudioArrow extends Scenario {
  async run(): Promise<void> {
    const s = session();
    const audio = findSceneObjectByName("SpatialAudioBank").getComponent(SpatialHarmonicAudioController.getTypeName()) as SpatialHarmonicAudioController;
    s.resetField();
    s.setInstrument("FIELD_LINES");
    await sleep(500);
    // If the preview camera starts level, the bench is already below the vertical limit (open question in design-brief.md).
    const baseline = audio.arrowVisible;
    const chimesBefore = audio.chimeCount;
    s.__testPlaceToken("A", [45, 1, 0]);
    await sleep(300);
    const sideDeg = Math.abs(audio.lastOffAxis.h);
    const shown = audio.arrowVisible;
    const newChimes = audio.chimeCount - chimesBefore;
    const minChimes = baseline ? 0 : 1;
    s.__testPlaceToken("A", [-8, 1, 0]);
    await sleep(500);
    const backDeg = Math.abs(audio.lastOffAxis.h);
    const restored = audio.arrowVisible;
    expect(sideDeg).toBeGreaterThan(SCIENCE.FOV_DEG.h / 2);
    expect(shown).toBe(true);
    expect(newChimes).toBeGreaterThan(minChimes - 1);
    expect(backDeg).toBeLessThan(SCIENCE.FOV_DEG.h / 2);
    expect(restored).toBe(baseline);
  }
}

// ---- Assets/Tests/LeafIndex.ts ----
import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { Scenario1_StandInCalibration } from "./Scenario1_StandInCalibration";
import { Scenario2_MultipoleDragStreamlines } from "./Scenario2_MultipoleDragStreamlines";
import { Scenario3_ChladniEigenmodeSweep } from "./Scenario3_ChladniEigenmodeSweep";
import { Scenario4_VoiceAndButtonParity } from "./Scenario4_VoiceAndButtonParity";
import { Scenario5_OutOfFovAudioArrow } from "./Scenario5_OutOfFovAudioArrow";

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    { id: "Scenario1_StandInCalibration", typename: Scenario1_StandInCalibration.getTypeName() },
    { id: "Scenario2_MultipoleDragStreamlines", typename: Scenario2_MultipoleDragStreamlines.getTypeName() },
    { id: "Scenario3_ChladniEigenmodeSweep", typename: Scenario3_ChladniEigenmodeSweep.getTypeName() },
    { id: "Scenario4_VoiceAndButtonParity", typename: Scenario4_VoiceAndButtonParity.getTypeName() },
    { id: "Scenario5_OutOfFovAudioArrow", typename: Scenario5_OutOfFovAudioArrow.getTypeName() },
  ];
}
```

Scenarios run in order against one live Lens, so each one resets what it needs instead of assuming a fresh start. The bench is past seated reach, so every bench drag uses `DefaultLeafInteractor`. `createIKInteractor()` is only for a control that is actually inside arm reach (D10).

## 11. Step 10 - Run, capture, report (Milestone 07)

1. `RecompileTypeScriptTool` - 0 diagnostics.
2. `PreviewPanelTool` - reset the preview.
3. `RunAndCollectLogsTool` with `waitSeconds: 15` (D10). The five scenarios need about 14 s in sequence (Scenario 3 alone waits 6.5 s for the seeded grain run), so the 8 s used for quick smoke runs elsewhere is too short for the full suite.
4. Read the result per scenario. The gate expects log lines of this shape; record the real ones:

```text
[EigenField] calibrated STAND_IN at (0, -35, -95) cm
Scenario1_StandInCalibration ... PASSED | FAILED
Scenario2_MultipoleDragStreamlines ... PASSED | FAILED
Scenario3_ChladniEigenmodeSweep ... PASSED | FAILED
Scenario4_VoiceAndButtonParity ... PASSED | FAILED
Scenario5_OutOfFovAudioArrow ... PASSED | FAILED
```

5. `CaptureRuntimeViewTool` - one capture after calibration (bench, deck, pucks) and one with the plate locked; check placement against §1.1 and that nothing dark is relied on.
6. `CapturePanelScreenshotTool` - the Logger panel with the scenario results, for the video's proof section.
7. Append the handoff block (files with SHA-256, SceneObject IDs, test counts, profiler numbers) to `CHANGELOG.md` in the bible repository.

Loop rule for every gate: fix, then re-run, up to 5 iterations; then stop and write the blocker into the ledger instead of weakening a test.

## 12. Verify list (details not confirmable from the local CLAD references)

| # | Detail | How to confirm | Fallback |
|---|---|---|---|
| 12.1 | `MeshBuilder.setVertexInterleaved(index, number[])` and the `"color"` attribute name | `RecompileTypeScriptTool` diagnostics; one plate capture | Rebuild with `eraseVertices` + `appendVerticesInterleaved` from a persistent `number[]` once per step |
| 12.2 | UIKit `Slider.onValueChange` and `Slider.currentValue` names | Compile diagnostics against the installed `UIKit.lspkg` sources | Use the event and value names the installed `Slider.ts` exports |
| 12.3 | Core streamline layout (`POINT_STRIDE = 2`, line-major) | `libs/eigenfield-core/README.md` and its Vitest | Change `POINT_STRIDE` to match |
| 12.4 | Camera view direction is `transform.back` | Log `back` at identity rotation: expect (0, 0, −1) | Use `forward` negated |
| 12.5 | `LateUpdateEvent` runs after InteractionKit's manipulation update | Drag a puck past the region edge: it stops without flicker | Move `followHand()` into the session step listener |
| 12.6 | `AsrModule` option and event names | Compile diagnostics | Leave voice disabled; button twins already carry every command |
| 12.7 | `VirtualScene` instruction keys and reference syntax | `ls-clad/references/bootstrap-shape.md` | Correct the apply and retry once |

Don't record, identify, or follow people: nothing in this build reads camera frames, and recognised speech is matched against five phrases and discarded.
