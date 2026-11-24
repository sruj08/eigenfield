# Product Requirements Document (PRD) - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [FEATURES](FEATURES.md) · [USER_STORIES](USER_STORIES.md) · METRICS · [ARCHITECTURE](../03-engineering/ARCHITECTURE.md) · [Science Ledger](../../.planning/SCIENCE_CONSTANTS.json)

---

## 0. How to Read This PRD

This PRD turns [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) v2.0 into testable requirements. Every physical number below is copied from [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json), which [`scripts/verify_science.py`](../../scripts/verify_science.py) regenerates and asserts. If a number here disagrees with the ledger, the ledger wins and this file is wrong.

No code exists yet (2026-11-24). Every frame-time, lock-fraction or pass count in this document is a **target or a ledger prediction**, never a measured result. Measured values will be recorded in `CHANGELOG.md` as phases finish.


---

## 1. Background and Problem

### 1.1 The learning problem

First- and second-year engineering and physics students learn vector fields, waves and plate vibration mostly from flat drawings. The evidence that this matters is about spatial reasoning, not about any one course:

- Spatial ability predicts entry into, and success in, STEM fields across 50 years of longitudinal data `[S333]`.
- Spatial skill is trainable: a meta-analysis of 217 training studies found an average effect of Hedges' *g* ≈ 0.47 `[S332]`.

A lab in which a learner moves two sources and watches field lines, wave fronts and nodal lines respond at real size is a spatial-training tool. EigenField does not claim a learning gain of its own; that is measured in the 90-day pilot (ROADMAP).

### 1.2 What exists today

| Option | What it does well | What it cannot do |
|---|---|---|
| PhET *Wave Interference* `[S334]` | Free, accurate 2D ripple tank, sound and light interference | Flat and mouse-bound; nothing sits on the learner's desk at real size |
| Physical Chladni plate with a driver | Real sand on a real plate; the ground truth `[S329]` `[S330]` | Needs a signal generator, amplifier and sand; one plate, one setup, mess to clean |
| Dynamicland-style projected rooms `[S270]` | Physical, shared, hands-on computing on a table | Room-scale installation; draws on the table surface, not above it |
| Typical first AR attempts | Quick to build | A website floating in front of the face `[S10]`; fails in Preview without a stand-in `[S11]` |

Full comparison: COMPETITIVE_ANALYSIS.

### 1.3 Why glasses, and why this hackathon

The three strengths of glasses in the Devpost design rules are: it shares your view, it draws in the world, and it leaves your body free `[S10]`. EigenField uses all three: the plate and field are drawn at 1:1 scale on the desk, the hands stay low on the bench, and the learner's eyes stay on the shared physical workspace.

Round 2 of *Learn AR with SPECS* judges four equally weighted criteria: Design, Technical Implementation, Innovation/Idea and Presentation `[S321]`. "Design" asks for a complete, coherent product, not a technical proof of concept. **The product spine is therefore a guided lesson loop**, not a menu of effects:

```mermaid
stateDiagram-v2
    [*] --> Uncalibrated
    Uncalibrated --> Bench: Calibrate Tabletop (Stand-In) [F-01, API-01]
    Bench --> Explore: drag pucks, Field Lines [F-02, F-03]
    Explore --> Resonate: switch to Chladni Plate, sweep [F-04, F-05]
    Resonate --> Challenge: Start Challenge [F-05.1]
    Challenge --> Badge: 30 s timer ends or 3 stars [M-04, API-05]
    Badge --> Challenge: next challenge or retry
    Badge --> Explore: free play
    Badge --> [*]
```

Minimum complete loop (Must + Should only): calibrate → explore Field Lines → Chladni (2,3) Resonance Lock (Challenge 3) → explainer badge. Challenges 1 and 2 (Wave Tank) are Could and extend the same loop.

---

## 2. Goals and Non-Goals

### 2.1 Goals

| # | Goal | Measured by |
|---|---|---|
| G1 | A first-time viewer understands what the lens does within the first 5 seconds of the video and sees the full lesson loop within 3 minutes | Judge journey in USER_JOURNEYS; scoring self-check in METRICS |
| G2 | Every on-screen physical number is correct and reproducible from the ledger | `python -B scripts/verify_science.py` reports 0 failed assertions; Vitest golden tests (`F-08.1`) |
| G3 | Every done criterion is visible and testable in Lens Studio Preview on a laptop `[S11]` | 5/5 LEAF scenarios `PASSED` (`F-08`) |
| G4 | Comfortable on additive see-through optics: nothing dark, nothing head-locked except one small arrow, at least 60% of the view clear | `F-07` checks; `US-05` |

