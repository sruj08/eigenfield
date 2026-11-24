# Data Model and Memory Layout
> Project: EigenField CymaticForge Sandbox · Owner: Lead Spatial Data & Simulation Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](ARCHITECTURE.md) · [API_SPEC](API_SPEC.md) · [PRIVACY](../06-security-compliance/PRIVACY.md) · [ADR-0005](adr/ADR-0005-zero-backend-local-spatial-persistence.md)

---

## 1. Overview

EigenField has five entities, `E-01` to `E-05`. All of them live in memory on the device for one session; none is written to storage, sent over a network, or linked to a person (`ADR-0005`). There is no database, so "indexes" below means lookup keys, and "migrations" means versioning of the in-memory shapes and log lines.

| ID | Name | Owner component | Lifetime |
|---|---|---|---|
| `E-01` | `WorkbenchAnchorState` | `EigenFieldSession` (written by `CalibrationStandInController`, `F-01`) | Session |
| `E-02` | `MultipoleEmitterNode` (exactly 2: "A" and "B") | `EigenFieldSession` (written by `MultipoleTokenController`, `F-02`) | Session |
| `E-03` | `EigenFieldGridState` | `EigenFieldSession` (written by `FrequencySliceController`, `CymaticMeshGenerator`) | Session |
| `E-04` | `StreamlineMeshBuffer` (all mesh pools) | `EigenFieldSolver` (`F-03`), `CymaticMeshGenerator` (`F-04`) | Allocated once in `onAwake`, freed with the Lens |
| `E-05` | `LeafScenarioTelemetryRecord` | `LeafIndex` (`F-08`) | One console log line per scenario run |

Numbers in constraints come from [SCIENCE_CONSTANTS.json](../../.planning/SCIENCE_CONSTANTS.json). Coordinates are centimetres; "bench-local" means relative to `EigenFieldRoot` at world (0, −35, −95), with x across the desk, y up, and z toward the viewer.

**PII classification.** Every field in this document is class **None**: it describes the simulated bench, not a person. The Lens never reads camera frames, never stores microphone audio, and does not keep ASR transcripts (`ADR-0005-A1`).

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    E01_WorkbenchAnchorState ||--|{ E02_MultipoleEmitterNode : "frames exactly 2 pucks"
    E01_WorkbenchAnchorState ||--|| E03_EigenFieldGridState : "bounds the field region"
    E02_MultipoleEmitterNode }|--|| E03_EigenFieldGridState : "are the sources of"
    E03_EigenFieldGridState ||--|| E04_StreamlineMeshBuffer : "renders into"
    E05_LeafScenarioTelemetryRecord }o--|| E03_EigenFieldGridState : "asserts on"
    E05_LeafScenarioTelemetryRecord }o--|| E01_WorkbenchAnchorState : "asserts on"

    E01_WorkbenchAnchorState {
        string anchorId PK "BENCH_PRIMARY"
        vec3 originCm "world (0, -35, -95)"
        vec2 deskCm "(80, 60)"
        vec2 fieldRegionCm "(40, 30)"
        boolean isCalibrated "false until API-01"
        string calibrationMode "STAND_IN or WORLD_QUERY"
    }
    E02_MultipoleEmitterNode {
        string nodeId PK "A or B"
        vec3 positionLocalCm "bench-local, clamped to field region"
        number strength "magnitude 1, sign from polarity"
        number phaseRad "0 to 2 pi"
        string polarity "SOURCE or SINK"
        boolean isGrabbed "true while manipulated"
    }
    E03_EigenFieldGridState {
        string instrument "FIELD_LINES, WAVE_TANK, CHLADNI_PLATE"
        string fieldMode "E or B"
        number frequencyHz "band depends on instrument"
        tuple dominantMode "n, m"
        Float32Array modeAmplitudes "14 gains"
        number qFactor "60"
        number lockFraction "0 to 1"
        boolean baffleEnabled "Wave Tank only"
        object challenge "id, stars, elapsedS"
    }
    E04_StreamlineMeshBuffer {
        Float32Array ribbonVerts "1536 x 7"
        Uint16Array ribbonIdx "4416"
        Float32Array tankVerts "3072 x 7"
        Uint16Array tankIdx "17766"
        Float32Array plateVerts "1024 x 7"
        Uint16Array plateIdx "5766"
        Float32Array grainVerts "2400 x 7"
        Uint16Array grainIdx "3600"
    }
    E05_LeafScenarioTelemetryRecord {
        string scenarioId PK "one of 5 scenario names"
        number criterionNumber "1 to 5"
        string status "PASSED or FAILED"
        number durationMs "wall time"
        number fpsMin "Preview, informational"
        number metric "scenario-specific"
    }
