# Frontend: the Lens and the Web Twin
> Project: EigenField CymaticForge Sandbox · Owner: Principal Spatial Architect & CLAD/MCP Lead (ROLE-A) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](ARCHITECTURE.md) · BACKEND · [PERFORMANCE](PERFORMANCE.md) · [CODING_STANDARDS](CODING_STANDARDS.md) · [UI_SPEC](../02-design/UI_SPEC.md) · [Science Ledger](../../.planning/SCIENCE_CONSTANTS.json)

## 1. What "frontend" means here

EigenField has two frontends that share one physics core:

| Frontend | Scope | Runtime | Priority |
|---|---|---|---|
| **The Lens** | Lens Studio TypeScript components, the scene graph under `EigenFieldRoot`, the `UIKit.lspkg` `"System3"` Control Deck, procedural meshes | Lens Studio Preview (MVP, judged) and SPECS hardware (v1) | **Must** (`F-01`..`F-08`) |
| **The web twin** | `apps/web-simulator`: React 19 + three.js + Vite + Tailwind CSS v4 + Web Audio, reusing `eigenfield-core` | Desktop browsers; mobile browsers as a stretch (MOBILE) | **Could** (`F-08.2`, only after the Milestone 07 gate is green) |

Both are thin shells around `libs/eigenfield-core` (pure TypeScript, no Lens globals; its exported names and signatures are fixed in the [core README](../../libs/eigenfield-core/README.md) and [ARCHITECTURE](ARCHITECTURE.md)). Physics never lives in a view component. Every physical number comes from [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json) through `core/constants.ts`.

**MVP (hackathon):** the Lens in Preview with the Stand-In, mouse as one pinching hand, buttons for every voice command `[S11]`. **v1 (production):** the same Lens on SPECS with `WorldQueryModule` desk detection and far-field ray pinch with the hand resting low `[S39]`.

---

## 2. Lens structure

### 2.1 Scene graph (world centimetres, camera at origin looking down −Z)

The authoritative tree is brief Section 7 ([PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md)). The frontend-relevant parts:

```text
EigenFieldRoot                 world (0, -35, -95)          EigenFieldSession (one instance)
├── WorkbenchStandIn           desk slab 80 × 1.2 × 60      cyan wireframe 35%
├── FieldRegionFrame           40 × 30 emerald brackets     the only area pucks may enter
├── MultipoleToken_A / _B      Ø4.0 × 2.0 torus             local (∓8, 1.0, 0); MultipoleTokenController
├── ParticleProbe              paddlewheel Ø3.0             F-03.1
├── AcousticBaffleNode         double slit, disabled        F-03.3
├── FieldMeshContainer         RenderMeshVisual             EigenFieldSolver (streamlines, tank)
├── CymaticPlateContainer      plate 24 × 24 + 600 grains   CymaticMeshGenerator
├── ExplainerBadge             ≤ 12-word text               M-04 output, on the object
├── ControlDeckFrame           UIKit Frame 36 × 7, 20° tilt EigenFieldControlStripUI + FrequencySliceController
├── SpatialAudioBank           14 loops + chord + 3 SFX     SpatialHarmonicAudioController
└── LeafTestRunnerRoot         LeafIndex.ts                 F-08
CalibrateStandInButton         world (0, -28, -78)          CalibrationStandInController (pre-calibration only)
OutOfFovArrow                  camera-relative, 80 cm       WaveguideErgonomicsManager + audio controller
```

Geometry from the ledger: bench centre 101.24 cm from the eyes at a gaze pitch of −20.22°; the field region spans 25.85° × 5.98° and the plate 15.19° × 4.75°, both inside the 32° × 26° design envelope; the 80 × 60 cm desk spans 57.38° and is meant to exceed the view `[S10]`. The deck sits 76.2 cm from the eyes, 6.11° below gaze, and its top edge (2.39 cm) stays below the sightline to the field (3.68 cm), so it never covers the experiment.

### 2.2 Components and what they own