### 2.2 Non-goals (permanent)

- Floating 2D screens or head-locked dashboards `[S10]`.
- Recording, identifying or following people `[S9]`; any camera-frame processing in the MVP.
- Dark or opaque panels (`#000000` renders transparent on the waveguide, so it is never used as a panel colour).
- Network physics or any backend in the MVP (`ADR-0005`).
- Any claim that a frequency has health effects. The lens plays only the plate's own mode frequencies.

---

## 3. Success Metrics (summary)

North star: **challenges completed with ★★★ per session** (0–3). Input metrics, event taxonomy and the hackathon scoring checklist are in METRICS.

| Metric | MVP (hackathon) target | How measured |
|---|---|---|
| Time from lens start to calibrated bench | ≤ 10 s with one click | `workbench_calibrated` event; `Scenario1_StandInCalibration` |
| Chladni lock in the hero challenge | lock fraction ≥ 0.92 within 6 s of reaching 494.5 Hz (ledger predicts 0.997, seeded) | `Scenario3_ChladniEigenmodeSweep` |
| LEAF pass count | 5/5 `PASSED` | `RunAndCollectLogsTool` (`API-04`) |
| Repository checks | 177/177 | `python -B e2e_verification/run_e2e_suite.py --tier all` |
| Device frame rate (v1 only) | 45 FPS (22.22 ms/frame) `[S323]` | Lens Studio performance tooling on SPECS hardware |

---

## 4. Personas (summary)

| ID | Persona | Core need | Main stories |
|---|---|---|---|
| P1 | Aarav Kulkarni (19), 2nd-year ECE student, Pune | See how two sources shape a field; find a resonance himself | `US-01`, `US-02`, `US-03` |
| P2 | Dr. Meera Krishnan (41), associate professor, NIT lab, Chennai | A zero-setup plate whose frequencies match a published experiment `[S329]` | `US-01`, `US-03`, `US-05` |
| P3 | Vikram Deshmukh (34), acoustics engineer, Bengaluru | Explain interference and nodes quickly with true air wavelengths | `US-03`, `US-04` |
| P4 | Joe Holmes and Darlyze Calixte (judges) `[S321]` | Judge a complete product from a < 3 min Preview video | `US-01`, `US-05`, `US-06` |

Full profiles: PERSONAS.

---

## 5. Scope

| Dimension | MVP (hackathon, Lens Studio Preview) | v1 (production, SPECS hardware) | v2 (later) |
|---|---|---|---|
| Surface | Stand-In button (`F-01`) | `WorldQueryModule` desk detection `[S39]`; Stand-In kept as override | Persistent anchors per lab desk |
| Input | Mouse drives one-hand pinch via `MouseInteractor`; buttons; optional voice | Far-field ray pinch with the hand resting low; two-hand gestures | Shared bench with `SyncKit` |
| Instruments | Field Lines (Must), Chladni Plate (Must), Wave Tank (Should), double slit (Could) | Parabolic reflector (geometric ray mode), more plate shapes | Further instruments in the same two-puck frame |
| Lesson loop | Challenge 3 (Should), Challenges 1 and 2 (Could) | Instructor-set challenge parameters | Curriculum sequences |
| Explainer (`M-04`) | Deterministic lookup table | Optional LLM via Remote Service Gateway with the table as fallback | - |
| Gesture ML | none (cannot be shown in Preview `[S11]`) | SnapML gesture classifier | - |
| Lens Studio | 5.25+ (4.0 packages); 5.23.2 fallback with the rename map `[S27]` `[S322]` | Current release at v1 time | - |

**Won't (MVP):** parabolic reflector, SnapML gesture classifier, multi-user `SyncKit`, persistent anchors, camera-frame processing.

---

## 6. Functional Requirements

Requirement IDs use `REQ-xx.y` where `xx` is the feature number. "Verified by" names the test that checks the requirement. All 5 LEAF scenarios live in `Assets/Tests/LeafIndex.ts`.

### 6.1 `F-01` - Tabletop calibration and Preview Stand-In (`CalibrationStandInController`)

