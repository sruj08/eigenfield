---
doc: design-brief
status: approved
version: 2.0
last_updated: 2026-11-24
---

# Design brief: EigenField CymaticForge Sandbox

> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead with Lead Spatial UI Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [scope.md](scope.md) · [prd.md](prd.md) · [spec.md](spec.md) · [CLAD build script](CLAD_MCP_EXECUTION_SCRIPT.md) · [Project Brief](../docs/00-overview/PROJECT_BRIEF.md) · [Science ledger](../.planning/SCIENCE_CONSTANTS.json)

- **Hackathon:** *Learn AR with SPECS*, Round 2. Deadline Dec 7, 2026, 5:00 PM ET. Four equally weighted criteria: Design (a complete product, not a tech proof of concept), Technical Implementation (CLAD, Lens Studio, MCP), Innovation/Idea, and Presentation `[S321]`.
- **Every number below** comes from [`.planning/SCIENCE_CONSTANTS.json`](../.planning/SCIENCE_CONSTANTS.json), which `python -B scripts/verify_science.py` recomputes. Values the team did not choose explicitly are marked (default).

## The one spatial moment
In Challenge 3, a learner sits at a desk and sweeps the drive frequency of a real-size 24 × 24 cm aluminium Chladni plate lying on a virtual bench 101.2 cm in front of their eyes. At 494.5 Hz (the `(2,3)` mode), the slider snaps into its ±2% resonance detent, the plate rings at its true mode pitch, and within 6 seconds 600 glowing sand grains slide into place along the emerald nodal lines (`lock fraction ≥ 0.92` for 3 stars, badge `"NODAL LOCK ACHIEVED ★★★"`), while keeping hands low and eyes on the physical workspace `[S329]`.

Everything else in the Lens (Field Lines, Wave Tank, and two additional challenges) is the guided lesson loop that leads up to this moment and explains it: calibrate, explore with two glowing pucks, take a challenge, earn stars, read the ≤ 12-word explanation badge on the object, and try again.

## Why it belongs on glasses
- **Uses:** draws in the world, leaves your body free, and shares your view `[S10]`.
  - **Draws in the world:** the 24 × 24 cm plate, the two Ø 4.0 cm glowing pucks, and the 40 × 30 cm field lines sit on the desk at true 1:1 size. The 24 cm plate matches the 240 mm × 1 mm aluminium plate measured by Tuan et al., so its 14 modes between 100 and 2,000 Hz are real physical eigenfrequencies, not decoration `[S329]`.
  - **Leaves your body free:** the learner pinches and drags pucks with hands resting low near the desk instead of holding a phone or reaching up to an eye-level panel. Our static shoulder-load model estimates 10.1% MVC for a tabletop low pinch versus 36.9% MVC (~111 s endurance) for an arm raised to eye level (model estimate for a reference adult, not a measurement) `[S325]` `[S328]`.
  - **Shares your view:** the bench lies over the learner's physical desk inside the 32° wide × 26° tall view envelope, keeping at least 60% of the view clear.
- **Why it's better than the phone or laptop version:** a laptop simulation like PhET's *Wave Interference* is flat and mouse-bound `[S334]`. Here, the fields, waves, and vibrating plate sit in 3D space at real centimetre scale as you lean in, and the same two pucks drive all three instruments. Spatial ability predicts entry into and retention in STEM `[S333]`, and spatial training transfers with a mean effect of Hedges' *g* ≈ 0.47 across 217 studies `[S332]`.
- **The four habits, applied** `[S10]`:
  1. Information sits on the thing it's about: the frequency readout is on the Control Deck slider, the ≤ 12-word explainer badge sits right next to the active object, and nothing is head-locked except the small out-of-view perimeter arrow.
  2. Things show when needed: only one instrument runs at a time; the paddlewheel, double-slit baffle, and challenge targets appear only when their step needs them.
  3. A few big targets: two Ø 4.0 cm pucks and spaced Control Deck buttons (`≥ 1.5×` width apart for the `~1.5 cm` `InteractionKit.lspkg` fingertip tolerance) `[S28]`.
  4. Kept where the learner is already looking: everything sits on the bench at −20.2° gaze pitch; when an active puck leaves the 32° × 26° view (`±16° / ±13°`), a spatial chime and small amber arrow (`#FFAA00`) guide the learner back.