```

---

## 3. Entity Field Tables

### 3.1 `E-01` `WorkbenchAnchorState`

Written by `API-01`. Read by every component that places content on the bench.

| Field | Type | Constraints | Default | PII | Retention |
|---|---|---|---|---|---|
| `anchorId` | `string` | Constant `"BENCH_PRIMARY"` in MVP (one bench) | `"BENCH_PRIMARY"` | None | Session |
| `originCm` | `vec3` | World cm. MVP: fixed (0, −35, −95). v1: `WORLD_QUERY` hit point, accepted only if 60–120 cm from the camera `[S10]` | (0, −35, −95) | None | Session |
| `deskCm` | `vec2` | (80, 60). Stand-in surface; intentionally wider than the 32° envelope | (80, 60) | None | Session |
| `fieldRegionCm` | `vec2` | (40, 30); spans 25.9° × 6.0° at bench distance | (40, 30) | None | Session |
| `isCalibrated` | `boolean` | `false` at start; becomes `true` once per session through `API-01`; never returns to `false` | `false` | None | Session |
| `calibrationMode` | `"STAND_IN" \| "WORLD_QUERY"` | `"WORLD_QUERY"` only on device (v1) | `"STAND_IN"` | None | Session |

### 3.2 `E-02` `MultipoleEmitterNode`

Two instances. Written by `MultipoleTokenController` through `EigenFieldSession.setTokenPosition` and by `API-02`.

| Field | Type | Constraints | Default (A / B) | PII | Retention |
|---|---|---|---|---|---|
| `nodeId` | `"A" \| "B"` | Unique; exactly two nodes exist | `"A"` / `"B"` | None | Session |
| `positionLocalCm` | `vec3` | Bench-local cm. Centre clamped to \|x\| ≤ 20, \|z\| ≤ 15 (field region 40 × 30); y = 1.0 (puck centre height). Centre separation ≥ 4.0 cm (hard sphere, `F-02.1`). The LEAF hook `__testPlaceToken` bypasses the clamps | (−8, 1.0, 0) / (+8, 1.0, 0) | None | Session |
| `strength` | `number` | Finite; magnitude 1.0 in display units (k_e = 1); sign equals polarity (SOURCE +, SINK −). Means charge q in E-mode, line current I in B-mode, amplitude in Wave Tank (magnitude only) | +1.0 / −1.0 | None | Session |
| `phaseRad` | `number` | [0, 2π). Used only in Wave Tank; coherent sources with phase offset Δφ = φ_B − φ_A | 0 / 0 | None | Session |
| `polarity` | `"SOURCE" \| "SINK"` | "Flip Polarity" toggles B's polarity in Field Lines (dipole ↔ like charges) and adds π to B's `phaseRad` in Wave Tank | `"SOURCE"` / `"SINK"` | None | Session |
| `isGrabbed` | `boolean` | `true` between manipulation start and end; the out-of-view guard and One-Euro filter act on grabbed nodes first | `false` | None | Session |

### 3.3 `E-03` `EigenFieldGridState`

Written by `API-03` and by the fixed-step loop. One instance.

| Field | Type | Constraints | Default | PII | Retention |
|---|---|---|---|---|---|
| `instrument` | `"FIELD_LINES" \| "WAVE_TANK" \| "CHLADNI_PLATE"` | Exactly one active (one-active-instrument rule) | `"FIELD_LINES"` after calibration | None | Session |
| `fieldMode` | `"E" \| "B"` | Field Lines only. In E-mode curl = 0 everywhere; in B-mode div = 0 | `"E"` | None | Session |
| `frequencyHz` | `number` | Plate band [100, 2,000] Hz; Tank band [1,000, 8,000] Hz; values outside are clamped with a warning (`API-03`). Within ±2% of a mode it springs to the exact mode frequency (`F-04.2`) | 100 (plate), 1,000 (tank) | None | Session |
| `dominantMode` | `[number, number]` | One of the 14 `PLATE_MODES` (n < m, ascending frequency from (1,2) 190.2 Hz to (4,6) 1,978.0 Hz); `[0, 0]` when the instrument is not the plate | `[0, 0]` | None | Session |
| `modeAmplitudes` | `Float32Array(14)` | Lorentzian gain per mode at Q = 60, each in [0, 1], 1 at resonance; index order = `PLATE_MODES` | zeros | None | Session (pre-allocated) |
| `qFactor` | `number` | Constant 60 | 60 | None | Session |
| `lockFraction` | `number` | [0, 1]. Share of the 600 grains with \|W\| < 0.10 for the dominant mode. Uniform scatter gives about 0.096 | 0 | None | Session |
| `baffleEnabled` | `boolean` | Effective only in Wave Tank (double slit at x = ±6 cm, 3 cm wide) | `false` | None | Session |
| `challenge` | `{ id: 0 \| 1 \| 2 \| 3; stars: 0 \| 1 \| 2 \| 3; elapsedS: number }` | `id = 0` means no challenge. `elapsedS` in simulation seconds, [0, 30] | `{ id: 0, stars: 0, elapsedS: 0 }` | None | Session |

Star thresholds (from the ledger): Challenge 1 R ≤ 0.50 / 0.25 / 0.10 held 1.0 s; Challenge 2 S ≥ 0.60 / 0.80 / 0.95; Challenge 3 lock ≥ 0.70 / 0.85 / 0.92 within 6 s.

### 3.4 `E-04` `StreamlineMeshBuffer`

All render pools, allocated once in `onAwake` and mutated in place (`R-04`, `ADR-0003`). Full layouts in Section 5.

| Field | Type | Constraints | PII | Retention |
|---|---|---|---|---|
| `ribbonVerts` | `Float32Array(10,752)` | 1,536 vertices × stride 7 | None | Lens lifetime |
| `ribbonIdx` | `Uint16Array(4,416)` | Precomputed once; never rewritten | None | Lens lifetime |
| `tankVerts` | `Float32Array(21,504)` | 3,072 vertices × stride 7 | None | Lens lifetime |
| `tankIdx` | `Uint16Array(17,766)` | Precomputed once | None | Lens lifetime |
| `plateVerts` | `Float32Array(7,168)` | 1,024 vertices × stride 7 | None | Lens lifetime |
| `plateIdx` | `Uint16Array(5,766)` | Precomputed once | None | Lens lifetime |
| `grainVerts` | `Float32Array(16,800)` | 2,400 vertices × stride 7 | None | Lens lifetime |
| `grainIdx` | `Uint16Array(3,600)` | Precomputed once | None | Lens lifetime |

### 3.5 `E-05` `LeafScenarioTelemetryRecord`

Produced by each LEAF scenario as one console line, collected through `API-04`.

| Field | Type | Constraints | PII | Retention |
|---|---|---|---|---|
| `scenarioId` | `string` | Exactly one of `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity`, `Scenario5_OutOfFovAudioArrow` | None | Console log; counts copied to the handoff ledger |
| `criterionNumber` | `1 \| 2 \| 3 \| 4 \| 5` | Matches the scenario number and the Done Criterion in `devpost/design-brief.md` | None | Same |
| `status` | `"PASSED" \| "FAILED"` | `FAILED` if any `expect` throws or the scenario times out | None | Same |
| `durationMs` | `number` | ≥ 0; wall-clock time of the scenario | None | Same |
| `fpsMin` | `number` | ≥ 0; lowest Preview frame rate during the scenario. Informational only: Preview speed is not device speed, and the 45 FPS target is checked on device | None | Same |
| `metric` | `number` | Scenario-specific (Section 3.6) | None | Same |

### 3.6 `E-05.metric` per scenario

| Scenario | Metric | Pass condition |
|---|---|---|
| `Scenario1_StandInCalibration` | Distance between `EigenFieldRoot` and (0, −35, −95), cm | ≤ 0.01 and `isCalibrated === true` |
| `Scenario2_MultipoleDragStreamlines` | \|curl E\| at the probe | < 1e-6, with token A moved ≥ 9 cm by a 10 cm drag, 32 streamlines, separation never below 4.0 cm |
| `Scenario3_ChladniEigenmodeSweep` | Lock fraction at 6 s of simulation time | ≥ 0.92, with 487 Hz snapping to 494.5 Hz, dominant (2,3), stars = 3 |
| `Scenario4_VoiceAndButtonParity` | Number of command pairs whose state changes match | = 5 |
| `Scenario5_OutOfFovAudioArrow` | Horizontal off-axis angle of token A after `__testPlaceToken("A", [45, 1, 0])`, degrees | > 16 with arrow visible and chime played; arrow hidden within 0.5 s after restore |

---

## 4. Lookup Keys (in place of database indexes)

| Entity | Key | Lookup |
|---|---|---|
| `E-01` | `anchorId` | Single instance on `EigenFieldSession` |
| `E-02` | `nodeId` | Fixed two-element array: index 0 = "A", index 1 = "B" |
| `E-03` | none | Single instance |
| `E-03.modeAmplitudes` | mode index 0..13 | Same order as `PLATE_MODES` |
| `E-05` | `scenarioId` | Parsed from log lines by the agent |

---

## 5. Typed-Array Pool Layouts

### 5.1 Vertex format (all four pools)

Interleaved position and colour, the layout used by the CLAD mesh-builder pattern in `devpost/CLAD_MCP_EXECUTION_SCRIPT.md`: `new MeshBuilder([{ name: "position", components: 3 }, { name: "color", components: 4 }])`, `MeshTopology.Triangles`, `MeshIndexType.UInt16`, material `SimpleVertexBaseColor.lspkg` (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) `[S37]`.

| Float offset | Byte offset | Attribute | Unit |
|---|---|---|---|
| 0 | 0 | `position.x` | cm, bench-local (container local space) |
| 1 | 4 | `position.y` | cm |
| 2 | 8 | `position.z` | cm |
| 3 | 12 | `color.r` | 0–1 |
| 4 | 16 | `color.g` | 0–1 |
| 5 | 20 | `color.b` | 0–1 |
| 6 | 24 | `color.a` | 0–1 |
| **stride** | **28 bytes** | | |

Palette as vertex colours (hex ÷ 255): Electric Cyan `#00F0FF` = (0.000, 0.941, 1.000); Solar Amber `#FFAA00` = (1.000, 0.667, 0.000); Luminous Emerald `#00FF88` = (0.000, 1.000, 0.533); Coral Fault `#FF3355` = (1.000, 0.200, 0.333); Crisp White `#FFFFFF`. On the additive display `#000000` renders transparent, so colour (0, 0, 0) is never used for visible content `[S10]`.