- **Priority:** Must · **Stories:** `US-01` · **Data/API:** `E-01`, `API-01` · **Risk/ADR:** `R-01`, `ADR-0001`
- **Description:** The lens boots with a cyan wireframe desk reticle and one large `UIKit.lspkg` `"System3"` button labelled **"Calibrate Tabletop (Stand-In)"**. Pressing it anchors `EigenFieldRoot` and the bench appears. The word "Stand-In" stays in the label because Preview cannot see a real desk `[S11]`.

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-01.1 | Before calibration only the reticle and the button are visible; the button sits at world `(0, -28, -78)` cm, 0.48° below the gaze line to the bench | `scene-graphql` check (Milestone 02); visual review |
| REQ-01.2 | Pressing the button calls `API-01` and sets `E-01.isCalibrated = true`, `calibrationMode = "STAND_IN"`; `EigenFieldRoot` is at world `(0, -35, -95)` cm within 0.01 cm | `Scenario1_StandInCalibration` |
| REQ-01.3 | After calibration the button docks into the Control Deck as "Recalibrate"; pressing it re-anchors the root without changing puck local positions | `Scenario4_VoiceAndButtonParity` ("Calibrate" twin) |
| REQ-01.4 | The 80 × 60 cm desk slab is the stand-in surface and is intentionally larger than the view (57.4° wide); all active content stays in the 40 × 30 cm field region | Layout table in the ledger (`layout`) |
| REQ-01.5 (v1) | On device, `WorldQueryModule` hit-testing places the bench and sets `calibrationMode = "WORLD_QUERY"`; the Stand-In remains as an override | Device test plan (v1) |

### 6.2 `F-02` - Multipole puck manipulation (`MultipoleTokenController`)

- **Priority:** Must · **Stories:** `US-02` · **Data/API/Model:** `E-02`, `API-02`, `M-03` · **Risk/ADR:** `R-03`, `ADR-0002`
- **Description:** Two procedural pucks (Ø 4.0 cm × 2.0 cm torus with a Vernier ring): A (cyan `#00F0FF`, +q) at local `(-8, 1.0, 0)` and B (amber `#FFAA00`, −q) at local `(+8, 1.0, 0)`. They use `InteractionKit.lspkg` `Interactable` + `InteractableManipulation`; IK selects the closest interactable within its ~1.5 cm fingertip tolerance `[S28]`. Positions pass through the One-Euro filter (`M-03`).

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-02.1 | All `.add(...)` listener registrations happen inside `OnStartEvent`, never in `onAwake` | T5_09 lifecycle audit; `RecompileTypeScriptTool` 0 diagnostics |
| REQ-02.2 | An IK drag of token A by 10 cm moves it at least 9 cm (the shortfall allows for filter lag) | `Scenario2_MultipoleDragStreamlines` |
| REQ-02.3 (`F-02.1`) | Centre separation is never below 4.0 cm; on contact the pucks flash Coral Fault `#FF3355` for 300 ms | `Scenario2_MultipoleDragStreamlines` |
| REQ-02.4 (`F-02.1`) | Puck centres are clamped to the 40 × 30 cm field region (local x ∈ [−20, +20] cm, z ∈ [−15, +15] cm) | Vitest clamp test; `Scenario2` |
| REQ-02.5 | One-Euro parameters are f_c,min = 1.2 Hz, β = 0.08 cm⁻¹, d_cutoff = 1.0 Hz. The UI and docs never claim "zero lag": steady lag is 0.06 cm at 0.5 cm/s and 1.59 cm at 60 cm/s; 10 Hz tremor at rest is attenuated to 0.119 (−18.5 dB) `[S327]` | Vitest golden values (`F-08.1`) |
| REQ-02.6 (`F-02.2`, Could) | The optional biomechanics chip shows the model shoulder load "hands low 10.1% MVC vs arm raised 36.9% MVC" labelled "model estimate", never a measurement of the user `[S325]` `[S328]` | Visual review |

### 6.3 `F-03` - Field Lines instrument (`EigenFieldSolver`)

