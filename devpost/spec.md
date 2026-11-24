---
doc: spec
status: approved
version: 2.0
last_updated: 2026-11-24
---

# EigenField CymaticForge Sandbox - Technical Spec

> Project: EigenField CymaticForge Sandbox · Owner: Core TypeScript Architect · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [prd.md](prd.md) · [scope.md](scope.md) · [design-brief.md](design-brief.md) · [CLAD build script](CLAD_MCP_EXECUTION_SCRIPT.md) · [Project Brief](../docs/00-overview/PROJECT_BRIEF.md) · [Science ledger](../.planning/SCIENCE_CONSTANTS.json)

- **Status of the code:** none written yet. Every timing below is a budget with a stated way to measure it, not a result.

## How This Works, In Plain Language
The Lens is a small physics lab that runs entirely inside Lens Studio on the laptop (and later on SPECS), with no server.

- **The bench.** A button labelled "Calibrate Tabletop (Stand-In)" stands in for real desk detection. Pressing it places one parent object, the bench root, 95 cm in front of and 35 cm below the eyes. Everything else hangs off that root in centimetres.
- **The session.** One script on the bench root, `EigenFieldSession`, holds the whole lab's state: where the two pucks are, which instrument is active, the drive frequency, and the challenge. It runs the physics on a fixed 60 Hz clock, independent of how fast frames are drawn (SPECS Lenses target 45 FPS) `[S323]`, so the same inputs always give the same result. That determinism is what makes the tests trustworthy.
- **The physics core.** All maths lives in a plain TypeScript package, `libs/eigenfield-core`, with no Lens Studio code in it. It is copied into the Lens and also tested on its own against `.planning/SCIENCE_CONSTANTS.json`. The Lens scripts only draw what the core computes.
- **The instruments.** Field Lines and the Wave Tank are drawn by `EigenFieldSolver`; the Chladni Plate and its 600 grains by `CymaticMeshGenerator`. Both rebuild meshes in place every simulation step using Lens Studio's `MeshBuilder` and one vertex-colour material, `SimpleVertexBaseColor.lspkg` `[S37]`.
- **The controls.** Pucks use InteractionKit (pinch and drag; the mouse in the preview). The Control Deck uses UIKit buttons and a slider. Five spoken commands map to the same handlers as five buttons.
- **The tests.** Five LEAF scenarios press the buttons and drag the pucks the way a user would, then check the state.

Why this shape: one state hub plus a pure maths core keeps every number in one place, keeps the Lens scripts small, and lets the physics be tested without Lens Studio.

## The Core Journey Through the System
PRD ref: prd.md > The Core Journey.

1. **Start-up.** Each component's `onAwake()` only looks up components and allocates fixed-size buffers. Every InteractionKit, UIKit, `AsrModule` and audio listener is bound inside `this.createEvent("OnStartEvent")`, never directly in `onAwake()` (`R-03`) `[S28]`.
2. **Calibrate** → `CalibrationStandInController.calibrateWorkbench("STAND_IN")` → `EigenFieldSession.setCalibrated("STAND_IN")` sets `E-01.isCalibrated` and the root's world position (0, −35, −95) cm → hidden content is enabled and the button docks as "Recalibrate" (`API-01`).
3. **Drag a puck** → InteractionKit moves the puck → `MultipoleTokenController` filters the position (One-Euro, `M-03`) → `EigenFieldSession.setTokenPosition("A", x, z)` clamps it to the 40 × 30 cm region and the 4.0 cm hard sphere → state listeners fire → `EigenFieldSolver.updateMultipoleNodes(tokens, fieldMode)` re-traces 32 field lines and reads curl and divergence at the paddlewheel (`API-02`, `M-01`).
4. **Choose the plate and tune** → deck button → `setInstrument("CHLADNI_PLATE")`; slider → `FrequencySliceController.setSliderFrequency(f)` → `EigenFieldSession.setFrequency(f)` applies the ±2% detent (`snapToDetent`, nearest mode by |f − f_nm| / f_nm) and fills the 14 mode gains (`modeAmplitudes`) → `CymaticMeshGenerator` steps the grains and redraws the plate (`API-03`, `M-02`). `FieldModeSwitch` calls `setFieldMode` and is shown only in Field Lines.
5. **Challenge** → "Start Challenge" → `EigenFieldSession.startChallenge`. On the plate the id is 3. In the tank the first press is 1 (A at local (−12, 1, 0), B at (+7, 1, +5), in phase) and the next is 2 (A at (0, 1, +10), B muted, A clamped to z ≥ +2.5). `flipPolarity` toggles B's sign in Field Lines and adds π to B's phase in the tank. Each 60 Hz step the session feeds the lock fraction (or `levitationRatio`, or `doubleSlitScore`) to the core `ChallengeEngine` → stars in `E-03.challenge` → `explain(...)` writes a ≤ 12-word badge (`API-05`, `M-04`).
6. **Sound and guidance** → `SpatialHarmonicAudioController` sets each mode loop's volume from its gain and plays the lock chord on lock; every frame it computes each puck's angle from the view axis (`offAxisDeg`) and shows the arrow and chime when `isOutOfView` (`F-06`).
7. **Verify** → `RunAndCollectLogsTool` runs `Assets/Tests/LeafIndex.ts`; each scenario emits an `E-05` record (`API-04`).

