# API Specification (Local In-Process Contracts)
> Project: EigenField CymaticForge Sandbox · Owner: Principal API & MCP Integration Architect · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](ARCHITECTURE.md) · [DATA_MODEL](DATA_MODEL.md) · [OpenAPI 3.1 file](../../api/openapi.yaml) · [TESTING](TESTING.md)

---

## 1. Conventions

There is no network backend in the MVP (`ADR-0005`). The five contracts `API-01`..`API-05` are **synchronous TypeScript calls inside the Lens**. The REST-style names (`POST /api/v1/workbench/calibrate` and so on) are documentation handles that give each contract a stable name across documents and in [`api/openapi.yaml`](../../api/openapi.yaml); no HTTP server exists or is planned for the MVP.

| Topic | Rule |
|---|---|
| Transport | Direct method call on a Lens component on the Lens main thread. Single-threaded; no awaits inside a call |
| Units | Centimetres (bench-local unless stated), hertz, seconds of simulation time, radians |
| Result envelope | Every call returns `ApiResult<T>`; nothing throws across the API boundary (Section 1.1) |
| Warnings versus errors | A **warning** means the call succeeded after an adjustment (for example a clamped frequency). An **error** means nothing changed |
| Logging | Each warning or error prints `[EIGENFIELD] <code> <detail>` to the Lens Studio console, at most once per second per code |
| Idempotency | `API-01` is idempotent. `API-02` and `API-03` are last-write-wins: several calls in one frame are coalesced and only the last is applied at the next sub-step |
| Call frequency | `API-02` is applied at most once per rendered frame; `API-03` may be called any time and takes effect at the next 60 Hz sub-step |
| Versioning | The handle prefix `/api/v1` is the contract version. A breaking change creates a new handle and an ADR amendment; the entity shapes carry `ENTITY_SCHEMA = 2` ([DATA_MODEL](DATA_MODEL.md) Section 7) |
| Auth, pagination, rate limits | Not applicable: in-process calls, fixed small payloads, frame-paced |
| Webhooks | None. The equivalent is `EigenFieldSession.addStateListener` inside the Lens and the `E-05` log lines read by the agent |
| Physics | Every call delegates its maths to `libs/eigenfield-core`; the core function is named for each contract below |

### 1.1 Shared types

```ts
// Assets/Scripts/api/ApiTypes.ts
export type WarningCode =
  | "W_ALREADY_CALIBRATED" | "W_POSITION_CLAMPED" | "W_SEPARATION_ENFORCED"
  | "W_FREQUENCY_CLAMPED" | "W_DETENT_SNAPPED" | "W_BAFFLE_IGNORED" | "W_INSTRUMENT_INACTIVE";
export type ErrorCode =
  | "E_INVALID_ARGUMENT" | "E_NON_FINITE" | "E_NOT_CALIBRATED" | "E_NODE_COUNT"
  | "E_WORLD_QUERY_UNAVAILABLE" | "E_SUITE_INCOMPLETE" | "E_COMPILE_FAILED";
export interface ApiWarning { code: WarningCode; detail: string; }
export interface ApiError { code: ErrorCode; detail: string; }
export type ApiResult<T> =
  | { ok: true; data: T; warnings: ApiWarning[] }
  | { ok: false; error: ApiError; warnings: ApiWarning[] };
```

The `warnings` arrays are pre-allocated per call site and cleared with `length = 0`, so a call with no warnings allocates nothing.

### 1.2 Summary

| ID | Handle | TypeScript call | Core functions | Entities |
|---|---|---|---|---|
| `API-01` | `POST /api/v1/workbench/calibrate` | `CalibrationStandInController.calibrateWorkbench(mode)` | none (scene placement only) | `E-01` |
| `API-02` | `PUT /api/v1/field/multipoles` | `EigenFieldSolver.updateMultipoleNodes(nodes, fieldMode)` | `traceStreamlines`, `probeCurlDiv`, `fieldAt` | `E-02`, `E-04` |
| `API-03` | `POST /api/v1/cymatics/eigenmode` | `CymaticMeshGenerator.setDrive(frequencyHz, instrument, baffleEnabled)` | `snapToDetent`, `modeAmplitudes`, `lorentzGain`, `plateHeight`, `GrainField.step`, `GrainField.lockFraction`, `tankHeight`, `tankComplexAt` | `E-03`, `E-04` |
| `API-04` | `GET /api/v1/telemetry/leaf-status` | `LeafIndex` scenarios via MCP `RunAndCollectLogsTool` | none directly (scenarios assert on the outputs above) | `E-05` |
| `API-05` | `POST /api/v1/ai/explain-eigenmode` | `EigenmodeExplainer.explain(state)` (wrapper over core `explain`) | `explain` | `E-02`, `E-03` |