- **Priority:** Must · **Stories:** `US-02`, `US-03` (Wave Tank sub-features) · **Data/API/Model:** `E-02`, `E-04`, `API-02`, `M-01` · **Risk/ADR:** `R-04`, `ADR-0003`
- **Description:** Up to 32 RK4 streamlines × 24 steps of 1.0 cm from Plummer-softened sources (ε = 2.5 cm) `[S341]`, seeded on a 3.0 cm circle and stopped within 1.5 cm of a sink. Ribbons (1,536 vertices) are written into pre-allocated `MeshBuilder` buffers bound to `SimpleVertexBaseColor.lspkg` (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) `[S37]`.

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-03.1 | With the default dipole, `traceStreamlines` writes 32 lines and every vertex is finite (no NaN) at the minimum separation of 4.0 cm | `Scenario2_MultipoleDragStreamlines`; Vitest |
| REQ-03.2 | `API-02` returns `{ streamlineCount, curlAtProbe, divAtProbe }`; in E-mode \|curl E\| at the probe is < 1e-6 (ledger numeric check 5.3e-10) | `Scenario2`; Vitest |
| REQ-03.3 | RK4 keeps a 6 cm wire field line closed within 0.1% radius error (ledger 2.2e-6; Euler 0.29) | Vitest golden value |
| REQ-03.4 | Field Lines script budget ≤ 1.0 ms per frame, measured on device | Performance run (v1); budget table §7.1 |
| REQ-03.5 (`F-03.1`, Should) | E/B toggle: the paddlewheel probe stays still in E-mode (curl E = 0) and spins only inside a wire core in B-mode (curl B = 2Iε²/(r²+ε²)²) | Vitest identities; visual review |
| REQ-03.6 (`F-03.2`, Should) | Wave Tank: air at c = 343 m/s, slider 1,000–8,000 Hz, 64 × 48 = 3,072-vertex surface over the 40 × 30 cm region (6.75 samples per wavelength at 8 kHz); script budget ≤ 1.5 ms | Vitest; budget table |
| REQ-03.7 (`F-03.2`) | The tank animates in a strobe view at 0.75 Hz on screen and shows the label **"Strobe view (slowed)"**, because a 494.5 Hz oscillation sampled at 45 FPS aliases (display Nyquist 22.5 Hz) | Visual review; `F-07` checklist |
| REQ-03.8 (`F-03.3`, Could) | The double-slit baffle (40 × 4 × 1 cm) has slits at x = ±6 cm, 3 cm wide, modelled as Huygens–Fresnel secondary sources; the label states that reflections are ignored | Vitest `doubleSlitScore` golden values |

### 6.4 `F-04` - Chladni Plate instrument (`CymaticMeshGenerator`)

- **Priority:** Must · **Stories:** `US-03` · **Data/API/Model:** `E-03`, `E-04`, `API-03`, `M-02` · **Risk/ADR:** `R-04`, `R-04.1`, `ADR-0003`
- **Description:** The 240 mm × 1 mm aluminium plate of Tuan et al. `[S329]` at 1:1 scale (24 × 24 cm, 15.2° × 4.8° in view), 32 × 32 vertex surface. Response is the Lorentzian sum of the 14 in-range (n,m) modes at Q = 60 with dispersion f = C k², C = 0.222 m²/s. Nodal contours are Luminous Emerald `#00FF88`.

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-04.1 | `PLATE_MODES` lists exactly 14 modes in 100–2,000 Hz, ascending: 190.2, 380.4, 494.5, 646.7, 760.8, 951.0, 989.0, 1103.1, 1293.3, 1407.4, 1521.6, 1559.6, 1711.8, 1978.0 Hz; (5,6) at 2320.4 Hz is excluded | Vitest golden values |
| REQ-04.2 | The hero mode (2,3) is 494.5 Hz, and its octave is (1,5) at 989.0 Hz because 1² + 5² = 2(2² + 3²) | Vitest; explainer table |
| REQ-04.3 (`F-04.1`) | 600 grains follow the seeded Langevin descent (η = 0.02, σ = 0.010, dt = 1/60 s, seed 20261124). At 494.5 Hz the lock fraction (share with \|W\| < 0.10) reaches ≥ 0.92 within 6 s (ledger 0.997) | `Scenario3_ChladniEigenmodeSweep` |
| REQ-04.4 (`F-04.1`) | Off resonance (430.2 Hz) the lock fraction after 6 s stays below the one-star threshold of 0.70 (ledger 0.11; uniform baseline 0.096) | Vitest |
| REQ-04.5 (`F-04.2`) | When the slider is within ±2% of a mode frequency it springs to the exact mode frequency (critically damped, 0.35 s response); e.g. 487 Hz snaps to 494.5 Hz. Where two windows overlap ((3,4)–(1,5) and (2,6)–(4,5), each 38.0 Hz apart) the nearest mode wins | `Scenario3`; Vitest `snapToDetent` |
| REQ-04.6 | Honesty labels are shown on the plate: **"Model plate: real plates differ by >10%"** and **"Heavy grains go to nodes; fine powder goes to antinodes"** `[S330]` | Visual review; `F-07` checklist |
| REQ-04.7 | Plate + grains script budget ≤ 1.2 ms per frame, measured on device | Performance run (v1) |