| Component (file in `Assets/Scripts/`) | Feature | Owns | Reads | Written in |
|---|---|---|---|---|
| `EigenFieldSession.ts` | all | `E-01`, `E-02`, `E-03`; fixed 60 Hz clock; listener registry | `core/*` | Milestone 03 |
| `CalibrationStandInController.ts` | `F-01` | Stand-In button, docking it into the deck as "Recalibrate" | session | Milestone 04 |
| `MultipoleTokenController.ts` | `F-02`, `F-02.1` | `Interactable` + `InteractableManipulation` on both pucks, One-Euro filter (`M-03`), hard-sphere and bounds clamp | session | Milestone 04 |
| `EigenFieldSolver.ts` | `F-03`, `F-03.1`, `F-03.2`, `F-03.3` | `E-04` streamline pool (1,536 vertices) and tank pool (3,072 vertices / 17,766 indices) | `E-02`, `E-03` | Milestone 03 |
| `CymaticMeshGenerator.ts` | `F-04`, `F-04.1`, `F-04.2` | `E-04` plate pool (1,024 / 5,766) and grain pool (2,400 / 3,600), the `GrainField`, `E-03.lockFraction` | `E-03` | Milestone 03 |
| `ProceduralMeshLibrary.ts` | support | static meshes built once: desk, pucks, brackets, baffle, paddlewheel, arrow | none | Milestone 03 |
| `FrequencySliceController.ts` | `F-05`, `F-05.2` | log slider mapping, detent spring, auto-sweep, `AsrModule` command routing `[S40]` | session | Milestone 05 |
| `EigenFieldControlStripUI.ts` | `F-05`, `F-05.1` | builds the deck: 3 instrument buttons, slider, 5 command buttons, star readout | session | Milestone 05 |
| `SpatialHarmonicAudioController.ts` | `F-06` | 14 plate-mode loops cross-faded by Lorentzian gain, lock chord, chime | `E-03`, `E-02` | Milestone 06 |
| `WaveguideErgonomicsManager.ts` | `F-07` | palette enforcement, ≤ 40% occupancy check, strobe label, out-of-view arrow placement | session, camera | Milestone 05 / 06 |
| `Assets/Tests/LeafIndex.ts` | `F-08` | 5 `@scenariosIndex` scenarios, `E-05` log lines | everything (read-only) | Milestone 07 |

### 2.3 "Routing": instrument and lesson states

A Lens has no URLs. The equivalent of routing is the session's instrument state plus the lesson loop. Only one instrument simulates at a time (ledger `frame_budget.rule`).

```mermaid
stateDiagram-v2
    [*] --> Uncalibrated: scene load (onAwake, then OnStartEvent)
    Uncalibrated --> FieldLines: "Calibrate Tabletop (Stand-In)" pressed (API-01)
    FieldLines --> WaveTank: WaveTankButton
    WaveTank --> ChladniPlate: ChladniPlateButton
    ChladniPlate --> FieldLines: FieldLinesButton
    WaveTank --> FieldLines: FieldLinesButton
    FieldLines --> ChladniPlate: ChladniPlateButton
    ChladniPlate --> WaveTank: WaveTankButton
    state ChallengeRunning {
        [*] --> Timing
        Timing --> Scored: metric crosses a star threshold or 30 s elapse
        Scored --> [*]: explainer badge shown on the object (M-04)
    }
    WaveTank --> ChallengeRunning: StartChallengeButton (Challenge 1 or 2)
    ChladniPlate --> ChallengeRunning: StartChallengeButton (Challenge 3)
    ChallengeRunning --> WaveTank: done or retry
    ChallengeRunning --> ChladniPlate: done or retry
```

Rules: switching instrument disables the other instruments' `RenderMeshVisual`s and stops their step work; "Recalibrate" returns to `FieldLines` without losing puck positions; "Reset Field" restores the seeded defaults (see BACKEND Section 6).

---

## 3. State management: `EigenFieldSession`

### 3.1 Single owner, single writer per field

`EigenFieldSession` is the only object that holds lesson state. Components never keep their own copy of a shared value; they read `EigenFieldSession.instance` and react to listeners. Each field has exactly one writer, which keeps the simulation deterministic even though the start order of sibling scripts is not guaranteed `[S28]`.

