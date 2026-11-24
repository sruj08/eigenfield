# UI Specification - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Lead Spatial UI Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [DESIGN_SYSTEM](DESIGN_SYSTEM.md) · [ACCESSIBILITY](ACCESSIBILITY.md) · METRICS · [Science Ledger JSON](../../.planning/SCIENCE_CONSTANTS.json)

---

## 0. How to read this file

The lens has no pages. It has one bench and a small set of **spatial states**; this file specifies each one: purpose, wireframe, objects with coordinates, copy, transitions and the local analytics events it fires. Tokens (colours, type sizes, motion, sound) are defined in [DESIGN_SYSTEM](DESIGN_SYSTEM.md) and referenced by name.

Coordinate conventions (brief Section 7, ledger `layout`):

| Frame | Definition |
|---|---|
| World | Centimetres, camera at (0, 0, 0) looking down −Z, +Y up |
| Bench-local | World minus the `EigenFieldRoot` origin (0, −35, −95); +Z points toward the viewer |
| Deck-local (u, v) | On the deck face: u to the right (−18 … +18), v up the tilted face (−3.5 near edge … +3.5 far edge); bench-local = (u, 1.2 + v·sin 20°, 26.71 − v·cos 20°) |
| Angles | Degrees from the gaze direction (pitch −20.22° toward the bench centre); + is right / up |

Scope: everything below is **MVP (hackathon)** unless marked **v1 (production)**. Positions marked *derived* were computed from the ledger geometry; the UIKit deck is built with Flex layout, so those positions are verification targets for `scene-graphql`, not values to hard-code.

---

## 1. State map

```mermaid
stateDiagram-v2
    [*] --> S0_PreCalibration: OnStartEvent
    S0_PreCalibration --> S1_CalibratedIdle: Calibrate (button or voice), API-01
    S1_CalibratedIdle --> S2_FieldLines: first puck drag
    S2_FieldLines --> S3_WaveTank: Tank
    S2_FieldLines --> S5_ChladniPlate: Plate
    S3_WaveTank --> S2_FieldLines: Field
    S3_WaveTank --> S5_ChladniPlate: Plate
    S5_ChladniPlate --> S2_FieldLines: Field
    S5_ChladniPlate --> S3_WaveTank: Tank
    S3_WaveTank --> S6_Challenge1: Start (first time in Tank)
    S6_Challenge1 --> S7_Challenge2: Start again (baffle snaps in)
    S7_Challenge2 --> S4_DoubleSlit: finish or time up
    S4_DoubleSlit --> S3_WaveTank: Reset Field (baffle out)
    S5_ChladniPlate --> S8_Challenge3: Start
    S8_Challenge3 --> S5_ChladniPlate: finish or time up
    S6_Challenge1 --> S3_WaveTank: finish or time up
    S2_FieldLines --> S0_PreCalibration: Recalibrate
    S3_WaveTank --> S0_PreCalibration: Recalibrate
    S5_ChladniPlate --> S0_PreCalibration: Recalibrate
```

Overlays that can appear in any calibrated state: **S9 out-of-view arrow** and the error states **E1–E5** (Section 6). Only one instrument simulates at a time (ledger `frame_budget.rule`).

The catalogue's generic states map as follows: *empty* = S0; *loading* = none visible (buffers are allocated in `onAwake`, the bench appears with `motion.reveal`); *offline* = the only mode (no network in the MVP, `ADR-0005`); *success* = the three challenge-complete states; *error* = E1–E5.

---

## 2. Persistent layout

### 2.1 Scene objects (brief Section 7)