All JSON below shows the shape of the data. Numeric values are either constants from [SCIENCE_CONSTANTS.json](../../.planning/SCIENCE_CONSTANTS.json) or exact by symmetry, as noted; none is a measured result.

```mermaid
sequenceDiagram
    autonumber
    participant UI as Buttons, slider, pucks, LEAF
    participant A1 as API-01 calibrate
    participant A2 as API-02 multipoles
    participant A3 as API-03 eigenmode
    participant A5 as API-05 explain
    participant A4 as API-04 leaf-status
    UI->>A1: calibrateWorkbench("STAND_IN")
    A1-->>UI: E-01 isCalibrated true
    UI->>A2: updateMultipoleNodes([A, B], "E")
    A2-->>UI: streamlineCount, curlAtProbe, divAtProbe
    UI->>A3: setDrive(487, "CHLADNI_PLATE", false)
    A3-->>UI: E-03 snapped to 494.5 Hz, dominant (2,3)
    UI->>A5: explain(state)
    A5-->>UI: badge text, at most 12 words
    UI->>A4: RunAndCollectLogsTool
    A4-->>UI: 5 E-05 records
```

---

## 2. `API-01` Calibrate the Workbench

**Handle:** `POST /api/v1/workbench/calibrate` · **Feature:** `F-01` · **Story:** `US-01` · **Risk:** `R-01`

```ts
// CalibrationStandInController.ts (F-01)
calibrateWorkbench(mode: "STAND_IN" | "WORLD_QUERY"): ApiResult<WorkbenchAnchorState>;
// internally: EigenFieldSession.instance.setCalibrated(mode)
```

**Core function:** none. Calibration places `EigenFieldRoot` at world (0, −35, −95) cm and flips `E-01.isCalibrated`.

Request:

```json
{ "calibrationMode": "STAND_IN" }
```

Response (`E-01`):

```json
{
  "ok": true,
  "data": {
    "anchorId": "BENCH_PRIMARY",
    "originCm": [0, -35, -95],
    "deskCm": [80, 60],
    "fieldRegionCm": [40, 30],
    "isCalibrated": true,
    "calibrationMode": "STAND_IN"
  },
  "warnings": []
}
```

| Case | Result |
|---|---|
| Calibrate twice (button pressed again, or "Calibrate" voice after calibration) | `ok: true`, `E-01` unchanged, warning `W_ALREADY_CALIBRATED`. The bench is re-anchored to the same origin, so nothing moves |
| `WORLD_QUERY` in Preview, or no hit on device | `ok: false`, `E_WORLD_QUERY_UNAVAILABLE`; the Stand-In button stays visible |
| Unknown mode string | `ok: false`, `E_INVALID_ARGUMENT` |

---

## 3. `API-02` Update the Multipole Pucks

**Handle:** `PUT /api/v1/field/multipoles` · **Features:** `F-02`, `F-03` · **Story:** `US-02` · **Models:** `M-01`, `M-03` · **Risks:** `R-03`, `R-04`

```ts
// EigenFieldSolver.ts (F-03)
interface FieldUpdate { streamlineCount: number; curlAtProbe: number; divAtProbe: number; }
updateMultipoleNodes(nodes: readonly MultipoleEmitterNode[], fieldMode: FieldMode): ApiResult<FieldUpdate>;
```

**Core functions:** `traceStreamlines(mode, sources, buf)` fills `StreamlineBuffers` and returns the number of lines written; `probeCurlDiv(mode, x, z, sources)` returns the analytic curl and divergence at the paddlewheel; `fieldAt` is used by both. Positions arrive already One-Euro filtered by `MultipoleTokenController` (`M-03`). The solver then writes the ribbon pool (`E-04`).

Request (`E-02` × 2, default layout):

```json
{
  "fieldMode": "E",
  "nodes": [
    { "nodeId": "A", "positionLocalCm": [-8, 1, 0], "strength": 1, "phaseRad": 0, "polarity": "SOURCE", "isGrabbed": false },
    { "nodeId": "B", "positionLocalCm": [8, 1, 0], "strength": -1, "phaseRad": 0, "polarity": "SINK", "isGrabbed": false }
  ]
}
```

Response:

```json
{ "ok": true, "data": { "streamlineCount": 32, "curlAtProbe": 0, "divAtProbe": 0 }, "warnings": [] }
```

Both probe values are exactly 0 here. Curl E is 0 everywhere by construction (E is a gradient field), and at the probe (0, −8) the two divergence terms are equal and opposite because the probe is equidistant from +q and −q. In LEAF the curl assertion is \|curl E\| < 1e-6.