### 6.5 `F-05` - Control Deck, frequency slider and voice twins (`FrequencySliceController`, `EigenFieldControlStripUI`)

- **Priority:** Must · **Stories:** `US-03` · **Data/API/Model:** `E-03`, `API-03`, `API-05`, `M-04` · **Risk/ADR:** `R-05`, `ADR-0002`
- **Description:** A `UIKit.lspkg` 4.0 `"System3"` deck (36 × 7 cm) on the desk at world `(0, -33.8, -68.29)` cm, tilted 20° toward the viewer, 76.2 cm from the eyes and 6.1° below gaze. Its top edge (2.39 cm high) stays below the sightline to the field (3.68 cm there), so it never covers the experiment. Stacked layers are offset +0.08 cm on +Z `[S29]`.

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-05.1 | Log-scale slider: Plate 100–2,000 Hz; Tank 1,000–8,000 Hz; the band follows the active instrument | `Scenario3`; Vitest |
| REQ-05.2 | Three instrument buttons (Field Lines, Wave Tank, Chladni Plate); only one instrument simulates at a time. While Field Lines is active, an E/B `Switch` on the deck selects the field mode (`F-03.1`) | `Scenario4`; budget rule |
| REQ-05.3 | Five `AsrModule` `[S40]` voice commands each have a 1:1 button twin that calls the same handler: "Calibrate" ↔ `RecalibrateButton`/`CalibrateStandInButton`; "Sweep Mode" ↔ `SweepModeButton`; "Flip Polarity" ↔ `FlipPolarityButton`; "Reset Field" ↔ `ResetFieldButton`; "Start Challenge" ↔ `StartChallengeButton` | `Scenario4_VoiceAndButtonParity` |
| REQ-05.4 | The lens is fully usable with voice unavailable (Preview, no microphone, noisy room) | `Scenario4` presses buttons only |
| REQ-05.5 (`F-05.1`, Should/Could) | Three challenges with a 30 s timer each, retryable, star thresholds from the ledger (table below); each ends with an explainer badge (≤ 12 words) next to the object (`M-04`, `API-05`) | `Scenario3` (Challenge 3 stars = 3); Vitest `starsFor` |
| REQ-05.6 (`F-05.2`, Should) | "Sweep Mode" moves the slider across the band in 12 s of travel and pauses 1.5 s at each resonance it crosses (on the plate band: 14 pauses, 33 s in total) | Vitest; visual review |

| Challenge | Priority | Setup | Metric | ★ / ★★ / ★★★ |
|---|---|---|---|---|
| 3 · Chladni (2,3) Resonance Lock (hero) | Should | Plate; sweep to 494.5 Hz (detent ±2%) | Lock fraction of 600 grains | ≥ 0.70 / ≥ 0.85 / ≥ 0.92 within 6 s → "NODAL LOCK ACHIEVED ★★★" |
| 1 · Acoustic Levitation Trap | Could | Tank at 1,715 Hz (λ = 20.0 cm); target 3 cm above bench centre, world `(0, -32, -95)` | R = \|p(target)\| / mean(\|p₁\|, \|p₂\|); symmetric antiphase gives R = 0 | ≤ 0.50 / ≤ 0.25 / ≤ 0.10 held 1.0 s |
| 2 · Double-Slit Beam Steer | Could | Tank at 3,430 Hz (λ = 10.0 cm); slits at x = ±6 cm; collector at 20° on a 12 cm arc, local `(4.10, -11.28)` | S = I(collector) / max I on the arc; centred source scores 0.115 | ≥ 0.60 / ≥ 0.80 / ≥ 0.95 |

Challenge 1 shows the label **"Levitation: audible-band analogue of 40 kHz levitators"** `[S331]`.

### 6.6 `F-06` - Spatial audio and out-of-view guidance (`SpatialHarmonicAudioController`)

