# Feature Matrix, Dependencies and Feature Flags - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [PRD](PRD.md) · [USER_STORIES](USER_STORIES.md) · PERSONAS · [ARCHITECTURE](../03-engineering/ARCHITECTURE.md)

---

## 1. Scope of This File

This is the feature catalogue for the MVP (hackathon) and v1 (production). The eight top-level features `F-01`..`F-08` and the six stories `US-01`..`US-06` are locked in [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) §6. New capabilities are dotted sub-features (for example `F-04.2`), never new top-level numbers. Acceptance criteria live in [PRD](PRD.md) §6 and in the Gherkin of [USER_STORIES](USER_STORIES.md).

Owners use the role names from the risk register: Lead Spatial UI Engineer, Core TypeScript Architect, Physics Solver Lead, Optical Shader Lead, QA & LEAF Lead, Product & Video Lead.

---

## 2. Feature Matrix

### 2.1 Top-level features

| ID | Feature (component) | Description | Personas | MoSCoW | MVP? | Depends on | Stories | Owner |
|---|---|---|---|---|---|---|---|---|
| `F-01` | Tabletop calibration and Preview Stand-In (`CalibrationStandInController`) | Reticle + "Calibrate Tabletop (Stand-In)" button at world `(0, -28, -78)` cm; anchors `EigenFieldRoot` at `(0, -35, -95)` cm; docks as "Recalibrate". v1 adds `WorldQueryModule` desk detection `[S39]` | P1, P2, P4 | Must | Yes | - | `US-01` | Lead Spatial UI Engineer |
| `F-02` | Multipole puck manipulation (`MultipoleTokenController`) | Two Ø 4.0 × 2.0 cm torus pucks with Vernier ring; `Interactable` + `InteractableManipulation` bound in `OnStartEvent`; One-Euro filter (`M-03`) | P1, P2, P3 | Must | Yes | `F-01` | `US-02` | Lead Spatial UI Engineer |
| `F-03` | Field Lines instrument (`EigenFieldSolver`) | ≤ 32 RK4 streamlines × 24 steps of 1.0 cm, Plummer ε = 2.5 cm, 1,536 ribbon vertices (`M-01`) | P1, P2 | Must | Yes | `F-02` | `US-02` | Physics Solver Lead |
| `F-04` | Chladni Plate instrument (`CymaticMeshGenerator`) | 24 × 24 cm, 1 mm aluminium plate `[S329]`, 32 × 32 vertices, 14 modes in 100–2,000 Hz at Q = 60, hero (2,3) = 494.5 Hz (`M-02`) | P1, P2, P4 | Must | Yes | `F-01`, `F-05` | `US-03` | Physics Solver Lead |
| `F-05` | Control Deck, frequency slider and voice twins (`FrequencySliceController`, `EigenFieldControlStripUI`) | `UIKit.lspkg` 4.0 `"System3"` deck at world `(0, -33.8, -68.29)` cm, log slider, 3 instrument buttons, 5 `AsrModule` commands with 1:1 button twins, +0.08 cm layer offset | P1, P2, P3, P4 | Must | Yes | `F-01` | `US-03` | Lead Spatial UI Engineer |
| `F-06` | Spatial audio and out-of-view guidance (`SpatialHarmonicAudioController`) | `LowLatency` playback of 14 plate-mode loops, lock chord, amber arrow + chime outside ±16° / ±13° | P1, P3 | Should | Yes | `F-02`, `F-04` | `US-04` | Optical Shader Lead |
| `F-07` | Additive comfort guard (`WaveguideErgonomicsManager`) | Transparent background, luminous palette, ≤ 40% of view, nothing head-locked except the arrow, honesty labels | P2, P3, P4 | Must | Yes | all visual features | `US-05` | Optical Shader Lead |
| `F-08` | Verification harness (`LeafIndex`) | 5 `Leaf.lspkg` 4.0 `@scenariosIndex` scenarios run by `RunAndCollectLogsTool` `[S30]` | P4 | Must | Yes | `F-01`..`F-07` | `US-06` | QA & LEAF Lead |

### 2.2 Sub-features

| ID | Sub-feature | Specification | MoSCoW | Scope | Stories | Owner |
|---|---|---|---|---|---|---|
| `F-02.1` | Hard-sphere and bounds clamp | Centre separation ≥ 4.0 cm; centres clamped to the 40 × 30 cm field region; contact flashes `#FF3355` for 300 ms | Must | MVP | `US-02` | Lead Spatial UI Engineer |
| `F-02.2` | Biomechanics readout | Optional chip: model shoulder load 10.1% MVC (hands low) vs 36.9% MVC (arm raised), labelled "model estimate" `[S325]` `[S328]` | Could | MVP | `US-05` | Product & Video Lead |
| `F-03.1` | E/B toggle and paddlewheel probe | Paddlewheel still in E-mode (curl E = 0); spins only inside a wire core in B-mode | Should | MVP | `US-02` | Physics Solver Lead |
| `F-03.2` | Wave Tank instrument | Air at c = 343 m/s, two pucks as coherent sources with phase offset, 64 × 48 = 3,072 vertices, slider 1,000–8,000 Hz, strobe view 0.75 Hz | Should | MVP | `US-03` | Physics Solver Lead |
| `F-03.3` | Snap-in double-slit baffle | 40 × 4 × 1 cm wall, slits at x = ±6 cm, 3 cm wide; Huygens–Fresnel; reflections ignored and labelled | Could | MVP | `US-03` | Physics Solver Lead |
| `F-04.1` | 600-grain nodal clustering | Seeded Langevin descent (η = 0.02, σ = 0.010, seed 20261124); lock fraction = share with \|W\| < 0.10; heavy-grain model `[S330]` | Must | MVP | `US-03` | Physics Solver Lead |
| `F-04.2` | Resonance detents | Within ±2% of a mode frequency the slider springs to the exact frequency (critically damped, 0.35 s) | Must | MVP | `US-03` | Lead Spatial UI Engineer |
| `F-05.1` | 3-Star Challenge engine | Challenge 3 (Chladni lock) Should; Challenges 1 (levitation) and 2 (double slit) Could; 30 s timer; ledger star thresholds; explainer badge (`M-04`) | Should | MVP | `US-03` | Product & Video Lead |
| `F-05.2` | Auto-sweep | "Sweep Mode": 12 s of slider travel, 1.5 s pause at each resonance | Should | MVP | `US-03` | Lead Spatial UI Engineer |
| `F-08.1` | Golden-value physics tests | Vitest on `libs/eigenfield-core/` against the ledger, in CI | Must | MVP | `US-06` | QA & LEAF Lead |
| `F-08.2` | WebGL digital twin | `apps/web-simulator/` (React 19 + three.js `[S339]` + Web Audio `[S338]`) reusing the core; only after Milestone 07 is green | Could | MVP stretch | `US-06` | Core TypeScript Architect |