## Stack
PRD ref: prd.md > What We're Building.

| Layer | Choice | Version / identifier | Why |
|---|---|---|---|
| Runtime and editor | Lens Studio, SPECS project from the Base Template | 5.25+ preferred; 5.23.2 fallback | 4.0 package names ship from 5.25 `[S27]`; Devpost recommends 5.23.2 if CLAD sign-in fails `[S322]` |
| Agentic build | CLAD (`ls-clad`) + Lens Studio MCP | `lens-studio-devs/ls-extensions` | `VirtualScene`, `scene-graphql`, `asset-graphql`, `RecompileTypeScriptTool`, `RunAndCollectLogsTool` `[S25]` |
| Interaction | `InteractionKit.lspkg` | 4.0.0 | `Interactable`, `InteractableManipulation`, `WorldCameraFinderProvider`; ~1.5 cm fingertip tolerance `[S28]` |
| UI | `UIKit.lspkg` | 4.0.0, theme `"System3"` | `Button`, `Slider`, `Frame`; +0.08 cm per stacked layer `[S29]` |
| Tests in engine | `Leaf.lspkg` | 4.0.0 | `@scenariosIndex`, `DefaultLeafInteractor`, `createIKInteractor()` `[S30]` |
| Meshes | `MeshBuilder` + `SimpleVertexBaseColor.lspkg` | asset UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc` | Stride-7 vertices (position 3 + colour 4) `[S37]` |
| Physics core | TypeScript 5.x, no Lens globals | `libs/eigenfield-core` | Shared by the Lens and the optional web twin |
| Unit tests | Vitest | 3.x | Golden values from the ledger |
| Assets | Python 3.11+, NumPy ≥ 1.24 | `scripts/generate_procedural_assets.py` | 48 kHz / 16-bit WAV loops; no imported 3D models |

On Lens Studio 5.23.2 the same packages carry their pre-4.0 names (`SpectaclesInteractionKit.lspkg`, `SpectaclesUIKit.lspkg`); the build checks the installed names first and never mixes the two lines. Anything not confirmable from the local CLAD references carries a `Verify:` step in the build script.

## Where It Runs and How Someone Tries It
PRD ref: prd.md > The Core Journey.
- **Runtime:** Lens Studio's Interactive Preview on Windows or macOS. No glasses, API keys or network.
- **Try it:**
  1. Open the project folder (the one with the `.esproj` and `.mcp.json`) in Lens Studio and open Interactive Preview.
  2. Click "Calibrate Tabletop (Stand-In)". Look down about 20° (right-drag) to see the bench.
  3. Drag puck A; press Chladni Plate; drag the slider toward 490 Hz and watch it snap; press Start Challenge.
  4. Walk around with WASD, Q and E.
  5. Run the tests: through Lens Studio MCP, `RecompileTypeScriptTool` then `RunAndCollectLogsTool`.
- **Demo recording:** capture the preview window as described in [`VIDEO_STORYBOARD_180S.md`](VIDEO_STORYBOARD_180S.md), only after all five LEAF scenarios report their results. Submission needs the YouTube video and the public repo with the Lens Studio project and `devpost/` at its root `[S321]`.

## Look and Feel
PRD ref: prd.md > Look and Feel.
- Background `#000000` renders transparent and is never used for panels or text.
- Vertex colours (linear 0–1): Electric Cyan `#00F0FF` = (0, 0.941, 1); Solar Amber `#FFAA00` = (1, 0.667, 0); Luminous Emerald `#00FF88` = (0, 1, 0.533); Coral Fault `#FF3355` = (1, 0.2, 0.333); Crisp White `#FFFFFF`.
- Text: UIKit `"System3"`, white, size 28–44; labels on the object they describe.
- Motion: critically damped springs (ζ = 1, 0.35 s response); waves as a strobe view at 0.75 Hz on screen.

