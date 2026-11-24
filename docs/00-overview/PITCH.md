# Pitch - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](PROJECT_BRIEF.md) · [VISION](VISION.md) · HACKATHON_PLAN · [UI_SPEC](../02-design/UI_SPEC.md) · [Video storyboard](../../devpost/VIDEO_STORYBOARD_180S.md)

---

## 1. Canonical selection


---

## 2. What the judges score

Round 2 has four equally weighted Stage Two criteria `[S321]`: **Design** (a complete, coherent product, not a technical proof of concept), **Technical Implementation** (quality and use of CLAD, Lens Studio and the MCP), **Innovation/Idea**, and **Presentation** (the video shows it working end to end, with the problem, the audience and why it matters). Judges watch a YouTube video under 3:00 recorded in Lens Studio Preview; they do not run the repo `[S321]` `[S322]`. The named judges are Joe Holmes and Darlyze Calixte of Devpost; the panel may change `[S1]` `[S321]`.

Every beat below names the criterion it serves. No beat may show something the build has not done on the recording day.

---

## 3. The 30-second explanation

> "Students learn fields and waves from flat drawings, yet spatial skill is one of the best predictors of who succeeds in science and engineering, and it can be trained. EigenField CymaticForge puts a physics bench on your desk in SPECS. Drag two glowing pucks and field lines bend, sound waves interfere, and sand on a real-size aluminium plate gathers on the lines that do not move. Every number on screen comes from a published experiment or one verification script, and five automated tests prove it works."

(About 75 words; sources `[S333]` `[S332]` `[S329]`.)

---

## 4. The 3-minute script (target length 2:55)

Structure: problem → hero → demo → how it was built → one more thing → close. The video opens on the result, not on a title card.

| Time | On screen (Lens Studio Preview unless noted) | Narration (spoken) | Criterion |
|---|---|---|---|
| 0:00–0:12 | Plate already locked on (2,3): emerald nodal lines, 600 grains, "NODAL LOCK ACHIEVED ★★★", honesty labels visible | "This is a 24-centimetre aluminium plate, ringing at 494.5 hertz. The sand has found the only lines that do not move. This is a physics lab on a desk, in SPECS." | Presentation, Innovation |
| 0:12–0:25 | Title card over the bench: "EigenField CymaticForge"; two cited lines appear: spatial ability predicts STEM success `[S333]`; spatial skill is trainable `[S332]` | "Students learn fields and waves from flat drawings. Spatial skill predicts who succeeds in science, and it can be trained. A flat page cannot put a field on your desk." | Presentation (problem, audience) |
| 0:25–0:40 | Pre-calibration: the "Calibrate Tabletop (Stand-In)" button; click; the bench appears and the button docks into the deck | "Preview has no real desk, so this button stands in for desk detection, and says so. The bench appears where a desk would be, below your eyes, hands low." | Design |
| 0:40–1:05 | Drag puck A; lines follow. Drag the paddlewheel between the pucks: "curl 0". Switch to B field; drag the wheel into a wire core: it turns | "Drag a charge and the field follows your hand. The paddlewheel stays still: an electric field has no curl. Switch to a magnetic field, and the wheel turns only inside the wire." | Design, Innovation |
| 1:05–1:30 | Tank; Start (Challenge 1); mirror the pucks; Flip; R falls to 0.00; "Silent node held ★★★"; label "Levitation: audible-band analogue of 40 kHz levitators" | "Same two pucks, now sound sources in air, at true scale. Flip one, and the centre goes silent. That silent point is where acoustic levitators hold a droplet." | Design, Innovation |
| 1:30–2:00 | Plate; Start (Challenge 3); drag the slider toward 490 Hz; release; it snaps to 494.5 Hz; grains gather; "NODAL LOCK ACHIEVED ★★★"; labels "Strobe view (slowed)", "Model plate: real plates differ by >10%" | "Now the plate. The slider snaps to each of its fourteen resonances. At 494.5 hertz the sand locks onto the (2,3) nodal lines. The motion is a slowed strobe view, and the labels say so." | Design, Presentation |
| 2:00–2:15 | Split screen: `devpost/` specs and a phase prompt on the left; Lens Studio scene hierarchy built by `VirtualScene` on the right; `RecompileTypeScriptTool` output with 0 diagnostics | "We planned it with the Devpost skill pack. Then CLAD agents built the scene and the scripts through the Lens Studio MCP, from eleven phase prompts. Every object is generated in code." | Technical Implementation |
| 2:15–2:45 | **One more thing.** Terminal: `python -B scripts/verify_science.py` → `assertions_failed: []`. Then the Lens Studio Logger: five LEAF scenarios, each printing `PASSED` | "One more thing. Every number you just saw comes from one script, and it reports zero failed assertions. And these are five automated tests running inside Lens Studio: calibration, dragging, the plate sweep, voice and button parity, the out-of-view arrow. All passed." | Technical Implementation, Presentation |
| 2:45–2:55 | Back to the locked plate on the desk | "EigenField CymaticForge. Physics you can put on your desk." | Presentation |