| State | Writer | Readers |
|---|---|---|
| `E-01` anchor (`isCalibrated`, `calibrationMode`, `originCm`) | session, via `setCalibrated(mode)` called by `CalibrationStandInController` | all |
| `E-02` token positions | session, via `setTokenPosition(id, xCm, zCm)` called by `MultipoleTokenController` after filtering and clamping | solver, audio, FOV guard |
| `E-02` strength, polarity, phase | session (`flipPolarity`, `resetField`) | solver, audio |
| `E-03` instrument, field mode, frequency, baffle, challenge | session (deck buttons and voice twins call the same methods) | all |
| `E-03` `modeAmplitudes`, `dominantMode` | session step (calls `modeAmplitudes(fHz, out)` once per step) | plate, audio, explainer |
| `E-03` `lockFraction` | `CymaticMeshGenerator` (owns the `GrainField`) | challenge engine, LEAF |
| `E-04` pools | the solver that owns each pool | its own `RenderMeshVisual` only |
| `E-05` records | `LeafIndex` | logs |

### 3.2 Fixed-step loop

Render rate and simulation rate are independent (correction C2): the device target is 45 FPS (22.22 ms per frame) `[S323]`, the simulation runs at a fixed 60 Hz. At 45 FPS a frame runs one or two sub-steps (60/45 ≈ 1.33 on average).

```ts
import { SCIENCE } from "./core/constants";

type StepListener = (dtS: number, tSimS: number) => void;
type StateListener = () => void;

const MAX_STEPS_PER_FRAME = 3;   // beyond this the backlog is dropped: the sim slows, it never spirals
const MAX_FRAME_S = 0.1;         // ignore pauses longer than 100 ms (editor breakpoints, Preview resize)

@component
export class EigenFieldSession extends BaseScriptComponent {
  static instance: EigenFieldSession | null = null;

  private readonly stepListeners: StepListener[] = [];
  private readonly stateListeners: StateListener[] = [];
  private accumulatorS = 0;
  private stepCount = 0;

  onAwake(): void {
    EigenFieldSession.instance = this;
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  addStepListener(fn: StepListener): void { this.stepListeners.push(fn); }
  addStateListener(fn: StateListener): void { this.stateListeners.push(fn); }

  private onUpdate(): void {
    const dtS = 1 / SCIENCE.SIM_HZ;
    this.accumulatorS += Math.min(getDeltaTime(), MAX_FRAME_S);
    let steps = 0;
    while (this.accumulatorS >= dtS && steps < MAX_STEPS_PER_FRAME) {
      this.stepCount++;
      const tSimS = this.stepCount / SCIENCE.SIM_HZ;   // derived from the count, so no drift
      this.advanceSessionPhysics(dtS, tSimS);          // detent spring, sweep, mode amplitudes, challenge timer
      for (let i = 0; i < this.stepListeners.length; i++) this.stepListeners[i](dtS, tSimS);
      this.accumulatorS -= dtS;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) this.accumulatorS = 0;
  }

  private advanceSessionPhysics(dtS: number, tSimS: number): void { /* fixed order, see BACKEND Section 3 */ }
}
```

Rules that follow from the loop:

1. **Session physics first, listeners second, in a fixed order.** The session advances its own state (detent, sweep, amplitudes, challenge) before any listener runs. Listeners only mutate state they own (Section 3.1), so registration order cannot change results.
2. **Meshes rebuild once per rendered frame, not per sub-step.** Step listeners advance state (grains, filters, strobe phase) and set a dirty flag; the owning solver rebuilds its `MeshBuilder` buffers in a `LateUpdateEvent` so the mesh reflects the last sub-step. Verify: confirm `LateUpdateEvent` with `lens-api` before Milestone 03; fallback is a rebuild at the end of the session's `UpdateEvent` via a per-frame callback list owned by the session.
3. **Results depend on the step count, not on wall time.** LEAF waits for simulated seconds (`tSimS`), not milliseconds, so a slow Preview machine gives the same grain lock fraction as a fast one.
4. **Strobe view.** Wave and plate surfaces animate at the ledger's 0.75 Hz display oscillation, labelled "Strobe view (slowed)", because a 494.5 Hz oscillation sampled at 45 FPS aliases (display Nyquist 22.5 Hz, correction C7).