## Components

### EigenFieldSession (`Assets/Scripts/EigenFieldSession.ts`)
The single state hub on `EigenFieldRoot`: `static instance`, `anchor` (`E-01`), `tokens` (two `E-02`), `grid` (`E-03`), a fixed 60 Hz sub-stepper (`addStepListener`), change notification (`addStateListener`), and the commands `setCalibrated`, `setInstrument`, `setFieldMode`, `setFrequency`, `flipPolarity`, `resetField`, `setBaffle`, `startChallenge`, `setTokenPosition`, plus the LEAF-only `__testPlaceToken`. Talks to: the core (`snapToDetent`, `modeAmplitudes`, `levitationRatio`, `doubleSlitScore`, `ChallengeEngine`) and every component below.
PRD ref: prd.md > Features and Behavior.

### CalibrationStandInController (`Assets/Scripts/CalibrationStandInController.ts`)
Owns `CalibrateStandInButton` and `RecalibrateButton`; `calibrateWorkbench(mode)` (`API-01`) calls the session, enables bench content and docks the button. Binds both buttons inside `OnStartEvent`.
PRD ref: prd.md > Features and Behavior (F-01).

### MultipoleTokenController (`Assets/Scripts/MultipoleTokenController.ts`)
One instance per puck. Binds hover and manipulation listeners inside `OnStartEvent`; while grabbed, filters the puck's position with the core `OneEuroFilterVec3` and sends it to `setTokenPosition`; each late update writes the clamped position back and flashes the contact ring.
PRD ref: prd.md > Features and Behavior (F-02).

### EigenFieldSolver (`Assets/Scripts/EigenFieldSolver.ts`)
Field Lines: `updateMultipoleNodes(nodes, fieldMode)` (`API-02`) calls `traceStreamlines` into pre-allocated buffers, writes a 1,536-vertex ribbon mesh, and reads `probeCurlDiv` at the paddlewheel. Wave Tank: writes `tankHeight` for 64 × 48 = 3,072 vertices per step (strobe phase included), with the double slit when the baffle is on.
PRD ref: prd.md > Features and Behavior (F-03).

### CymaticMeshGenerator (`Assets/Scripts/CymaticMeshGenerator.ts`)
Plate: 32 × 32 = 1,024 vertices over 24 × 24 cm, heights from `plateHeight` scaled by the strobe phase, nodal vertices emerald. Grains: the core `GrainField` (600 grains, seed 20261124) stepped at 60 Hz, drawn as 600 quads; writes `grid.lockFraction`. `setDrive(frequencyHz, instrument)` is `API-03`; `resetGrains()` restarts a seeded run.
PRD ref: prd.md > Features and Behavior (F-04).

### FrequencySliceController and EigenFieldControlStripUI (`Assets/Scripts/FrequencySliceController.ts`, `Assets/Scripts/EigenFieldControlStripUI.ts`)
`EigenFieldControlStripUI` attaches UIKit to the named deck objects Milestone 02 created (`Frame`, the instrument buttons, `FieldModeSwitch`, the five voice twins, one `Slider`, readout) with +0.08 cm layer offsets and a 4.0 cm row pitch. `FrequencySliceController` maps the log slider to hertz, runs the detent spring and the 12 s auto-sweep, routes every button and every recognised phrase through one `executeCommand`, and writes the explainer badge. The five phrases are "Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field" and "Start Challenge".
PRD ref: prd.md > Features and Behavior (F-05).

