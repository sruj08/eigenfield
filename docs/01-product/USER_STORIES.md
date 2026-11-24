# Epics, User Stories and Acceptance Criteria - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: QA & LEAF Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [PRD](PRD.md) · [FEATURES](FEATURES.md) · USER_JOURNEYS · [TESTING](../03-engineering/TESTING.md)

---

## 1. How Stories Are Organised

- Six locked stories `US-01`..`US-06` (from [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) §6.2). Detail stories are dotted children (for example `US-03.2`).
- Five epics (`EP-1`..`EP-5`) group them along the lesson loop: set up → explore → resonate and play → sense and comfort → prove.
- Estimates: **S** ≤ 4 h, **M** ≤ 1 day, **L** ≤ 2 days of one person.
- Priority: P0 = needed for the minimum complete loop; P1 = Should; P2 = Could.
- Every number in a Gherkin step comes from [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json). Scenario names in `Scenario<n>_...` form are the 5 LEAF scenarios in `Assets/Tests/LeafIndex.ts`; the rest are checked by Vitest, scene audits or visual review.

| Epic | Theme | Stories | Features |
|---|---|---|---|
| `EP-1` | Set up the bench | `US-01` | `F-01` |
| `EP-2` | Explore fields with your hands | `US-02` | `F-02`, `F-02.1`, `F-03`, `F-03.1` |
| `EP-3` | Find resonances and earn stars | `US-03` and `US-03.1`..`US-03.6` | `F-03.2`, `F-03.3`, `F-04`, `F-04.1`, `F-04.2`, `F-05`, `F-05.1`, `F-05.2` |
| `EP-4` | Hear it, find it, stay comfortable, trust it | `US-04`, `US-05`, `US-05.1` | `F-06`, `F-07`, `F-02.2` |
| `EP-5` | Prove it works | `US-06`, `US-06.1`, `US-06.2` | `F-08`, `F-08.1`, `F-08.2` |

---

## 2. Story Catalogue

| Story | Title | Features | Priority | Estimate | Owner |
|---|---|---|---|---|---|
| `US-01` | Calibrate the bench with an honest Stand-In | `F-01` | P0 | S | Lead Spatial UI Engineer |
| `US-02` | Drag two pucks and watch field lines bend | `F-02`, `F-03` | P0 | L | Lead Spatial UI Engineer + Physics Solver Lead |
| `US-03` | Sweep the drive frequency and see grains settle | `F-03`, `F-04`, `F-05` | P0 | L | Physics Solver Lead |
| `US-03.1` | Resonance detent captures the slider | `F-04.2` | P0 | S | Lead Spatial UI Engineer |
| `US-03.2` | Challenge 3: Chladni (2,3) Resonance Lock | `F-05.1`, `F-04.1` | P0 | M | Product & Video Lead |
| `US-03.3` | Challenge 1: Acoustic Levitation Trap | `F-05.1`, `F-03.2` | P2 | M | Physics Solver Lead |
| `US-03.4` | Challenge 2: Double-Slit Beam Steer | `F-05.1`, `F-03.3` | P2 | M | Physics Solver Lead |
| `US-03.5` | Voice command and button twin do the same thing | `F-05` | P0 | S | Lead Spatial UI Engineer |
| `US-03.6` | Auto-sweep pauses at each resonance | `F-05.2` | P1 | S | Lead Spatial UI Engineer |
| `US-04` | Hear the plate and find a puck out of view | `F-06` | P1 | M | Optical Shader Lead |
| `US-05` | Keep the view clear and nothing dark | `F-07` | P0 | M | Optical Shader Lead |
| `US-05.1` | See honesty labels where the model simplifies | `F-07`, `F-03.2`, `F-04`, `F-05.1` | P0 | S | Product & Video Lead |
| `US-06` | Run 5 LEAF scenarios and see them pass | `F-08` | P0 | M | QA & LEAF Lead |
| `US-06.1` | Golden-value physics tests in CI | `F-08.1` | P0 | M | QA & LEAF Lead |
| `US-06.2` | Try the physics in a browser twin | `F-08.2` | P2 | L | Core TypeScript Architect |

---

## 3. `EP-1` - Set Up the Bench

### `US-01` - Calibrate the bench with an honest Stand-In (`F-01`)

> **As a** learner in Lens Studio Preview (P1, P2, P4),
> **I want** to press an obvious "Calibrate Tabletop (Stand-In)" button,
> **so that** a real-size lab appears on a desk without any camera recognition.