### 2.3 Won't (MVP)

| Item | Why not now | Planned for |
|---|---|---|
| Parabolic reflector | Needs a boundary-element solve; a geometric-ray version is cheaper | v1 (ray mode) |
| SnapML gesture classifier | Preview cannot show two-hand gestures or live camera ML `[S11]` | v1 |
| Multi-user `SyncKit` | No second device in a Preview video | v1 |
| Persistent anchors | Needs hardware and world mapping | v1 |
| Camera-frame processing | Privacy (`ADR-0005`) and Preview limits | not planned |

---

## 3. Story Coverage

| Story | Features | Priority | LEAF scenario |
|---|---|---|---|
| `US-01` | `F-01` | P0 | `Scenario1_StandInCalibration` |
| `US-02` | `F-02`, `F-02.1`, `F-03`, `F-03.1` | P0 | `Scenario2_MultipoleDragStreamlines` |
| `US-03` | `F-03.2`, `F-03.3`, `F-04`, `F-04.1`, `F-04.2`, `F-05`, `F-05.1`, `F-05.2` | P0 | `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity` |
| `US-04` | `F-06` | P1 | `Scenario5_OutOfFovAudioArrow` |
| `US-05` | `F-07`, `F-02.2` | P0 | visual checklist (no scenario) |
| `US-06` | `F-08`, `F-08.1`, `F-08.2` | P0 | all 5 |

---

## 4. Dependency Graph

```mermaid
flowchart LR
    F01["F-01 Calibration and Stand-In"]
    F02["F-02 Pucks + One-Euro"]
    F03["F-03 Field Lines"]
    F032["F-03.2 Wave Tank"]
    F033["F-03.3 Double slit"]
    F04["F-04 Chladni Plate"]
    F041["F-04.1 Grains"]
    F042["F-04.2 Detents"]
    F05["F-05 Control Deck + voice twins"]
    F051["F-05.1 Challenges"]
    F06["F-06 Audio + out-of-view arrow"]
    F07["F-07 Comfort guard"]
    F08["F-08 LEAF harness"]

    F01 --> F02 --> F03
    F02 --> F032 --> F033
    F01 --> F05 --> F04 --> F041
    F05 --> F042 --> F04
    F041 --> F051
    F032 --> F051
    F02 --> F06
    F04 --> F06
    F03 & F04 & F05 --> F07
    F01 & F02 & F03 & F04 & F05 & F06 & F07 --> F08
```

Critical path for the minimum complete loop: `F-01` → `F-02` → `F-03` → `F-05` → `F-04` → `F-04.1` → `F-05.1` (Challenge 3) → `F-08`.

---

## 5. Feature Flags

Flags are `@input` booleans on the single `EigenFieldSession` component on `EigenFieldRoot`, set in the Inspector. They are build-time switches for the team, not user settings, and nothing is persisted.

| Flag | Default MVP | Default v1 | Controls | If off |
|---|---|---|---|---|
| `enableStandIn` | `true` | `true` | `F-01` Stand-In button | Never off in Preview: `Scenario1` needs it |
| `enableWorldQuery` | `false` | `true` | `F-01` v1 desk detection | Stand-In only |
| `enableWaveTank` | `true` | `true` | `F-03.2` | Wave Tank button hidden; Challenges 1–2 hidden |
| `enableBaffle` | `true` | `true` | `F-03.3` | Challenge 2 hidden |
| `enableChallenges` | `true` | `true` | `F-05.1` | Free exploration only |
| `enableAutoSweep` | `true` | `true` | `F-05.2` | "Sweep Mode" button and voice command hidden together |
| `enableVoice` | `true` | `true` | `AsrModule` listener in `F-05` | Buttons remain; no feature is lost (`R-05`) |
| `enableOutOfViewGuide` | `true` | `true` | `F-06` arrow + chime | No guidance; `Scenario5` fails, so keep on |
| `enableBiomechChip` | `false` | `false` | `F-02.2` | Chip hidden (used only for the video beat) |
| `enableLeafHooks` | `true` in test builds | `false` in release | `__testPlaceToken` in `EigenFieldSession` | Hook throws if called |

Cut order if the calendar slips (first cut first): `F-08.2` → `F-02.2` → `F-03.3` with Challenge 2 → Challenge 1 → `F-05.2` → `F-03.1`. The Must features and Challenge 3 are never cut.