### 5.2 Pool sizes

| Pool | Shape | Vertices | Floats | Vertex bytes | Indices | Index bytes |
|---|---|---|---|---|---|---|
| Ribbons | 32 lines × 24 samples × 2 edges | 1,536 | 10,752 | 43,008 | 4,416 | 8,832 |
| Tank surface | 64 × 48 grid, 0.635 cm spacing | 3,072 | 21,504 | 86,016 | 17,766 | 35,532 |
| Plate surface | 32 × 32 grid, 0.774 cm spacing | 1,024 | 7,168 | 28,672 | 5,766 | 11,532 |
| Grain quads | 600 × 4 | 2,400 | 16,800 | 67,200 | 3,600 | 7,200 |
| **Total** | | **8,032** | **56,224** | **224,896** | **31,548** | **63,096** |

Total mesh memory: 287,992 bytes (about 281 KiB). If Milestone 03 has to use the plain `number[]` mirror fallback for `appendVerticesInterleaved` (see [ARCHITECTURE](ARCHITECTURE.md) Section 7.4), the mirrors add 56,224 numbers at 8 bytes each, about 439 KiB.

### 5.3 Index patterns (written once in `onAwake`)

| Pool | Vertex numbering | Triangles per cell |
|---|---|---|
| Ribbons | Line i (0..31), sample k (0..23), side s (0, 1): v = (i·24 + k)·2 + s | For k = 0..22: (v0, v1, v2) and (v1, v3, v2) with v0 = (i·24 + k)·2, v1 = v0 + 1, v2 = v0 + 2, v3 = v0 + 3 |
| Tank (W = 64, H = 48) and plate (W = H = 32) | Column ix, row iz: v = iz·W + ix | For each cell: (v, v + W, v + 1) and (v + 1, v + W, v + W + 1) |
| Grains | Grain g (0..599), corner c (0..3): v = 4g + c | (4g, 4g + 1, 4g + 2) and (4g, 4g + 2, 4g + 3) |

