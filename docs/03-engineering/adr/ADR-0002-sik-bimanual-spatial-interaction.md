# ADR-0002: InteractionKit and UIKit 4.0 Interaction, Listeners Bound in `OnStartEvent`
> Project: EigenField CymaticForge Sandbox · Owner: Lead Spatial Interaction Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](../ARCHITECTURE.md) · [TECH_STACK](../TECH_STACK.md) · [ADR-0001](ADR-0001-snap-os-lens-studio-architecture.md) · [ADR-0003](ADR-0003-on-device-snapml-and-procedural-shaders.md)

## Status

- **State:** Accepted (amended by A1)
- **Date:** 2026-11-23 (accepted) · 2026-11-24 (Amendment A1)
- **Governs:** `F-01`, `F-02`, `F-05`, `F-07`, `F-08` · `US-01`, `US-02`, `US-03`, `US-05` · `E-01`, `E-02` · `M-03` · `R-02`, `R-03`, `R-05`

The file name keeps its original slug for link stability. The MVP is one-hand (mouse in Preview); two-hand gestures are a v1 item.

## Context and Problem Statement

From Lens Studio 5.25 the SPECS packages are `InteractionKit.lspkg` (IK) and `UIKit.lspkg` on one 4.0.0 line `[S27]`. Three pitfalls break SPECS Lenses:

1. Binding `.add(callback)` on `Interactable`, `InteractableManipulation`, UIKit widgets or `AsrModule` inside `onAwake()` can run before peer components are ready (`R-03`) `[S28]`.
2. Targets closer together than IK's ~1.5 cm fingertip tolerance compete for selection; IK picks the closest interactable within that tolerance `[S28]`.
3. Coplanar UIKit layers z-fight, and voice-only commands fail in a Preview without a microphone (`R-05`) `[S11]` `[S29]`.

How should input and UI be built so they work with a mouse in Preview, in LEAF, and on device?

## Decision Drivers

1. No lifecycle crash at start (`R-03`).
2. Every interaction works with a mouse in Preview and with `DefaultLeafInteractor` in LEAF `[S30]`.
3. Hit targets well above the fingertip tolerance; stacked UI layers separated; every voice command has a button twin.
4. Puck motion smoothed without hiding the cost: One-Euro reduces jitter but adds measurable lag `[S327]`.

## Considered Options

1. **IK 4.0 + UIKit 4.0 `"System3"`, all bindings in `OnStartEvent`, Ø 4.0 cm pucks, +0.08 cm layer offsets, One-Euro filtering, 1:1 voice and button twins** (chosen).
2. Raw `GestureModule` polling bound in `onAwake()`.
3. Installing legacy `SpectaclesInteractionKit.lspkg` beside `InteractionKit.lspkg`.

## Decision Outcome

Chosen option 1.

- All `.add(...)` calls, `AsrModule` setup and `Audio.PlaybackMode.LowLatency` are done inside `this.createEvent("OnStartEvent").bind(...)`. `onAwake()` only allocates buffers and resolves own components.
- Pucks are Ø 4.0 cm (more than twice the ~1.5 cm tolerance); their centres stay ≥ 4.0 cm apart (`F-02.1`).
- UIKit layers stack at +0.08 cm per level on +Z `[S29]`.
- One-Euro parameters f_c,min = 1.2 Hz, β = 0.08 cm⁻¹, d_cutoff = 1.0 Hz. Steady lag is 0.06 cm at 0.5 cm/s and 1.59 cm at 60 cm/s; 10 Hz tremor at rest is attenuated to 0.119 (ledger `one_euro`) (`M-03`).
- Five voice commands, five button twins, one session method each (`R-05`).

### Consequences

- Positive: one code path for mouse, LEAF and device; `Scenario4_VoiceAndButtonParity` can check parity by pressing buttons and calling voice handlers.
- Negative: every component needs `OnStartEvent` boilerplate; the deck holds only a few large controls.
- Negative: fast drags trail the cursor by up to about 1.6 cm; this is the price of jitter removal and is stated, not hidden.

### Verification

- `RecompileTypeScriptTool`: 0 diagnostics.
- T5_09 static audit: no `.add(` inside `onAwake`.
- `Scenario2_MultipoleDragStreamlines` and `Scenario4_VoiceAndButtonParity` pass in `RunAndCollectLogsTool`.

