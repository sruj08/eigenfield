# Design System - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Lead Spatial UI Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [UI_SPEC](UI_SPEC.md) · [ACCESSIBILITY](ACCESSIBILITY.md) · LOCALIZATION · [Science Ledger JSON](../../.planning/SCIENCE_CONSTANTS.json)

---

## 0. Scope and sources

This file defines the tokens and rules every Lens script, every UIKit control and every video frame must use. Geometry comes from the brief (Section 7) and the science ledger; numbers marked *derived* were computed from the ledger's layout block with the viewing geometry (camera at the origin, gaze pitch −20.22°, bench centre 101.24 cm away). Platform rules come from the Learn AR with SPECS skill pack `[S10]` `[S11]` and the UIKit 4.0 contract (`research/00-source/track1_ls_clad_uikit_4_0.md`) `[S29]`.

| Scope | What this file covers |
|---|---|
| MVP (hackathon) | English, Lens Studio Preview with the additive look simulated, mouse as one-hand pinch, buttons for every voice command |
| v1 (production) | Same tokens on SPECS hardware; Indic fonts and longer strings (see LOCALIZATION); far-field ray pinch with the hand resting low |

---

## 1. Principles

Five principles, each with the rule that makes it testable. They translate the Apple fluid-interface guidance (response, interruptibility, springs, restraint) to an additive, see-through display.

| # | Principle | Rule that enforces it | Check |
|---|---|---|---|
| P1 | **The experiment is the interface.** The bright thing on screen is always the physics: field lines, the wave surface, the plate and its sand. Chrome stays quiet. | One bright element per state; the Control Deck uses white text and the System3 frame only, with no extra glowing backing, no gradient, no bloom halo. | Screenshot review in Milestone 09: the instrument has more emitting pixels than the deck. |
| P2 | **Information sits on the thing it describes** `[S10]`. | Readouts live on the puck, the paddlewheel, the plate edge or the challenge object; the deck shows only the frequency it controls. Nothing is head-locked except the small out-of-view arrow (`F-07`). | `scene-graphql`: no text node parented to the camera other than `OutOfFovArrow`. |
| P3 | **Honest by default.** Every simplification the learner could mistake for reality is labelled in the scene. | The four honesty labels in Section 9 are mandatory; the Stand-In says it is a stand-in (`F-01`, `R-01`). | LEAF `Scenario1_StandInCalibration` reads the button label; Milestone 09 greps the label strings. |
| P4 | **Respond on press, settle with a spring, never lock input.** | Highlight on trigger start; commit on trigger up; every animation is a critically damped spring that starts from the current on-screen value and can be grabbed mid-flight. | Section 7 tokens; manual check in Preview: grab the slider during a detent snap and it follows the cursor at once. |
| P5 | **Hands low, eyes on the bench.** | All targets sit on or near the desk plane; the deck is 6.11° below gaze; nothing asks for a raised arm. Model estimate: tabletop low pinch 10.1% MVC vs eye-level mid-air 36.9% MVC (male reference) `[S325]` `[S328]`. | Layout coordinates in [UI_SPEC](UI_SPEC.md); shoulder numbers are model estimates, never measurements. |

What we deliberately do not do: floating 2D panels, dark or opaque backing cards, gradient text, emoji icons, looping "breathing" glows, pulsing reticles, decorative particles, uppercase tracked labels, exclamation marks, invented metrics.

---

## 2. Optical envelope (stated once)

Snap's design rules give the SPECS view as about 37° tall × 32° wide, while the same document's usable-area table implies about 21–27° tall × about 38° wide `[S10]`. The two statements disagree, so the design envelope is their intersection: **32° wide × 26° tall**, with a puck counted as out of view beyond **±16° horizontal or ±13° vertical** (ledger `fov`, `layout.out_of_fov_thresholds_deg`). The 2026 consumer SPECS is rated 51° diagonal `[S324]`; designing for the smaller envelope keeps the lesson usable on both. Every other document refers to this envelope and does not repeat the derivation.