Data/API: `E-01`, `API-01` · Risk: `R-01` · Estimate S · P0

```gherkin
Feature: F-01 Tabletop calibration and Preview Stand-In (US-01)

  Scenario: Scenario1_StandInCalibration
    Given the lens has started in Lens Studio Preview and OnStartEvent has run
    And only the desk reticle and the button "Calibrate Tabletop (Stand-In)" are visible
    And the button is at world (0, -28, -78) cm
    When the button is pressed
    Then E-01.isCalibrated is true and E-01.calibrationMode is "STAND_IN"
    And EigenFieldRoot is at world (0, -35, -95) cm within 0.01 cm
    And the button docks into the Control Deck with the label "Recalibrate"
    And an E-05 record for criterion 1 reports "PASSED"

  Scenario: Recalibrate keeps the experiment
    Given the bench is calibrated and puck A is at local (-4, 1.0, 3) cm
    When "Recalibrate" is pressed
    Then EigenFieldRoot returns to world (0, -35, -95) cm
    And puck A is still at local (-4, 1.0, 3) cm

  Scenario: Desk detection on SPECS hardware (v1 production)
    Given the lens runs on SPECS with enableWorldQuery = true
    When WorldQueryModule reports a horizontal surface hit
    Then E-01.calibrationMode is "WORLD_QUERY" and the bench is placed on that surface
    And the Stand-In button remains available as an override
```

---

## 4. `EP-2` - Explore Fields With Your Hands

### `US-02` - Drag two pucks and watch field lines bend (`F-02`, `F-03`)

> **As a** learner (P1, P2),
> **I want** to pinch and drag two pucks with my hands low,
> **so that** I can watch field lines bend and learn why the paddlewheel does not spin in an electric field.

Data/API/Model: `E-02`, `E-04`, `API-02`, `M-01`, `M-03` · Risks: `R-03`, `R-04` · Estimate L · P0

```gherkin
Feature: F-02 Multipole pucks and F-03 Field Lines (US-02)

  Background:
    Given the bench is calibrated
    And the Field Lines instrument is active in E-mode
    And puck A (+q, cyan #00F0FF) is at local (-8, 1.0, 0) cm and puck B (-q, amber #FFAA00) at local (+8, 1.0, 0) cm
    And all Interactable listeners were registered inside OnStartEvent

  Scenario: Scenario2_MultipoleDragStreamlines
    When puck A is dragged 10 cm with the IK interactor
    Then puck A has moved at least 9 cm
    And API-02 returns streamlineCount = 32
    And |curl E| at the paddlewheel probe is below 1e-6
    And the centre separation of A and B never went below 4.0 cm
    And every streamline vertex is finite

  Scenario: Hard-sphere contact (F-02.1)
    When puck A is dragged straight into puck B
    Then puck A stops with centre separation 4.0 cm
    And both pucks flash Coral Fault #FF3355 for 300 ms

  Scenario: Bounds clamp (F-02.1)
    When puck B is dragged to local x = +30 cm
    Then puck B's centre is held at local x = +20 cm, the edge of the 40 x 30 cm field region

  Scenario: The paddlewheel lesson (F-03.1)
    Given the paddlewheel probe is placed between the pucks
    Then in E-mode the paddlewheel does not rotate
    When the E/B toggle is switched to B-mode
    And the paddlewheel is moved inside a wire core (closer than 2.5 cm to a puck centre)
    Then the paddlewheel rotates
    And the explainer badge reads a sentence of at most 12 words stating that electric fields have no curl

  Scenario: Filter lag is honest (M-03)
    When puck A moves at a steady 60 cm/s
    Then the filtered position trails the raw position by about 1.59 cm
    And no screen or document text claims "zero lag"
```

---

## 5. `EP-3` - Find Resonances and Earn Stars

### `US-03` - Sweep the drive frequency and see grains settle (`F-03`, `F-04`, `F-05`)

> **As a** learner (P1, P2, P3),
> **I want** to sweep the drive frequency (100–2,000 Hz on the plate) by slider, auto-sweep, or voice with a button twin,
> **so that** I can find a resonance, see 600 grains settle on its nodal lines, and earn stars in the challenges.

Data/API/Model: `E-03`, `E-04`, `API-03`, `API-05`, `M-02`, `M-04` · Risks: `R-04`, `R-04.1`, `R-05` · Estimate L · P0

