# Accessibility - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Lead Spatial UI Engineer (accessibility) with QA & LEAF Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [DESIGN_SYSTEM](DESIGN_SYSTEM.md) · [UI_SPEC](UI_SPEC.md) · LOCALIZATION · [COMPLIANCE](../06-security-compliance/COMPLIANCE.md)

---

## 0. Position and honesty

- **Standard.** WCAG 2.2 `[S340]` is written for web content. There is no accepted AR edition, so this file maps each relevant success criterion (SC) to its spatial equivalent and states whether the design meets it, partly meets it, or leaves a gap.
- **No conformance claim yet.** No code exists. "Design meets" means the specification satisfies the criterion; it becomes "verified" only after the test named in the last column passes. A formal conformance report is a v1 (production) deliverable.
- **Scope.** MVP (hackathon): Lens Studio Preview with mouse, keyboard camera and optional voice. v1 (production): SPECS hardware in Indian classrooms, Indic languages, institutional procurement.

---

## 1. Adapting WCAG to an additive see-through display

| Web concept | AR equivalent used here |
|---|---|
| Contrast against a page background | Light added over the room. `#000000` is the transparent background and is never used for text or panels; every token has a channel ≥ 128 and text is full-emission white ([DESIGN_SYSTEM](DESIGN_SYSTEM.md) Section 3) |
| Target size in CSS pixels | Target size in degrees of visual angle: a 3.0 cm button at 76.2 cm and a 4.0 cm puck at 101.2 cm both subtend 2.26° |
| Keyboard focus | Pointer hover (IK hover ring in emerald) in Preview and on device |
| Screen reader | Not available to Lenses. Gaps are listed honestly in Section 2 with the v1 plan |
| Viewport | The 32° × 26° design envelope ([DESIGN_SYSTEM](DESIGN_SYSTEM.md) Section 2); active content ≤ 40% of it |

---

## 2. WCAG 2.2 Level A and AA checklist (adapted)

Status values: **Design meets** · **Partial** · **Gap (v1)** · **N/A**.

