---
doc: prd
status: approved
version: 2.0
last_updated: 2026-11-24
---

# EigenField CymaticForge Sandbox - Product Requirements

A guided tabletop physics lab for SPECS, built and demonstrated in Lens Studio's preview, for engineering and physics undergraduates like Aarav and the instructors who teach them.
Source: scope.md > The Unique Kernel, scope.md > Who It's For, scope.md > The Core Loop.

> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [scope.md](scope.md) · [design-brief.md](design-brief.md) · [spec.md](spec.md) · [Project Brief](../docs/00-overview/PROJECT_BRIEF.md) · [Science ledger](../.planning/SCIENCE_CONSTANTS.json)

- **Acceptance boxes below are unchecked on purpose:** no Lens code exists yet. They are ticked only when the matching LEAF scenario or preview check passes.

## The Core Journey
Source: scope.md > The Core Loop and scope.md > What "Working" Looks Like.

1. **Arrive.** The learner opens the project in Lens Studio's Interactive Preview. In front of them, slightly above the gaze line at world (0, −28, −78) cm, is a large button, "Calibrate Tabletop (Stand-In)", beside a cyan outline of an 80 × 60 cm desk `[S11]`.
2. **Calibrate.** One click places the bench root at (0, −35, −95) cm, 101.2 cm from the eyes at a −20.2° gaze. The field region (40 × 30 cm), two pucks and the Control Deck appear; the button moves into the deck as "Recalibrate".
3. **Explore fields.** With Field Lines active, the learner drags puck A. Thirty-two field lines are re-traced from the two sources. The paddlewheel probe stays still: the electric field has zero curl. Switching to wire currents (B), it turns only inside a wire's core `[S341]`.
4. **Find a resonance (the hero).** The learner presses Chladni Plate. A 24 × 24 cm plate appears with 600 grains. Sweeping the slider, the grains drift; near 494.5 Hz the slider clicks into a detent, the readout shows mode (2,3), the plate's own tone plays, and the grains settle on the nodal lines `[S329]`.
5. **Take the challenge.** "Start Challenge" starts the 30 s Chladni (2,3) lock. At a lock fraction of 0.92 within 6 s the badge reads "NODAL LOCK ACHIEVED ★★★" and a one-line explanation appears next to the plate.
6. **Go further (optional).** In the Wave Tank the learner tries the levitation trap (1,715 Hz) or steers a double-slit beam (3,430 Hz), each with its own stars.
7. **Stay oriented.** If a puck leaves the view, a chime and an amber arrow point back to it.
8. **Success** is three stars on the plate lock and the learner able to say, in their own words, why the grains went where they did.

## Screens and Layout
Source: scope.md > The Unique Kernel. There are no screens. Everything lives on the bench, in centimetres, inside a 32° wide × 26° tall layout envelope (Snap states about 37° tall × 32° wide, but its own usable-area table implies about 26° tall × 38° wide; we use the overlap) `[S10]`.

| Surface | Scene object | Position (cm) | Size (cm) | Role |
|---|---|---|---|---|
| Stand-in button | `CalibrateStandInButton` | world (0, −28, −78) | 18 × 5 (default) | Calibrate in the preview |
| Bench | `EigenFieldRoot` | world (0, −35, −95) | desk outline 80 × 60 | Parent of all content |
| Field region | `FieldRegionFrame` | local (0, 0.05, 0) | 40 × 30 | Where pucks, lines and tank live |
| Pucks | `MultipoleToken_A`, `MultipoleToken_B` | local (∓8, 1.0, 0) | Ø 4.0 × 2.0 | The two sources |
| Plate | `CymaticPlateContainer` | local (0, 0.2, 0) | 24 × 24 | Chladni Plate and grains |
| Control Deck | `ControlDeckFrame` | world (0, −33.8, −68.29), tilted 20° | 36 × 7 | Slider, 8 buttons, readout |
| Badge | `ExplainerBadge` | local (14, 4, −6) | ≤ 12 words | Explanation next to the object |
| Arrow | `OutOfFovArrow` | camera-relative, 80 cm | small chevron | Out-of-view hint |

Movement between "surfaces" is by instrument buttons on the deck; only one instrument draws at a time.