About 400 spoken words at roughly 140 words per minute. The 2:15 beat is used only if the LEAF run shows 5/5 `PASSED` on the recording day; otherwise it shows the passing subset and says which scenario is still failing.

---

## 5. Slide and card outline (video cards and Devpost gallery)

| # | Card | Shows | Message |
|---|---|---|---|
| 1 | Thumbnail | The locked (2,3) plate on the desk | The result, in one picture |
| 2 | Problem | Two cited facts on spatial ability `[S332]` `[S333]` | Why spatial matters |
| 3 | The bench | Wide Preview shot: field region, plate position, deck below sightline | Draws in the world; hands low |
| 4 | Three instruments | Field Lines, Wave Tank, Chladni Plate side by side | One pair of sources, three phenomena |
| 5 | Honest by design | The Stand-In button and the four honesty labels | No faked recognition, no unlabelled simplification |
| 6 | How it was built | Skill pack → phase prompts → CLAD + MCP → LEAF | Technical Implementation |
| 7 | Proof | Science script output and five `PASSED` lines | The "one more thing" |

---

## 6. Demo script with exact clicks (Lens Studio Preview)

Pre-flight (before recording):

1. Open the project in repository root in Lens Studio 5.25 or later (5.23.2 fallback if CLAD sign-in fails `[S322]`).
2. Preview panel: SPECS device simulation with the additive look on; capture size 1920 × 1080. `Verify:` exact menu labels are confirmed with `PreviewPanelTool` in Milestone 02.
3. Run `RecompileTypeScriptTool` (0 diagnostics) and one `RunAndCollectLogsTool` pass (5/5 `PASSED`) so the logs exist before the take.
4. Mute system notifications; close other apps; start the screen recorder.