| Element | Size | Distance from eyes | Angular extent (ledger or *derived*) | Share of envelope (*derived*) |
|---|---|---|---|---|
| Field region (Field Lines, Wave Tank) | 40 × 30 cm | 101.2 cm (centre) | 25.9° × 6.0° | 16.3% |
| Chladni plate | 24 × 24 cm | 101.2 cm | 15.2° × 4.8° | 7.8% |
| Control Deck | 36 × 7 cm, tilted 20° | 76.2 cm | 26.7° wide, 4.3° to 8.1° below gaze (centre 6.11°) | 12.2% |
| Explainer badge | 16 × 3 cm upright | 106.6 cm | at (+7.6°, +3.2°) from gaze | 1.6% |
| Desk stand-in | 80 × 60 cm wireframe | - | 57.4° wide, exceeds the view by design | outline only, not counted |

Active content per state stays at or below **40% of the envelope** (`F-07`, `US-05`): Field Lines and Wave Tank states 29.9%, Chladni Plate state 21.5%, pre-calibration 5.3% (*derived*, union of field or plate, deck and badge). The deck and the field region never overlap in view (0.0%), matching the ledger's `occludes_field: false`.

---

## 3. Colour tokens

On an additive waveguide a pixel can only add light. `#000000` adds nothing and renders transparent, so it is never used for panels, text or outlines; it is only the background. Every visible token therefore has at least one channel at or above 128 (`R-02`).

| Token | Hex | Max channel | Meaning (always the same meaning) | Shape and label redundancy |
|---|---|---|---|---|
| `color.background` | `#000000` | 0 | Background only; renders transparent; never used for panels or text | - |
| `color.cyan` (Electric Cyan) | `#00F0FF` | 255 | Puck A, +q, current out of the desk, wave crests, Stand-In reticle | Puck A carries a "+" glyph and the letter "A"; crests are raised geometry |
| `color.amber` (Solar Amber) | `#FFAA00` | 255 | Puck B, −q, current into the desk, wave troughs, out-of-view arrow | Puck B carries a "−" glyph and "B"; troughs are lowered geometry; the arrow is a chevron |
| `color.emerald` (Luminous Emerald) | `#00FF88` | 255 | Nodal lines, locked grains, earned stars, hover rings, the 14 resonance ticks | Nodal lines are continuous strokes; earned stars are filled; unearned stars are outlines |
| `color.white` (Crisp White) | `#FFFFFF` | 255 | All text, numeric readouts, unlocked grains, deck labels | - |
| `color.coral` (Coral Fault) | `#FF3355` | 255 | Hard-sphere contact, invalid action, nothing else | Always paired with a sound tick and, on first occurrence, a short text line |

Opacity rules:

1. Text and interactive targets render at full opacity, so their effective colour keeps the ≥ 128 channel rule.
2. Context geometry that must not compete (the desk wireframe at 35%, inactive-control labels at 55%) may be dimmer. Inactive labels at 55% of white keep an effective channel of 140.
3. No colour is ever mixed from two hues into a gradient on chrome. Inside the physics the wave surface interpolates crest cyan to trough amber through transparent at zero height, which is the data, not decoration.

"Light" and "dark" modes do not exist on this display. In a bright room the same tokens are already at full emission; the remedy for washout is placement against a plain desk, not a second palette.

Colour-vision note: cyan against amber separates along the blue–yellow axis that red–green colour deficiency preserves. Cyan against emerald differs mostly in blue, so the pair is never the only cue: nodal lines are strokes, grains are dots, and pucks carry glyphs. [ACCESSIBILITY](ACCESSIBILITY.md) Section 5 has the full pairing table.

---

## 4. Typography

Lens text is rendered as signed-distance-field glyphs. UIKit's `ElementContent.textSize` is a font number, not centimetres, with a working range of about 28–48 `[S29]`. The design uses 28–44 only.