## Look and Feel
Source: scope.md > Inspiration & Identity.
- **Additive display:** `#000000` renders transparent and is never used for panels or text `[S10]`.
- **Palette:** Electric Cyan `#00F0FF` (source A, crests, stand-in outline), Solar Amber `#FFAA00` (source B, troughs, out-of-view arrow), Luminous Emerald `#00FF88` (nodal lines, locked grains, hover rings), Coral Fault `#FF3355` (contact and invalid actions only), Crisp White `#FFFFFF` (text, readouts). Every colour has at least one channel at 128 or above.
- **Type:** UIKit `"System3"` text at size 28–44, white, on the object it describes `[S29]`.
- **Motion:** critically damped springs (0.35 s response), interruptible; waves drawn as a labelled strobe view at 0.75 Hz.
- **Density:** calm and spacious; active content covers at most 40% of the view.

## Features and Behavior

### F-01 Calibrate with the stand-in (`CalibrationStandInController`)
Source: scope.md > The Core Loop (step 1).
- As a learner in the preview (`US-01`), I want one obvious button to place the lab on a desk so that I don't need camera recognition.
  - [ ] Pressing "Calibrate Tabletop (Stand-In)" sets `E-01.isCalibrated = true` and places `EigenFieldRoot` at (0, −35, −95) cm within 0.01 cm (`API-01`).
  - [ ] After the press, the stand-in button hides and "Recalibrate" appears on the Control Deck; pressing it re-anchors at the same place.

### F-02 Move the pucks (`MultipoleTokenController`)
Source: scope.md > The Core Loop (step 2).
- As a learner (`US-02`), I want to pinch and drag two pucks with my hands low so that I can see how the sources shape the field.
  - [ ] Each puck has InteractionKit `Interactable` and `InteractableManipulation`, with every listener bound inside `OnStartEvent` (`R-03`) `[S28]`.
  - [ ] Pucks stay inside the 40 × 30 cm region; centres never come closer than 4.0 cm; contact flashes `#FF3355` for 300 ms (`F-02.1`).
  - [ ] Positions pass through the One-Euro filter (1.2 Hz, β 0.08 cm⁻¹, 1.0 Hz derivative cutoff; `M-03`) `[S327]`.
  - [ ] Optional chip (`F-02.2`) shows the model shoulder load, 10.1% (hands low) versus 36.9% (arm raised) of maximum effort, labelled "model estimate" `[S325]` `[S328]`.

### F-03 Field Lines and Wave Tank (`EigenFieldSolver`)
Source: scope.md > The Unique Kernel.
- As a learner (`US-02`), I want field lines that redraw while I drag so that I can see the field's shape change.
  - [ ] Up to 32 RK4 field lines of 24 steps (1.0 cm each), seeded on a 3.0 cm circle, from sources softened with ε = 2.5 cm (`M-01`, `API-02`) `[S341]`.
  - [ ] E/B toggle and paddlewheel probe (`F-03.1`): pressing Field Lines while it is active switches between point charges (E) and wire currents (B); the probe reads analytic curl and divergence, stays still everywhere in E-mode, and turns only inside a wire core in B-mode (drag a puck under it to see this).
  - [ ] Wave Tank (`F-03.2`): air at c = 343 m/s, the two pucks as coherent sources, 64 × 48 vertex surface over 40 × 30 cm, drawn as a strobe view; at 100–500 Hz the wavelength is longer than the desk, so the tank shows almost no ripples, which is correct physics (`M-02`).
  - [ ] Double-slit baffle (`F-03.3`): slits at x = ±6 cm, 3 cm wide; reflections ignored and labelled.