| Step | Action in Preview | Expected result | If it fails |
|---|---|---|---|
| 1 | Click "Calibrate Tabletop (Stand-In)" | Bench fades in; the button docks into the deck as "Recalibrate" | Click "Recalibrate" on the deck; if the scene is broken, reopen the project and restart the take |
| 2 | Drag puck A about 6 cm toward puck B, release | Field lines follow during the drag | If the drag does not pick up, move the cursor onto the puck's ring (Ø 4.0 cm) and try once more; otherwise use the pre-recorded take of this beat |
| 3 | Drag the paddlewheel to the midpoint between the pucks | Probe shows "curl 0" and does not turn | Show the probe readout close-up from the backup take |
| 4 | Click "B field" on the switch; drag the wheel onto puck A | Wheel turns inside the core | Skip the beat (B mode is on the cut list) and say only the E-field line |
| 5 | Click "Tank", then "Start" | Challenge 1 starts at 1,715 Hz; droplet visible | If Challenge 1 is cut, go straight to step 7 |
| 6 | Drag B to mirror A about the centre, click "Flip" | R falls below 0.10 and holds 1 s: "Silent node held ★★★" | Narrate the antiphase cancellation over the backup take |
| 7 | Click "Plate", then "Start" | Challenge 3 title, timer and lock readout appear | - |
| 8 | Drag the slider thumb to about 490 Hz, release | Snaps to 494.5 Hz with a click; grains lock; "NODAL LOCK ACHIEVED ★★★" within 6 s | Say "Start Challenge" by voice, or click "Sweep" and click it again when it dwells at 494.5 Hz |
| 9 | Hold A to strafe left about 25 cm, then strafe back | Amber arrow at the right edge and a chime; arrow gone within 0.5 s after return | Use mouse look to turn left about 15° instead |
| 10 | Run `RunAndCollectLogsTool` (`waitSeconds: 8`) | Logger shows the five scenario names with `PASSED` | Show the log from the pre-flight run, labelled with its timestamp |
| 11 | In a terminal: `python -B scripts/verify_science.py` | `assertions_failed: []` | Show `.planning/SCIENCE_CONSTANTS.json` with its `assertions_failed` field |

Fallbacks for whole-system failures:

| Failure | Plan |
|---|---|
| No network | Nothing in the lens uses the network (`ADR-0005`); continue |
| No microphone or voice in Preview | Every voice command has a button twin `[S11]`; the demo never depends on voice |
| CLAD sign-in fails | Lens Studio 5.23.2 with the pre-4.0 package names `[S322]` `[S27]` |
| Preview drops frames while recording | Close the Logger and profiler during the take; record the LEAF beat separately |
| A LEAF scenario fails on the day | Do not claim 5/5; show the passing ones and state the failing one in the narration |

---

## 7. Judge Q&A bank

Answers are honest first. Where something is not built or not measured, say so.

### 7.1 Joe Holmes (Devpost; author of the Learn AR with SPECS skill pack) `[S46]` `[S262]`