## Pros and Cons of the Options

### Option 1: IK + UIKit 4.0 with `OnStartEvent` discipline (chosen)
- Good: mouse and LEAF parity; no z-fighting; predictable selection.
- Bad: limited control density; boilerplate.

### Option 2: Raw gesture polling in `onAwake()`
- Good: custom gestures possible.
- Bad: no mouse path in Preview `[S11]`; start-up race (`R-03`).

### Option 3: Legacy and 4.0 packages side by side
- Good: none.
- Bad: two copies of one framework break the compile and the scene `[S27]`.

---

## Amendment A1 (2026-11-24)

- **ID:** `ADR-0002-A1`
- **Change:** Add a **version probe** before any script is written, and a **pre-4.0 rename map** for Lens Studio 5.23.2, which Devpost recommends if CLAD sign-in fails `[S322]`. The project supports either package line and never mixes them.
- **Reason:** C14 in the brief's corrections register; CLAD `specs-package-renames` rules `[S27]` (local mirror `research/00-source/track1_ls_clad_package_renames.md`).

### A1.1 Version probe (Milestone 02, first step)

1. List installed packages in the project's `Packages/` folder and any unpacked `Assets/*.lspkg` folders (through `asset-graphql`). Match names exactly, ignoring case, spaces and a trailing copy number.
2. Decide the line:

| Found | Line | Action |
|---|---|---|
| `InteractionKit.lspkg` and/or `UIKit.lspkg` only | 4.0 | Use 4.0 names |
| `SpectaclesInteractionKit.lspkg` and/or `SpectaclesUIKit.lspkg` only | legacy | Use legacy names; do not pull-update in place |
| Both a legacy and a 4.0 name for the same framework | invalid | Stop; remove one with `update-lens-packages`; re-probe |
| Neither (new 5.25+ project) | 4.0 | Install `UIKit` first (it brings InteractionKit, Motion, Icons), then `Leaf` |

3. Record `packageLine` (`"4.0"` or `"legacy"`), the Lens Studio version and package versions in the handoff ledger and `.planning/SCIENCE_CONSTANTS.json`.

### A1.2 Rename map

| 4.0 name (Lens Studio 5.25+) | Pre-4.0 name (Lens Studio 5.23.2) |
|---|---|
| `InteractionKit.lspkg` | `SpectaclesInteractionKit.lspkg` |
| `import {IK} from "InteractionKit.lspkg/IK"` | `import {SIK} from "SpectaclesInteractionKit.lspkg/SIK"` |
| `IK.InteractionManager`, `IK.HandInputData` | `SIK.InteractionManager`, `SIK.HandInputData` |
| `IKLogLevelProvider` | `SIKLogLevelProvider` |
| `Prefabs/InteractionKit.prefab`, scene object `InteractionKit` | `Prefabs/SpectaclesInteractionKit.prefab`, scene object `SpectaclesInteractionKit` |
| `UIKit.lspkg` | `SpectaclesUIKit.lspkg` |
| `SyncKit.lspkg` (v1) | `SpectaclesSyncKit.lspkg` |
| `RemoteServiceGateway` (v1) | `Remote Service Gateway` |
| `Leaf.lspkg` | `Leaf.lspkg` (unchanged) |

### A1.3 Rules that follow

- Import prefixes follow the installed package folder name. A static check in Milestone 09 fails if `Assets/Scripts/` contains both `SpectaclesInteractionKit.lspkg` and `InteractionKit.lspkg` import prefixes.
- Never pull-update a legacy package in place; that swaps in the 4.0 package under the legacy file name and crashes Lens Studio `[S27]`.
- Verify: availability of the `"System3"` theme and of `Leaf.lspkg` on the legacy line cannot be confirmed from local mirrors. Milestone 02 checks installed versions through `asset-graphql`. Fallback: stay on Lens Studio 5.25+ and retry CLAD sign-in; if that fails too, write the blocker to the handoff ledger.
- **Effect on code and tests:** Milestone 02 writes the probe result; Milestone 03 to Milestone 07 generate imports for the recorded line only; T5_16 still checks that the specification documents name the 4.0 packages.