- **Priority:** Should · **Stories:** `US-04` · **Data/API:** `E-02`, `E-03`, `API-03` · **Risk/ADR:** `R-02`, `ADR-0001`
- **Description:** An `AudioComponent` with `Audio.PlaybackMode.LowLatency` set inside `OnStartEvent`. 14 pre-rendered plate-mode loops (48 kHz, 16-bit, mono, −3 dBFS peak) are cross-faded by their Lorentzian gain, so the learner hears the plate's own mode frequencies.

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-06.1 | Each loop file plays its mode frequency from the ledger (e.g. `plate_mode_2_3.wav` = 494.5 Hz, 989 cycles in 2.0 s, seamless) | Asset manifest hashes (Milestone 01); Python check |
| REQ-06.2 | On a (2,3) lock the lock chord plays 494.5, 618.1, 741.8 and 989.0 Hz (ratios 1 : 5/4 : 3/2 : 2) | Asset check; visual/audio review |
| REQ-06.3 | When an active puck is more than 16° horizontally or 13° vertically off-axis (the 32° × 26° design envelope), a small amber chevron appears at the view edge pointing to it and a chime plays | `Scenario5_OutOfFovAudioArrow` |
| REQ-06.4 | When the puck returns inside the envelope, the arrow hides within 0.5 s | `Scenario5_OutOfFovAudioArrow` |
| REQ-06.5 | Audio and FOV guard together stay within 0.2 ms per frame | Performance run (v1) |

`Scenario5` cannot rotate the Preview camera, so it uses the test hook `__testPlaceToken("A", [45, 1, 0])`, which puts token A about 25° off-axis.

### 6.7 `F-07` - Additive comfort guard (`WaveguideErgonomicsManager`)

- **Priority:** Must · **Stories:** `US-05` · **Data:** `E-01`, `E-04` · **Risk/ADR:** `R-02`, `ADR-0001`, `ADR-0003`

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-07.1 | `#000000` appears only as the transparent background; no panel, card or text uses a dark colour | Shader and material audit |
| REQ-07.2 | Palette is Electric Cyan `#00F0FF`, Solar Amber `#FFAA00`, Luminous Emerald `#00FF88`, Coral Fault `#FF3355`, Crisp White `#FFFFFF`; every colour has at least one channel ≥ 128 | Palette lint |
| REQ-07.3 | Active content covers ≤ 40% of the view, so at least 60% stays clear | Screenshot audit with `CaptureRuntimeViewTool` |
| REQ-07.4 | Nothing is head-locked except the small out-of-view arrow; text sits on the object it describes, `textSize` 28–44 | Scene audit |
| REQ-07.5 | UIKit stacked layers are separated by +0.08 cm on +Z | Scene audit |
| REQ-07.6 | Motion uses critically damped springs (ζ = 1, 0.35 s response) and can be interrupted | Code review |
| REQ-07.7 | All honesty labels in §8 of the brief are present when their instrument is active | Visual review checklist |

### 6.8 `F-08` - Verification harness (`LeafIndex`)

- **Priority:** Must · **Stories:** `US-06` · **Data/API:** `E-05`, `API-04` · **Risk/ADR:** `R-01`, `R-03`, `ADR-0004`

| REQ | Acceptance criterion | Verified by |
|---|---|---|
| REQ-08.1 | `LeafIndex.ts` registers exactly 5 scenarios via `@scenariosIndex`: `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity`, `Scenario5_OutOfFovAudioArrow` `[S30]` | `RunAndCollectLogsTool` (`waitSeconds: 8`) |
| REQ-08.2 | Each scenario emits one `E-05` record (`scenarioId`, `criterionNumber`, `status`, `durationMs`, `fpsMin`, `metric`); all 5 report `PASSED` | `API-04` |
| REQ-08.3 (`F-08.1`, Must) | `libs/eigenfield-core/` is unit-tested with Vitest against the ledger in CI | `npx vitest run` |
| REQ-08.4 (`F-08.2`, Could) | The web twin `apps/web-simulator/` reuses the same core; built only after Milestone 07 is green | Vitest + Playwright smoke |

### 6.9 Data, API and model traceability

| ID | Role in the product | Requirements |
|---|---|---|
| `E-01` `WorkbenchAnchorState` | Where the bench is and whether it is calibrated | REQ-01.x |
| `E-02` `MultipoleEmitterNode` | Puck A and B positions, strength, phase, polarity | REQ-02.x, REQ-06.3 |
| `E-03` `EigenFieldGridState` | Instrument, mode, frequency, amplitudes, lock fraction, challenge | REQ-04.x, REQ-05.x |
| `E-04` `StreamlineMeshBuffer` | Pre-allocated mesh pools (streamlines 1,536 verts; tank 3,072; plate 1,024; grains 2,400) | REQ-03.x, REQ-04.x |
| `E-05` `LeafScenarioTelemetryRecord` | One record per LEAF scenario | REQ-08.x |
| `API-01` | `calibrateWorkbench(mode)` | REQ-01.2 |
| `API-02` | `updateMultipoleNodes(nodes, fieldMode)` | REQ-03.2 |
| `API-03` | `setDrive(frequencyHz, instrument)` | REQ-04.5, REQ-05.1 |
| `API-04` | LEAF status via `RunAndCollectLogsTool` | REQ-08.2 |
| `API-05` | `explain(state)` → ≤ 12-word badge | REQ-05.5 |
| `M-01` | Softened multipole fields + RK4 streamlines | REQ-03.1–03.4 |
| `M-02` | Helmholtz tank, Chladni plate, Langevin grains | REQ-03.6, REQ-04.x |
| `M-03` | One-Euro filter (+ `M-03.1` shoulder-torque model) | REQ-02.5, REQ-02.6 |
| `M-04` | Deterministic physics explainer | REQ-05.5 |

