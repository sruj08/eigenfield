# ADR-0001: Lens Studio SPECS Project, Centimetre World and World-Anchored Bench
> Project: EigenField CymaticForge Sandbox · Owner: Principal Spatial Systems Architect · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](../ARCHITECTURE.md) · ADR-0000 · [ADR-0002](ADR-0002-sik-bimanual-spatial-interaction.md)

## Status

- **State:** Accepted (amended by A1)
- **Date:** 2026-11-23 (accepted) · 2026-11-24 (Amendment A1)
- **Governs:** `F-01`, `F-06`, `F-07` · `US-01`, `US-04`, `US-05` · `E-01` · `API-01` · `R-01`, `R-02`

## Context and Problem Statement

EigenField must run in Lens Studio Preview for the judges' video and stay faithful to SPECS hardware `[S11]` `[S321]`. Three facts shape the layout:

1. SPECS uses an additive see-through display. `#000000` renders transparent, so nothing may rely on a dark background, and the usable field of view is narrow `[S10]`.
2. Lens Studio world units are centimetres (1 unit = 1 cm), right-handed, with the camera looking down −Z. Authoring in metres shrinks a scene a hundredfold.
3. Preview cannot recognise a real desk from the webcam `[S11]`.

Where should the lab live in space, and how does it start in Preview?

## Decision Drivers

1. Physical scale: the Chladni plate is shown 1:1 (24 × 24 cm, the 1 mm aluminium plate of Tuan et al. `[S329]`).
2. Comfort: content placed 60–120 cm from the eyes and below eye level `[S10]`.
3. Honest Preview: an obvious stand-in instead of fake recognition (`R-01`).
4. Fit: active content inside the field-of-view envelope (`R-02`).

## Considered Options

1. **World-anchored centimetre bench at `(0, -35, -95)` with a "Calibrate Tabletop (Stand-In)" button** (chosen).
2. Head-locked 2D panel showing the physics.
3. Printed-marker or desk recognition with no stand-in.

## Decision Outcome

Chosen option 1. `EigenFieldRoot` is placed at world (0, −35, −95) cm when the learner presses the `UIKit.lspkg` `"System3"` button "Calibrate Tabletop (Stand-In)" at world (0, −28, −78) (`F-01`, `API-01`). On device (v1), `WorldQueryModule` hit testing replaces the stand-in, which stays available as an override `[S39]`.

### Consequences

- Positive: works in Preview with a mouse; content sits on a surface and is drawn at real scale; it passes `Scenario1_StandInCalibration` by construction.
- Positive: nothing is head-locked except the small out-of-view arrow (`F-07`).
- Negative: the bench centre is 101.2 cm from the eyes, beyond seated reach (about 70 cm). On device the pucks are moved with far-field ray pinch while the hand rests low; in Preview the mouse drives the same `Interactable` (C13).
- Negative: pucks can leave the narrow view, which needs the arrow and chime of `F-06`.

### Verification

- `scene-graphql` query: `EigenFieldRoot` world position (0, −35, −95) after calibration, within 0.01 cm (`Scenario1_StandInCalibration`).
- Ledger `layout`: field region and plate fit the envelope with a 2° margin; the desk intentionally does not.

## Pros and Cons of the Options

### Option 1: World-anchored bench with Stand-In (chosen)
- Good: real scale, comfortable distance, honest Preview path, no head-locked panels.
- Bad: requires out-of-view guidance; bench beyond direct reach.

### Option 2: Head-locked 2D panel
- Good: never leaves the view.
- Bad: a floating screen in front of the face, which the design rules reject `[S10]`; loses the 1:1 scale that motivates glasses.

### Option 3: Recognition without a stand-in
- Good: realistic on hardware.
- Bad: does not start in Preview `[S11]`, so the video and LEAF would fail.

---

## Amendment A1 (2026-11-24)

- **ID:** `ADR-0001-A1`
- **Change 1: frame rate.** The device target is **45 FPS (22.22 ms per frame)**, not 60 FPS. A SPECS Lens should hold 45 FPS `[S323]`. The worst single-instrument script budget is 2.15 ms (ledger `frame_budget`). These are budgets; Milestone 09 measures them on device.
- **Change 2: fixed simulation clock.** Physics runs on a **fixed 60 Hz clock** with an accumulator, independent of the render rate. At most **4 sub-steps** run per rendered frame; time beyond that is dropped, so the simulation slows on a long frame instead of catching up in a burst. Timed criteria (6 s grain lock, 30 s challenge, 1.0 s levitation hold) use simulation time. Details: [ARCHITECTURE](../ARCHITECTURE.md) Section 7.1.
- **Change 3: field-of-view envelope.** v1.0 used "37° × 32°" as exact. Snap's rules state about 37° tall × 32° wide, but the same document's usable-area table implies about 24–27° tall and about 38° wide `[S10]`. The design envelope is the intersection: **32° wide × 26° tall**; content is out of view when \|h\| > 16° or \|v\| > 13°. Consumer SPECS (2026) is rated 51° diagonal `[S324]`; the envelope stays conservative.
- **Change 4: sizes on the bench.** A 60 × 45 cm active area at this distance spans about 41° and does not fit. The active **field region is 40 × 30 cm** (25.9° × 6.0°), the **Chladni plate is 24 × 24 cm** (15.2° × 4.8°), and the **80 × 60 cm desk** (57.4° wide) is the stand-in surface, intentionally larger than the view.
- **Reason:** C2, C3, C4 and C13 in the brief's corrections register; ledger keys `frame_budget`, `fov`, `layout`.
- **Effect on code and tests:** `EigenFieldSession` implements the accumulator (Milestone 03); `MultipoleTokenController` clamps pucks to the 40 × 30 cm region (Milestone 04); `fov.ts` uses ±16° / ±13° (Milestone 06); `Scenario5_OutOfFovAudioArrow` places token A about 25° off-axis.