### 3.3 Pre-allocated buffers

All `E-04` pools are allocated once in `onAwake` and mutated in place (`R-04`). Counts come from the brief and ledger; the vertex layout is stride 7 (position 3 + colour 4) for `SimpleVertexBaseColor.lspkg` (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) `[S37]`.

| Pool | Vertices | Indices | Floats (stride 7) | Owner |
|---|---|---|---|---|
| Streamline ribbons (32 lines × 24 points × 2) | 1,536 | 4,416 | 10,752 | `EigenFieldSolver` |
| Wave Tank surface (64 × 48) | 3,072 | 17,766 | 21,504 | `EigenFieldSolver` |
| Chladni plate surface (32 × 32) | 1,024 | 5,766 | 7,168 | `CymaticMeshGenerator` |
| Grain quads (600 × 4) | 2,400 | 3,600 | 16,800 | `CymaticMeshGenerator` |

Every pool stays below 65,535 vertices, so `Uint16Array` indices suffice. Index buffers never change after allocation because the topology is fixed; only vertex positions and colours change.

```ts
// Allocation pattern (onAwake). Verify the MeshBuilder method names with /mesh-builder-scripting [S37]
// before Milestone 03 copies this; in particular whether the installed version accepts typed arrays.
// If it requires number[], keep ONE pre-allocated number[] of fixed length and copy into it each frame.
const builder = new MeshBuilder([
  { name: "position", components: 3 },
  { name: "color", components: 4 },
]);
builder.topology = MeshTopology.Triangles;
builder.indexType = MeshIndexType.UInt16;
```

---

## 4. Data fetching and offline behaviour

- **MVP:** nothing is fetched at runtime. Meshes are procedural, audio stems and LUT textures ship in `Assets/` (generated by [`scripts/generate_procedural_assets.py`](../../scripts/generate_procedural_assets.py)), and the explainer is a deterministic table (`M-04`). `requireAsset` takes string literals only `[S26]`. The Lens works with networking off; no camera frame or microphone audio leaves the device (`ADR-0005`).
- **v1:** the optional Remote Service Gateway explainer is the only network call, and the local badge always renders first (BACKEND Section 7).
- **Web twin:** a static bundle. Audio is synthesized with Web Audio oscillators at the ledger's mode frequencies `[S338]`, so there is no audio download. An offline service worker (installable PWA) is v1; the MVP twin needs one page load.

---

## 5. Control Deck and interaction patterns

### 5.1 Deck layout rules

- Built in code by `EigenFieldControlStripUI` inside its `OnStartEvent`: `FlexLayout` rows, never absolute positions; `localPosition` is used only for the `+0.08 cm` +Z offset on the node that begins each stacked layer `[S29]`.
- Theme `"System3"`; button styles `Primary`, `Secondary`, `Ghost`; text uses `ElementContent.textSize` 28–44 (a font number, not centimetres) `[S29]`.
- Adjacent tappables sit at least 1.5× the larger control's width apart, centre to centre, because IK picks the closest interactable within its ~1.5 cm fingertip tolerance and overlapping hit zones make one control look dead `[S28]`.
- Colours follow brief Section 10: Electric Cyan `#00F0FF`, Solar Amber `#FFAA00`, Luminous Emerald `#00FF88`, Coral Fault `#FF3355`, Crisp White `#FFFFFF`. `#000000` is never used for panels or text because it renders transparent on the waveguide.
- Every voice command has a button twin that calls the same session method: "Calibrate" ↔ `RecalibrateButton` / `CalibrateStandInButton`, "Sweep Mode" ↔ `SweepModeButton`, "Flip Polarity" ↔ `FlipPolarityButton`, "Reset Field" ↔ `ResetFieldButton`, "Start Challenge" ↔ `StartChallengeButton` (`R-05`).

