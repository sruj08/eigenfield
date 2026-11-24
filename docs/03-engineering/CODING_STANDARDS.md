# Coding Standards
> Project: EigenField CymaticForge Sandbox · Owner: Principal Spatial Architect & CLAD/MCP Lead (ROLE-A) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [FRONTEND](FRONTEND.md) · BACKEND · [TESTING](TESTING.md) · [GIT_WORKFLOW](GIT_WORKFLOW.md) · [PERFORMANCE](PERFORMANCE.md)

## 1. Scope

| Code | Location | Compiled / run by |
|---|---|---|
| Lens scripts | `Assets/Scripts/`, `Assets/Tests/` | Lens Studio (`RecompileTypeScriptTool`) |
| Physics core | `libs/eigenfield-core/` (synced to `Assets/Scripts/core/`) | Lens Studio, `tsc`, Vitest |
| Web twin | `apps/web-simulator/` | Vite, `tsc`, Playwright |
| Python tools | `scripts/*.py`, `tools/*.py` | Python 3.11+ with `-B` |

The same rules apply to code written by people and by CLAD agents. Where a Lens API detail cannot be confirmed in the local CLAD mirrors (`research/00-source/track1_ls_clad_*.md`), code follows the documented pattern and the change notes the MCP query that confirms it.

---

## 2. TypeScript rules for Lens scripts

### 2.1 Lifecycle: bind listeners in `OnStartEvent` `[S28]`

| Operation | Where |
|---|---|
| `getComponent` / `createComponent`, property assignment on new components | `onAwake` |
| `HandInputData.getInstance()`, `require("LensStudio:GestureModule")` | `onAwake` |
| `this.createEvent("UpdateEvent" / "LateUpdateEvent" / "OnStartEvent")` | `onAwake` |
| Typed-array and mesh-pool allocation (`E-04`) | `onAwake` |
| `.add(...)` on any `Interactable`, `InteractableManipulation`, hand pinch or `GestureModule` event | inside `createEvent("OnStartEvent").bind(...)` |
| `AsrModule` session start, `Audio.PlaybackMode.LowLatency` setup | inside `OnStartEvent` |
| UIKit widget `initialize()` and its event wiring | inside `OnStartEvent`, wiring immediately after `initialize()` `[S29]` |