| Object | Bench-local (cm) | World (cm) | Size | Visible in |
|---|---|---|---|---|
| `EigenFieldRoot` | - | (0, −35, −95) | - | S1 onward |
| `WorkbenchStandIn` | (0, −0.6, 0) | (0, −35.6, −95) | 80 × 1.2 × 60 desk, cyan wireframe at 35% | S0 (as reticle) onward |
| `FieldRegionFrame` | (0, 0.05, 0) | (0, −34.95, −95) | 40 × 30 emerald corner brackets | S1–S4, S6, S7 |
| `MultipoleToken_A` | (−8, 1.0, 0) | (−8, −34, −95) | Ø 4.0 × 2.0 torus, "+" and "A" | S1–S4, S6, S7 |
| `MultipoleToken_B` | (+8, 1.0, 0) | (8, −34, −95) | Ø 4.0 × 2.0 torus, "−" and "B" | S1–S4, S6 (muted in S7) |
| `ParticleProbe` | (0, 1.5, −8) | (0, −33.5, −103) | Ø 3.0 paddlewheel | S2 |
| `AcousticBaffleNode` | (0, 2.0, 0) | (0, −33, −95) | 40 × 4 × 1 wall, slits at x = ±6, 3 wide | S4, S7 |
| `CollectorRing` | (4.10, 0.2, −11.28) | (4.10, −34.8, −106.28) | Ø 3.0 ring, 20° on a 12 cm arc | S7 |
| `LevitationTarget` | (0, 3.0, 0) | (0, −32, −95) | Ø 1.2 droplet | S6 |
| `FieldMeshContainer` | (0, 0.3, 0) | (0, −34.7, −95) | ribbons (1,536 verts) or tank surface (64 × 48) | S2–S4, S6, S7 |
| `CymaticPlateContainer` | (0, 0.2, 0) | (0, −34.8, −95) | 24 × 24 plate (32 × 32) + 600 grains | S5, S8 |
| `ExplainerBadge` | (14, 4, −6) | (14, −31, −101) | upright, ≤ 12 words, `type.body` | S1 onward |
| `ControlDeckFrame` | (0, 1.2, 26.71) | (0, −33.8, −68.29) | 36 × 7, tilted 20° toward the viewer | S1 onward |
| `CalibrateStandInButton` | - | (0, −28, −78) | 22 × 4.5 capsule | S0 only |
| `OutOfFovArrow` | camera-relative, 80 cm | - | 2.0 cm amber chevron | S9 only |

Angles from gaze (*derived*): pucks at ±4.5°, +0.5°; probe at 0°, +2.2°; collector at +2.1°, +2.1°; droplet at 0°, +1.6°; badge at +7.6°, +3.2°; deck from −13.4° to +13.4° wide and 4.3° to 8.1° below gaze.

### 2.2 Control Deck geometry

Ledger values: centre world (0, −33.8, −68.29), 36 × 7 cm, tilted 20° toward the viewer, top edge 2.39 cm above the bench where the sightline to the field passes at 3.68 cm, 76.2 cm from the eyes and 6.11° below gaze, so it never occludes the field.

Two rows built with `FlexLayout` (column, gap 1.0 cm; each row a `FlexLayout` row with gap 1.5 cm, margins 0.75 cm):

```text
 deck-local u:  -18                                 0                                  +18
 v = +3.5  .-----------------------------------------------------------------------------.
           |  ROW 1 (v = +2.0, 3.0 tall)                                                 |
           |  [=========== FrequencySlider track 25.5 cm ===========|]  [ readout 7.5 ]  |
           |   u -17.25 ............................................ +8.25   +9.75..+17.25 |
           |                                                                             |
           |  ROW 2 (v = -2.0, 3.0 tall), eight 3.0 x 3.0 buttons at 4.5 cm pitch        |
           |  [Recal] [Field] [Tank] [Plate] [Sweep] [Flip] [Reset] [Start]              |
           |  -15.75  -11.25   -6.75  -2.25   +2.25   +6.75  +11.25  +15.75   (u centres) |
 v = -3.5  '-----------------------------------------------------------------------------'
           Z stack: frame 0 / row backings +0.08 / controls +0.16 / text +0.24 cm
```

| Slot | Object | Deck-local centre (u, v) | World centre (*derived*) | Label (`type.label`) |
|---|---|---|---|---|
| Row 2, 1 | `RecalibrateButton` | (−15.75, −2.0) | (−15.75, −34.48, −66.41) | "Recalibrate" |
| Row 2, 2 | `FieldLinesButton` | (−11.25, −2.0) | (−11.25, −34.48, −66.41) | "Field" |
| Row 2, 3 | `WaveTankButton` | (−6.75, −2.0) | (−6.75, −34.48, −66.41) | "Tank" |
| Row 2, 4 | `ChladniPlateButton` | (−2.25, −2.0) | (−2.25, −34.48, −66.41) | "Plate" |
| Row 2, 5 | `SweepModeButton` | (2.25, −2.0) | (2.25, −34.48, −66.41) | "Sweep" |
| Row 2, 6 | `FlipPolarityButton` | (6.75, −2.0) | (6.75, −34.48, −66.41) | "Flip" |
| Row 2, 7 | `ResetFieldButton` | (11.25, −2.0) | (11.25, −34.48, −66.41) | "Reset" |
| Row 2, 8 | `StartChallengeButton` | (15.75, −2.0) | (15.75, −34.48, −66.41) | "Start" |
| Row 1, left | `FrequencySlider` (Tank, Plate) | track centre (−4.5, 2.0) | (−4.5, −33.12, −70.17) | - |
| Row 1, left | `FieldModeSwitch` (Field Lines) | (−14.25, 2.0), 6.0 × 3.0 | (−14.25, −33.12, −70.17) | "E field" / "B field" |
| Row 1, right | Readout text (not a target) | (13.5, 2.0), 7.5 × 3.0 | (13.5, −33.12, −70.17) | frequency + mode or wavelength |