## Product or overlay
- **Type:** product: the virtual physics bench is the experience.
- **What the real version would sense:** the physical desk surface via `WorldQueryModule` hit-testing (v1) and five spoken voice commands via `AsrModule` `[S39]` `[S40]`.
- **Stand-in for the preview:** because Lens Studio Preview cannot detect a real desk surface and may not capture microphone audio `[S11]`, the Lens boots with a big, obvious **"Calibrate Tabletop (Stand-In)"** button (`UIKit.lspkg` `"System3"`) at world `(0, -28, -78)` cm and an 80 × 60 cm cyan wireframe desk reticle (`#00F0FF` at 35% brightness). Pressing it anchors `EigenFieldRoot` at world `(0, -35, -95)` cm (`isCalibrated = true`), reveals the pucks, active instrument, and Control Deck, and docks the button into the Control Deck as **"Recalibrate"**. Every voice command has a 1:1 button twin on the Control Deck.

## Where things live
- **Where the user is looking during the main task:** slightly down at the desk (−20.2° pitch, 101.2 cm viewing distance) inside a **32° wide × 26° tall** design envelope (the intersection of Snap's stated 37° × 32° rule and its usable-area table; consumer SPECS 2026 is 51° diagonal) `[S10]` `[S324]`. Because 101.2 cm is beyond seated arm reach (~70 cm), on device the pucks use `InteractionKit.lspkg` far-field ray pinch with the hand resting low, and in Preview the mouse drives `MouseInteractor`.
- **Sizes chosen to fit that envelope:** active field region **40 × 30 cm** (25.9° × 6.0°), Chladni plate **24 × 24 cm** (15.2° × 4.8°), and stand-in desk **80 × 60 cm** (57.4° wide, intentionally larger than the view as the table surface).

| Element (scene object) | Anchored to | Position (cm) | Size (cm) | Notes |
|---|---|---|---|---|
| `CalibrateStandInButton` | world, before calibration only | world `(0, -28, -78)` | 18 × 5 (default) | `UIKit.lspkg` `"System3"` button, label "Calibrate Tabletop (Stand-In)" |
| `EigenFieldRoot` | world | world `(0, -35, -95)`, rot `(0,0,0)` | n/a | Bench centre and parent of all bench nodes |
| `WorkbenchStandIn` | root | local `(0, -0.6, 0)` | 80 × 1.2 × 60 slab | Cyan wireframe `#00F0FF` at 35% brightness |
| `FieldRegionFrame` | root | local `(0, 0.05, 0)` | 40 × 30 | Luminous Emerald `#00FF88` corner brackets |
| `MultipoleToken_A` (+q, source A) | root | local `(-8, 1.0, 0)` | Ø 4.0 × 2.0 torus + Vernier ring | Electric Cyan `#00F0FF` |
| `MultipoleToken_B` (−q, source B) | root | local `(+8, 1.0, 0)` | Ø 4.0 × 2.0 torus + Vernier ring | Solar Amber `#FFAA00` |
| `ParticleProbe` (paddlewheel) | root | local `(0, 1.5, -8)` | Ø 3.0 | Field Lines only |
| `AcousticBaffleNode` (double slit) | root | local `(0, 2.0, 0)` | 40 × 4 × 1, slits at x = ±6, 3 wide | Challenge 2 only |
| `CollectorRing` | root | local `(4.10, 0.2, -11.28)` | Ø 3.0 | Challenge 2 only (20° on a 12 cm arc) |
| `LevitationTarget` (droplet) | root | local `(0, 3.0, 0)` = world `(0, -32, -95)` | Ø 1.2 | Challenge 1 only |
| `FieldMeshContainer` | root | local `(0, 0.3, 0)` | 40 × 30 | 32 RK4 streamlines (1,536 verts) or 64 × 48 wave tank (3,072 verts) |
| `CymaticPlateContainer` | root | local `(0, 0.2, 0)` | 24 × 24 plate (32 × 32 verts) + 600 grains | Chladni Plate only; 14 modes in 100–2,000 Hz |
| `ExplainerBadge` | root | local `(14, 4, -6)` | ≤ 12 words, `textSize` 28–44 | Placed next to the active object |
| `ControlDeckFrame` | root | local `(0, 1.2, 26.71)` = world `(0, -33.8, -68.29)` | 36 × 7, tilted 20° toward viewer | `UIKit.lspkg` `"System3"` deck; top edge 2.39 cm vs 3.68 cm sightline (never occludes field); layers offset **+0.08 cm** on +Z `[S29]` |
| `OutOfFovArrow` | camera | 80 cm out, at view edge | small amber chevron (`#FFAA00`) | Only camera-relative element |

## Hands and input
- **Calibrate:** click/pinch **"Calibrate Tabletop (Stand-In)"** at world `(0, -28, -78)` cm.
- **Pinch and drag pucks:** grab `MultipoleToken_A` or `MultipoleToken_B` via `InteractionKit.lspkg` 4.0 `Interactable` + `InteractableManipulation` (`~1.5 cm` fingertip tolerance, One-Euro filter `f_c,min = 1.2 Hz`, `β = 0.08 cm⁻¹`, lag 0.06 cm at 0.5 cm/s and 1.59 cm at 60 cm/s; driven by the mouse in Preview) `[S28]` `[S327]`. Pucks are clamped to the 40 × 30 cm field region with a **4.0 cm** hard-sphere minimum separation; contact flashes Coral Fault `#FF3355` for 300 ms (at most once per second).
- **Switch instruments & modes:** press `FieldLinesButton`, `WaveTankButton`, or `ChladniPlateButton` on the Control Deck (only one instrument simulates at a time to stay within the **45 FPS / 22.2 ms** device frame budget on a fixed **60 Hz** simulation clock) `[S323]`. `FieldModeSwitch` toggles E-mode (point charges) and B-mode (wire currents) in Field Lines.
- **Sweep frequency:** drag the logarithmic `FrequencySlider` (100–2,000 Hz across 14 plate modes; 1,000–8,000 Hz in the wave tank). Within **±2%** of any plate mode frequency, a critically damped spring (0.35 s) snaps the slider to the exact mode frequency (hero mode `(2,3)` = **494.5 Hz**).
- **Voice commands and 1:1 button twins (`AsrModule`):**
  1. `"Calibrate"` ↔ `CalibrateStandInButton` / `RecalibrateButton`
  2. `"Sweep Mode"` ↔ `SweepModeButton` (12 s travel + 1.5 s pause per mode)
  3. `"Flip Polarity"` ↔ `FlipPolarityButton` (toggles B's sign in Field Lines; adds π to B's phase in Wave Tank)
  4. `"Reset Field"` ↔ `ResetFieldButton`
  5. `"Start Challenge"` ↔ `StartChallengeButton` (Challenge 1: Acoustic Levitation Trap at 1,715 Hz; Challenge 2: Double-Slit Beam Steer at 3,430 Hz; Challenge 3: Chladni `(2,3)` Resonance Lock at 494.5 Hz)

## When things show
- **Single active instrument:** only Field Lines, Wave Tank, or Chladni Plate renders at one time; Wave Tank and Chladni Plate display a **0.75 Hz** stroboscopic slow-motion oscillation labeled `"Strobe view (slowed)"` to prevent 45 FPS Nyquist aliasing `[S323]`.
- **Honesty & physics labels:** `"Model plate: real plates differ by >10%"` `[S329]`, `"Levitation: audible-band analogue of 40 kHz levitators"` `[S331]`, and `"Heavy grains go to nodes; fine powder goes to antinodes"` `[S330]`. In E-mode the paddlewheel stays still everywhere (`curl E = 0`) and spins only inside a wire core in B-mode `[S341]`.
- **Explainer badge:** a short ≤ 12-word badge (`#FFFFFF`, `textSize` 28–44) appears beside the active object after an event or challenge and fades after 4 s (default).
- **Additive waveguide palette:** `#000000` is 100% transparent and never used for panels; active visuals use Electric Cyan `#00F0FF`, Solar Amber `#FFAA00`, Luminous Emerald `#00FF88`, Coral Fault `#FF3355`, and Crisp White `#FFFFFF`, keeping ≤ 40% of the view filled.
- **If something needs attention out of view:** when an active puck leaves the 32° × 26° view (`±16°` horizontal or `±13°` vertical), the small amber arrow (`#FFAA00`) appears at the view edge and a low-latency spatial chime plays; both stop within 0.5 s when it returns.
- **Privacy:** the Lens never records, identifies, or follows people `[S9]`.

## Done criteria
Each one can be checked in Lens Studio's preview and is verified automatically by `Leaf.lspkg` 4.0 (`@scenariosIndex` in `Assets/Tests/LeafIndex.ts`) `[S30]`:
1. **`Scenario1_StandInCalibration`:** Clicking `"Calibrate Tabletop (Stand-In)"` at world `(0, -28, -78)` cm anchors `EigenFieldRoot` at `(0, -35, -95)` cm within 0.01 cm, sets `isCalibrated = true`, and docks `"Recalibrate"` into the Control Deck.
2. **`Scenario2_MultipoleDragStreamlines`:** Dragging `MultipoleToken_A` by 10 cm in Preview moves it ≥ 9 cm, rebuilds all 32 RK4 streamlines, keeps `|curl E| < 1e-6` at `ParticleProbe`, and clamps puck centre separation to ≥ 4.0 cm.
3. **`Scenario3_ChladniEigenmodeSweep`:** Moving `FrequencySlider` to 487 Hz on the Chladni Plate snaps the ±2% detent to **494.5 Hz** mode `(2,3)`, and a lock fraction **≥ 0.92** of the 600 grains settles on the nodal lines within 6 s (`stars = 3`).
4. **`Scenario4_VoiceAndButtonParity`:** Pressing each of the 5 Control Deck buttons (`RecalibrateButton`, `SweepModeButton`, `FlipPolarityButton`, `ResetFieldButton`, `StartChallengeButton`) produces the exact same state change as its paired voice command handler.
5. **`Scenario5_OutOfFovAudioArrow`:** Moving an active puck outside the 32° × 26° view (`±16° / ±13°`) makes `OutOfFovArrow` visible and plays the spatial chime; returning it inside the envelope hides the arrow within 0.5 s.

## Out of scope
- Real desk surface sensing in the preview (`WorldQueryModule` hit-testing is v1).
- Two-hand custom gestures and live camera SnapML classification (`[S11]`, deferred to v1).
- Multi-user `SyncKit`, persistent spatial anchors across sessions, or parabolic boundary-element acoustics.
- Floating 2D screens, head-locked panels, opaque/dark backgrounds, or "healing frequency" claims.
- Recording, identifying, or following people `[S9]`.

## Risks and open questions
- **Feel unproven (`R-01`, `R-02`):** waveguide brightness in room lighting, long-session comfort, and far-field ray-pinch feel at 101.2 cm can only be judged on physical SPECS hardware; Preview proves the interaction and physics logic (`logic proven`).
- **Frame budget (`R-04`):** device target is **45 FPS (22.2 ms)** with a fixed **60 Hz** simulation clock and a 2.15 ms worst single-instrument script budget `[S323]`.
- **Lens Studio version (`R-01.2`):** built on Lens Studio 5.25+ (`4.0` package line: `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`); if opened on 5.23.2, `Milestone 02` applies the legacy package rename map `[S27]` `[S322]`.
- **Model honesty (`R-04.1`):** free-edge cosine modes with empirical dispersion `C = 0.222 m²/s` differ from physical clamped/driven plates by >10% and are explicitly labeled `[S329]`.
- **Voice in Preview (`R-05`):** `AsrModule` may not fire in Preview, so all 5 commands have 1:1 button twins tested by `Scenario4_VoiceAndButtonParity` `[S11]`.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (`InteractionKit.lspkg` 4.0) and UI Kit (`UIKit.lspkg` 4.0, theme `"System3"`) for all interactions, so they work with the mouse in Interactive Preview and with `Leaf.lspkg` 4.0. Use `SimpleVertexBaseColor.lspkg` (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) for all procedural `MeshBuilder` meshes `[S27]` `[S29]` `[S30]` `[S37]`.
- Bind all `.add(...)` listeners, `AsrModule`, and `Audio.PlaybackMode.LowLatency` setup inside `this.createEvent("OnStartEvent").bind(...)`, never directly in `onAwake()` `[S28]`.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task (`32° × 26°` envelope, `40 × 30` cm field, `24 × 24` cm plate, `+0.08 cm` UIKit layer Z-offset, `~1.5 cm` pinch tolerance).
- The display is additive: black (`#000000`) renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands (`#00F0FF`, `#FFAA00`, `#00FF88`, `#FF3355`, `#FFFFFF`).
- Get the basic flow working first, then add detail, following [`CLAD_MCP_EXECUTION_SCRIPT.md`](CLAD_MCP_EXECUTION_SCRIPT.md).
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube, following [`VIDEO_STORYBOARD_180S.md`](VIDEO_STORYBOARD_180S.md). Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