```gherkin
Feature: F-04 Chladni Plate and F-05 Control Deck (US-03)

  Background:
    Given the bench is calibrated
    And "Chladni Plate" is pressed on the Control Deck
    And the slider band is 100 Hz to 2,000 Hz on a log scale

  Scenario: Scenario3_ChladniEigenmodeSweep
    When the slider is set to 487 Hz
    Then the detent snaps the drive to 494.5 Hz
    And E-03.dominantMode is [2, 3]
    And the lock fraction of the 600 seeded grains reaches at least 0.92 within 6 s
    And Challenge 3 awards 3 stars
    And an E-05 record for criterion 3 reports "PASSED"

  Scenario: Off resonance the sand does not lock
    When the drive is held at 430.2 Hz for 6 s
    Then the lock fraction stays below 0.70

  Scenario: The plate only knows its own 14 modes
    Then the detent targets are exactly 190.2, 380.4, 494.5, 646.7, 760.8, 951.0, 989.0, 1103.1, 1293.3, 1407.4, 1521.6, 1559.6, 1711.8 and 1978.0 Hz

  Scenario: Wave Tank band (F-03.2)
    When "Wave Tank" is pressed
    Then the slider band changes to 1,000 Hz to 8,000 Hz
    And the surface is the 64 x 48 vertex tank over the 40 x 30 cm region
```

### `US-03.1` - Resonance detent captures the slider (`F-04.2`)

```gherkin
Feature: F-04.2 Resonance detents (US-03.1)

  Scenario Outline: Inside the detent window the slider springs to the mode
    Given the Chladni Plate is active
    When the slider is released at <released> Hz
    Then the drive settles at <settled> Hz with a critically damped 0.35 s response

    Examples:
      | released | settled |
      | 487.0    | 494.5   |
      | 500.0    | 494.5   |
      | 975.0    | 989.0   |

  Scenario: Slider overshoot outside every window stays where it is released
    When the slider is released at 430.2 Hz
    Then the drive stays at 430.2 Hz and no detent fires

  Scenario: Where two windows overlap, the nearest mode wins
    When the slider is released at 1540.0 Hz
    Then the drive settles at 1521.6 Hz, because it is 18.4 Hz from (2,6) and 19.6 Hz from (4,5)
```

`975.0 Hz` is 1.4% below 989.0 Hz and 2.5% above 951.0 Hz, so only the (1,5) window captures it. The ±2% windows overlap for the two closest pairs, (3,4)–(1,5) and (2,6)–(4,5), each 38.0 Hz apart; `snapToDetent` resolves the overlap by choosing the nearest mode.

### `US-03.2` - Challenge 3: Chladni (2,3) Resonance Lock (`F-05.1`, hero)

> **As a** learner, **I want** a 30-second challenge to make the sand lock onto the (2,3) pattern, **so that** I know I found the resonance myself.

```gherkin
Feature: F-05.1 Challenge 3 Chladni (2,3) Resonance Lock (US-03.2)

  Scenario: Three stars
    Given the Chladni Plate is active
    When "Start Challenge" is pressed and Challenge 3 starts with a 30 s timer
    And the drive reaches 494.5 Hz
    Then stars follow the lock fraction: 1 star at >= 0.70, 2 stars at >= 0.85, 3 stars at >= 0.92 within 6 s
    And at 3 stars the plate shows "NODAL LOCK ACHIEVED ★★★"
    And an explainer badge of at most 12 words appears next to the plate

  Scenario: Timer runs out
    Given Challenge 3 is running and the drive never reaches a detent
    When 30 s have elapsed
    Then the challenge ends with 0 stars
    And a "Retry" option and an explainer badge hinting at the (2,3) frequency appear
```

### `US-03.3` - Challenge 1: Acoustic Levitation Trap (`F-05.1`, Could)

> **As a** learner (P3), **I want** to place two antiphase sources so a pressure node sits on a floating droplet, **so that** I see how acoustic traps work.

```gherkin
Feature: F-05.1 Challenge 1 Acoustic Levitation Trap (US-03.3)

  Scenario: Symmetric antiphase sources trap the droplet
    Given the Wave Tank is active at 1,715 Hz (wavelength 20.0 cm)
    And the target droplet is at world (0, -32, -95) cm, 3 cm above the bench centre
    And the label "Levitation: audible-band analogue of 40 kHz levitators" is visible
    When the pucks are placed symmetrically about the target with opposite phase
    Then R = |p(target)| / mean(|p1|, |p2|) is 0.0
    And 3 stars are awarded once R <= 0.10 has been held for 1.0 s

  Scenario: Star thresholds
    Then 1 star needs R <= 0.50, 2 stars need R <= 0.25 and 3 stars need R <= 0.10 held for 1.0 s
    And the 2-star lateral tolerance is about 0.79 cm
```