Spacing rules met: buttons 3.0 cm, horizontal pitch 4.5 cm = 1.5 × width; row pitch 4.0 cm is the recorded exception in [DESIGN_SYSTEM](DESIGN_SYSTEM.md) Section 5. The deck label "Recalibrate" is the longest string; `Verify:` Milestone 05 capture shows it fits a 3.0 cm button at `textSize` 28; fallback is a crosshair icon from the UIKit icon selector with "Recalibrate" shown in the readout while hovered.

`FieldModeSwitch` is a UIKit `Switch` that brief Section 7 does not list; it is the control for `F-03.1` (E/B toggle) and is added under `ControlDeckFrame`.

### 2.3 Control scope by instrument

Controls never move. A control that does nothing in the current instrument is shown in the UIKit inactive state (label at 55% white), and its voice command answers with the same scope message (state E5).

| Control | Field Lines | Wave Tank | Chladni Plate |
|---|---|---|---|
| Row 1 | `FieldModeSwitch` + hint | Slider 1,000–8,000 Hz (log), readout "3,430 Hz" / "λ 10.0 cm" | Slider 100–2,000 Hz (log) with the resonance ruler, readout "494.5 Hz" / "(2,3)" |
| Sweep | inactive | sweeps 1,000 → 8,000 Hz in 12 s, no dwell | sweeps 100 → 2,000 Hz in 12 s, 1.5 s dwell at each of the 14 modes (`F-05.2`) |
| Flip | flips the sign of B (charge in E, current in B) | adds π to B's phase (Δφ shown on B: "Δφ 180°") | inactive |
| Reset | pucks to (∓8, 1, 0), A = +1, B = −1, E mode, probe home | pucks home, Δφ = 0°, baffle out, 3,430 Hz | grains reseeded (seed 20261124), 100.0 Hz |
| Start | inactive | Challenge 1; pressed again after it ends, Challenge 2 | Challenge 3 |
| Recalibrate | always active | always active | always active |

### 2.4 Voice commands and button twins (`F-05`, `R-05`)

| Voice phrase (`AsrModule`) | Button twin | Active in | Behaviour |
|---|---|---|---|
| "Calibrate" (also accepts "Recalibrate") | `CalibrateStandInButton` in S0, `RecalibrateButton` after | all states | same handler as the button |
| "Sweep Mode" | `SweepModeButton` | Wave Tank, Chladni Plate | toggles the sweep; the button shows its selected state while sweeping |
| "Flip Polarity" | `FlipPolarityButton` | Field Lines, Wave Tank | same handler |
| "Reset Field" | `ResetFieldButton` | all instruments | same handler |
| "Start Challenge" | `StartChallengeButton` | Wave Tank, Chladni Plate | same handler |

Each visible label is contained in its voice phrase ("Sweep" in "Sweep Mode", "Flip" in "Flip Polarity", and so on), so a learner who reads a label aloud is understood. `Scenario4_VoiceAndButtonParity` presses each button and calls each voice handler and compares the resulting state.

---

## 3. Setup states

### S0 - Pre-calibration (`F-01`, `US-01`, `R-01`)

Purpose: give the learner one obvious action in Preview, and say honestly that it replaces desk detection `[S11]`.

```text
   view from the camera (32° x 26° envelope, gaze toward the future bench centre)
 +-----------------------------------------------------------------------------+
 |                                                                             |
 |                 A physics bench for your desk          (headline, 40)       |
 |                 world (0, -23.0, -78)   +3.8°                               |
 |            .-----------------------------------------------------.          |
 |            |          Calibrate Tabletop (Stand-In)       (36)    |  22 x 4.5 cm capsule
 |            '-----------------------------------------------------'          |
 |                 world (0, -28, -78), 82.9 cm away, +0.5° from gaze          |
 |        Preview has no desk sensor, so this button stands in    (28)         |
 |                 world (0, -31.75, -78)   -1.9°                              |
 |     .  .  .  .  .  .  desk reticle 80 x 60 cm, cyan wireframe 35%  .  .  .  |
 |                 centred on world (0, -35, -95), static                      |
 +-----------------------------------------------------------------------------+
```