| Case | Result |
|---|---|
| Puck centre outside \|x\| ≤ 20, \|z\| ≤ 15 | Clamped; `ok: true`, `W_POSITION_CLAMPED` |
| Centres closer than 4.0 cm | Pushed apart along their line to 4.0 cm; coral flash 300 ms; `W_SEPARATION_ENFORCED` |
| Instrument is the plate | Positions stored, no tracing; `W_INSTRUMENT_INACTIVE` |
| `nodes.length !== 2` | `ok: false`, `E_NODE_COUNT` |
| Any NaN or infinite coordinate | `ok: false`, `E_NON_FINITE`; previous positions kept |
| Called before `API-01` | `ok: false`, `E_NOT_CALIBRATED` |

---

## 4. `API-03` Set the Drive Frequency and Instrument

**Handle:** `POST /api/v1/cymatics/eigenmode` · **Features:** `F-03.2`, `F-04`, `F-05` · **Story:** `US-03` · **Model:** `M-02` · **Risks:** `R-04`, `R-05`

```ts
// CymaticMeshGenerator.ts (F-04)
setDrive(frequencyHz: number, instrument: Instrument, baffleEnabled?: boolean): ApiResult<EigenFieldGridState>;
```

**Core functions:** plate path `snapToDetent(fHz)` then `modeAmplitudes(fHz, out)` (which uses `lorentzGain` at Q = 60), then per 60 Hz sub-step `GrainField.step(amps, 1/60)` and `GrainField.lockFraction(dominant)`, and per frame `plateHeight(u, v, amps)`. Tank path: `tankHeight(x, z, sources, fHz, tSimS, baffle)` per vertex with `DOUBLE_SLIT` when the baffle is on; challenges use `tankComplexAt`, `levitationRatio` and `doubleSlitScore`.

Request (the hero sweep in `Scenario3_ChladniEigenmodeSweep`):

```json
{ "frequencyHz": 487, "instrument": "CHLADNI_PLATE", "baffleEnabled": false }
```

Response (`E-03`, immediately after the call; `modeAmplitudes` omitted for brevity):

```json
{
  "ok": true,
  "data": {
    "instrument": "CHLADNI_PLATE",
    "fieldMode": "E",
    "frequencyHz": 494.5,
    "dominantMode": [2, 3],
    "qFactor": 60,
    "lockFraction": 0.096,
    "baffleEnabled": false,
    "challenge": { "id": 3, "stars": 0, "elapsedS": 0 }
  },
  "warnings": [ { "code": "W_DETENT_SNAPPED", "detail": "487 Hz is within 2% of (2,3); target 494.5 Hz" } ]
}
```

487 Hz is 1.5% below 494.5 Hz, inside the ±2% detent, so the slider springs to 494.5 Hz over 0.35 s. `frequencyHz` reports the target. The lock fraction starts near the uniform-scatter value 0.096 and rises as grains settle; the Python reference model reaches 0.997 after 6 s (ledger), and the LEAF pass condition is ≥ 0.92 within 6 s of simulation time.

| Case | Result |
|---|---|
| Frequency outside the instrument band (Plate 100–2,000 Hz, Tank 1,000–8,000 Hz), for example 2,500 Hz on the plate | Clamped to the nearest band edge (2,000 Hz); `ok: true`, `W_FREQUENCY_CLAMPED` |
| Within ±2% of a plate mode | Springs to the exact mode frequency; `W_DETENT_SNAPPED` |
| `baffleEnabled: true` with an instrument other than `WAVE_TANK` | Stored as false; `W_BAFFLE_IGNORED` |
| Instrument change | Grains reset, running challenge stopped, frequency clamped into the new band |
| NaN frequency | `ok: false`, `E_NON_FINITE` |
| Unknown instrument | `ok: false`, `E_INVALID_ARGUMENT` |
| Called before `API-01` | `ok: false`, `E_NOT_CALIBRATED` |

---

## 5. `API-04` LEAF Status

**Handle:** `GET /api/v1/telemetry/leaf-status` · **Feature:** `F-08` · **Story:** `US-06` · **Decision:** `ADR-0004`

```ts
// Assets/Tests/LeafTelemetry.ts (used by every scenario)
export function emitTelemetry(r: LeafScenarioTelemetryRecord): void {
  print("[EIGENFIELD_LEAF] " + JSON.stringify(r));   // one line per scenario; schema 2
}
// Agent side: RunAndCollectLogsTool output -> lines starting "[EIGENFIELD_LEAF] " -> JSON.parse
```

**Core function:** none directly. The scenarios assert on the results of the functions listed for `API-01`..`API-03` and `API-05` through the session state.

Request (agent side):

```json
{ "suite": "EigenFieldLeafSuite" }
```

Response (shape; `durationMs` and `fpsMin` are filled by the run):