Cross-component lookups that can return null on the first frame (an `Interactable` created at runtime, a sibling's registration) retry from `UpdateEvent` for a few frames, then log and give up `[S28]`.

### 2.2 No allocation inside `UpdateEvent`

Inside `UpdateEvent`, `LateUpdateEvent` and step listeners:

- no `new Float32Array` / `new Uint16Array` / `new Array`, no array literals, no `.map`, `.filter`, `.slice`, `.concat`, spread, or string building;
- no `new vec3(...)` in loops: keep scratch `vec3` / `quat` objects as fields and write `.x`, `.y`, `.z`;
- no closures created per frame: bind callbacks once in `onAwake` / `OnStartEvent`;
- core hot-path calls use out-parameters (`fieldAt(..., out)`, `chladniGradW(..., out)`), exactly as the shared contract defines them.

### 2.3 Null safety and inputs

- Every `@input` has an explicit type: `@input deckRoot: SceneObject`, `@input plateVisual: RenderMeshVisual`. Optional inputs carry `@allowUndefined` and are checked before use.
- Check scene and component references with `isNull(ref)`, not `=== null`: a destroyed Lens object is not JavaScript `null` but `isNull` reports it.
- Validate wiring once in `onAwake`; on failure log `[EigenField][<Component>] <input> input is not wired` and return without binding events.

### 2.4 Types

- **No `any`.** Use precise types, `unknown` with narrowing, or the shared types (`FieldMode`, `Instrument`, `Source`, `ChallengeId`).
- `as` casts are allowed only directly on `getComponent(...)` / `createComponent(...)` results with `Type.getTypeName()`, which is the documented IK and UIKit pattern `[S28]` `[S29]`.
- Imports use the installed package line exactly: `InteractionKit.lspkg/…`, `UIKit.lspkg/Scripts/…`, `Leaf.lspkg/…` on Lens Studio 5.25+; the pre-4.0 names on 5.23.2. Never mix the two lines in one project `[S27]`.
- `BaseScriptComponent` is a global; never import it.
- `requireAsset` takes string literals only and is never called at module top level `[S26]` `[S29]`.

### 2.5 Determinism and units

- No `Math.random()` anywhere. Randomness comes from `mulberry32(SCIENCE.SEED)` with seed 20261124.
- No hand-typed physical constants. Use `SCIENCE.*` from `core/constants.ts`, which mirrors [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json).
- World units are centimetres; runtime rotations use radians, editor values degrees.

---

## 3. Rules for the physics core (`eigenfield-core`)

1. **Pure TypeScript, no Lens globals.** No `vec3`, `print`, `getTime`, `getDeltaTime`, `require`. The same files must compile in Lens Studio, Node (Vitest) and the browser.
2. **Pure functions by default.** Functions take inputs and out-buffers and return numbers. The only stateful classes are those in the contract (`GrainField`, `OneEuroFilter`, `OneEuroFilterVec3`, `ChallengeEngine`), and their state is private.
3. **Typed arrays for anything per-vertex or per-particle.** `Float32Array` for positions and amplitudes, `Int32Array` for counts.
4. **Deterministic RNG only:** `mulberry32` and `gaussian(rng)`.
5. **Exact contract.** Exported names and signatures match the shared contract ([core README](../../libs/eigenfield-core/README.md)); a contract test fails the build if they drift ([TESTING](TESTING.md) Section 3.3).
6. **No throws in hot paths.** Constructors may validate and throw; step and field functions return finite values or leave the out-buffer unchanged.
7. **No I/O, no network, no timers.**

---

## 4. Rules for the web twin

- React 19 function components; physics never runs during render.
- three.js objects live in refs or plain modules, never in React state `[S339]`.
- The session store is read through `useSyncExternalStore`; components re-render on state-listener events only.
- Tailwind CSS v4 utility classes; palette tokens defined once as CSS variables with the brief's hex values.
- Same `no any` and `no Math.random` rules as the core.

## 5. Python rules

- Always run with `python -B`; scripts also set `sys.dont_write_bytecode = True`. No `__pycache__` or `.pyc` may exist in repository root.
- Dependencies: Python standard library plus NumPy (≥ 1.24) only. No network access.
- Deterministic: seeded generators only (`numpy.random.default_rng(20261124)` or the documented seed).
- Exit code 0 means success; any failed assertion exits non-zero and prints what failed.
- Files are written as UTF-8 without null bytes; JSON is written with `indent=2`.
- Type hints on public functions; `pathlib.Path` for paths so scripts work on Windows and Linux.

---

## 6. Naming and logging

### 6.1 Naming

| Artifact | Convention | Example |
|---|---|---|
| `@component` class and file | `PascalCase.ts`, file name = class name | `CymaticMeshGenerator.ts` |
| Core module file | `camelCase.ts` | `oneEuro.ts`, `plate.ts` |
| Functions, variables | `camelCase` with a unit suffix for physical quantities | `frequencyHz`, `separationCm`, `phaseRad`, `tSimS`, `frameMs`, `offAxisDeg` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_STEPS_PER_FRAME`, `PLATE_MODES` |
| SceneObjects | `PascalCase` nouns from brief Section 7 | `EigenFieldRoot`, `MultipoleToken_A`, `ControlDeckFrame` |
| Buttons (LEAF handles) | `<Action>Button` | `FlipPolarityButton`, `CalibrateStandInButton` |
| LEAF scenarios | exactly the 5 names below | `Scenario3_ChladniEigenmodeSweep` |
| Python scripts | `snake_case.py` | `verify_science.py` |

LEAF scenario names (no others): `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity`, `Scenario5_OutOfFovAudioArrow`.

### 6.2 Log format

All runtime logs use `print` with one fixed prefix so `RunAndCollectLogsTool` output can be filtered:

```text
[EigenField][<Component>] <message> key=value key=value
```

Examples:

```text
[EigenField][EigenFieldSession] calibrated mode=STAND_IN origin=(0,-35,-95)
[EigenField][FrequencySliceController] detent snapped fHz=494.5 mode=(2,3)
[EigenField][MultipoleTokenController] hard-sphere contact separationCm=4.0
```

LEAF result lines carry the `E-05` fields and end with a status word that is exactly `PASSED` or `FAILED`:

```text
[EigenField][LeafIndex] Scenario1_StandInCalibration PASSED criterion=1 durationMs=<int> fpsMin=<float> metric=<float>
[EigenField][LeafIndex] Scenario4_VoiceAndButtonParity FAILED criterion=4 reason="<assertion text>"
[EigenField][LeafIndex] SUMMARY passed=<n>/5
```

Logging rules:

- No logging inside per-frame paths, except rate-limited warnings (at most once per second per message).
- Never log ASR transcripts; log only the matched command id (`ADR-0005`).
- Never log personal data, device identifiers or credentials.
- Use `print` only through this format; no bare debug prints in merged code.

## 7. Comments

Write a comment only to state a constraint the code cannot show: a unit, a ledger key, an API ordering rule, or a known limitation. Examples: `// ledger: chladni.Q`, `// must run inside OnStartEvent: IK registers interactables late`. Do not narrate what the next line does.

## 8. Formatting and lint configuration

Baseline compiler options for the core and the web twin (the committed `libs/eigenfield-core/tsconfig.json` is authoritative where it differs; Lens Studio uses its own project settings):

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noImplicitAny": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "exactOptionalPropertyTypes": false,
    "isolatedModules": true,
    "skipLibCheck": true
  },
  "include": ["src", "test"]
}
```

`.prettierrc.json` (all TypeScript, including Lens scripts):

```json
{ "printWidth": 100, "tabWidth": 2, "semi": true, "singleQuote": false, "trailingComma": "all" }
```

ESLint (core and web twin) enforces: `@typescript-eslint/no-explicit-any: "error"`, `no-restricted-properties` banning `Math.random`, and `no-console` (the core never logs). Lens scripts are checked by `RecompileTypeScriptTool` (zero diagnostics) and by the review checklist below, because Lens Studio supplies its own ambient types.

## 9. Review checklist

Copy into every pull request ([GIT_WORKFLOW](GIT_WORKFLOW.md) Section 5).

- [ ] `RecompileTypeScriptTool` reports 0 diagnostics (Lens changes).
- [ ] Every `.add(...)` on IK, UIKit, hand, gesture or ASR events is inside `OnStartEvent` (`R-03`).
- [ ] No allocation in `UpdateEvent`, `LateUpdateEvent` or step listeners; pools allocated in `onAwake` (`R-04`).
- [ ] Every `@input` is typed and checked with `isNull`; no `any`.
- [ ] No `Math.random`; no hand-typed physical constant; values trace to the ledger.
- [ ] Core files use no Lens globals and match the shared contract.
- [ ] Every voice command still has its button twin calling the same session method (`R-05`).
- [ ] Colours come from the palette; `#000000` is used only as the transparent background (`R-02`).
- [ ] Stacked UIKit layers carry the `+0.08 cm` +Z offset `[S29]`.
- [ ] Logs follow `[EigenField][Component] message`; no ASR text or personal data logged.
- [ ] Vitest golden tests pass; `python -B scripts/verify_science.py` exits 0.
- [ ] LEAF 5/5 `PASSED` (from Milestone 07 onward).
- [ ] No secrets, `.env`, `node_modules`, `__pycache__` or build output committed.