| Item | Spec |
|---|---|
| Components | `CalibrateStandInButton` (UIKit `Button`, `Capsule`, `Primary`, 22 × 4.5 cm); headline and sub-line as UIKit text; `WorkbenchStandIn` as reticle |
| Copy | Headline "A physics bench for your desk"; button "Calibrate Tabletop (Stand-In)"; sub-line "Preview has no desk sensor, so this button stands in" |
| Behaviour | Highlight on trigger start. On trigger up: `API-01` with `calibrationMode: "STAND_IN"`, the bench fades in with `motion.reveal`, and the button travels on `motion.dock` into deck slot 1 and becomes "Recalibrate" |
| v1 (production) | `WorldQueryModule` hit-test proposes the desk plane; the button remains as an override |
| Events | `lens_started` on `OnStartEvent`; `mic_unavailable` if ASR cannot start (E1); `workbench_calibrated` on success |
| Coverage | 5.3% of the envelope plus the reticle outline |

### S1 - Calibrated idle (`F-01`, `F-02`, `F-03`)

Purpose: show the product working at once (Field Lines in E mode) and invite the first drag.

```text
 +-----------------------------------------------------------------------------+
 |                                                 .-------------------------. |
 |                                                 | Field lines start on +  | |  badge (14,-31,-101)
 |                                                 | and end on -            | |
 |                                                 '-------------------------' |
 |     .-------------------- field region 40 x 30 cm --------------------.     |
 |    /    ~~~~~ ribbons arc from A to B, 32 lines x 24 steps ~~~~~        \    |
 |   /  Pinch a puck and drag it                                            \   |
 |  /     (A+)  (-8,-34,-95)                              (B-)  (8,-34,-95)  \  |
 | '--------------------------------------------------------------------------' |
 |  .------------------------------------------------------------------------.  |
 |  | [E field | B field]   Drag the wheel to test for curl                  |  |
 |  | [Recal] [Field*] [Tank] [Plate] [Sweep~] [Flip] [Reset] [Start~]      |  |
 |  '------------------------------------------------------------------------'  |
 +-----------------------------------------------------------------------------+
   * selected   ~ inactive in this instrument
```

| Item | Spec |
|---|---|
| Copy | Hint on puck A, 2.0 cm above it: "Pinch a puck and drag it" (until the first drag, then `motion.reveal` exit); badge "Field lines start on + and end on −" |
| Transition | First drag of either puck → S2 |
| Events | `instrument_selected` (`FIELD_LINES`, source `DEFAULT`) |
| Coverage | 29.9% (field region, deck, badge) |

---

## 4. Instrument states

### S2 - Field Lines, E and B modes, with paddlewheel (`F-03`, `F-03.1`, `US-02`)

Purpose: the learner drags charges and sees why the paddlewheel never turns in an electric field.

```text
   top-down on the bench (bench-local x right, z toward viewer)
 z=-15 +---------------------------- 40 cm ----------------------------+
       |                     (P) probe, Ø3.0, (0, 1.5, -8)              |
       |                       curl 0                                   |
       |                       div 0.00                                 |
 z=0   |        (A+) (-8, 1, 0)                     (B-) (8, 1, 0)      |  30 cm
       |     ~~~~~~~~~~ lines leave A, end on B (E mode) ~~~~~~~~~~     |
       |     (B mode: lines circle A and B; A = current out, B = in)    |
 z=+15 +----------------------------------------------------------------+
                         deck centre (0, 1.2, 26.71)
```

| Item | Spec |
|---|---|
| Components | Pucks (IK `Interactable` + `InteractableManipulation`, bound in `OnStartEvent`), `ParticleProbe` (draggable, Ø 3.0), `FieldMeshContainer` ribbons, `FieldModeSwitch` |
| Constraints | Pucks clamped to the field region with `motion.rubberband` (d = 1.0 cm); centres never closer than 4.0 cm (E2) |
| Probe readout | Two lines on the probe, `type.label`: "curl 0" / "div 0.00" in display units; values with \|x\| < 1e-6 print as 0 |
| E-mode copy | Badge "Field lines start on + and end on −"; when the probe is dragged: "The wheel stays still: an electric field has no curl" |
| B-mode copy | Badge "Field lines circle each current and never end"; probe inside a wire core (within 2.5 cm of a puck centre): "Inside the wire the wheel turns: curl is current" |
| Physics truth | curl E = 0 everywhere (ledger max numeric 5.3e-10); in B mode curl is non-zero only inside the softened core (ledger `fields.identities`) `[S341]` |
| Events | `multipole_token_moved` (on release), `probe_moved` (on release), `field_mode_changed`, `polarity_flipped`, `field_reset` |

### S3 - Wave Tank (`F-03.2`, `US-03`)

Purpose: two pucks become coherent sound sources in air at true scale (c = 343 m/s); the learner sees interference bands move as the sources move.