| Token | `textSize` | Use | Notes |
|---|---|---|---|
| `type.display` | 44 | Challenge completion banners ("Silent node held ★★★", "Beam on target ★★★", "NODAL LOCK ACHIEVED ★★★") | The brief's Challenge 3 banner is the only all-caps string in the lens: one hero moment, not a style |
| `type.headline` | 40 | Pre-calibration headline | One line |
| `type.title` | 36 | "Calibrate Tabletop (Stand-In)" button label; challenge title on its object | - |
| `type.body` | 32 | Explainer badge (≤ 12 words, `M-04`, `API-05`); numeric readouts (frequency, R, S, lock fraction, timer) | Readouts use tabular figures |
| `type.label` | 28 | Deck button labels, honesty labels, one-line hints, probe readout | Floor for all text |

Rules:

- **Floor 28.** Deck text is seen 43.7° off the deck's normal, so it is foreshortened to 0.72 of its height (*derived*); 28 is therefore the minimum on the deck, and Milestone 05 confirms legibility in a 1080p Preview capture (`CaptureRuntimeViewTool`). If a label fails, raise it to 32 before shortening the words.
- **Upright text.** Badges and labels stand upright on the bench and turn about the vertical axis only to face the camera. Text lying flat on the bench is not allowed: at a 20.2° grazing view it would be foreshortened to about a third.
- **Weights.** Regular for body and labels, Medium for titles and readouts. No heavier weight; hierarchy comes from size and colour.
- **Case and punctuation.** Sentence case everywhere except the completion banner. No exclamation marks. Short strings carry no trailing period.
- **Numbers.** Plate frequency always with one decimal and a thousands separator ("494.5 Hz", "1,978.0 Hz"); tank frequency as an integer ("3,430 Hz") followed by the wavelength ("λ 10.0 cm"); ratios to two decimals ("R 0.08", "S 0.96"); lock fraction as a percentage with no decimals ("Lock 93%"); timer as m:ss ("0:24"). A space separates value and unit. Readouts are right-aligned in a fixed-width text box so digits do not jitter if the font lacks tabular figures (`Verify:` Milestone 05 renders "1,111.1" and "8,888.8" and compares widths; fallback is the fixed-width box).
- **Fonts.** MVP uses the UIKit System3 default font: no font import, no licensing risk. v1 adds Noto Sans Devanagari, Tamil, Bengali and Telugu (SIL Open Font Licence) with line height raised from 1.2 to 1.4 for Indic scripts; Indic shaping in Lens text is a v1 verification item (see LOCALIZATION Section 5).
- **Glyphs.** "★ ☆ λ ± − ·" must render in the chosen font. `Verify:` Milestone 05 screenshot; fallback is ASCII ("3/3 stars", "lambda").

---

## 5. Spacing, targets and depth (centimetres)

One scene unit is one centimetre (`ADR-0001`). Layout snaps to a 0.5 cm grid.

| Token | Value | Rationale |
|---|---|---|
| `grid` | 0.5 cm | All deck offsets and sizes are multiples of 0.5 cm |
| `gap.min` | 1.5 cm | Equals the IK fingertip tolerance (~1.5 cm) `[S28]`: a fingertip error of that size cannot reach a neighbour |
| `target.button` | ≥ 3.0 cm on the short side | 2.26° at the deck's 76.2 cm (*derived*) |
| `target.puck` | Ø 4.0 cm × 2.0 cm torus | 2.26° at the bench's 101.2 cm (*derived*): a puck and a deck button look the same size |
| `target.probe` | Ø 3.0 cm paddlewheel | Same target floor as buttons |
| `pitch.min` | ≥ 1.5 × the target size along the adjacency axis | Buttons in a row: 3.0 cm wide at 4.5 cm centre pitch (gap 1.5 cm) |
| `pitch.deckRows` | 4.0 cm (exception) | The 36 × 7 cm deck fixed by the ledger cannot hold two 3.0 cm rows at 4.5 cm; see the note below |
| `layer.z` | +0.08 cm per stacked layer on +Z | Prevents depth-buffer fighting between coplanar UIKit surfaces `[S29]` |
| `badge.offset` | 2.0 cm above the object it describes | Keeps text off the geometry |
| `hardSphere` | 4.0 cm centre separation | Pucks touch, never overlap (`F-02.1`) |