| SC | Requirement (short) | How EigenField addresses it | Status | Verified by |
|---|---|---|---|---|
| 1.1.1 Non-text content | Text alternative for non-text content | Every button has a visible text label; icons are never the only label; pucks carry "+"/"−" and "A"/"B" glyphs | Design meets | Milestone 05 capture review |
| 1.2.2 Captions (prerecorded) | Captions for video audio | The submission video ships with YouTube captions from the narration script | Design meets | Milestone 10 upload checklist |
| 1.3.1 Info and relationships | Structure conveyed, not only shown | Readouts sit on the object they describe; deck groups instruments left and actions right | Design meets | `scene-graphql` parent check |
| 1.3.3 Sensory characteristics | Instructions not only by shape, position or sound | Out-of-view guidance is an arrow and a chime; hints name the object ("Drag the wheel") | Design meets | `Scenario5_OutOfFovAudioArrow` |
| 1.4.1 Use of colour | Colour is not the only cue | See Section 5: every colour pair has a shape, glyph or text twin | Design meets | Milestone 09 colour-vision review |
| 1.4.3 Contrast (minimum) | 4.5:1 text contrast | Adapted: full-emission white text, `textSize` ≥ 28, no dimmed text except inactive labels at 55% white (effective channel 140) | Partial (no ratio is defined against a real room) | Milestone 09 captures against the Preview's light and dark environments |
| 1.4.4 Resize text | Text scalable to 200% | MVP: fixed sizes 28–44. v1: "Large text" setting raising every token by one step (max 44) | Gap (v1) | v1 test plan |
| 1.4.11 Non-text contrast | Controls and graphics distinguishable | Targets at full emission; nodal lines and grains full emerald or white | Design meets | Milestone 09 captures |
| 1.4.13 Content on hover | Hover content dismissible and persistent | Hover only brightens a ring or a detent tick; no hover-only information | Design meets | Manual Preview check |
| 2.1.1 Keyboard | All functions without a pointer gesture path | Adapted: every function works with one pointer (mouse = one-hand pinch) `[S11]`; voice is optional | Design meets | `Scenario4_VoiceAndButtonParity` |
| 2.2.1 Timing adjustable | User can turn off or extend time limits | Challenges have a 30 s timer for stars; the same tasks remain available untimed in the instrument states, and a challenge can be restarted at any time. v1 adds an "Untimed challenges" setting | Partial | [UI_SPEC](UI_SPEC.md) Section 5 |
| 2.2.2 Pause, stop, hide | Moving content can be paused | The moving surface is the lesson itself; Reset Field stops a sweep and returns to a still default. v1 adds a "Pause view" control under `F-07` | Partial | v1 test plan |
| 2.3.1 Three flashes | No more than 3 flashes per second | See Section 3: the fastest repeating change is 0.75 Hz; coral faults are rate-limited to 1 per second | Design meets | Section 3 analysis + Milestone 09 frame review |
| 2.4.7 Focus visible | Focus indicator visible | IK hover ring (emerald) on pucks and probe; UIKit hover state on buttons | Design meets | Manual Preview check |
| 2.4.11 Focus not obscured (minimum) | Focused item not hidden | The deck never overlaps the field in view (0.0% overlap, *derived*); badges sit beside, not over, targets | Design meets | Coverage calculation in [UI_SPEC](UI_SPEC.md) Section 8 |
| 2.5.1 Pointer gestures | No multipoint or path gestures required | One pointer only; no two-hand gesture in the MVP (two-hand cannot be shown in Preview) `[S11]` | Design meets | `Scenario2_MultipoleDragStreamlines` |
| 2.5.2 Pointer cancellation | Activation on up-event, cancellable | Commit on trigger up; moving off before release cancels (`motion.press`) | Design meets | Milestone 05 manual check |
| 2.5.3 Label in name | Spoken name contains the visible label | "Sweep" in "Sweep Mode", "Flip" in "Flip Polarity", "Reset" in "Reset Field", "Start" in "Start Challenge"; "Recalibrate" is accepted as a voice phrase | Design meets | `Scenario4_VoiceAndButtonParity` |
| 2.5.4 Motion actuation | No function only by device motion | Nothing is triggered by head motion; the out-of-view arrow only informs | Design meets | - |
| 2.5.7 Dragging movements | Single-pointer alternative to dragging | Frequency: Sweep Mode, voice and detents give non-drag routes. Pucks: dragging is required in the MVP; v1 adds tap-to-place (select a puck, then pinch a spot in the field region) | Partial (pucks) | v1 test plan |
| 2.5.8 Target size (minimum) | ≥ 24 × 24 CSS px or spaced | Adapted: buttons ≥ 3.0 cm, pucks Ø 4.0 cm, probe Ø 3.0 cm; gap ≥ 1.5 cm (the IK fingertip tolerance) | Design meets | `scene-graphql` size check |
| 3.1.1 Language of page | Language identified | One locale per session; MVP English; v1 locale setting (LOCALIZATION) | Design meets | - |
| 3.2.1 / 3.2.2 On focus, on input | No unexpected context change | Hover never changes state; instrument changes happen only on press | Design meets | - |
| 3.2.3 Consistent navigation | Same controls in the same place | The eight deck buttons never move; out-of-scope buttons go inactive instead of disappearing | Design meets | [UI_SPEC](UI_SPEC.md) Section 2.3 |
| 3.2.6 Consistent help | Help in a consistent location | Hints always appear 2.0 cm above the object they concern; scope messages always in the deck readout | Design meets | - |
| 3.3.1 Error identification | Errors described in text | Collision, overshoot and out-of-scope states each show a short text line ([UI_SPEC](UI_SPEC.md) Section 6) | Design meets | Milestone 05 manual check |
| 3.3.8 Accessible authentication | No cognitive test to log in | No login of any kind | N/A | - |
| 4.1.2 Name, role, value | Exposed to assistive technology | Lenses expose no accessibility tree | Gap (v1: spoken badge, below) | - |
| 4.1.3 Status messages | Status announced without focus | Status is visual and audible (chord, chime); not announced by assistive technology | Gap (v1) | - |

---

## 3. Photosensitivity (SC 2.3.1)

SC 2.3.1 allows no more than three flashes in any one-second period unless the flash is below the general and red flash thresholds `[S340]`. Every time-varying luminance source in the lens:

| Source | Rate | Assessment |
|---|---|---|
| Strobe view of the plate and tank | 0.75 Hz on screen (ledger `frame_budget.strobe`) | 0.75 changes per second, well below 3. It is also a spatial wave pattern, not a full-field flash |
| Raw audio-frequency motion (what we do *not* show) | 494.5 Hz sampled at 45 FPS would alias to arbitrary rates up to the 22.5 Hz display Nyquist | Avoided by design: the strobe view removes aliasing for physics reasons and for this safety reason |
| Coral fault ring | 300 ms, at most once per second | ≤ 1 flash per second; coral is a saturated red, so the rate limit also covers the red-flash rule |
| Out-of-view arrow | Static while shown; 1° hysteresis and a 0.35 s spring fade | Cannot flicker at the threshold |
| Detent snap, reveals, banners | Spring motion, no on/off flashing | No flash |
| Grains settling | Continuous motion of small dots | Not a flash |

The photosensitivity check in Milestone 09 steps through a 10 s Preview capture of each state frame by frame and counts luminance reversals of large areas. The design target is zero sources above 1 per second.

---

## 4. Motion and vestibular comfort

- Content is world-anchored; the lens never moves the camera or the bench. The only camera-relative object is the 2.0 cm out-of-view arrow (`F-07`).
- Only one instrument animates at a time. Nothing outside the physics loops: no pulsing reticle, no breathing glow ([DESIGN_SYSTEM](DESIGN_SYSTEM.md) Section 7).
- The 0.75 Hz strobe is the lesson's slowest repeating motion; there is no slow full-field oscillation.
- v1 (production): a reduced-motion setting freezes the strobe at peak amplitude ("Still view") and replaces spring travel with cross-fades.

---

## 5. Colour vision

Cyan and amber differ along the blue–yellow axis, which red–green colour deficiency (the most common kind) preserves. No colour pair is ever the only cue:

| Meaning | Colour | Redundant cue |
|---|---|---|
| Puck A / +q / current out of the desk | Cyan `#00F0FF` | "+" glyph, letter "A", left default position |
| Puck B / −q / current into the desk | Amber `#FFAA00` | "−" glyph, letter "B", right default position |
| Wave crest vs trough | Cyan vs amber | Raised vs lowered surface geometry |
| Nodal line vs plate | Emerald `#00FF88` vs white outline | Continuous stroke vs boundary; lock shown as a number ("Lock 93%") |
| Locked vs free grain | Emerald vs white | Lock percentage readout |
| Earned vs unearned star | Emerald ★ vs white ☆ | Filled vs outline glyph |
| Fault | Coral `#FF3355` | Sound tick and a text line on first occurrence |
| Out of view | Amber chevron | Chevron shape, direction and spatial chime |

Cyan and emerald differ mostly in the blue channel and can look alike to some viewers; they never encode a contrast with each other in the same object. Milestone 09 runs a protan, deutan and tritan simulation over the five state captures and checks that every row above is still distinguishable.

---

## 6. Voice and button parity (`F-05`, `R-05`)

- Five voice commands, each with a visible button twin that calls the same handler: "Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field", "Start Challenge" ([UI_SPEC](UI_SPEC.md) Section 2.4).
- Voice is never required: it may not work in Preview `[S11]`, it fails in noisy labs, and it excludes learners with speech impairments. When ASR is unavailable the lens says so once and continues (state E1).
- Visible labels are contained in the voice phrases (SC 2.5.3), so reading a label aloud works.
- `Scenario4_VoiceAndButtonParity` asserts identical state changes for each pair. LEAF presses buttons, not voice.

---

## 7. Motor access and seated use

- **One hand, low.** Every task uses one pointer. On device the bench (101 cm from the eyes) is beyond seated reach, so pucks use far-field ray pinch with the hand resting low; in Preview the mouse is the pinch (ledger `layout.reach_note`).
- **Shoulder load (model estimate, not a measurement).** Tabletop low pinch 10.1% MVC, below Rohmert's 15% threshold, versus eye-level mid-air 36.9% MVC with about 111 s endurance (male reference; female 8.8% vs 32.5%) `[S325]` `[S328]`. The < 15% "unbounded endurance" assumption is contested `[S326]`, so %MVC is reported as the primary number.
- **Tremor.** The One-Euro filter attenuates 10 Hz tremor at rest to 0.119 of its amplitude (−18.5 dB). It adds lag that grows with speed: 0.06 cm at 0.5 cm/s, 1.59 cm at 60 cm/s `[S327]`. It is not "zero lag".
- **Targets.** Buttons ≥ 3.0 cm, pucks Ø 4.0 cm, gaps ≥ 1.5 cm; hard-sphere contact stops pucks without punishing the learner.
- **Seated and wheelchair users.** Calibration anchors the bench relative to the current head position (35 cm below and 95 cm ahead), so a seated learner gets a bench at their own height. "Recalibrate" re-anchors at any time.
- **No time pressure outside challenges** (SC 2.2.1 row above).

