# System Architecture
> Project: EigenField CymaticForge Sandbox · Owner: Principal Spatial Systems Architect · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [PRD](../01-product/PRD.md) · [TECH_STACK](TECH_STACK.md) · [DATA_MODEL](DATA_MODEL.md) · [API_SPEC](API_SPEC.md) · [INTEGRATIONS](INTEGRATIONS.md) · [PERFORMANCE](PERFORMANCE.md) · [TESTING](TESTING.md)

---

## 0. Scope and Honesty Statement

This document describes how EigenField CymaticForge is built: which parts exist, where they run, how data moves between them, and what happens when something fails. It follows the v2.0 spine in [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) and takes every number from [SCIENCE_CONSTANTS.json](../../.planning/SCIENCE_CONSTANTS.json).

No code exists yet (2026-11-24). Every millisecond figure below is a **budget** that Milestone 03 to Milestone 09 must measure, not a measured result. Where a value has been checked, it was checked by the Python reference model in [`scripts/verify_science.py`](../../scripts/verify_science.py), and the text says so.

Each section separates **MVP (hackathon)**, which runs in Lens Studio Preview for the video, from **v1 (production)**, which runs on SPECS hardware.

---

## 1. Architecture Summary

EigenField is a single-user Lens for SPECS. Everything runs locally inside the Lens Studio runtime; there is no server. The design has three layers:

1. **Lens scene and components** (TypeScript `@component` scripts in `Assets/Scripts/`): input, UI, rendering, audio, tests.
2. **Pure physics core** (`libs/eigenfield-core`, TypeScript with no Lens globals): fields, plate, grains, tank, filters, challenges, explainer, FOV maths. The same files are copied into the Lens and imported by the web twin, so the physics on screen and the physics under test are one codebase (`ADR-0003-A1`).
3. **Build and verification loop** (outside the runtime): CLAD skills and Lens Studio MCP tools build the scene and run five `Leaf.lspkg` scenarios; Python and Vitest check the science (`ADR-0004`).

### 1.1 Key architectural constants

| Quantity | Value | Source |
|---|---|---|
| Device render target | 45 FPS, 22.22 ms per frame | `[S323]`, ledger `frame_budget` |
| Simulation clock | fixed 60 Hz (dt = 1/60 s), max 4 sub-steps per rendered frame, excess dropped | ledger `challenge_3_chladni_lock.params.dt_s`, `ADR-0001-A1` |
| Worst single-instrument script budget | 2.15 ms per frame (Wave Tank path) | ledger `frame_budget.worst_active_instrument_ms` |
| World units | 1 unit = 1 cm, right-handed, camera looks down −Z | ledger `coordinate_system` |
| Bench origin (`EigenFieldRoot`) | world (0, −35, −95) cm; 101.2 cm from the eyes; gaze pitch −20.2° | ledger `layout` |
| FOV design envelope | 32° wide × 26° tall; out-of-view at \|h\| > 16° or \|v\| > 13° | `[S10]`, ledger `fov.design_envelope` |
| Field region | 40 × 30 cm (25.9° × 6.0°) | ledger `layout.active_field_region_40x30` |
| Chladni plate | 24 × 24 cm, 1 mm aluminium (15.2° × 4.8°) | `[S329]`, ledger `chladni.plate` |
| Stand-in desk | 80 × 60 cm (57.4° wide, deliberately larger than the view) | ledger `layout.virtual_desk_80x60` |
| Procedural material | `SimpleVertexBaseColor.lspkg`, UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc` | `[S37]` |
| UIKit layer offset | +0.08 cm on +Z per stacked level | `[S29]` |
| IK fingertip tolerance | ~1.5 cm (pucks are Ø 4.0 cm) | `[S28]` |

**Why the FOV envelope is 32° × 26°.** Snap's AR design rules state the display is about 37° tall and 32° wide, but the same document's usable-area table implies about 24–27° tall and about 38° wide `[S10]`. The two statements disagree, so the design envelope is their intersection: 32° wide (the smaller width) by 26° tall (the table's height at bench distance). The consumer SPECS (2026) is rated 51° diagonal `[S324]`; the envelope is kept conservative so the layout also works on the developer hardware. This explanation is given once here; other documents refer to it.

### 1.2 MVP (hackathon) versus v1 (production)

| Dimension | MVP (hackathon, Lens Studio Preview) | v1 (production, SPECS hardware) |
|---|---|---|
| Surface | "Calibrate Tabletop (Stand-In)" button anchors the bench (`F-01`, `API-01`) `[S11]` | `WorldQueryModule` hit test places the bench on a real desk; Stand-In kept as override `[S39]` |
| Input | Mouse drives `MouseInteractor` as a one-hand pinch; UIKit buttons; voice optional | Far-field ray pinch with the hand resting low (bench is beyond seated reach, C13) |
| Voice | 5 `AsrModule` commands, each with a 1:1 button twin; LEAF presses buttons `[S40]` | Same, live microphone |
| Instruments | Field Lines and Chladni Plate (Must), Wave Tank (Should), double-slit baffle (Could) | Adds parabolic reflector (ray mode) and more plate shapes |
| Explainer (`M-04`) | Deterministic lookup table | Optional LLM through Remote Service Gateway, table as fallback |
| Gesture ML | None (cannot be shown in Preview `[S11]`) | SnapML gesture classifier (`ADR-0003-A1`) |
| Multi-user | None | `SyncKit` shared bench |
| Frame target | Preview frame rate is not the device rate; 45 FPS is checked on device | 45 FPS measured with on-device performance attribution `[S323]` |

---

## 2. Repository Structure & Sync

Everything lives in a single unified repository (`eigenfield-lens`). The pure TypeScript physics core (`libs/eigenfield-core/src/`) is the single source of truth and is copied into `Assets/Scripts/core/` via `scripts/sync_core_to_lens.py` so Lens Studio, Vitest, and the companion WebGL digital twin (`apps/web-simulator`) run the exact same code.

```mermaid
flowchart LR
    Core["libs/eigenfield-core/src"] -->|"scripts/sync_core_to_lens.py"| CoreCopy["Assets/Scripts/core"]
    CoreCopy --> Assets["Assets/Scripts + Assets/Tests"]
    Ledger[".planning/SCIENCE_CONSTANTS.json"] -->|"golden test fixture"| Core
    Assets -->|"RunAndCollectLogsTool"| Leaf["docs/verification/leaf-5of5.txt"]