### F-04 Chladni Plate (`CymaticMeshGenerator`)
Source: scope.md > The Unique Kernel and scope.md > What "Working" Looks Like.
- As a learner (`US-03`), I want to sweep the drive frequency and see grains gather on the nodal lines so that I can find a resonance myself.
  - [ ] The plate is 24 × 24 cm, 32 × 32 vertices; its response is the Lorentzian sum (Q = 60) of the 14 modes between 100 and 2,000 Hz: (1,2) 190.2 · (1,3) 380.4 · (2,3) 494.5 · (1,4) 646.7 · (2,4) 760.8 · (3,4) 951.0 · (1,5) 989.0 · (2,5) 1103.1 · (3,5) 1293.3 · (1,6) 1407.4 · (2,6) 1521.6 · (4,5) 1559.6 · (3,6) 1711.8 · (4,6) 1978.0 Hz (`M-02`, `API-03`) `[S329]`.
  - [ ] 600 grains follow a seeded Langevin descent (η 0.02, σ 0.010, dt 1/60 s); lock fraction = share of grains with |W| < 0.10 (`F-04.1`). Ledger expectation: 0.997 after 6 s on resonance, 0.11 off resonance (430.2 Hz), 0.096 for a uniform spread.
  - [ ] Within ±2% of a mode frequency the slider springs to the exact frequency (`F-04.2`).
  - [ ] Labels: "Strobe view (slowed)", "Model plate: real plates differ by >10%", "Heavy grains go to nodes; fine powder goes to antinodes" `[S330]`.

### F-05 Control Deck, voice twins and challenges (`FrequencySliceController`, `EigenFieldControlStripUI`)
Source: scope.md > The Core Loop (steps 3–5).
- As a learner (`US-03`), I want to tune by slider, by auto-sweep, or by voice with a button twin, and earn stars, so that the lab has a goal.
  - [ ] UIKit 4.0 `"System3"` deck, 36 × 7 cm at world (0, −33.8, −68.29) cm, tilted 20°, stacked layers +0.08 cm on +Z `[S29]`.
  - [ ] Log slider: Plate 100–2,000 Hz, Tank 1,000–8,000 Hz; three instrument buttons; `FieldModeSwitch` visible only in Field Lines. Row pitch on the 7 cm deck is 4.0 cm.
  - [ ] Five voice phrases ("Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field", "Start Challenge") each with a 1:1 button twin (`R-05`) `[S40]`.
  - [ ] Challenges (`F-05.1`), 30 s each, retryable, ending with a badge (`M-04`, `API-05`):

| # | Challenge | Setup | Stars |
|---|---|---|---|
| 1 | Acoustic Levitation Trap | Tank at 1,715 Hz (λ 20.0 cm); droplet 3 cm above bench centre. Starts asymmetric and in phase: A at local (−12, 1, 0), B at (+7, 1, +5). One Flip Polarity does not solve it | R ≤ 0.50 / 0.25 / 0.10 held 1.0 s |
| 2 | Double-Slit Beam Steer | Tank at 3,430 Hz (λ 10.0 cm); baffle appears; A at (0, 1, +10) and clamped to z ≥ +2.5; B muted. Collector at 20° on a 12 cm arc. Reset Field removes the baffle | S ≥ 0.60 / 0.80 / 0.95 |
| 3 | Chladni (2,3) Resonance Lock | Plate; sweep to 494.5 Hz | lock ≥ 0.70 / 0.85 / 0.92 within 6 s |

  - [ ] Auto-sweep (`F-05.2`) crosses the band in 12 s and pauses 1.5 s at each resonance.

### F-06 Plate audio and out-of-view guidance (`SpatialHarmonicAudioController`)
Source: scope.md > What "Working" Looks Like.
- As a wearer (`US-04`), I want to hear the plate ring at its true mode frequency and get a chime and arrow when a puck leaves my view.
  - [ ] 14 pre-rendered loops at the plate-mode frequencies, cross-faded by Lorentzian gain; `Audio.PlaybackMode.LowLatency` set inside `OnStartEvent`.
  - [ ] Lock chord on the locked mode, ratios 1 : 5/4 : 3/2 : 2 (494.5, 618.1, 741.8, 989.0 Hz for (2,3)).
  - [ ] Arrow and chime when an active puck is more than 16° to the side or 13° up or down; both clear when it returns.

### F-07 Comfort guard (`WaveguideErgonomicsManager`)
Source: scope.md > Inspiration & Identity.
- As a wearer of see-through glasses (`US-05`), I want most of my view clear, nothing dark, and nothing stuck to my face.
  - [ ] Active content ≤ 40% of the view; palette only; strobe label on; nothing head-locked except the small arrow `[S10]`.

### F-08 Verification (`LeafIndex`)
Source: scope.md > What "Working" Looks Like.
- As a judge or developer (`US-06`), I want five LEAF scenarios and a physics test suite I can run.
  - [ ] `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity`, `Scenario5_OutOfFovAudioArrow` run through `RunAndCollectLogsTool` and each emits an `E-05` record (`API-04`) `[S30]`.
  - [ ] Golden-value tests (`F-08.1`): Vitest checks the shared core against `.planning/SCIENCE_CONSTANTS.json`.