1. **Is the physics real?** Every number on screen comes from `scripts/verify_science.py`, which writes `.planning/SCIENCE_CONSTANTS.json` and asserts its own results. The plate uses the measured dispersion (C = 0.222 m²/s) of the 240 mm × 1 mm aluminium plate in Tuan et al. 2015 `[S329]`; the lens says "Model plate: real plates differ by >10%" because driven plates shift and mix modes.
2. **Why 45 FPS and not 60?** Snap's performance guidance says a SPECS Lens should hold 45 FPS, about 22 ms per frame `[S323]`. The physics runs on a fixed 60 Hz simulation clock so results do not depend on the render rate. Our script budgets (worst instrument 2.15 ms) are targets; we have not measured them on device.
3. **Why is this better on glasses than on a laptop?** It draws in the world at real size and leaves the hands low and the eyes on the bench `[S10]`. A laptop simulation such as PhET's *Wave Interference* is excellent `[S334]`, but flat and mouse-bound. Our video is necessarily a laptop recording; the case for glasses is placement and posture, not this recording.
4. **Which of the three strengths of glasses does it use?** "Draws in the world" and "leaves your body free". It does not use "shares your view", because it does no camera vision.
5. **Isn't the Calibrate button a cheat?** It is the stand-in your preview rules ask for: Preview cannot see a desk, so a labelled button replaces desk detection `[S11]`. On device, world-query hit-testing replaces it and the button stays as an override.
6. **What did CLAD do, and what did you do?** We wrote the design brief, the ledger and eleven phase prompts. CLAD agents built the scene with `VirtualScene`, wrote the TypeScript, compiled with `RecompileTypeScriptTool` and ran LEAF with `RunAndCollectLogsTool`. Design decisions and the science checks were ours.
7. **Which MCP tools did you use?** `VirtualScene`, `scene-graphql`, `asset-graphql`, `RecompileTypeScriptTool`, `RunAndCollectLogsTool`, `PreviewPanelTool` and `CaptureRuntimeViewTool` `[S25]`.
8. **How did the `devpost/` specs drive the build?** The design brief's done criteria became the five LEAF scenarios; `prd.md` and `spec.md` trace each component to them; the phase prompts quote those criteria as gates.
9. **Does voice work?** It may not in Preview `[S11]`, so all five commands have button twins that call the same handler, and LEAF tests the buttons.
10. **Why are the pucks 4.0 cm?** Interaction Kit picks the closest target within about 1.5 cm of the fingertip `[S28]`; 4.0 cm at the bench's 101 cm subtends 2.26°, the same as a 3.0 cm button on the deck.
11. **Why is the field only 40 × 30 cm on an 80 × 60 cm desk?** A 40 × 30 cm region spans 25.9° × 6.0° and fits the view; the full desk spans 57.4° and cannot. The desk is context; the experiment stays where you are looking.
12. **Our rules say 37° × 32°. Why do you design for 32° × 26°?** The stated window and the usable-area table in the same rules disagree; we design for the intersection, 32° wide × 26° tall `[S10]`. The 2026 consumer SPECS is rated 51° diagonal `[S324]`, so this is conservative.
13. **Why doesn't the paddlewheel spin in E mode?** Because curl E is zero everywhere for static charges; the script checks it numerically (largest value 5.3 × 10⁻¹⁰). In B mode it turns only inside the softened wire core, where the current is. The stillness is the lesson.
14. **Why a strobe view?** A 494.5 Hz vibration sampled at 45 FPS would alias; the display can only show motion below 22.5 Hz. The surface shows a 0.75 Hz stroboscopic view and is labelled "Strobe view (slowed)".
15. **Why 494.5 Hz?** It is the (2,3) mode of that plate from the measured dispersion relation. We do not use "healing" or "Solfeggio" frequencies, and we make no health claim.
16. **Have you run it on SPECS hardware?** No. Everything shown runs in Preview. Comfort, hand-tracking dropouts and latency on device are unproven `[S11]` and are v1 work.
17. **What happens when a puck leaves the view?** Beyond ±16° horizontally or ±13° vertically an amber arrow appears at the view edge and a chime plays from the puck's position. LEAF cannot turn the Preview camera, so its test moves the puck to 24° with a test hook instead.
18. **How did you avoid the `onAwake` lifecycle crash?** All listener registration, speech start-up and low-latency audio set-up happen inside `OnStartEvent`, never in `onAwake` `[S28]`. A repository check scans the code for violations.
19. **Which Lens Studio version?** 5.25 or later with the 4.0 packages (`InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`) `[S27]`; on 5.23.2 we apply the pre-4.0 rename map rather than mixing names `[S322]`.
20. **Is the One-Euro filter lag-free?** No filter is. With our settings the steady lag is 0.06 cm at 0.5 cm/s and 1.59 cm at 60 cm/s, while 10 Hz tremor at rest is reduced to 0.119 of its amplitude `[S327]`.
21. **Is this a product or a tech demo?** It is a lesson loop: calibrate, explore three instruments with the same two sources, then three challenges with stars and an explanation on the object. That loop is the product.
22. **What did you leave out?** Two-hand gestures and camera-based machine learning (not demonstrable in Preview `[S11]`), persistent anchors, multi-user sharing and the parabolic reflector. They are in the v1 list.
23. **Privacy?** No camera frames or microphone audio leave the device, speech text is not stored, and nothing records or identifies people `[S9]`.

### 7.2 Darlyze Calixte (Devpost; developer marketing, community reviews) `[S47]` `[S263]`