```text
 +-----------------------------------------------------------------------------+
 |                                                 .-------------------------. |
 |                                                 | Bright bands where crests| |
 |                                                 | meet crests; dark where  | |
 |                                                 | they cancel              | |
 |     .------------------ 64 x 48 wave surface, 40 x 30 cm --------------.     |
 |    /   ))) ((( crests cyan, troughs amber, transparent at zero ))) (((   \    |
 |   /       (A+)                                         (B-)  Δφ 0°       \   |
 |  '-- Strobe view (slowed) ------------------------------------------------'  |
 |  .------------------------------------------------------------------------.  |
 |  | [=========== 1,000 ...... 8,000 Hz =========|]        3,430 Hz         |  |
 |  |                                                         λ 10.0 cm      |  |
 |  | [Recal] [Field] [Tank*] [Plate] [Sweep] [Flip] [Reset] [Start]         |  |
 |  '------------------------------------------------------------------------'  |
 +-----------------------------------------------------------------------------+
```

| Item | Spec |
|---|---|
| Default | 3,430 Hz (λ 10.0 cm), pucks at home, Δφ = 0° |
| Honesty label | "Strobe view (slowed)" on the tank's front edge, bench-local (0, 0.3, 15.5) |
| Copy | Badge "Bright bands where crests meet crests; dark where they cancel"; at the slider's low end: "At 1,000 Hz one wavelength nearly spans the tank" |
| Flip | Adds π to B's phase; B shows "Δφ 180°" 2.0 cm above it |
| Events | `instrument_selected`, `frequency_set`, `polarity_flipped`, `sweep_started` / `sweep_stopped`, `multipole_token_moved` |
| Coverage | 29.9% |

### S4 - Double-slit baffle in the tank (`F-03.3`)

Purpose: show Huygens–Fresnel diffraction: each slit acts as a new source.

```text
   top-down on the bench (bench-local)
 z=-15 +----------------------------------------------------------------+
       |             fringes fan out toward -z                          |
       |                                    (o) collector (4.10,-11.28) |  (S7 only)
 z=0   |===========|  slit  |================|  slit  |=================|  baffle 40 x 4 x 1
       |         x=-7.5..-4.5               x=+4.5..+7.5                |  at (0, 2.0, 0)
       |                  (A+) source side, z from +2.5 to +15          |
 z=+15 +----------------------------------------------------------------+
```

| Item | Spec |
|---|---|
| Enabled by | Starting Challenge 2; stays in after the challenge until Reset Field |
| Constraints | Source puck A confined to z ∈ [+2.5, +15] (baffle half-depth 0.5 cm plus puck radius 2.0 cm); puck B muted (white outline at 55%, strength 0) |
| Honesty label | "Baffle reflections ignored" on the baffle's right end |
| Copy | Badge "Each slit acts as a new source" |
| Events | `baffle_changed` (`enabled: true/false`) |

### S5 - Chladni Plate: sweep, detent and lock (`F-04`, `F-04.1`, `F-04.2`, `F-05.2`, `US-03`)

Purpose: the hero lesson. The learner sweeps the drive frequency of a 240 mm × 1 mm aluminium plate `[S329]` and watches 600 grains settle on the nodal lines at a resonance.

```text
 +-----------------------------------------------------------------------------+
 |                                                 .-------------------------. |
 |                                                 | (2,3) at 494.5 Hz: sand  | |
 |                                                 | gathers on the still     | |
 |                                                 | lines                    | |
 |                 .------- plate 24 x 24 cm, 32 x 32 vertices -------.        |
 |                /   . : . emerald nodal contours, 600 grains : . :   \       |
 |               '----------------------------------------------------'        |
 |        Strobe view (slowed)   Model plate: real plates differ by >10%        |
 |        Lock 93%   Heavy grains go to nodes; fine powder goes to antinodes   |
 |  .------------------------------------------------------------------------.  |
 |  | [ 100 |  | |  |  ||  |  |  | ||  |  |  | 2,000 Hz ]       494.5 Hz     |  |
 |  |   resonance ruler: 14 emerald ticks, 190.2 ... 1,978.0      (2,3)      |  |
 |  | [Recal] [Field] [Tank] [Plate*] [Sweep] [Flip~] [Reset] [Start]        |  |
 |  '------------------------------------------------------------------------'  |
 +-----------------------------------------------------------------------------+
```