The REST-style names of `API-01`..`API-05` are documentation handles for in-process TypeScript calls; there is no network backend in the MVP ([API_SPEC](../03-engineering/API_SPEC.md)).

---

## 7. Non-Functional Requirements

### 7.1 Performance

A SPECS lens should hold **45 FPS (22.22 ms per frame)** `[S323]`. Physics runs on a **fixed 60 Hz simulation clock** with sub-steps, independent of render rate, so results are deterministic for LEAF. Only one instrument simulates at a time.

| Script slice | Budget (ms per frame) |
|---|---|
| Input + One-Euro filter | 0.15 |
| Field Lines RK4 | 1.0 |
| Wave Tank mesh | 1.5 |
| Chladni plate + grains | 1.2 |
| Audio + FOV guard | 0.2 |
| UI + challenge logic | 0.3 |
| Worst active instrument total (Tank) | 2.15 |

These are budgets, not measured results. Preview frame rate on a laptop is not representative of the device; `E-05.fpsMin` is recorded in Preview for information only. The device measurement is a v1 task. Zero per-frame allocation: all buffers in `E-04` are allocated once in `onAwake` (`R-04`).

### 7.2 Field of view

Snap's design rules state about 37° tall × 32° wide, but the usable-area table in the same document implies about 21–27° tall × 38° wide, depending on distance (ledger `fov`) `[S10]`. EigenField designs for the intersection: **32° wide × 26° tall**, out-of-view at ±16° / ±13°. Consumer SPECS (2026) is rated 51° diagonal `[S324]`, so the envelope is conservative. The field region (25.9° × 6.0°) and plate (15.2° × 4.8°) fit with margin.

### 7.3 Availability and offline

The MVP has no backend and needs no network (`ADR-0005`). Every feature works offline, including the explainer (`M-04` lookup table).

### 7.4 Languages

MVP: English UI strings, kept in one string table so they can be translated. v1: Indic-language strings and voice commands per LOCALIZATION.

### 7.5 Accessibility

- Every voice command has a button twin (`R-05`); voice is never required.
- Pucks are told apart by colour and by a "+" / "−" and "A" / "B" label, never by colour alone `[S340]`.
- Text is white or luminous, `textSize` 28–44, placed on the object it describes.
- Hands stay low: the model estimate is 10.1% MVC for a low tabletop pinch vs 36.9% MVC for an arm raised to eye level (male reference; female 8.8% vs 32.5%) `[S325]` `[S328]`. These are model estimates, and the < 15% "unbounded endurance" assumption is contested `[S326]`.
- On device, the bench centre (101.2 cm from the eyes) is beyond seated reach, so pucks are moved by far-field ray pinch with the hand resting low; in Preview the mouse drives `MouseInteractor`.

Details: [ACCESSIBILITY](../02-design/ACCESSIBILITY.md).

### 7.6 Security and privacy

- No camera frames and no microphone audio leave the device; ASR text is used for the command and not stored (`ADR-0005`).
- No personal data is collected. Events in METRICS stay in session memory and the Lens Studio Logger.
- The lens never records, identifies or follows people `[S9]`.
- No secrets in the repository; optional v1 endpoints are configured via `.env`.
- For v1 classroom pilots in India the DPDP Act 2023 duties are phased in `[S335]` `[S336]`; see [PRIVACY](../06-security-compliance/PRIVACY.md).

### 7.7 Scientific honesty

Labels shown in the lens: "Strobe view (slowed)", "Model plate: real plates differ by >10%", "Levitation: audible-band analogue of 40 kHz levitators" `[S331]`, "Heavy grains go to nodes; fine powder goes to antinodes" `[S330]`. The Wave Tank band starts at 1,000 Hz (λ = 34.3 cm in air) because at plate frequencies the air wavelength (343 cm at 100 Hz, 69.4 cm at 494.5 Hz) is longer than the desk and the tank would show almost no ripples; this is correct physics and the explainer says so.