```

Rules:

1. `libs/eigenfield-core/src/*.ts` is edited once; run `python -B scripts/sync_core_to_lens.py` after any physics update and never edit `Assets/Scripts/core/` directly.
2. `.planning/SCIENCE_CONSTANTS.json` is regenerated deterministically by `python -B scripts/verify_science.py` and never hand-edited.
3. All milestone SHA-256 verification and release notes are recorded in `CHANGELOG.md`.

---

## 3. C4 Level 1: System Context

```mermaid
flowchart TB
    Learner(["Learner: undergraduate in Preview or on SPECS (US-01..US-05)"])
    Judge(["Judge or developer: watches video, reads LEAF logs (US-06)"])
    Agent(["CLAD + Lens Studio MCP toolchain"])
    subgraph SYS["EigenField CymaticForge Lens"]
        Lens["Lens running in Lens Studio Preview (MVP) or on SPECS (v1)"]
    end
    LS["Lens Studio 5.25+ (5.23.2 fallback) with MCP server"]
    OS["Snap OS runtime services: camera pose, AsrModule, AudioComponent, WorldQueryModule (v1)"]
    YT["YouTube: public demo video under 3:00"]
    GH["GitHub: submission repository with devpost/ at root"]
    RSG["Remote Service Gateway (v1, optional LLM explainer)"]

    Learner -->|"mouse or pinch, buttons, voice"| Lens
    Lens -->|"additive light, spatial audio"| Learner
    Agent -->|"VirtualScene, scene-graphql, asset-graphql, RecompileTypeScriptTool, RunAndCollectLogsTool"| LS
    LS -->|"hosts, compiles, previews"| Lens
    Lens -->|"pose queries, ASR text, audio playback"| OS
    Lens -.->|"v1 only, text in and out, table fallback"| RSG
    Judge -->|"watches"| YT
    Judge -->|"reads code and devpost/"| GH
```

The Lens has no network dependency in the MVP. The only external systems a judge touches are YouTube and GitHub `[S321]` `[S322]`.

---

## 4. C4 Level 2: Containers

```mermaid
flowchart TB
    subgraph RT["Lens runtime container (Lens Studio Preview or SPECS)"]
        Scene["Scene graph: EigenFieldRoot and children (Section 8)"]
        Comps["Lens components (TypeScript @component): F-01..F-08"]
        CoreRT["eigenfield-core copy in Assets/Scripts/core (pure TS)"]
        Pkgs["Packages: InteractionKit.lspkg 4.0, UIKit.lspkg 4.0 System3, Leaf.lspkg 4.0, SimpleVertexBaseColor.lspkg"]
        MB["MeshBuilder + RenderMeshVisual (E-04 pools)"]
        Aud["AudioComponent LowLatency + 14 mode loops + chord + SFX"]
    end
    subgraph BUILD["Build and verification container (developer laptop)"]
        MCP["Lens Studio MCP server"]
        CLAD["CLAD skills (ls-clad)"]
        Py["Python 3.11+: verify_science.py, generate_procedural_assets.py, sync scripts"]
        Vit["Vitest on libs/eigenfield-core"]
        E2E["e2e_verification suite (177 checks, read-only)"]
    end
    subgraph WEB["Web twin container (Could, F-08.2)"]
        Twin["apps/web-simulator: React 19 + three.js + Web Audio"]
        CoreWeb["eigenfield-core (same source)"]
    end
    CI["GitHub Actions CI"]

    Comps --> CoreRT
    Comps --> Pkgs
    Comps --> MB
    Comps --> Aud
    Comps --> Scene
    CLAD --> MCP
    MCP -->|"build scene, compile, run LEAF"| RT
    Py -->|"WAV stems, PNG LUTs, ledger JSON"| RT
    Vit --> CoreWeb
    Twin --> CoreWeb
    CI --> Py
    CI --> Vit
    CI --> E2E
```

| Container | Technology | Responsibility | Talks to |
|---|---|---|---|
| Lens components | TypeScript 5.x `@component` scripts | Input, UI, state, rendering, audio, LEAF | Core (function calls), packages, `MeshBuilder`, `AudioComponent` |
| Physics core | Pure TypeScript, no Lens globals | All physics and maths (`M-01`..`M-04`) | Nothing; it is called |
| Build loop | Lens Studio MCP + CLAD | Scene creation, compile, test run | Lens Studio |
| Science checks | Python 3.11+ with NumPy, Vitest 3.x | Ledger regeneration and golden-value tests | Ledger JSON |
| Web twin (Could) | React 19, three.js, Web Audio `[S338]` `[S339]` | Browser version of the physics for judges | Core |
| CI | GitHub Actions | Runs ledger check, Vitest, E2E suite | Repository |

---

## 5. C4 Level 3: Components Inside the Lens

All Lens components share one state holder, `EigenFieldSession` (one instance on `EigenFieldRoot`, written in Milestone 03). Components never call each other directly for state changes; they call the session, and the session notifies listeners. This keeps the 5 voice commands and their button twins on the same code path (`R-05`).

```mermaid
flowchart LR
    subgraph Input
        Calib["CalibrationStandInController (F-01)"]
        Tokens["MultipoleTokenController (F-02)"]
        Deck["FrequencySliceController + EigenFieldControlStripUI (F-05)"]
    end
    Session["EigenFieldSession: E-01, E-02 x2, E-03, fixed 60 Hz clock"]
    subgraph Simulation_and_Render
        Solver["EigenFieldSolver (F-03): Field Lines, Wave Tank"]
        Cym["CymaticMeshGenerator (F-04): plate and grains"]
        Lib["ProceduralMeshLibrary: pucks, desk, baffle, rings"]
    end
    subgraph Output
        Audio["SpatialHarmonicAudioController (F-06)"]
        Ergo["WaveguideErgonomicsManager (F-07)"]
        Leaf["LeafIndex (F-08)"]
    end
    Calib -->|"API-01 setCalibrated"| Session
    Tokens -->|"API-02 setTokenPosition"| Session
    Deck -->|"API-03 setFrequency, setInstrument"| Session
    Session -->|"step listeners, 60 Hz"| Solver
    Session -->|"step listeners, 60 Hz"| Cym
    Session -->|"state listeners"| Audio
    Session -->|"state listeners"| Ergo
    Cym -->|"API-05 explain"| Deck
    Leaf -->|"API-04 drives buttons, reads state"| Session
```

| Component | ID | Phase | Owns | Core functions used |
|---|---|---|---|---|
| `EigenFieldSession` | shared | Milestone 03 | `E-01`, `E-02` ×2, `E-03`; fixed-step clock; listeners | `SCIENCE`, `ChallengeEngine` |
| `CalibrationStandInController` | `F-01` | Milestone 04 | Stand-In button, desk reticle, `API-01` | none |
| `MultipoleTokenController` | `F-02` | Milestone 04 | Two pucks, IK `Interactable` + `InteractableManipulation`, clamps (`F-02.1`), biomechanics chip (`F-02.2`) | `OneEuroFilterVec3`, `shoulderTorqueNm`, `percentMvc` |
| `EigenFieldSolver` | `F-03` | Milestone 03 | Ribbon pool, tank pool, paddlewheel probe, `API-02` | `fieldAt`, `traceStreamlines`, `probeCurlDiv`, `tankHeight`, `tankComplexAt`, `levitationRatio`, `doubleSlitScore` |
| `CymaticMeshGenerator` | `F-04` | Milestone 03 | Plate pool, grain pool, detent spring, `API-03` | `snapToDetent`, `modeAmplitudes`, `plateHeight`, `chladniW`, `GrainField` |
| `ProceduralMeshLibrary` | shared | Milestone 03 | Static procedural meshes (desk, torus pucks, Vernier ring, baffle, collector ring, droplet) | none |
| `FrequencySliceController`, `EigenFieldControlStripUI` | `F-05` | Milestone 05 | Control Deck, log slider, 5 voice commands and 5 twins, challenges (`F-05.1`), auto-sweep (`F-05.2`) | `starsFor`, `ChallengeEngine`, `explain` |
| `SpatialHarmonicAudioController` | `F-06` | Milestone 06 | 14 mode loops, lock chord, chime, out-of-view arrow | `lorentzGain`, `offAxisDeg`, `isOutOfView` |
| `WaveguideErgonomicsManager` | `F-07` | Milestone 05 | Palette, view-coverage check, strobe label, honesty labels | `SCIENCE.FOV_DEG` |
| `LeafIndex` (`Assets/Tests/LeafIndex.ts`) | `F-08` | Milestone 07 | 5 `@scenariosIndex` scenarios, `E-05` log lines, `API-04` | reads session state |

---

## 6. Module Map: `libs/eigenfield-core`

The core is a folder of plain TypeScript modules with no imports from Lens Studio, the DOM, or Node. It is written once in Milestone 03, tested by Vitest against the ledger, and copied into the Lens. The README contract lives at `libs/eigenfield-core/README.md`. The exported names below are fixed; consumers use only these names.

| File | Exports | Model | Ledger keys | Used by |
|---|---|---|---|---|
| `types.ts` | `FieldMode`, `Instrument`, `Source`, `Baffle` | - | - | all |
| `constants.ts` | `SCIENCE` (values copied from the ledger) | all | `SIM_HZ`, `DEVICE_FPS`, `SEED`, `EPS_CM`, `C_AIR_M_S`, `PLATE_*`, `Q`, `TANK_HZ`, `STROBE_HZ`, `DETENT_FRACTION`, `HARD_SPHERE_CM`, `FIELD_REGION_CM`, `FOV_DEG`, `STREAMLINES`, `LANGEVIN`, `ONE_EURO`, `CHALLENGES` | all |
| `rng.ts` | `mulberry32`, `gaussian` | `M-02` | `SEED` = 20261124 | `grains.ts` |
| `fields.ts` | `StreamlineBuffers`, `createStreamlineBuffers`, `fieldAt`, `probeCurlDiv`, `traceStreamlines` | `M-01` | `fields.*` | `EigenFieldSolver` |
| `plate.ts` | `PlateMode`, `PLATE_MODES` (14), `plateModeFrequencyHz`, `chladniW`, `chladniGradW`, `lorentzGain`, `modeAmplitudes`, `snapToDetent`, `plateHeight` | `M-02` | `chladni.*` | `CymaticMeshGenerator`, audio |
| `grains.ts` | `GrainField` (`count`, `uv`, `reset`, `step`, `lockFraction`) | `M-02` | `challenge_3_chladni_lock.params` | `CymaticMeshGenerator` |
| `tank.ts` | `DOUBLE_SLIT`, `tankComplexAt`, `tankHeight`, `levitationRatio`, `doubleSlitScore` | `M-02` | `wave_tank.*` | `EigenFieldSolver`, challenges |
| `oneEuro.ts` | `OneEuroFilter`, `OneEuroFilterVec3` | `M-03` | `one_euro.params` | `MultipoleTokenController` |
| `biomech.ts` | `shoulderTorqueNm`, `percentMvc`, `rohmertEnduranceS` | `M-03.1` | `biomechanics.*` | `F-02.2` chip |
| `challenges.ts` | `ChallengeId`, `starsFor`, `ChallengeEngine` | `F-05.1` | `challenge_*` stars | session, deck |
| `explainer.ts` | `explain` (returns at most 12 words) | `M-04` | - | `API-05` |
| `fov.ts` | `offAxisDeg`, `isOutOfView` | `F-06` | `layout.out_of_fov_thresholds_deg` | audio controller |

```mermaid
flowchart BT
    types["types.ts"] --> constants["constants.ts"]
    constants --> rng["rng.ts"]
    constants --> fields["fields.ts"]
    constants --> plate["plate.ts"]
    rng --> grains["grains.ts"]
    plate --> grains
    constants --> tank["tank.ts"]
    constants --> oneEuro["oneEuro.ts"]
    constants --> biomech["biomech.ts"]
    constants --> challenges["challenges.ts"]
    constants --> explainer["explainer.ts"]
    constants --> fov["fov.ts"]
```

Design rules for the core:

1. **No allocation in hot paths.** Functions that run per frame or per sub-step write into caller-supplied `Float32Array` outputs (`out` parameters, `StreamlineBuffers`, `GrainField.uv`).
2. **Bench-local 2D coordinates.** Sources and grains live in the bench plane (x across, z toward the viewer, cm). The Lens adds the height (y) when it writes meshes.
3. **Determinism.** The only randomness is `mulberry32(SCIENCE.SEED)`; the same inputs and step count always give the same state, which makes LEAF assertions repeatable.
4. **Golden tests.** Each module has Vitest cases whose expected values come from the ledger (for example `plateModeFrequencyHz(2, 3)` within 0.1 Hz of 494.5, `PLATE_MODES.length === 14`, \|curl E\| at a probe below 1e-6) (`F-08.1`).

---

## 7. Runtime Model

### 7.1 Fixed 60 Hz simulation clock with accumulator (`ADR-0001-A1`)

Rendering runs at whatever rate the device delivers (target 45 FPS `[S323]`). Physics runs on a fixed 60 Hz clock so that the grain model, the challenge timers and the detent spring behave identically in Preview, on device, and in Vitest.

```ts
// EigenFieldSession (sketch of the contract; Milestone 03 writes the real file)
const DT_S = 1 / SCIENCE.SIM_HZ;           // 0.016666... s
const MAX_SUBSTEPS = 4;                     // at most 66.7 ms of simulation per rendered frame
let accumulatorS = 0;
let tSimS = 0;

function onUpdate(frameDtS: number): void {
  accumulatorS += frameDtS;
  let n = 0;
  while (accumulatorS >= DT_S && n < MAX_SUBSTEPS) {
    for (const fn of stepListeners) fn(DT_S, tSimS);   // grains, challenge engine, detent spring
    tSimS += DT_S;
    accumulatorS -= DT_S;
    n++;
  }
  if (n === MAX_SUBSTEPS && accumulatorS >= DT_S) {
    accumulatorS %= DT_S;                   // drop excess time: simulation slows instead of spiralling
  }
  // once per rendered frame: rebuild the active instrument's mesh from the latest state
}
```

At a steady 45 FPS (22.22 ms frames) the loop runs 1, 1, 2 sub-steps over each group of three frames (4 steps per 3 frames = 60 Hz). If a frame takes longer than 66.7 ms (below 15 FPS, for example while Lens Studio recompiles), the extra time is discarded. The simulation then runs slower than the wall clock for that frame, which is preferable to a burst of catch-up steps that would freeze the next frame as well.

All timed criteria (the 6 s grain lock, the 30 s challenge timer, the 1.0 s levitation hold) are measured in **simulation time** `tSimS`, never wall time. This keeps LEAF results independent of the laptop's speed.

| Work | Runs | Reason |
|---|---|---|
| One-Euro filter on grabbed puck positions | once per rendered frame, before sub-steps | Input arrives per frame; filter needs real timestamps `[S327]` |
| Grain Langevin step, challenge engine update, detent spring | every 60 Hz sub-step | Deterministic, rate-independent dynamics |
| Streamline tracing (`traceStreamlines`) | once per rendered frame, only when pucks or field mode changed | Pure function of source positions |
| Tank surface (`tankHeight` at 3,072 vertices) | once per rendered frame, using the latest `tSimS` | Strobe phase is a function of `tSimS` |
| Plate surface and grain quads | once per rendered frame | Display only |
| Audio gains and out-of-view check | once per rendered frame | Follows the camera |

### 7.2 One-active-instrument rule

Only one of `FIELD_LINES`, `WAVE_TANK` or `CHLADNI_PLATE` simulates and renders at a time. Switching instruments disables the other instruments' `RenderMeshVisual` components and stops their per-frame work. This is what keeps the worst case at the single-instrument budget of 2.15 ms rather than the sum of all three.

```mermaid
stateDiagram-v2
    [*] --> Uncalibrated
    Uncalibrated --> FIELD_LINES: API-01 calibrate
    FIELD_LINES --> WAVE_TANK: WaveTankButton
    FIELD_LINES --> CHLADNI_PLATE: ChladniPlateButton
    WAVE_TANK --> FIELD_LINES: FieldLinesButton
    WAVE_TANK --> CHLADNI_PLATE: ChladniPlateButton
    CHLADNI_PLATE --> FIELD_LINES: FieldLinesButton
    CHLADNI_PLATE --> WAVE_TANK: WaveTankButton
    FIELD_LINES --> FIELD_LINES: Reset Field
    WAVE_TANK --> WAVE_TANK: Reset Field
    CHLADNI_PLATE --> CHLADNI_PLATE: Reset Field
```

On every transition the session resets the grain field (`GrainField.reset()`), stops any running challenge, and clamps the frequency into the new instrument's slider band (Plate 100–2,000 Hz, Tank 1,000–8,000 Hz).

### 7.3 Frame budget (targets, measured later)

| Stage | Budget per rendered frame | Measured how |
|---|---|---|
| Input and One-Euro filter | 0.15 ms | `getTime()` deltas logged per stage in a perf build; on device via Lens Studio performance attribution `[S323]` |
| Field Lines (RK4 streamlines) | 1.0 ms | same |
| Wave Tank surface | 1.5 ms | same |
| Chladni plate and 600 grains | 1.2 ms | same |
| Audio and FOV guard | 0.2 ms | same |
| UI and challenge logic | 0.3 ms | same |
| **Worst active instrument (Tank path)** | **2.15 ms** of 22.22 ms | sum of input + tank + audio + UI |

Budgets come from the ledger (`frame_budget.script_budget_ms`). Milestone 09 records the measured numbers in the handoff ledger; until then none of these is a result.

### 7.4 Memory pools (`E-04`)

All mesh buffers are allocated once in `onAwake()` and mutated in place. Vertices use the CLAD mesh-builder layout: position (3 floats) followed by colour (4 floats), **stride 7 = 28 bytes** per vertex, `MeshTopology.Triangles`, `MeshIndexType.UInt16` `[S37]`.

| Pool | Shape | Vertices | Vertex bytes | Indices | Index bytes |
|---|---|---|---|---|---|
| Streamline ribbons | 32 lines × 24 samples × 2 edges | 1,536 | 43,008 | 32 × 23 × 6 = 4,416 | 8,832 |
| Wave Tank surface | 64 × 48 grid | 3,072 | 86,016 | 63 × 47 × 6 = 17,766 | 35,532 |
| Chladni plate surface | 32 × 32 grid | 1,024 | 28,672 | 31 × 31 × 6 = 5,766 | 11,532 |
| Grain quads | 600 grains × 4 corners | 2,400 | 67,200 | 600 × 6 = 3,600 | 7,200 |
| **Total** | | **8,032** | **224,896** | **31,548** | **63,096** |

The largest pool has 3,072 vertices, well under the 65,535 limit of 16-bit indices. Byte-level layouts and the core-side buffers (`StreamlineBuffers`, `GrainField.uv`, mode amplitudes) are in [DATA_MODEL](DATA_MODEL.md) Section 5.

Verify: the CLAD mesh-builder pattern in `devpost/CLAD_MCP_EXECUTION_SCRIPT.md` passes `Array.from(buffer)` to `appendVerticesInterleaved` each update, which allocates. Milestone 03 must ask the `/mesh-builder-scripting` CLAD skill for an in-place vertex update method. Fallback: keep one pre-allocated plain `number[]` mirror per pool, write into it in place, then `eraseVertices` and `appendVerticesInterleaved(mirror)`, which avoids a new array per frame.

### 7.5 Lifecycle (`R-03`, `ADR-0002`)

```mermaid
stateDiagram-v2
    [*] --> onAwake
    state onAwake {
        [*] --> Allocate: typed-array pools (E-04), GrainField(600, SEED)
        Allocate --> Resolve: getComponent for RenderMeshVisual and AudioComponent
        Resolve --> Register: createEvent OnStartEvent and UpdateEvent
    }
    onAwake --> OnStartEvent
    state OnStartEvent {
        [*] --> BindIK: Interactable and InteractableManipulation callbacks
        BindIK --> BindUI: UIKit Button, Slider, Switch callbacks
        BindUI --> BindVoiceAudio: AsrModule session, Audio.PlaybackMode.LowLatency
        BindVoiceAudio --> ShowStandIn: show Calibrate Tabletop (Stand-In)
    }
    OnStartEvent --> Running
    state Running {
        [*] --> Input: One-Euro filter
        Input --> SubSteps: 0 to 4 fixed 60 Hz steps
        SubSteps --> Render: active instrument mesh, audio, FOV guard
        Render --> Input
    }
```

No `.add(...)` call and no read of another component's properties happens in `onAwake()` `[S28]`.

### 7.6 Strobe view (C7)

A plate ringing at 494.5 Hz cannot be drawn in real time at 45 FPS; the display Nyquist limit is 22.5 Hz and the motion would alias. The tank and plate surfaces are drawn as a stroboscopic slow-motion view: the displayed phase advances at 0.75 Hz of simulation time, and the UI shows the label "Strobe view (slowed)". The audio plays the true frequency.

---

## 8. Scene Graph (world cm, camera at origin looking down −Z)

This is the hierarchy Milestone 02 creates with `VirtualScene` and Milestone 07 verifies with `scene-graphql`. Coordinates are from the brief and the ledger.

```text
Camera (Specs Base Template camera + WorldCameraFinderProvider)            world (0, 0, 0)
EigenFieldRoot                                                             world (0, -35, -95), rot (0,0,0)
├── WorkbenchStandIn          desk slab 80 × 1.2 × 60, cyan wireframe 35%  local (0, -0.6, 0)
├── FieldRegionFrame          emerald corner brackets 40 × 30              local (0, 0.05, 0)
├── MultipoleToken_A          Ø4.0 × 2.0 torus + Vernier ring, +q / A       local (-8, 1.0, 0)
├── MultipoleToken_B          Ø4.0 × 2.0 torus + Vernier ring, −q / B       local (+8, 1.0, 0)
├── ParticleProbe             paddlewheel Ø3.0 (F-03.1, disabled)          local (0, 1.5, -8)
├── AcousticBaffleNode        double slit 40 × 4 × 1, slits x = ±6, w 3    local (0, 2.0, 0)  disabled
├── CollectorRing             ring Ø3.0 (Challenge 2)                      local (4.10, 0.2, -11.28) disabled
├── LevitationTarget          droplet Ø1.2 (Challenge 1)                   local (0, 3.0, 0) disabled
├── FieldMeshContainer        RenderMeshVisual: streamlines + tank surface local (0, 0.3, 0)
├── CymaticPlateContainer     plate 24 × 24 (32 × 32) + 600 grain quads    local (0, 0.2, 0)
├── ExplainerBadge            ≤ 12-word text next to the active object      local (14, 4, -6)
├── ControlDeckFrame          UIKit Frame 36 × 7, tilted 20° to viewer     local (0, 1.2, 26.71) = world (0, -33.8, -68.29)
│   ├── RecalibrateButton · FieldLinesButton · WaveTankButton · ChladniPlateButton
│   ├── FrequencySlider (log) · SweepModeButton · FlipPolarityButton · ResetFieldButton · StartChallengeButton
│   └── layers stacked at +0.08 cm per level on +Z
├── SpatialAudioBank          14 plate-mode loops + chord + 3 SFX          local (0, 2, 0)
└── LeafTestRunnerRoot        LeafIndex.ts                                 local (0, 0, 0)
CalibrateStandInButton        (pre-calibration only)                       world (0, -28, -78)
OutOfFovArrow                 small amber chevron, view-edge placement     camera-relative, 80 cm
```

Notes:

- The Control Deck sits in front of the field and below every sightline to it (top edge 2.39 cm high where the sightline passes at 3.68 cm), 76.2 cm from the eyes and 6.1° below gaze, so it does not cover the experiment (ledger `layout.control_deck`).
- `OutOfFovArrow` is the only camera-relative object. Everything else is world-locked on the bench (`F-07`).
- Colliders for the pucks are Ø 4.0 cm, more than twice the ~1.5 cm IK fingertip tolerance, so IK's closest-interactable selection does not confuse the two pucks `[S28]`.

---

## 9. Key Flows

### 9.1 Calibrate (`API-01`, `US-01`, `Scenario1_StandInCalibration`)

```mermaid
sequenceDiagram
    autonumber
    actor U as Learner (mouse) or LEAF DefaultLeafInteractor
    participant B as CalibrateStandInButton (UIKit System3)
    participant C as CalibrationStandInController (F-01)
    participant S as EigenFieldSession
    participant R as EigenFieldRoot
    participant D as ControlDeckFrame
    U->>B: trigger
    B->>C: onTriggerUp (bound in OnStartEvent)
    C->>C: calibrateWorkbench("STAND_IN") = API-01
    alt already calibrated
        C-->>U: E-01 unchanged, warning ALREADY_CALIBRATED (idempotent re-anchor)
    else first calibration
        C->>S: setCalibrated("STAND_IN")
        S->>R: set world position (0, -35, -95), rotation identity
        S->>S: E-01.isCalibrated = true, instrument = FIELD_LINES
        S-->>D: state listener: show deck, dock button as RecalibrateButton
        S-->>C: hide reticle and CalibrateStandInButton
    end
    Note over C,S: v1 on device: WORLD_QUERY hit test first, Stand-In if no hit
```

### 9.2 Drag a puck and redraw field lines (`API-02`, `US-02`, `Scenario2_MultipoleDragStreamlines`)

```mermaid
sequenceDiagram
    autonumber
    actor U as Learner (mouse = one-hand pinch)
    participant IK as Interactable + InteractableManipulation (InteractionKit 4.0)
    participant T as MultipoleTokenController (F-02)
    participant F as OneEuroFilterVec3 (M-03)
    participant S as EigenFieldSession
    participant V as EigenFieldSolver (F-03)
    participant K as eigenfield-core fields.ts (M-01)
    participant M as MeshBuilder ribbon pool (E-04)
    U->>IK: pinch and drag MultipoleToken_A
    IK->>T: manipulation update (world position)
    T->>T: world to bench-local cm
    T->>F: filter(x, y, z, tS, out)
    T->>T: clamp to 40 x 30 field region, keep centres at least 4.0 cm apart (F-02.1)
    opt contact
        T-->>U: coral fault flash for 300 ms
    end
    T->>S: setTokenPosition("A", xCm, zCm)
    S->>S: mark field dirty
    Note over S,V: next rendered frame
    S->>V: updateMultipoleNodes(nodes, fieldMode) = API-02
    V->>K: traceStreamlines(mode, sources, buf)
    K-->>V: lines written (up to 32)
    V->>K: probeCurlDiv(mode, probeX, probeZ, sources)
    V->>M: write stride-7 vertices in place, updateMesh
    V-->>S: streamlineCount, curlAtProbe, divAtProbe
```

In E-mode the probe reports curl 0 (the paddlewheel does not turn, C8); in B-mode it turns only inside a wire core.

### 9.3 Sweep, detent, grain lock, stars (`API-03`, `API-05`, `US-03`, `Scenario3_ChladniEigenmodeSweep`)

```mermaid
sequenceDiagram
    autonumber
    actor U as Learner or LEAF
    participant Sl as FrequencySlider (log, 100 to 2,000 Hz)
    participant FC as FrequencySliceController (F-05)
    participant S as EigenFieldSession
    participant G as CymaticMeshGenerator (F-04)
    participant P as eigenfield-core plate.ts and grains.ts (M-02)
    participant Ch as ChallengeEngine (F-05.1)
    participant X as explain() (M-04)
    participant A as SpatialHarmonicAudioController (F-06)
    U->>Sl: drag to 487 Hz
    Sl->>FC: value changed
    FC->>S: setFrequency(487)
    S->>G: setDrive(487, CHLADNI_PLATE) = API-03
    G->>P: snapToDetent(487)
    P-->>G: fHz 494.5, snapped true, modeIndex of (2,3)
    G->>G: critically damped spring to 494.5 Hz over 0.35 s
    loop every 60 Hz sub-step
        G->>P: modeAmplitudes(fDrive, amps)
        G->>P: grains.step(amps, 1/60)
        G->>P: grains.lockFraction(dominant)
        G->>S: E-03.lockFraction, dominantMode (2,3)
        S->>Ch: update(lockFraction, tSimS)
    end
    S-->>A: crossfade 14 mode loops by Lorentzian gain
    Ch-->>S: stars 3 when lock is at least 0.92 within 6 s of simulation time
    S->>X: explain(instrument, dominant, challenge 3, stars 3) = API-05
    X-->>FC: badge text, at most 12 words
    S-->>A: play lock chord 1 : 5/4 : 3/2 : 2 on 494.5 Hz
```

The Python reference model reaches a lock fraction of 0.997 after 6 s on resonance and 0.11 at 430.2 Hz (ledger `challenge_3_chladni_lock`). The TypeScript implementation must reproduce the on-resonance threshold in Vitest before Milestone 07 asserts it in LEAF.

### 9.4 Out-of-view guard (`F-06`, `US-04`, `Scenario5_OutOfFovAudioArrow`)

```mermaid
sequenceDiagram
    autonumber
    participant Cam as Camera transform
    participant A as SpatialHarmonicAudioController (F-06)
    participant Fv as eigenfield-core fov.ts
    participant Ar as OutOfFovArrow (amber chevron)
    participant Au as AudioComponent (LowLatency)
    loop every rendered frame, for each active puck
        A->>Cam: position, forward, right, up
        A->>Fv: offAxisDeg(cam, puck world position)
        Fv-->>A: h, v in degrees
        A->>Fv: isOutOfView(h, v) (abs h above 16 or abs v above 13)
        alt enters out-of-view
            A->>Ar: show at view edge, point toward puck
            A->>Au: play chime once
        else stays out
            A->>Ar: update direction
        else back in view for 0.2 s
            A->>Ar: fade out over 0.2 s (hidden within 0.5 s)
        end
    end
```

LEAF cannot rotate the Preview camera, so `Scenario5_OutOfFovAudioArrow` calls the test hook `__testPlaceToken("A", [45, 1, 0])`, which puts token A about 25° off-axis, then restores it.

### 9.5 LEAF run (`API-04`, `US-06`, `F-08`)

```mermaid
sequenceDiagram
    autonumber
    participant Ag as AI agent (CLAD)
    participant MCP as Lens Studio MCP
    participant LS as Lens Studio Preview
    participant LI as LeafIndex (@scenariosIndex)
    participant Sc as Scenario1..Scenario5
    Ag->>MCP: RecompileTypeScriptTool
    MCP-->>Ag: 0 diagnostics required
    Ag->>MCP: RunAndCollectLogsTool (waitSeconds 8, raise if the suite needs longer)
    MCP->>LS: start Preview
    LS->>LI: scenario manager lists scenario IDs
    loop 5 scenarios in order
        LI->>Sc: run()
        Sc->>Sc: DefaultLeafInteractor trigger or drag, expect assertions
        Sc-->>LS: print one E-05 JSON log line
    end
    LS-->>MCP: console log
    MCP-->>Ag: logs
    Ag->>Ag: parse 5 E-05 records, require 5 PASSED, log to docs/verification/leaf-5of5.txt
```

`Scenario2` drags the puck with `DefaultLeafInteractor`, not `createIKInteractor()`: the bench is about 101 cm from the eyes, beyond seated reach, so a full-arm reach would correctly fail (C13) `[S30]`. Reach testing with the IK avatar is applied to the Control Deck at 76.2 cm.

---

## 10. Data Flow

```mermaid
flowchart LR
    subgraph Input
        Mouse["MouseInteractor or HandInputData"] --> Filter["M-03 One-Euro"]
        Deck["UIKit System3 Control Deck"]
        Voice["AsrModule (5 commands)"] -->|"1:1 twin"| Deck
        StandIn["F-01 Calibrate (Stand-In)"]
    end
    subgraph Core["eigenfield-core (pure TS, fixed 60 Hz)"]
        Fields["M-01 E and B fields, RK4"]
        Waves["M-02 tank, plate, grains"]
        Expl["M-04 explainer table"]
        Chal["F-05.1 challenge engine"]
    end
    subgraph State
        E01["E-01 anchor"]
        E02["E-02 pucks"]
        E03["E-03 grid state"]
        E04["E-04 mesh pools"]
        E05["E-05 LEAF records"]
    end
    subgraph Output
        Mesh["MeshBuilder + SimpleVertexBaseColor"]
        Audio["F-06 LowLatency audio and arrow"]
        Leaf["F-08 Leaf.lspkg"]
    end
    StandIn -->|"API-01"| E01
    Filter -->|"API-02"| E02
    Deck -->|"API-03"| E03
    E02 --> Fields --> E04
    E02 --> Waves
    E03 --> Waves --> E04
    E03 --> Chal --> Expl -->|"API-05"| Mesh
    E04 --> Mesh
    E03 --> Audio
    Mesh -->|"API-04"| Leaf
    Audio --> Leaf
    Leaf --> E05
```

No data leaves the device. Camera frames are never read; ASR returns text, which is matched against five command phrases and then discarded (`ADR-0005-A1`).

---

## 11. Deployment View

| Target | MVP (hackathon) | v1 (production) |
|---|---|---|
| Lens | Runs in Lens Studio Preview on the developer laptop; recorded for the YouTube video `[S321]` | Pushed to SPECS from Lens Studio; later published as a Lens |
| Code | Pushed to a public GitHub repository with `eigenfield-lens.esproj`, `Assets/`, `Packages/`, and `devpost/` at root | Same repository, tagged releases |
| Web twin | Static build of `apps/web-simulator` (Could; only after Milestone 07 is green) | Hosted static site |
| CI | GitHub Actions: `verify_science.py`, Vitest, E2E suite | Adds device performance records to the release notes |

### 11.1 Offline and sync strategy

The MVP is fully offline: no network calls, no accounts, no stored state beyond the session. There is nothing to sync. In v1, `SyncKit` can share `E-02` positions and `E-03` drive settings between two SPECS on one bench; the physics stays local on each device because the core is deterministic and every device computes the same result from the same inputs.

### 11.2 Scalability approach

This is a single-user Lens, so scaling means **more physics inside the same frame budget**, not more users per server. The levers are, in order: the one-active-instrument rule; fixed pool sizes; once-per-frame mesh rebuild instead of per sub-step; and, for the plate, an optional precomputed basis table (14 modes × 1,024 vertices) that turns `plateHeight` into a 14-term dot product if measurement shows the direct evaluation is too slow.

---

## 12. Failure Modes

| Failure | Detection | Behaviour | Linked |
|---|---|---|---|
| Frame longer than 66.7 ms (recompile, background tab) | accumulator still ≥ dt after 4 sub-steps | Excess time dropped; simulation slows for one frame; no catch-up burst | `ADR-0001-A1` |
| Near-singular field when a puck sits on a probe or seed point | softening ε = 2.5 cm keeps the field finite; `Number.isFinite` guard on each RK4 stage | Streamline stops early; `counts[i]` records the shorter length | `M-01`, `R-04` |
| Pucks overlap | centre distance < 4.0 cm | Pushed apart to 4.0 cm; coral flash 300 ms; `API-02` warning | `F-02.1` |
| Puck dragged outside the field region | bench-local bounds check | Clamped to the 40 × 30 cm region; `API-02` warning | `F-02.1` |
| Puck outside the view envelope | `isOutOfView` | Amber arrow and chime; arrow hidden within 0.5 s of return | `F-06`, `R-02` |
| Frequency out of the instrument band | range check in `API-03` | Clamped to the band; warning; slider shows the clamped value | `F-05` |
| Second calibration | `E-01.isCalibrated` already true | Idempotent; returns current `E-01` with a warning; Recalibrate re-anchors to the same origin | `F-01`, `R-01` |
| `WorldQueryModule` gives no hit (v1) | empty hit result | Stays on Stand-In; message on the reticle | `F-01`, `R-01` |
| Voice unavailable (Preview, no microphone) | `AsrModule` error or no events | Button twins carry every command; nothing depends on voice | `R-05` |
| `onAwake` read of an uninitialised peer | would throw at start | Prevented by rule: all bindings in `OnStartEvent`; T5_09 audits the code | `R-03` |
| Package line mismatch (5.25 versus 5.23.2) | version probe in Milestone 02 | Apply the rename map; never install both names | `R-01.2`, `ADR-0002-A1` |
| `MeshBuilder.isValid()` false after update | return value check | Keep the previous mesh; log once per second at most | `R-04` |
| Grains fail to lock within 6 s | `lockFraction` below 0.92 at 6 s of simulation time | Challenge awards fewer stars; LEAF `Scenario3` fails, which blocks the phase gate | `F-04.1`, `F-08` |
| LEAF suite exceeds `waitSeconds` | fewer than 5 `E-05` lines collected | Agent raises `waitSeconds` and re-runs; a missing record counts as `FAILED` | `API-04`, `ADR-0004` |
| Low-latency audio mode unavailable | property set fails in `OnStartEvent` | Fall back to the default playback mode; latency is higher but sound still plays | `F-06` |

---

## 13. Trade-offs

| Decision | Gain | Cost | Record |
|---|---|---|---|
| Fixed 60 Hz simulation at 45 FPS render | Deterministic, rate-independent physics and tests | 1 or 2 sub-steps per frame; dropped time on long frames | `ADR-0001-A1` |
| Pure-TS core shared with web twin and Vitest | One physics codebase; golden tests outside Lens Studio | Copy step into `Assets/Scripts/core/`; no Lens types in the core | `ADR-0003-A1` |
| Procedural meshes only (no imported models) | Nothing to break on import; geometry follows the maths | All shapes written in code | `ADR-0003` |
| One instrument at a time | Worst case 2.15 ms, not the sum | Learner cannot see the plate and field lines together | `R-04` |
| Strobe view | Correct motion without aliasing | The displayed motion is slowed and labelled | C7 |
| Stand-In calibration | Works in Preview, honest about it | Not a real desk in the video | `R-01`, `ADR-0001` |
| Deterministic explainer | Instant, offline, testable | Less flexible text | `M-04`, `ADR-0005` |

---

## 14. Risk Coverage

| Risk | Architectural answer | Where |
|---|---|---|
| `R-01` Preview limits | Stand-In button; one-hand mouse path for every criterion; SnapML moved to v1 | Sections 1.2, 9.1 |
| `R-02` Additive optics and narrow FOV | `#000000` used only as the transparent background; palette channels ≥ 128; 32° × 26° envelope; arrow and chime | Sections 1.1, 9.4 |
| `R-03` Lifecycle crash | Allocation in `onAwake`, binding in `OnStartEvent` | Section 7.5 |
| `R-04` Frame-time spikes | Fixed pools, one active instrument, once-per-frame rebuild, budget table | Sections 7.2–7.4 |
| `R-05` Voice unavailable | 5 commands, 5 button twins, one session code path | Section 5 |

---

## 15. Traceability Matrix

| Category | IDs | Where in this document |
|---|---|---|
| Features | `F-01`, `F-02`, `F-03`, `F-04`, `F-05`, `F-06`, `F-07`, `F-08` | Sections 5, 9 |
| Entities | `E-01`, `E-02`, `E-03`, `E-04`, `E-05` | Sections 5, 7.4, 10 |
| APIs | `API-01`, `API-02`, `API-03`, `API-04`, `API-05` | Sections 5, 9, [API_SPEC](API_SPEC.md) |
| Models | `M-01`, `M-02`, `M-03`, `M-04` | Section 6 |
| Risks | `R-01`, `R-02`, `R-03`, `R-04`, `R-05` | Sections 12, 14 |
| Decisions | `ADR-0000`, `ADR-0001`, `ADR-0002`, `ADR-0003`, `ADR-0004`, `ADR-0005` | Section 16 |
| LEAF scenarios | `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity`, `Scenario5_OutOfFovAudioArrow` | Section 9 |

---

## 16. Architecture Decision Records

| ADR | Decision | v2.0 amendment (A1, 2026-11-24) |
|---|---|---|
| ADR-0000 | MADR template for all decisions | Adds the amendment section format |
| [ADR-0001](adr/ADR-0001-snap-os-lens-studio-architecture.md) | Lens Studio SPECS project, centimetre world, bench at (0, −35, −95) | 45 FPS device target, fixed 60 Hz simulation, FOV envelope 32° × 26°, field region 40 × 30 cm |
| [ADR-0002](adr/ADR-0002-sik-bimanual-spatial-interaction.md) | `InteractionKit.lspkg` + `UIKit.lspkg` 4.0, listeners in `OnStartEvent` | Version probe and pre-4.0 rename map for Lens Studio 5.23.2 |
| [ADR-0003](adr/ADR-0003-on-device-snapml-and-procedural-shaders.md) | Runtime `MeshBuilder`, additive shaders, deterministic solvers | Pure-TS core shared by Lens and web twin; golden-value Vitest tests; SnapML moved to v1 |
| [ADR-0004](adr/ADR-0004-clad-and-lens-studio-mcp-pipeline.md) | CLAD + Lens Studio MCP closed loop with LEAF | modular milestone workflow (phase prompts, handoff ledger, state lock) |
| [ADR-0005](adr/ADR-0005-zero-backend-local-spatial-persistence.md) | Zero backend, privacy by design | No camera frames or microphone audio leave the device; ASR text is not stored |