| Item | Spec |
|---|---|
| Labels on the plate's front edge | Bench-local z = +12.5 to +14.5, upright: "Strobe view (slowed)", "Model plate: real plates differ by >10%", lock readout "Lock 93%", "Heavy grains go to nodes; fine powder goes to antinodes" |
| Slider | Log mapping f = 100 · 20^s, s ∈ [0, 1]; thumb tracks the pointer 1:1 while held |
| Detent (`F-04.2`) | While held within ±2% of a mode, that mode's tick brightens (emerald hover ring); on release the value springs (`motion.detent`) to the exact mode frequency with `sound.detent`. Two pairs of ±2% windows overlap: (3,4) at 951.0 Hz with (1,5) at 989.0 Hz (by 0.8 Hz), and (2,6) at 1,521.6 Hz with (4,5) at 1,559.6 Hz (by 23.6 Hz) (*derived*); inside an overlap the nearer mode by frequency ratio wins |
| Detent scale | ±2% is 0.17 cm of the 25.5 cm track (*derived*); the ruler ticks show the learner where to aim |
| Lock | Grains descend on A(f)²·W²; lock = share of grains with \|W\| < 0.10. Seeded run: 0.997 on resonance after 6 s, 0.11 at 430.2 Hz, uniform baseline 0.096 (ledger). Crossing 70% plays `sound.lockChord` once |
| Sweep | 12 s across the band, 1.5 s dwell at each tick; grabbing the thumb stops it at once |
| Plate audio | `sound.plateModes` cross-faded by Lorentzian gain; mute follows the system volume |
| Copy | Badge per dominant mode: "(n,m) at f Hz: sand gathers on the still lines"; off resonance: "Between resonances the plate barely moves" |
| Events | `instrument_selected`, `frequency_set`, `detent_snapped`, `chladni_eigenmode_locked` (lock ≥ 0.70), `sweep_started` / `sweep_stopped`, `field_reset` |
| Coverage | 21.5% |

---

## 5. Challenge states (`F-05.1`)

Shared rules: 30 s timer; star thresholds from the ledger; the challenge title, timer, metric and stars sit on the challenge object, never on the deck; earned stars emerald ★, unearned white ☆ outline; the slider is inactive when a challenge fixes the frequency; Start pressed during a challenge restarts it; Reset Field ends it. At the end the explainer badge shows the lesson (`M-04`, `API-05`).

### S6 - Challenge 1: Acoustic Levitation Trap

Wave Tank at 1,715 Hz (λ 20.0 cm). Metric R = |p(target)| / mean(|p₁|, |p₂|) at the droplet; symmetric antiphase sources give R = 0, symmetric in-phase R = 2.0; the ★★ lateral tolerance is ±0.79 cm (ledger).

```text
   view from the camera
 +-----------------------------------------------------------------------------+
 |                    Challenge 1: make the centre silent   (36)               |
 |                    0:24        R 0.42        ★☆☆                             |
 |                         ( o )  droplet Ø1.2, world (0, -32, -95), +1.6°     |
 |          Levitation: audible-band analogue of 40 kHz levitators   (28)      |
 |     .------------------------------------------------------------------.    |
 |    /   (A+)  ))) (((  standing wave, 1,715 Hz  ))) (((  (B-)  Δφ 0°      \   |
 |   '-- Strobe view (slowed) -----------------------------------------------'  |
 |  deck: slider inactive at 1,715 Hz, readout "1,715 Hz" / "λ 20.0 cm"         |
 +-----------------------------------------------------------------------------+
```

| Phase | Copy and behaviour |
|---|---|
| Running | Title "Challenge 1: make the centre silent"; timer, "R 0.42", stars; the droplet drifts while R > 0.10 |
| ★★★ (R ≤ 0.10 held 1.0 s) | Droplet holds still; banner (`type.display`) "Silent node held ★★★"; `sound.lockChord`; badge "Opposite phases cancel at the centre: a pressure node" |
| Time up, some stars | "Time up with 2 of 3 stars"; Start retries |
| Time up, no stars | Hint "Mirror the pucks about the centre, then flip B" |
| Honesty | "Levitation: audible-band analogue of 40 kHz levitators" on the droplet `[S331]` |
| Events | `challenge_started` (`id: 1`), `challenge_completed` (`id`, `stars`, `metric`, `elapsedS`) |

### S7 - Challenge 2: Double-Slit Beam Steer

Wave Tank at 3,430 Hz (λ 10.0 cm), baffle in (S4). At start puck A moves on `motion.spring` to bench-local (0, 1, +10), where the score is 0.115; puck B is muted. Metric S = I(collector) / max I on the 12 cm arc (θ from −60° to +60°). Winning source positions on z = +10 lie at x ∈ [5.25, 8.5] cm (ledger).