```json
{
  "ok": true,
  "data": {
    "suite": "EigenFieldLeafSuite",
    "schema": 2,
    "passed": 5,
    "records": [
      { "scenarioId": "Scenario1_StandInCalibration", "criterionNumber": 1, "status": "PASSED", "durationMs": 0, "fpsMin": 0, "metric": 0 },
      { "scenarioId": "Scenario2_MultipoleDragStreamlines", "criterionNumber": 2, "status": "PASSED", "durationMs": 0, "fpsMin": 0, "metric": 0 },
      { "scenarioId": "Scenario3_ChladniEigenmodeSweep", "criterionNumber": 3, "status": "PASSED", "durationMs": 0, "fpsMin": 0, "metric": 0.92 },
      { "scenarioId": "Scenario4_VoiceAndButtonParity", "criterionNumber": 4, "status": "PASSED", "durationMs": 0, "fpsMin": 0, "metric": 5 },
      { "scenarioId": "Scenario5_OutOfFovAudioArrow", "criterionNumber": 5, "status": "PASSED", "durationMs": 0, "fpsMin": 0, "metric": 25 }
    ]
  },
  "warnings": []
}
```

The zeros mark fields the run fills in; the `metric` values shown are pass thresholds or design values (Scenario 3 threshold 0.92, Scenario 4 five pairs, Scenario 5 about 25° off-axis), not results. Metric meanings are in [DATA_MODEL](DATA_MODEL.md) Section 3.6.

| Case | Result |
|---|---|
| `RecompileTypeScriptTool` reports diagnostics | The suite is not run; `E_COMPILE_FAILED` |
| Fewer than 5 `[EIGENFIELD_LEAF]` lines within `waitSeconds` | `ok: false`, `E_SUITE_INCOMPLETE`; the agent raises `waitSeconds` and re-runs; a missing scenario counts as `FAILED` |
| An `expect` throws inside a scenario | That record has `status: "FAILED"`; the suite still reports all 5 |

---

## 6. `API-05` Explain the Current State

**Handle:** `POST /api/v1/ai/explain-eigenmode` · **Model:** `M-04` · **Story:** `US-03` · **Decision:** `ADR-0005`

```ts
// libs/eigenfield-core/src/explainer.ts (M-04); EigenmodeExplainer is its Lens-side wrapper
export function explain(state: {
  instrument: Instrument; fieldMode?: FieldMode; dominant?: [number, number];
  challenge?: ChallengeId; stars?: number;
}): string; // at most 12 words
```

**Core function:** `explain`. A deterministic lookup keyed by (instrument, field mode, dominant mode, challenge, stars). No model call in the MVP; in v1 an optional Remote Service Gateway LLM may rephrase, with this table as the fallback.

Request (built from `E-03` and `E-02`):

```json
{ "instrument": "CHLADNI_PLATE", "dominant": [2, 3], "challenge": 3, "stars": 3 }
```

Response:

```json
{ "ok": true, "data": { "text": "NODAL LOCK ACHIEVED ★★★", "words": 4, "source": "TABLE" }, "warnings": [] }
```

Further table entries (illustrative wording, final text set in Milestone 05): Field Lines in E-mode, "Electric field lines never loop; the paddlewheel stays still." (9 words); plate at (2,3) without a challenge, "Sand gathers where the plate stays still: the nodal lines." (10 words).

| Case | Result |
|---|---|
| Combination not in the table | Returns the generic line for the instrument; `ok: true` |
| Table text longer than 12 words | Cannot ship: a Vitest case checks every entry's word count |
| Never | Throws, waits on a network, or returns an empty string |

---

## 7. Internal Session Calls (not API contracts)

These `EigenFieldSession` methods carry the voice commands and their button twins. Voice and button call the same method, which is what `Scenario4_VoiceAndButtonParity` checks (`R-05`).

| Voice command | Button twin | Session call |
|---|---|---|
| "Calibrate" | `RecalibrateButton` / `CalibrateStandInButton` | `setCalibrated("STAND_IN")` through `API-01` |
| "Sweep Mode" | `SweepModeButton` | starts auto-sweep (`F-05.2`): 12 s across the band, 1.5 s pause at each resonance, each step through `API-03` |
| "Flip Polarity" | `FlipPolarityButton` | `flipPolarity()` |
| "Reset Field" | `ResetFieldButton` | `resetField()`: pucks to defaults, grains reset, challenge stopped |
| "Start Challenge" | `StartChallengeButton` | `startChallenge(id)` for the current instrument |

Test-only: `__testPlaceToken(id, local)` places a puck without clamps; it is called only from `Assets/Tests/` and is not part of any contract.

---

## 8. Mapping to the OpenAPI File

[`api/openapi.yaml`](../../api/openapi.yaml) describes the same five contracts in OpenAPI 3.1 form so that schema tools can check the shapes. It declares a notional server (`/`) and states that the calls are in-process. Each operation carries `x-typescript` (the signature above) and `x-core-functions` (the core functions), and the five entity schemas mirror [DATA_MODEL](DATA_MODEL.md).