---

## 8. Hearing

Every sound has a visual twin: chime ↔ arrow, contact tick ↔ coral ring, lock chord ↔ stars and banner, detent click ↔ brightened tick. The plate's sonification is a reinforcement, never the only signal. The video carries captions.

---

## 9. Cognitive load and low literacy

- Badges are at most 12 words, in plain present tense, placed on the object (`M-04`).
- One primary action per state; at most eight controls, always in the same place.
- Honesty labels prevent false beliefs ("Strobe view (slowed)", "Model plate: real plates differ by >10%").
- Numbers always carry units and one format per quantity.
- v1 (production): Indic-language strings (LOCALIZATION) and a spoken badge.

---

## 10. Low vision

- `textSize` floor 28, upright text only, full-emission white.
- Deck text is foreshortened to 0.72 by the deck's tilt (*derived*); Milestone 05 confirms legibility in a 1080p capture and raises the size before shortening copy.
- v1 (production): "Large text" (one size step up); a spoken explainer badge using an on-device text-to-speech path if one is available. `Verify:` v1 checks whether Lens Studio's text-to-speech runs on device without sending text off-device; if it does not, the feature waits, because `ADR-0005-A1` keeps all processing on device.

---

## 11. Indian law and guidelines (v1 institutions)

The MVP is a hackathon Lens and makes no regulatory claim. For v1 pilots with Indian universities and colleges the following apply:

| Instrument | What it asks | How v1 meets it |
|---|---|---|
| Rights of Persons with Disabilities Act, 2016 - Section 16 (duties of educational institutions) | Inclusive education and reasonable accommodation in funded or recognised institutions | Every lab task is possible seated, with one hand, without voice and without colour discrimination; instructors can run the same lesson on a laptop Preview or the web twin |
| RPwD Act Section 40, Section 42 and Section 46 (accessibility standards, access to ICT, time limit for service providers) | ICT content in accessible formats; services built to the notified standards | Accessibility statement and conformance report shipped with every institutional release |
| RPwD Rules, 2017 (Rule 15) and GIGW 3.0 (https://guidelines.india.gov.in/) | Government websites and apps follow GIGW | The web twin (`F-08.2`) and any institutional portal target WCAG 2.1 AA, which GIGW 3.0 builds on; the Lens follows the adapted checklist above |
| IS 17802 (Parts 1 and 2, 2021) - accessibility of ICT products and services | Requirements and conformance assessment for ICT procurement | Conformance report against IS 17802 Part 1 for the web twin; the Lens reports against the adapted WCAG mapping with its gaps listed |

Owner of the v1 conformance report: Lead Spatial UI Engineer with the institutional pilot lead (see [COMPLIANCE](../06-security-compliance/COMPLIANCE.md)).

---

## 12. Verification plan

| Check | When | Tool | Pass condition |
|---|---|---|---|
| Voice/button parity | every LEAF run | `Scenario4_VoiceAndButtonParity` via `RunAndCollectLogsTool` | `PASSED` |
| Out-of-view arrow + chime | every LEAF run | `Scenario5_OutOfFovAudioArrow` | `PASSED`, arrow hidden within 0.5 s |
| Target sizes and gaps | Milestone 07 | `scene-graphql` | All sizes as in [UI_SPEC](UI_SPEC.md) Section 2 |
| Legibility | Milestone 05, Milestone 09 | `CaptureRuntimeViewTool` 1080p | Every label readable at 100% zoom |
| Flash count | Milestone 09 | Frame-by-frame review of 10 s captures | No large-area reversal faster than 1 per second |
| Colour vision | Milestone 09 | Protan, deutan, tritan simulation of captures | Every pair in Section 5 distinguishable |
| Captions | Milestone 10 | YouTube caption track | Present and matching the narration |