```text
   top-down on the bench
 z=-15 +----------------------------------------------------------------+
       |                                  ( o ) collector, 20°, R 12 cm |
       |                                  S 0.12   0:27   ☆☆☆           |
 z=0   |===========|  slit  |================|  slit  |=================|
       |                        (A+) start (0, 1, +10)                  |
       |                         ---> move along z = +10 toward x = +5.25 .. +8.5
 z=+15 +----------------------------------------------------------------+
```

| Phase | Copy and behaviour |
|---|---|
| Running | Title on the collector "Challenge 2: steer the beam into the ring"; "S 0.12", timer, stars |
| ★★★ (S ≥ 0.95) | Collector turns emerald; banner "Beam on target ★★★"; badge "Moving the source shifts which way the bright fringe points" |
| Time up, no stars | Hint "Slide the source toward the ring's side" |
| Honesty | "Baffle reflections ignored" |
| Events | `challenge_started` (`id: 2`), `baffle_changed`, `challenge_completed` |

### S8 - Challenge 3: Chladni (2,3) Resonance Lock (hero)

Plate; grains reseeded at start (baseline lock 0.096). Stars: ★ lock ≥ 0.70, ★★ ≥ 0.85, ★★★ ≥ 0.92 within 6 s of reaching resonance (ledger).

```text
 +-----------------------------------------------------------------------------+
 |                 Challenge 3: find the (2,3) resonance        (36)           |
 |                 0:18        Lock 64%        ★☆☆                              |
 |                 .------------- plate 24 x 24 cm --------------.             |
 |                /     grains gathering on (2,3) nodal lines      \            |
 |               '------------------------------------------------'             |
 |          NODAL LOCK ACHIEVED ★★★          (display, 44, on completion)       |
 |  deck: slider active, detent at 494.5 Hz, readout "494.5 Hz" / "(2,3)"       |
 +-----------------------------------------------------------------------------+
```

| Phase | Copy and behaviour |
|---|---|
| Running | Title "Challenge 3: find the (2,3) resonance" above the plate's rear edge; timer, "Lock 64%", stars |
| Wrong mode locked | If (1,5) dominates: "(1,5) is the octave of (2,3). Go lower" (ledger octave identity) |
| ★★★ | Banner "NODAL LOCK ACHIEVED ★★★"; `sound.lockChord` (494.5, 618.1, 741.8, 989.0 Hz); badge "Sand gathers where the plate stays still: the nodal lines" |
| Time up, no stars | Hint "(2,3) sits just below 500 Hz on the ruler" |
| Events | `challenge_started` (`id: 3`), `detent_snapped`, `chladni_eigenmode_locked`, `challenge_completed` |
| LEAF | `Scenario3_ChladniEigenmodeSweep` sets the slider to 487 Hz, expects the snap to 494.5 Hz, dominant (2,3), lock ≥ 0.92 within 6 s and 3 stars |

---

## 6. Overlay and error states

### S9 - Out-of-view arrow (`F-06`, `US-04`)

Trigger: an active puck's off-axis angle exceeds ±16° horizontal or ±13° vertical (`isOutOfView`). The arrow hides when the puck is back inside ±15° / ±12° (1° hysteresis, so the arrow cannot flicker at the boundary) and is gone within 0.5 s.

```text
 +-----------------------------------------------------------------------------+
 |                                                                         >   |  amber chevron 2.0 cm
 |                                                          (puck B is off to  |  at 80 cm from the eye,
 |   bench content as before                                 the right, 18°)   |  clamped to 14° right
 |                                                                             |  (19.35 cm lateral)
 +-----------------------------------------------------------------------------+
```

| Item | Spec |
|---|---|
| Arrow | `OutOfFovArrow`, the only camera-relative object; 80 cm from the eye, placed at the envelope edge minus 2° (±14° / ±11°), pointing toward the puck |
| Sound | `sound.chime` spatialised at the puck, once per exit, at most every 3 s |
| Demo path in Preview | Hold A to strafe the camera left about 25 cm: puck B reaches 18.1° (*derived*). LEAF instead calls `__testPlaceToken("A", [45, 1, 0])`, which puts A at 24.0° |
| Events | `out_of_fov_guidance_triggered` (`nodeId`, `hDeg`, `vDeg`), `out_of_fov_cleared` |

### E1 - No microphone or ASR unavailable (`R-05`)

Expected in Preview `[S11]`. The readout slot on deck row 1 shows "Voice off: every command has a button" for 4 s, once per session; nothing else changes. Event `mic_unavailable` (`reason`). No modal, no retry loop.

### E2 - Puck collision (`F-02.1`)