Because index buffers never change, a streamline that ends early (`counts[i] < 24`) has its remaining samples collapsed onto its last valid point. The extra triangles become zero-area and draw nothing, and no index rewrite is needed.

### 5.4 Core-side buffers (`libs/eigenfield-core`)

| Buffer | Type and length | Bytes | Layout |
|---|---|---|---|
| `StreamlineBuffers.points` | `Float32Array(32 × 25 × 2 = 1,600)` | 6,400 | [line][sample][x, z], bench-local cm; sample 0 is the seed on the 3.0 cm circle, samples 1..24 are the 24 RK4 steps of 1.0 cm |
| `StreamlineBuffers.counts` | `Int32Array(32)` | 128 | Samples written per line (stops early inside 1.5 cm of a sink) |
| `GrainField.uv` | `Float32Array(1,200)` | 4,800 | [u0, v0, u1, v1, …], each in [0, 1] across the 24 cm plate |
| `E-03.modeAmplitudes` | `Float32Array(14)` | 56 | Gain per mode in `PLATE_MODES` order |
| Scratch outputs (`fieldAt`, `chladniGradW`, `tankComplexAt`) | `Float32Array(2)` each | 8 each | [Fx, Fz] or [Re, Im] or [∂W/∂u, ∂W/∂v] |
| `OneEuroFilterVec3` output | `Float32Array(3)` | 12 | [x, y, z] |
| Optional plate basis table | `Float32Array(14 × 1,024 = 14,336)` | 57,344 | W_i at each plate vertex; allocated only if measurement shows `plateHeight` is too slow |