### 5.2 Button pattern (UIKit 4.0, `OnStartEvent`-safe)

```ts
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { EigenFieldSession } from "./EigenFieldSession";

@component
export class EigenFieldControlStripUI extends BaseScriptComponent {
  @input deckRoot: SceneObject;

  onAwake(): void {
    if (isNull(this.deckRoot)) {
      print("[EigenField][EigenFieldControlStripUI] deckRoot input is not wired");
      return;
    }
    this.createEvent("OnStartEvent").bind(() => this.buildDeck());
  }

  private buildDeck(): void {
    this.makeButton("FlipPolarityButton", "Flip Polarity", () => EigenFieldSession.instance?.flipPolarity());
    this.makeButton("ResetFieldButton", "Reset Field", () => EigenFieldSession.instance?.resetField());
  }

  private makeButton(name: string, label: string, onPress: () => void): Button {
    const object = createChildSceneObjectWithParentLayer(name, this.deckRoot);
    const button = object.createComponent(Button.getTypeName()) as Button;
    button.setVariant({ theme: "System3", shape: "Rectangle", style: "Primary" });
    button.size = new vec3(8, 3, 1);
    button.initialize();
    addContentToElement(object, { text: label });
    button.onTriggerUp.add(onPress);
    return button;
  }
}
```

The button name is the LEAF handle: `findInteractablesByName("FlipPolarityButton")` finds it because a UIKit `Button` creates its own `Interactable` `[S30]`. The slider's value-change event name and value property are not in the local UIKit mirror; Verify with an `asset-graphql` query on `UIKit.lspkg/Scripts/Components/Slider/Slider` in Milestone 05, and fall back to polling the slider value once per frame if no event exists.

### 5.3 Puck pattern (IK 4.0)

`getComponent` / `createComponent` and property assignment happen in `onAwake`; every `.add(...)` on `Interactable` or `InteractableManipulation` events happens inside `OnStartEvent` `[S28]`. IK's `MouseInteractor` drives the same `Interactable` in Preview, so no manual touch mock is added (adding one double-fires callbacks). Scale is locked: `setCanScale(false)` is re-asserted while held and `localScale` is clamped back each frame, because a two-hand pinch can otherwise grow the puck `[S28]`.

Each frame while grabbed, the controller reads the puck's world position, converts it to bench-local centimetres, filters it with `OneEuroFilterVec3` (f_c,min = 1.2 Hz, β = 0.08 cm⁻¹, d_cutoff = 1.0 Hz), clamps it to the field region and the 4.0 cm hard-sphere separation, writes it back to the transform, and calls `setTokenPosition`. The filter adds measurable lag (0.06 cm at 0.5 cm/s, 1.59 cm at 60 cm/s; correction C9) `[S327]`; the UI never claims "zero lag".

---

## 6. Folder conventions

### 6.1 Lens project (repository root, the submission repo)

```text
eigenfield-lens/                          repository root
├── EigenFieldCymaticForge.esproj         Lens Studio project (SPECS Base Template, Save As)
├── devpost/                              design-brief.md, scope.md, prd.md, spec.md (plan-lens) [S321]
├── Assets/
│   ├── Scripts/                          one @component per file, PascalCase.ts = class name
│   │   ├── EigenFieldSession.ts
│   │   ├── CalibrationStandInController.ts · MultipoleTokenController.ts
│   │   ├── EigenFieldSolver.ts · CymaticMeshGenerator.ts · ProceduralMeshLibrary.ts
│   │   ├── FrequencySliceController.ts · EigenFieldControlStripUI.ts
│   │   ├── SpatialHarmonicAudioController.ts · WaveguideErgonomicsManager.ts
│   │   └── core/                         GENERATED copy of eigenfield-core/src; never edit here
│   ├── Tests/
│   │   ├── LeafIndex.ts                  @scenariosIndex, 5 scenarios
│   │   ├── EigenFieldLeafInteractor.ts   shared tap/drag helpers
│   │   └── Scenario1_StandInCalibration.ts … Scenario5_OutOfFovAudioArrow.ts
│   ├── Audio/                            plate_mode_<n>_<m>.wav × 14, lock chord, 3 SFX (48 kHz, 16-bit, mono)
│   ├── Textures/                         PNG LUTs from generate_procedural_assets.py
│   └── Shaders/                          additive .graphShader, sparkle .graphVfx [S38]
├── Packages/                             InteractionKit.lspkg, UIKit.lspkg, Leaf.lspkg (+ dependencies)
├── libs/eigenfield-core/             synced copy of the core (src, tests, fixture) for CI and judges
├── apps/web-simulator/                   web twin (Could)
├── docs/ · scripts/ · .planning/         synced copies from repository root
└── .github/workflows/ci.yml
```