When the centre separation reaches 4.0 cm the pucks stop touching, both rings flash `color.coral` for 300 ms (`motion.fault`, at most once per second) with `sound.contact`. The first contact in a session also shows, at the contact point, "Pucks are solid: centres stay 4.0 cm apart". Event `puck_contact` (`separationCm`).

### E3 - Slider overshoot

Dragging past either end: the thumb follows with `motion.rubberband` (d = 0.75 cm), the value stays at the end, and the readout reads "2,000.0 Hz max" or "100.0 Hz min" (tank: "8,000 Hz max", "1,000 Hz min"). On release the thumb springs back. Event `slider_overshoot` (`end: "MIN" | "MAX"`, `overshootCm`).

### E4 - Puck at the field edge

The puck rubber-bands up to 1.0 cm past the region edge; the nearest corner bracket of `FieldRegionFrame` brightens to full emerald for 300 ms. The stored position stays clamped. Event `multipole_token_moved` with `clamped: true`.

### E5 - Command out of scope

A press on an inactive button or its voice phrase: the button's outline flashes coral for 300 ms and the deck readout shows the scope line for 3 s: "Sweep works on Tank and Plate", "Flip works on Field and Tank", "Challenges run on Tank and Plate". Event `voice_command` (`command`, `accepted: false`) or `button_inactive_pressed`.

---

## 7. Local analytics events

Events go to the Lens Studio Logger in the session only. Nothing is stored or transmitted, ASR transcripts are never logged (only the matched command), and no event identifies a person (`ADR-0005-A1`). METRICS owns the dashboard definitions; this table is the event contract the lens implements.

| Event | Properties | Fired when |
|---|---|---|
| `lens_started` | `packageLine: "4.0" \| "pre-4.0"` | `OnStartEvent` |
| `workbench_calibrated` | `calibrationMode`, `originCm`, `latencyMs` | `API-01` succeeds |
| `instrument_selected` | `instrument`, `source: "DEFAULT" \| "BUTTON"` | instrument change |
| `field_mode_changed` | `fieldMode: "E" \| "B"` | `FieldModeSwitch` |
| `multipole_token_moved` | `nodeId`, `positionLocalCm`, `clamped` | puck release |
| `puck_contact` | `separationCm` | hard-sphere contact (rate-limited 1/s) |
| `probe_moved` | `curl`, `div`, `fieldMode` | probe release |
| `frequency_set` | `instrument`, `frequencyHz`, `inputSource: "SLIDER" \| "SWEEP" \| "VOICE" \| "LEAF"` | slider release, sweep dwell |
| `detent_snapped` | `fromHz`, `toHz`, `mode: [n, m]` | detent starts |
| `slider_overshoot` | `end`, `overshootCm` | E3 |
| `sweep_started` / `sweep_stopped` | `instrument`, `reason` | sweep toggles or is interrupted |
| `polarity_flipped` | `instrument` | Flip |
| `field_reset` | `instrument` | Reset |
| `baffle_changed` | `enabled` | S4 in or out |
| `chladni_eigenmode_locked` | `mode`, `frequencyHz`, `lockFraction`, `inputSource` | lock crosses 0.70 |
| `challenge_started` | `id: 1 \| 2 \| 3` | Start |
| `challenge_completed` | `id`, `stars`, `metric`, `elapsedS`, `timedOut` | end of challenge |
| `voice_command` | `command`, `accepted` | ASR match |
| `button_inactive_pressed` | `button` | E5 |
| `mic_unavailable` | `reason` | E1 |
| `out_of_fov_guidance_triggered` / `out_of_fov_cleared` | `nodeId`, `hDeg`, `vDeg` | S9 |
| `waveguide_comfort_audit` | `coveragePct`, `minLayerZCm` | once per instrument change |
| `leaf_scenario_completed` | `E-05` fields | each LEAF scenario (`API-04`) |

---

## 8. Coverage and verification summary

| State | Active content share of the 32° × 26° envelope (*derived*) | Verified by |
|---|---|---|
| S0 Pre-calibration | 5.3% + reticle outline | `Scenario1_StandInCalibration` |
| S1–S4, S6, S7 (field region states) | 29.9% | `Scenario2_MultipoleDragStreamlines` |
| S5, S8 (plate states) | 21.5% | `Scenario3_ChladniEigenmodeSweep` |
| Voice/button parity | - | `Scenario4_VoiceAndButtonParity` |
| S9 Out-of-view arrow | arrow only | `Scenario5_OutOfFovAudioArrow` |

All five LEAF scenarios run through `RunAndCollectLogsTool` (`F-08`, `API-04`). Layout positions are checked with `scene-graphql` against Section 2 in Milestone 02 and Milestone 07; visual checks use `CaptureRuntimeViewTool` captures reviewed in Milestone 09.