The ribbon pool draws samples 0..23 of each line (24 cross-sections). Sample 24, the end of the last RK4 step, sets the direction of the line's end cap.

---

## 6. Traceability

| Entity | Features | Stories | APIs | Models | Risks |
|---|---|---|---|---|---|
| `E-01` | `F-01`, `F-07` | `US-01`, `US-05` | `API-01` | - | `R-01`, `R-02` |
| `E-02` | `F-02`, `F-03`, `F-06` | `US-02`, `US-04` | `API-02` | `M-01`, `M-03` | `R-02`, `R-03` |
| `E-03` | `F-03`, `F-04`, `F-05`, `F-06` | `US-03`, `US-04` | `API-03`, `API-05` | `M-02`, `M-04` | `R-04`, `R-05` |
| `E-04` | `F-03`, `F-04`, `F-07` | `US-02`, `US-03`, `US-05` | `API-02`, `API-03` | `M-01`, `M-02` | `R-04` |
| `E-05` | `F-08` | `US-06` | `API-04` | `M-01`..`M-04` (asserted) | `R-01`, `R-03`, `R-05` |

---

## 7. Versioning and Migration Strategy

| Scope | MVP (hackathon) | v1 (production) |
|---|---|---|
| Persistence | None. All entities are session memory; closing the Lens discards them | Optional saved presets (pucks and drive settings) as versioned JSON in local Lens storage; still no personal data |
| Schema version | `ENTITY_SCHEMA = 2` constant in `EigenFieldSession`, printed in every `E-05` log line | Stored with each preset |
| Change rule | Changing a field here, in [API_SPEC](API_SPEC.md) and in `api/openapi.yaml` happens in one commit; the brief's entity table is the reference | On load, unknown versions are rejected and defaults are used; missing fields are back-filled from defaults |
| Removed since v1.0 | `StorageModule` persistence, Eigenmode seed codes, `chladniCoeffsAB`, `gridResolution`, a three-node layout | - |