The core's canonical source and tests live in `repository root/libs/eigenfield-core/` ([README](../../libs/eigenfield-core/README.md)). Two scripts move it:

- `scripts/sync_core_to_lens.py` copies `src/*.ts` into `Assets/Scripts/core/`, adds a "do not edit here" header line, and refuses any file with a Node-only import.
- [`scripts/sync_core_to_lens.py`](../../scripts/sync_core_to_lens.py) (`--only packages`) copies the whole package, without `node_modules` and `dist`, to `repository root/libs/eigenfield-core/`.

**Verify in Milestone 00 (Windows path collision):** Windows paths are case-insensitive, so `packages/` and Lens Studio's own `Packages/` folder are the same directory. After the first sync, confirm in Lens Studio that the `eigenfield-core` folder inside it causes no import errors and no Asset Browser entries. If Lens Studio reacts to it, copy the package to a different top-level folder name instead and record the change in the handoff ledger.

### 6.2 Web twin (`apps/web-simulator`)

```text
apps/web-simulator/
├── index.html · vite.config.ts · tsconfig.json · package.json
└── src/
    ├── main.tsx                 React 19 root
    ├── App.tsx                  layout: canvas + control deck
    ├── session/webSession.ts    same method names as EigenFieldSession; fixed 60 Hz loop on requestAnimationFrame
    ├── session/useSession.ts    useSyncExternalStore binding (React re-renders on state listeners only)
    ├── scene/BenchScene.ts      three.js scene, imperative, outside React render [S339]
    ├── scene/meshes.ts          BufferGeometry pools sized exactly like the Lens pools
    ├── audio/plateAudio.ts      Web Audio oscillators at the 14 mode frequencies, Lorentzian gains [S338]
    └── ui/ControlDeck.tsx       Tailwind v4 buttons and slider, same labels as the Lens deck
```

Patterns: three.js objects live in refs and are never React state; React renders only the deck and readouts; the core is imported through the alias `@eigenfield/core` (the package name) → `../../libs/eigenfield-core/src`; pointer events raycast onto the bench plane for puck drags. The page background is black because a laptop screen is not a waveguide; it stands in for the transparent view. Deck text meets WCAG 2.2 AA contrast `[S340]`. One page, no router; query parameters (`?instrument=plate&f=494.5`) deep-link a state for judges.

---

## 7. Performance budget (summary)

The full budget, measurement method and degradation ladder are in [PERFORMANCE](PERFORMANCE.md). Frontend-facing targets: hold 45 FPS on device (22.22 ms per frame) `[S323]`; worst single-instrument script budget 2.15 ms (ledger `frame_budget`); zero allocations inside `UpdateEvent`; one active instrument. These are targets to be measured, not results.

## 8. Accessibility and comfort (frontend duties)

- Content occupies ≤ 40% of the view; nothing is head-locked except the small out-of-view arrow (`F-07`, `US-05`).
- Text sits on the object it describes (explainer badge next to the plate, frequency readout on the deck) `[S10]`.
- Motion uses critically damped springs (ζ = 1, 0.35 s response) and is interruptible.
- Out-of-view cue thresholds are ±16° horizontal and ±13° vertical (ledger `layout.out_of_fov_thresholds_deg`).
- See [ACCESSIBILITY](../02-design/ACCESSIBILITY.md) for the WCAG 2.2 checklist applied to the web twin and the Lens.