### SpatialHarmonicAudioController (`Assets/Scripts/SpatialHarmonicAudioController.ts`)
Sets `Audio.PlaybackMode.LowLatency` on all audio inside `OnStartEvent`; drives the 14 mode loops from the mode gains; plays the lock chord once per lock; runs the out-of-view check (±16° / ±13°) and the arrow and chime.
PRD ref: prd.md > Features and Behavior (F-06).

### WaveguideErgonomicsManager (`Assets/Scripts/WaveguideErgonomicsManager.ts`)
Applies the +0.08 cm per-level offset to stacked deck layers, keeps only the active instrument's content enabled, and keeps the strobe and model labels on when needed.
PRD ref: prd.md > Features and Behavior (F-07).

### LeafIndex (`Assets/Tests/LeafIndex.ts`)
Registers `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity` and `Scenario5_OutOfFovAudioArrow` with `@scenariosIndex`; each maps to one done criterion in [design-brief.md](design-brief.md).
PRD ref: prd.md > Features and Behavior (F-08).

## Data Model
PRD ref: prd.md > States and Boundaries. All state lives in memory in `EigenFieldSession` for one session; nothing is saved, so leaving and coming back starts uncalibrated.

```typescript
// E-01: WorkbenchAnchorState (set once by calibration)
interface WorkbenchAnchorState {
  anchorId: string;
  originCm: vec3;            // (0, -35, -95)
  deskCm: vec2;              // (80, 60)
  fieldRegionCm: vec2;       // (40, 30)
  isCalibrated: boolean;
  calibrationMode: "STAND_IN" | "WORLD_QUERY";
}

// E-02: MultipoleEmitterNode (two of them, "A" and "B")
interface MultipoleEmitterNode {
  nodeId: "A" | "B";
  positionLocalCm: vec3;     // bench-local; clamped to the field region
  strength: number;          // q, I or acoustic amplitude; the sign is the polarity
  phaseRad: number;
  polarity: "SOURCE" | "SINK";
  isGrabbed: boolean;
}

// E-03: EigenFieldGridState (updated every 60 Hz step)
interface EigenFieldGridState {
  instrument: "FIELD_LINES" | "WAVE_TANK" | "CHLADNI_PLATE";
  fieldMode: "E" | "B";
  frequencyHz: number;
  dominantMode: [number, number];
  modeAmplitudes: Float32Array;  // 14 gains, ascending mode frequency
  qFactor: number;               // 60
  lockFraction: number;
  baffleEnabled: boolean;
  challenge: { id: 0 | 1 | 2 | 3; stars: 0 | 1 | 2 | 3; elapsedS: number };
}

// E-04: StreamlineMeshBuffer (allocated once in onAwake, mutated in place)
// streamlines 1,536 verts; tank 3,072 verts / 17,766 indices;
// plate 1,024 verts / 5,766 indices; grains 2,400 verts / 3,600 indices.

// E-05: LeafScenarioTelemetryRecord (one per scenario run)
interface LeafScenarioTelemetryRecord {
  scenarioId: string;
  criterionNumber: 1 | 2 | 3 | 4 | 5;
  status: "PASSED" | "FAILED";
  durationMs: number;
  fpsMin: number;
  metric: number;            // lock fraction, R, S or |curl E|
}
```

## File Structure
PRD ref: prd.md > What We're Building.