**Deck row exception (recorded, not hidden).** Two 3.0 cm rows at 1.5× pitch need 7.5 cm of deck depth; the ledger's deck is 7.0 cm. The rows therefore sit at 4.0 cm pitch (1.0 cm gap). Because IK selects the closest interactable, a pointing error is resolved correctly up to half the pitch, 2.0 cm, which still exceeds the 1.5 cm fingertip tolerance. The upper row's only grab target is the slider thumb (or the field-mode switch), so the conflict exists only directly under the thumb. If Milestone 05 sees mis-selections in Preview, the fix is a 7.5 cm deck, which the *derived* sightline check shows still clears the field (top edge 2.48 cm vs sightline 3.58 cm); that change belongs to the lead architect because it edits a ledger value.

**Depth stack on the deck.** Frame at Z 0 → row backings +0.08 cm → controls +0.16 cm → text and icons +0.24 cm. Following the UIKit contract, the +Z is set once on the node that begins each stacked layer and Flex/Grid layout keeps it; positions are never set absolutely except that Z offset.

---

## 6. Components

### 6.1 UIKit 4.0 (`"System3"` theme) - the only UI controls

| Component | UIKit module (after `UIKit.lspkg/Scripts/`) | Where | Variant |
|---|---|---|---|
| `Frame` | `Components/Frame/Frame` | `ControlDeckFrame`, 36 × 7 cm inner size | Default System3 frame; set `innerSize` in `onInitialized` |
| `Button` | `Components/Button/Button` | `CalibrateStandInButton`, eight deck buttons | `setVariant({theme: "System3", shape, style})` before `initialize()`; Calibrate = `Capsule`/`Primary`; deck buttons = `Rectangle`, `Primary` for the selected instrument and the state's main action, `Secondary` otherwise |
| `ToggleGroup` | `Components/Toggle/ToggleGroup` | Field / Tank / Plate | Exactly one selected |
| `Slider` | `Components/Slider/…` | `FrequencySlider`, logarithmic mapping done in `FrequencySliceController` | Track 25.5 cm, thumb hit area ≥ 3.0 cm |
| `Switch` | `Components/Switch/Switch` | `FieldModeSwitch` (E ↔ B, `F-03.1`) | Shown only in Field Lines |
| `FlexLayout` / `FlexItem` | `Components/Layout2D/Flex/…` | Deck column → two rows | `gap` 1.5 cm; never absolute positions |
| `VisibilityGroup` | `Utility/VisibilityGroup` | Hints, scoped controls | Fades use the motion tokens below |

Deprecated or removed UIKit names (`RectangleButton`, `CapsuleButton`, `BackPlate`, `Components/Layout/*`, System 2.0 styles) are not used. On Lens Studio 5.23.2 the pre-4.0 package line is used through the Milestone 02 rename map (`ADR-0002-A1`); the design does not change.

### 6.2 Procedural components (MeshBuilder + `SimpleVertexBaseColor.lspkg`, UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`)

| Component | Geometry | Colour use |
|---|---|---|
| Puck A / Puck B (`F-02`) | Ø 4.0 × 2.0 cm torus with a Vernier ring (millimetre ticks) | Cyan / amber; glyph "+"/"−" and letter "A"/"B" on top |
| Field ribbons (`F-03`) | ≤ 32 lines × 24 RK4 steps, 1,536 vertices | Each line takes the colour of the puck it was seeded from (cyan from A, amber from B), at full emission |
| Paddlewheel probe (`F-03.1`) | Ø 3.0 cm, four vanes | White; vanes rotate only when the analytic curl is non-zero |
| Wave surface (`F-03.2`) | 64 × 48 vertices over 40 × 30 cm | Crest cyan, trough amber, transparent at zero |
| Double-slit baffle (`F-03.3`) | 40 × 4 × 1 cm wall, slits at x = ±6 cm, 3 cm wide | White outline |
| Chladni plate (`F-04`) | 32 × 32 vertices over 24 × 24 cm | White plate outline, emerald nodal contours |
| Grains (`F-04.1`) | 600 quads | White when free, emerald when locked (\|W\| < 0.10) |
| Collector ring, levitation droplet (`F-05.1`) | Ø 3.0 cm ring; Ø 1.2 cm droplet | White; emerald when the star threshold is met |
| Out-of-view arrow (`F-06`) | 2.0 cm chevron | Amber |