### `US-03.4` - Challenge 2: Double-Slit Beam Steer (`F-05.1`, `F-03.3`, Could)

```gherkin
Feature: F-05.1 Challenge 2 Double-Slit Beam Steer (US-03.4)

  Scenario: Steering the bright fringe onto the collector
    Given the Wave Tank is active at 3,430 Hz (wavelength 10.0 cm)
    And the baffle is enabled with slits at x = -6 cm and x = +6 cm, each 3 cm wide
    And the collector ring is at local (4.10, -11.28) cm, 20 degrees on a 12 cm arc
    And a label states that baffle reflections are ignored
    When the source puck sits at local x = 0 on z = +10 cm
    Then S = I(collector) / max I on the arc is 0.115
    When the source puck is moved to a local x between 5.25 cm and 8.5 cm on z = +10 cm
    Then S is at least 0.95 and 3 stars are awarded

  Scenario: Star thresholds
    Then 1 star needs S >= 0.60, 2 stars need S >= 0.80 and 3 stars need S >= 0.95
```

### `US-03.5` - Voice command and button twin do the same thing (`F-05`)

> **As a** learner without a working microphone, **I want** a button for every voice command, **so that** I can do everything by click.

```gherkin
Feature: F-05 Voice twins (US-03.5)

  Scenario: Scenario4_VoiceAndButtonParity
    Given the lens runs in Lens Studio Preview with no microphone input
    When each of RecalibrateButton, SweepModeButton, FlipPolarityButton, ResetFieldButton and StartChallengeButton is pressed in turn
    Then each produces the same state change as its voice handler "Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field" and "Start Challenge"
    And an E-05 record for criterion 4 reports "PASSED"

  Scenario: Noisy room
    Given AsrModule returns no transcript
    Then no feature becomes unreachable, because every command has a button twin
```

### `US-03.6` - Auto-sweep pauses at each resonance (`F-05.2`, Should)

```gherkin
Feature: F-05.2 Auto-sweep (US-03.6)

  Scenario: Sweep across the plate band
    Given the Chladni Plate is active
    When "Sweep Mode" is pressed
    Then the slider travels from 100 Hz to 2,000 Hz in 12 s of travel time
    And it pauses for 1.5 s at each of the 14 mode frequencies
    And the sweep can be stopped at any time by touching the slider
```

---

## 6. `EP-4` - Hear It, Find It, Stay Comfortable, Trust It

### `US-04` - Hear the plate and find a puck out of view (`F-06`)

> **As a** wearer, **I want** to hear the plate ring at its true mode frequency and get a chime and arrow when a puck leaves my view, **so that** I never lose an active source.

Data/API: `E-02`, `E-03`, `API-03` · Risk: `R-02` · Estimate M · P1

```gherkin
Feature: F-06 Spatial audio and out-of-view guidance (US-04)

  Scenario: The plate rings at its own frequency
    Given the drive is locked at 494.5 Hz
    Then the loop "plate_mode_2_3.wav" is the loudest loop
    And on a 3-star lock the chord 494.5, 618.1, 741.8 and 989.0 Hz plays

  Scenario: Scenario5_OutOfFovAudioArrow
    Given the bench is calibrated
    When the test hook __testPlaceToken("A", [45, 1, 0]) places puck A about 25 degrees off-axis
    Then an amber chevron appears at the view edge pointing toward puck A
    And a chime plays
    When puck A is restored to its previous position
    Then the chevron hides within 0.5 s
    And an E-05 record for criterion 5 reports "PASSED"

  Scenario: Envelope thresholds
    Then guidance fires when a puck is more than 16 degrees off-axis horizontally or more than 13 degrees vertically
```

### `US-05` - Keep the view clear and nothing dark (`F-07`)

> **As a** wearer of see-through glasses, **I want** at least 60% of my view clear, nothing dark, and nothing stuck to my face, **so that** I can still see my desk, my notes and my lab partner.

Data: `E-01`, `E-04` · Risk: `R-02` · Estimate M · P0