---

## 8. Assumptions and Dependencies

| Type | Item | Notes |
|---|---|---|
| Dependency | Lens Studio 5.25+ with `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg` 4.0 `[S27]` | Fallback 5.23.2 if CLAD sign-in fails `[S322]`; Milestone 02 applies the rename map (`ADR-0002-A1`) |
| Dependency | CLAD (`ls-clad`) + Lens Studio MCP: `VirtualScene`, `scene-graphql`, `asset-graphql`, `RecompileTypeScriptTool`, `RunAndCollectLogsTool` `[S25]` | Required for Stage One `[S321]` |
| Dependency | `SimpleVertexBaseColor.lspkg` UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc` `[S37]` | Procedural meshes |
| Dependency | Python 3.11+ with NumPy; Node 22 for Vitest | Ledger and golden tests |
| Assumption | Judges only watch the video and do not run the project `[S11]` `[S321]` | Every criterion must be visible in Preview |
| Assumption | `Leaf.lspkg` can drive UIKit buttons and IK drags in Preview `[S30]` | Confirmed in Milestone 07 |
| Assumption | 4-role pod working Nov 24 – Dec 7, 2026 | HACKATHON_PLAN; calendar in ROADMAP |

Architecture decisions this PRD relies on: `ADR-0001` (centimetre world, bench at `(0, -35, -95)`), `ADR-0002` (IK + UIKit 4.0, listeners in `OnStartEvent`), `ADR-0003` (runtime `MeshBuilder`, pure-TS core), `ADR-0004` (CLAD + MCP closed loop with LEAF), `ADR-0005` (zero backend, privacy by design).

---

## 9. Open Questions

| # | Question | Owner | Due |
|---|---|---|---|
| Q1 | Which Lens Studio version is installed, and do the 4.0 package names resolve? | Core TypeScript Architect | 2026-11-26 (Milestone 02 probe) |
| Q2 | Can a LEAF scenario set the UIKit `Slider` value directly, or must it call `EigenFieldSession.setFrequency`? | QA & LEAF Lead | 2026-12-01 (Milestone 07) |
| Q3 | Does a Preview screen recording capture `LowLatency` audio cleanly for the video? | Product & Video Lead | 2026-12-02 (rough cut) |
| Q4 | Does the 600-grain quad mesh stay inside the 1.2 ms plate budget in Preview, or do grains need to drop to 400 for the video? | Physics Solver Lead | 2026-11-27 (Milestone 03) |
| Q5 | Which feedback from the Dec 3 Live Project Review changes scope? | Product & Video Lead | 2026-12-03 |

---

## 10. Release Criteria

### 10.1 Stage One (pass/fail) `[S321]`

- [ ] The Lens Studio project was created inside the submission period (Nov 10 – Dec 7, 2026).
- [ ] It was planned with the Devpost skill pack: `devpost/design-brief.md`, `scope.md`, `prd.md`, `spec.md` at the repository root, approved `[S8]` `[S12]`.
- [ ] It was built with CLAD and Lens Studio MCP.
- [ ] It runs in Lens Studio Preview.
- [ ] A public YouTube video under 3:00 shows the Lens Studio Preview working end-to-end.
- [ ] The repository contains the Lens Studio project and `devpost/` at its root; if private, it is shared with `testing@devpost.com` and `jholmes@devpost.com` `[S322]`.

### 10.2 Verification contract (all must be green)

| Order | Command | Expected |
|---|---|---|
| 1 | `python -B scripts/verify_science.py` | 0 failed assertions |
| 2 | `npx vitest run` in `libs/eigenfield-core` | all golden-value tests pass |
| 3 | `python -B e2e_verification/run_e2e_suite.py --tier all` | 177/177 |
| 4 | `RecompileTypeScriptTool` | 0 TypeScript diagnostics |
| 5 | `RunAndCollectLogsTool` (`waitSeconds: 8`) | 5/5 `PASSED` |

### 10.3 Product completeness (Design criterion)

- [ ] The minimum complete loop (calibrate → explore → Challenge 3 → badge) runs without leaving the lens.
- [ ] Every honesty label is visible when its instrument is active.
- [ ] Risks `R-01`..`R-05` (and sub-risks `R-01.1`, `R-01.2`, `R-04.1`) have their mitigations in place ([RISK_REGISTER](../06-security-compliance/RISK_REGISTER.md)).