```text
eigenfield-lens/                          # repository root, the submission repo
├── EigenFieldCymaticForge.esproj         # Lens Studio SPECS project (Base Template)
├── .mcp.json                             # Lens Studio MCP connection
├── Assets/
│   ├── Scripts/
│   │   ├── core/                         # copy of libs/eigenfield-core/src (sync script)
│   │   ├── EigenFieldSession.ts          # state hub, 60 Hz sub-stepper
│   │   ├── CalibrationStandInController.ts   # F-01
│   │   ├── MultipoleTokenController.ts       # F-02
│   │   ├── EigenFieldSolver.ts               # F-03 field lines + wave tank
│   │   ├── CymaticMeshGenerator.ts           # F-04 plate + grains
│   │   ├── ProceduralMeshLibrary.ts          # pucks, rings, chevron, desk outline
│   │   ├── FrequencySliceController.ts       # F-05 slider, detents, sweep, voice twins
│   │   ├── EigenFieldControlStripUI.ts       # F-05 UIKit deck
│   │   ├── SpatialHarmonicAudioController.ts # F-06
│   │   └── WaveguideErgonomicsManager.ts     # F-07
│   ├── Tests/
│   │   └── LeafIndex.ts                  # F-08, five scenarios
│   ├── Materials/
│   │   └── VertexColorAdditive.mat       # SimpleVertexBaseColor, additive blend
│   └── Audio/
│       ├── plate_mode_1_2.wav … plate_mode_4_6.wav   # 14 loops
│       ├── lock_chord_2_3.wav
│       └── chime.wav · contact.wav · click.wav
├── Packages/                             # InteractionKit.lspkg, UIKit.lspkg, Leaf.lspkg, SimpleVertexBaseColor.lspkg
├── libs/eigenfield-core/             # pure TypeScript core + Vitest
└── devpost/                              # design-brief, scope, prd, spec, build script, storyboard
```

## External Services and Dependencies
PRD ref: prd.md > Product Decisions.
None at runtime. No endpoints, keys, rate limits or costs. The `API-01`…`API-05` names are documentation handles for in-process calls (for example `API-03` → `CymaticMeshGenerator.setDrive`). Camera frames and microphone audio never leave the device; recognised speech is matched against five phrases and discarded (`ADR-0005`).

## Important Failure Modes
PRD ref: prd.md > States and Boundaries.
- **A listener bound in `onAwake()` fires on a component that is not ready** → crash or dead button. Fix by construction: all `.add(...)` calls live inside `OnStartEvent`; the repository's lifecycle audit checks the build script's code (`R-03`) `[S28]`.
- **Voice is not available in the preview** → the learner presses the button twin; LEAF presses buttons, not voice (`R-05`).
- **A slow frame** → the session runs at most 4 simulation sub-steps per frame and drops the rest, so the lab slows briefly instead of freezing (`R-04`).
- **Physics that looks wrong** (aliasing, wrong frequency) → strobe view, frequencies only from the ledger, golden-value tests (`R-04.1`).
- **Two pucks dragged into each other** → the 4.0 cm hard sphere stops them and the rim flashes Coral Fault.

## What Was Simplified and Why
PRD ref: prd.md > Product Decisions.
- **A stand-in button** instead of desk detection, because the preview cannot see a desk `[S11]`. The fuller version adds a `WorldQueryModule` hit test on glasses.
- **Ideal free-edge plate modes with measured dispersion** instead of a finite-element plate, because they run in well under a millisecond and match the measured plate within its stated error; a real plate differs by more than 10%, and the Lens says so `[S329]`.
- **Huygens–Fresnel slits without reflections** instead of a full wave solve, labelled in the Lens.
- **A deterministic explainer table** instead of a language model, so the demo never waits on a network.
- **Strobe view** instead of literal vibration, because literal vibration aliases at 45 FPS.

## Decisions and Open Issues
PRD ref: prd.md > Product Decisions and prd.md > Open Questions.
- `ADR-0001` (amended): centimetre world, bench at (0, −35, −95); 45 FPS target with a fixed 60 Hz simulation; 32° × 26° envelope; 40 × 30 cm field region.
- `ADR-0002` (amended): `InteractionKit.lspkg` and `UIKit.lspkg` 4.0, listeners in `OnStartEvent`; version probe and rename map on 5.23.2.
- `ADR-0003` (amended): runtime `MeshBuilder` with `SimpleVertexBaseColor.lspkg`; pure core shared with the web twin; golden-value tests.
- `ADR-0004` (amended): CLAD plus Lens Studio MCP with LEAF as the closed loop; phase prompts and a handoff ledger.
- `ADR-0005` (amended): no backend, nothing recorded, speech not stored.
- **Uncertainty we discussed:** whether the field of view is "37° tall × 32° wide" or the narrower height implied by Snap's own table. Resolved by designing to the overlap (32° × 26°) and recording both numbers.
- **Still open:** the preview camera's starting pitch for `Scenario5_OutOfFovAudioArrow` (see prd.md > Open Questions), and the on-device frame time, which needs hardware.