## States and Boundaries
- **First use, not calibrated:** only the stand-in button and desk outline; no physics runs.
- **Calibrated, Field Lines:** pucks, lines and paddlewheel; tank and plate hidden.
- **Wave Tank:** surface and strobe label; baffle and targets only inside Challenges 1 and 2.
- **Chladni Plate:** plate, grains, strobe and model labels; slider band 100–2,000 Hz.
- **Locked:** frequency within the detent of a mode; nodal lines and locked grains turn emerald; the lock chord plays once.
- **Challenge running / finished:** 30 s timer; stars update live; the badge explains the result; Reset Field or Start Challenge retries.
- **Out of view:** arrow and chime while an active puck is outside the envelope.
- **Boundaries:** pucks clamped to the 40 × 30 cm region with 4.0 cm minimum centre separation; during Challenge 2, puck A also stays at z ≥ +2.5 cm; frequency clamped to the instrument's band; at most 4 simulation sub-steps per frame so a slow frame cannot snowball.
- **Persistence:** none. Nothing is saved between sessions; spoken text is matched and discarded.

## Product Decisions
- **One hero moment (the (2,3) lock)** over many equal effects, because Round 2 judges a complete product and the video has three minutes.
- **Plate at real size (24 cm)** instead of the earlier 60 cm design, because 60 cm at 95 cm spans about 41° and does not fit the view; the field region shrank to 40 × 30 cm for the same reason.
- **Strobe view** instead of real-time vibration, because a 494.5 Hz motion drawn at 45 frames per second aliases `[S323]`.
- **Fixed 60 Hz simulation clock** independent of the 45 FPS render rate, so LEAF results are deterministic.
- **Deterministic explainer table** instead of a live model, so the demo never depends on a network (`ADR-0005`).
- **Stand-in and button twins** instead of camera or voice dependence, because the preview cannot provide either reliably `[S11]`.

## What We're Building
- A Lens Studio SPECS project with the shared session hub, eight Lens components (`CalibrationStandInController`, `MultipoleTokenController`, `EigenFieldSolver`, `CymaticMeshGenerator`, `FrequencySliceController`, `EigenFieldControlStripUI`, `SpatialHarmonicAudioController`, `WaveguideErgonomicsManager`) and `Assets/Tests/LeafIndex.ts`.
- The pure TypeScript core `libs/eigenfield-core` (fields, plate, grains, tank, One-Euro, challenges, explainer, view checks), copied into the Lens and unit-tested.
- Procedural assets only: 14 plate-mode WAV loops, a lock chord, three effects; all meshes built at runtime with `MeshBuilder` and `SimpleVertexBaseColor.lspkg` (`70d03593-c7b4-410a-ae5c-75cb82ee32dc`) `[S37]`.
- This `devpost/` folder, the CLAD build script, and the video storyboard.

## Deferred From the POC
- Real desk placement (`WorldQueryModule`): needs glasses to show; the stand-in covers the preview.
- Two-hand gestures and the SnapML classifier: cannot be shown in the preview.
- Shared classroom bench (SyncKit): needs two devices and two people.
- Saving progress or stars: implies persistence and accounts the POC does not need.

## Possible Later Enhancements
- A parabolic reflector in geometric-ray mode.
- Circular and triangular plates.
- An optional language-model explainer with the fixed table as fallback.
- Export of a short lab sheet with the modes the learner found.

## Non-Goals
- No floating 2D panels or head-locked HUDs: they cover the bench `[S10]`.
- No dark or opaque panels: black is transparent on SPECS.
- No recording, identification or following of people; no face recognition; no always-on capture.
- No network physics and no health claims about frequencies.

## Open Questions
1. **Preview camera start pitch** (QA & LEAF Lead, answer during Milestone 07, does not block the spec): if the preview camera starts level, the bench sits about 19.6° below the optical axis and the out-of-view arrow shows at rest; `Scenario5_OutOfFovAudioArrow` compares against the pre-move state either way.
2. **Device frame time** (Physics Solver Lead, answer only with hardware, does not block): the 2.15 ms worst-instrument script budget is a target to measure, not a result.