```gherkin
Feature: F-07 Additive comfort guard (US-05)

  Scenario: Palette and transparency
    Then the only use of #000000 is the transparent background
    And all content colours are from #00F0FF, #FFAA00, #00FF88, #FF3355 and #FFFFFF
    And every colour has at least one channel >= 128

  Scenario: Clear view
    Given any instrument is active
    Then active content covers at most 40% of the view
    And nothing is head-locked except the out-of-view chevron
    And UIKit stacked layers are separated by +0.08 cm on +Z

  Scenario: The deck never covers the experiment
    Then the Control Deck top edge (2.39 cm high) is below the sightline to the field at that point (3.68 cm)

  Scenario: Hands low (F-02.2, Could)
    When the biomechanics chip is shown
    Then it reads "hands low 10.1% MVC vs arm raised 36.9% MVC" with the words "model estimate"
```

### `US-05.1` - See honesty labels where the model simplifies (`F-07`)

> **As a** learner or instructor (P2), **I want** the lens to tell me where it simplifies the physics, **so that** I trust what it shows and know how a real plate differs.

```gherkin
Feature: Honesty labels (US-05.1)

  Scenario Outline: Each simplification is labelled on its object
    Given <context> is active
    Then the label "<label>" is visible next to <object>

    Examples:
      | context        | label                                                   | object          |
      | Stand-In mode  | Calibrate Tabletop (Stand-In)                           | the button      |
      | Wave Tank      | Strobe view (slowed)                                    | the tank        |
      | Chladni Plate  | Model plate: real plates differ by >10%                 | the plate       |
      | Chladni Plate  | Heavy grains go to nodes; fine powder goes to antinodes | the grains      |
      | Challenge 1    | Levitation: audible-band analogue of 40 kHz levitators  | the droplet     |

  Scenario: Low-frequency tank lesson
    Given the Wave Tank is driven near its 1,000 Hz floor
    Then the explainer states that the air wavelength (34.3 cm at 1,000 Hz) is close to the region size, so few ripples are visible
```

---

## 7. `EP-5` - Prove It Works

### `US-06` - Run 5 LEAF scenarios and see them pass (`F-08`)

> **As a** judge or developer (P4), **I want** to run 5 LEAF scenarios and a physics test suite and see them pass, **so that** I can trust the demo is not staged.

Data/API: `E-05`, `API-04` · Risks: `R-01`, `R-03` · Estimate M · P0

```gherkin
Feature: F-08 Verification harness (US-06)

  Scenario: Run the suite through Lens Studio MCP
    Given Assets/Tests/LeafIndex.ts registers 5 scenarios via @scenariosIndex
    When RunAndCollectLogsTool runs with waitSeconds 8
    Then Scenario1_StandInCalibration, Scenario2_MultipoleDragStreamlines, Scenario3_ChladniEigenmodeSweep, Scenario4_VoiceAndButtonParity and Scenario5_OutOfFovAudioArrow each emit one E-05 record
    And all 5 records report "PASSED"
    And RecompileTypeScriptTool reports 0 diagnostics
```

### `US-06.1` - Golden-value physics tests in CI (`F-08.1`)

```gherkin
Feature: F-08.1 Golden-value tests (US-06.1)

  Scenario: Core matches the ledger
    Given libs/eigenfield-core is built
    When "npx vitest run" runs in CI
    Then plateModeFrequencyHz(2, 3) equals 494.5 within 0.05 Hz
    And PLATE_MODES has length 14
    And snapToDetent(487) returns 494.5 with snapped = true
    And probeCurlDiv("E", ...) returns |curl| < 1e-6 away from the sources
    And the 6 s seeded grain run at 494.5 Hz returns a lock fraction >= 0.92
```

### `US-06.2` - Try the physics in a browser twin (`F-08.2`, Could)

```gherkin
Feature: F-08.2 WebGL digital twin (US-06.2)

  Scenario: Same core, same numbers
    Given Milestone 07 has 5/5 LEAF scenarios passing
    When apps/web-simulator loads in a desktop browser
    Then it imports libs/eigenfield-core without modification
    And sweeping to 494.5 Hz shows the (2,3) pattern with the same seeded lock fraction as the lens
```

---

## 8. Definition of Ready and Done

| Gate | Rule |
|---|---|
| Ready | Story has a feature ID, Gherkin, estimate, owner, and every number traced to the ledger |
| Done | Gherkin passes in its named test; `RecompileTypeScriptTool` 0 diagnostics; `RunAndCollectLogsTool` 5/5 `PASSED`; `python -B e2e_verification/run_e2e_suite.py --tier all` green; result recorded in `CHANGELOG.md` |