1. **Who is this for?** First- and second-year engineering and physics students learning fields and waves, and the instructors who teach them (for example a Pune electronics student and a Chennai lab instructor in our personas).
2. **What is the problem, in one sentence?** Fields and waves are three-dimensional, but students mostly meet them as flat drawings, while spatial skill matters for STEM and can be trained `[S332]` `[S333]`.
3. **Why would a student use this instead of PhET?** PhET is free and very good `[S334]`. EigenField puts the experiment at real size on the desk, lets you move the sources with your hand, and links three phenomena through the same two pucks. Whether that teaches better is something we would test in a pilot, not something we claim.
4. **What is the "aha" moment?** The sand snapping onto the (2,3) lines at 494.5 Hz, seconds after it was scattered.
5. **Can I try it without SPECS?** Yes. The repo contains the Lens Studio project; it runs in Lens Studio Preview with a mouse. A browser version is planned only if time allows.
6. **What did you learn from planning before building?** Numbers first. Checking our first draft against sources corrected fifteen claims, including the plate's hero frequency, the frame-rate target and the field of view.
7. **How long did it take, and who built it?** Thirteen days, four roles, with CLAD agents doing most of the implementation from our phase prompts.
8. **What would you do with more time?** Desk detection on hardware, Indic-language interface, two learners on one bench, and a classroom study.
9. **Is the sand real?** It is a model of heavy grains moving toward still regions of the plate. The label "Heavy grains go to nodes; fine powder goes to antinodes" is there because very fine powder behaves differently `[S330]`.
10. **Will it ship?** The Lens is designed for SPECS from day one: placement, comfort and privacy rules are already in. What stands between this build and shipping is device testing, desk detection and a pilot with an instructor.
11. **How accessible is it?** Every voice command has a button, colour is never the only cue, it works seated with one hand, and no flash exceeds one per second. Our checklist also lists the gaps, for example no screen-reader support in Lenses.
12. **What feedback did you get at the Live Review, and what changed?** TBD (Owner: Product & Video Lead, due 2026-12-03); this answer is written after the review.
13. **What does it look like in a class?** The instructor runs the plate lesson on a projector from Preview while students with glasses work in pairs on the same lesson, then compares challenge stars.
14. **Is it safe for people sensitive to flashing?** The fastest repeating change is the 0.75 Hz strobe view, far below the three-flashes-per-second limit `[S340]`, and fault flashes are limited to one per second.
15. **Why the name?** "Eigen" for the natural modes of a system, "cymatics" for the patterns sound makes in matter, "forge" because you make them with your hands.
16. **What was the hardest design problem?** Time. A 494.5 Hz vibration cannot be drawn at 45 FPS without aliasing, so we show a labelled slow-motion strobe view.
17. **Why should a judge remember this video?** It opens on the result, every claim on screen has a source or a test, and the last thing you see is the tests passing.
18. **How did you use AI responsibly?** The explanations are a fixed table checked by people, not a live language model, so they cannot invent physics. The agents' code is gated by tests.
19. **Can instructors make their own lessons?** Not yet. A library of instruments built under the same rules is the five-year direction.
20. **What does it cost?** Nothing to try: Lens Studio and the project are free. Pricing for institutions is a planning assumption in our business documents, not a quote.
21. **How do you know students learn more?** We do not, yet. The evidence that spatial training works is general `[S332]`; our own study is designed for v1.
22. **Does it work in Indian languages?** The hackathon build is English. Hindi, Tamil, Marathi, Bengali and Telugu are planned for v1, after a check that Lens text renders those scripts correctly.

---

## 8. Prize and ecosystem angle

The prize table lists three placements, $1,250 / $750 / $500 `[S1]` `[S321]`; the pitch is built for the four equal criteria, not a side prize. For Snap and Devpost the project is useful as a reference: a spec-first, agent-built Lens whose physics is reproducible and whose tests run inside Lens Studio. Before the Dec 3 Live Project Review the build is posted to Discord `#devpost-learn-feedback` with the tags "Learn AR with SPECS" and "Will It Ship" `[S322]` (see HACKATHON_PLAN).