Icons on buttons come only from the UIKit icon selector or a text glyph, never a hand-typed asset path (UIKit rule 10). If no suitable icon exists, the button carries its text label alone.

---

## 7. Motion tokens

All motion is a critically damped spring unless it is the physics itself. A spring has no fixed duration; with damping ratio ζ = 1 and response T = 0.35 s (ω = 2π/T = 17.95 rad/s) it settles to 5% in 0.26 s, 1% in 0.37 s and 0.1% in 0.51 s (*derived*).

Exact per-step update (frame-rate independent, run on the fixed 60 Hz simulation step, `dt = 1/60 s`), with `x` = current − target and `v` = velocity:

```text
k  = v + ω·x
x' = (x + k·dt) · e^(−ω·dt)
v' = (v − ω·k·dt) · e^(−ω·dt)
```

| Token | Spec | Used by |
|---|---|---|
| `motion.spring` | ζ = 1.0, response 0.35 s, starts from the current presentation value, keeps velocity when retargeted | Every reveal, dock and snap |
| `motion.detent` | `motion.spring` toward the exact mode frequency when the slider is released within ±2% of a mode (`F-04.2`); the nearest mode by frequency ratio wins where two windows overlap | `FrequencySliceController` |
| `motion.press` | Highlight on trigger start with no delay; commit on trigger up; moving off the target before release cancels | All buttons (UIKit states) |
| `motion.interrupt` | Grabbing a control or puck during any animation stops the animation and tracks the pointer 1:1 from where it was grabbed | Slider during detent or sweep; pucks during a reset |
| `motion.dock` | The Calibrate button travels on `motion.spring` from world (0, −28, −78) to its deck slot; the same path is used in reverse if recalibration starts | `F-01` |
| `motion.reveal` | Opacity 0 → 1 with a 0.5 cm rise from the object it belongs to; exits retrace the same path with response 0.25 s | Badges, hints, stars |
| `motion.rubberband` | Overshoot past a bound follows `o·d·c / (d + c·|o|)` with c = 0.55; d = 1.0 cm for pucks at the field edge, d = 0.75 cm for the slider thumb; the stored value stays clamped and the visual springs back on release | Bounds, slider ends |
| `motion.strobe` | Physics display oscillation at 0.75 Hz on screen (ledger `frame_budget.strobe`), labelled "Strobe view (slowed)" | Wave Tank, Chladni Plate |
| `motion.sweep` | 12 s across the band, 1.5 s dwell at each of the 14 plate resonances (`F-05.2`); stops at once when the slider is grabbed | Sweep Mode |
| `motion.fault` | Coral ring for 300 ms, at most once per second | Hard-sphere contact, invalid action |

No looping motion exists outside the physics: the pre-calibration reticle is static, nothing pulses, nothing breathes. A reduced-motion setting is a v1 item (see [ACCESSIBILITY](ACCESSIBILITY.md) Section 4).

---

## 8. Sound tokens

Format for every lens asset: 48 kHz, 16-bit, mono, peak −3 dBFS (ledger `audio.format`), played through `AudioComponent` with `Audio.PlaybackMode.LowLatency` set inside `OnStartEvent` (`R-03`). The lens plays the plate's own mode frequencies; no "healing" or "Solfeggio" frequencies are used, and no health effect is ever claimed (ledger `audio.rejected`).

| Token | Content | Trigger | Rule |
|---|---|---|---|
| `sound.plateModes` | 14 loops, one per in-range mode, files `Assets/Audio/plate_mode_<n>_<m>.wav` (for example (2,3) at 494.5 Hz, 989 cycles in 2.0 s) | Chladni Plate active | Cross-faded by each mode's Lorentzian gain at the current drive frequency |
| `sound.lockChord` | Locked mode frequency × (1, 5/4, 3/2, 2); for (2,3): 494.5, 618.1, 741.8, 989.0 Hz | Lock fraction crosses the ★ threshold; challenge complete | Once per lock, never looped |
| `sound.detent` | Short click | Slider snaps to a mode | Fires on the same frame as the snap starts |
| `sound.contact` | Short tick | Hard-sphere contact | Same frame and same rate limit as `motion.fault` |
| `sound.chime` | Short two-note chime, spatialised at the puck's position | A puck leaves the envelope (`F-06`) | Once per exit; repeats at most every 3 s while the puck stays out |

The Wave Tank is visual only in the MVP: sustained tones at 1–8 kHz are fatiguing, and the tank's lesson is the pattern, not the pitch. The video master is normalised to −14 LUFS (ITU-R BS.1770 measurement) `[S337]`.

Every sound has a visual twin (arrow, coral ring, stars), and every visual alert works with the sound muted.

---

## 9. Voice and tone, and the honesty labels

Voice: a calm lab partner. Present tense, plain words, numbers with units, at most 12 words per badge (`M-04`). Specific beats safe: "Sand gathers where the plate stays still" rather than "Great job".

Honesty labels are fixed strings, placed on the object they qualify, always visible while that object is active:

| Label (exact copy) | Placed on | Why |
|---|---|---|
| "Strobe view (slowed)" | Wave Tank surface edge; Chladni plate edge | A 494.5 Hz oscillation sampled at 45 FPS aliases (display Nyquist 22.5 Hz); the surface shows a 0.75 Hz stroboscopic view (ledger `frame_budget`) |
| "Model plate: real plates differ by >10%" | Chladni plate edge | Ideal cosine-basis modes; driven plates shift and mix (ledger `chladni.model_caveat`) `[S329]` |
| "Levitation: audible-band analogue of 40 kHz levitators" | Levitation droplet (Challenge 1) | Real levitators use 40 kHz ultrasound; ours runs at 1,715 Hz `[S331]` |
| "Heavy grains go to nodes; fine powder goes to antinodes" | Chladni plate, below the lock readout | We model heavy grains; very fine powders gather at antinodes because of air currents `[S330]` |
| "Baffle reflections ignored" | Double-slit baffle (`F-03.3`) | Huygens–Fresnel slits without wall reflections (ledger `challenge_2_double_slit.model`) |
| "Calibrate Tabletop (Stand-In)" | Pre-calibration button | Preview has no desk detection `[S11]` |

Copy rules: no hype words, no exclamation marks, sentence case, no trailing period on short strings, one number format per quantity (Section 4).

---

## 10. Signature detail

**The resonance ruler.** On the plate's frequency slider, 14 small emerald ticks mark the plate's in-range mode frequencies (190.2 Hz to 1,978.0 Hz). They are the only decoration on the deck, they are true data (the plate's spectrum drawn on the control that explores it), and they show the learner where the detents are before any sweep. In Wave Tank mode the ruler is absent because the tank has no resonances.

---

## 11. Do and don't

| Do | Don't |
|---|---|
| Put the readout on the puck, the probe or the plate edge | Float a 2D panel in front of the face |
| Keep the deck below every sightline to the field | Place controls where the hand must rise to eye level |
| Use one primary action per state | Add a second highlighted button to "help" |
| Label every simplification in the scene | Present the model plate or the levitation as a measurement |
| Use `motion.spring` for every transition | Use fixed-duration tweens, bounce, or looping glows |
| Pair every voice command with a visible button (`R-05`) | Ship a voice-only action |
