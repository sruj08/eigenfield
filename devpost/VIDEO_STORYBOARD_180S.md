# 180-Second Video Storyboard and Narration Script - EigenField CymaticForge Sandbox

> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [design-brief.md](design-brief.md) · [CLAD build script](CLAD_MCP_EXECUTION_SCRIPT.md) · [Project Brief](../docs/00-overview/PROJECT_BRIEF.md) · [Science ledger](../.planning/SCIENCE_CONSTANTS.json)


---

## 1. Production spec and gates

| Item | Value |
|---|---|
| Length | 3:00 exactly = 36 blocks of 5 s = 5,400 frames at 30 FPS; YouTube requires under 3 minutes, so the upload is trimmed to 2:59 if the platform counts the last frame `[S321]` |
| Format | 1920 × 1080, 16:9; loudness −14 LUFS integrated `[S337]` |
| Voice | Neural TTS (`en-US-AndrewMultilingualNeural`) with exact word timestamps |
| Footage | Lens Studio Interactive Preview captures (`CaptureRuntimeViewTool`, screen recording of the preview window), the Logger panel, the CLAD session, and two generated stills with no people's faces |
| Frame rates | The Lens targets 45 FPS on device `[S323]`; the preview is recorded at whatever it renders and conformed to 30 FPS. Wave and plate motion is a labelled strobe view, so conforming does not change what the viewer sees |

**Recording gate.** Record only after Milestone 07 has run all five LEAF scenarios. Blocks 28–30 show the Logger panel unedited. If fewer than five pass, block 30's line becomes "N of five pass; the open one is listed in the repo." Never narrate a result the log does not show.

**Every number on screen** comes from [`.planning/SCIENCE_CONSTANTS.json`](../.planning/SCIENCE_CONSTANTS.json) or carries a citation. No other statistics.

## 2. One learner's story, mapped to the four criteria

Judges score Design, Technical Implementation, Innovation/Idea and Presentation equally, and they only see this video `[S321]`. The video follows one learner, Aarav (a persona, voiced by the narrator), through the whole product.

| Act | Time | Beat | Criterion it carries |
|---|---|---|---|
| I | 0:00–0:20 | The hook (the plate locking), the problem, who it is for, why spatial matters | Presentation, Innovation |
| II | 0:20–1:30 | The complete lesson loop live in the preview: calibrate, field lines, curl E = 0, the plate lock with three stars, the tank, out-of-view guidance | Design, Innovation |
| III | 1:30–2:15 | The design process: one moment, labels on objects, the plate that didn't fit, hands low, button twins, additive colour, how CLAD built it | Design, Technical Implementation |
| IV | 2:15–3:00 | Proof: LEAF scenarios, the science ledger, golden-value tests, honest limits, privacy, close | Technical Implementation, Presentation |

---

## 3. The 36 blocks

### Act I: 0:00–0:20 - The problem and who it is for

### Block 01 (`0:00–0:05` | Frames `0000–0150` | VO ID: `block_01`) - Act I
- **Visual:** cold open in a split-screen Lens Studio Interactive Preview. Left: the 24 × 24 cm plate seen from the learner's seat, grains sliding onto emerald nodal lines of mode (2,3). Right: the Lens Studio scene view of the same bench at (0, −35, −95) cm.
- **Narration (Charon):** "Sand on a ringing plate finds the silent lines. Watch it happen."
- **On screen:** "Lens Studio Interactive Preview · no glasses needed".
- **Why:** a working, physical result in the first five seconds.

### Block 02 (`0:05–0:10` | Frames `0150–0300` | VO ID: `block_02`) - Act I
- **Visual:** still in the Interactive Preview, the camera pulls back from the plate to show the whole bench: two glowing pucks, the 40 × 30 cm field region, the Control Deck on the desk. Title card along the bottom edge.
- **Narration (Charon):** "This is EigenField CymaticForge, a tabletop physics lab for SPECS."
- **On screen:** "EigenField CymaticForge Sandbox".

### Block 03 (`0:10–0:15` | Frames `0300–0450` | VO ID: `block_03`) - Act I
- **Visual:** split-screen. Left: a generated still of a desk with a textbook open at a flat dipole-field figure (no people). Right: the Interactive Preview showing the same two charges as live field lines on the bench.
- **Narration (Charon):** "Aarav studies engineering in Pune. His textbook draws fields flat."
- **On screen:** "Aarav, second-year electronics student (persona)".

### Block 04 (`0:15–0:20` | Frames `0450–0600` | VO ID: `block_04`) - Act I
- **Visual:** slow WASD orbit around the bench in the preview, showing the field lines have depth.
- **Narration (Charon):** "Spatial skill predicts who stays in STEM, and it can be trained."
- **On screen:** "Spatial ability predicts STEM entry and persistence `[S333]` · Spatial training effect g ≈ 0.47 across 217 studies `[S332]`".

---

### Act II: 0:20–1:30 - The whole lesson, live in the preview

### Block 05 (`0:20–0:25` | Frames `0600–0750` | VO ID: `block_05`) - Act II
- **Visual:** fresh start of the Lens. Only the big "Calibrate Tabletop (Stand-In)" button and the cyan 80 × 60 cm desk outline are visible. The cursor clicks the button.
- **Narration (Charon):** "In Lens Studio Preview, he presses Calibrate Tabletop, the stand-in."
- **On screen:** "Stand-in: the preview cannot see a real desk `[S11]`".
- **Covers:** `F-01`, done criterion 1.

### Block 06 (`0:25–0:30` | Frames `0750–0900` | VO ID: `block_06`) - Act II
- **Visual:** the bench appears; the button docks into the deck as "Recalibrate". The camera tilts down about 20° to the learner's working gaze.
- **Narration (Charon):** "A real-size bench appears on his desk, about a meter away."
- **On screen:** "Bench 101 cm from the eyes · 20° below gaze".

### Block 07 (`0:30–0:35` | Frames `0900–1050` | VO ID: `block_07`) - Act II
- **Visual:** the cursor drags puck A (cyan) toward puck B (amber); 32 field lines re-trace, cyan at the source end fading to amber at the sink.
- **Narration (Charon):** "He drags puck A. Thirty-two field lines bend as it moves."
- **On screen:** "32 RK4 field lines · sources softened over 2.5 cm `[S341]`".
- **Covers:** `F-02`, `F-03`, done criterion 2.

### Block 08 (`0:35–0:40` | Frames `1050–1200` | VO ID: `block_08`) - Act II
- **Visual:** close-up of the paddlewheel probe beside the lines. It does not move while the pucks are dragged around it. Its readout shows curl E = 0.
- **Narration (Charon):** "The paddlewheel stays still. The curl of E is zero everywhere."
- **On screen:** "Electric field: curl E = 0 everywhere. Stillness is the lesson."

### Block 09 (`0:40–0:45` | Frames `1200–1350` | VO ID: `block_09`) - Act II
- **Visual:** he presses `FieldModeSwitch` (it is on the deck only while Field Lines is active). The lines become emerald loops, the field of wire currents. The cursor drags puck A under the paddlewheel; it starts turning only when the wire's core reaches it.
- **Narration (Charon):** "Switch to wire currents, and it spins only inside the core."
- **On screen:** "Wire currents: curl B ≠ 0 only inside the softened core".

### Block 10 (`0:45–0:50` | Frames `1350–1500` | VO ID: `block_10`) - Act II
- **Visual:** press Chladni Plate. The 24 × 24 cm plate appears with 600 white grains spread evenly; its two labels fade in.
- **Narration (Charon):** "Now the Chladni plate: twenty-four centimeters, at real size."
- **On screen:** "Plate 24 × 24 cm, 1 mm aluminium, frequencies from Tuan et al. 2015 `[S329]` · Model plate: real plates differ by >10%".
- **Covers:** `F-04`.

### Block 11 (`0:50–0:55` | Frames `1500–1650` | VO ID: `block_11`) - Act II
- **Visual:** the slider is dragged up through the 400s; the readout climbs; the grains jitter but stay scattered.
- **Narration (Charon):** "He slides the frequency. Six hundred grains begin to drift."
- **On screen:** "Off resonance the grains stay scattered".

### Block 12 (`0:55–1:00` | Frames `1650–1800` | VO ID: `block_12`) - Act II
- **Visual:** close-up of the "Strobe view (slowed)" label next to the gently rising and falling plate.
- **Narration (Charon):** "This is a strobe view, slowed down so the motion stays honest."
- **On screen:** "A 494.5 Hz vibration drawn at 45 FPS would alias, so it is shown slowed to 0.75 Hz".

### Block 13 (`1:00–1:05` | Frames `1800–1950` | VO ID: `block_13`) - Act II
- **Visual:** the slider passes 487 Hz and springs to 494.5 Hz; the readout shows "494.5 Hz mode (2,3)"; the plate's own tone is heard.
- **Narration (Charon):** "Near four ninety-four point five hertz, the slider snaps into place."
- **On screen:** "Resonance detent: within ±2% of a mode, the slider snaps to it".
- **Covers:** `F-04.2`, done criterion 3.

### Block 14 (`1:05–1:10` | Frames `1950–2100` | VO ID: `block_14`) - Act II
- **Visual:** the grains settle onto the emerald nodal lines and turn emerald as they lock. The hero shot.
- **Narration (Charon):** "Mode two-three. The grains settle on the silent nodal lines."
- **On screen:** "W(u, v) = cos 2πu · cos 3πv − cos 3πu · cos 2πv · heavy grains go to nodes `[S330]`".

### Block 15 (`1:10–1:15` | Frames `2100–2250` | VO ID: `block_15`) - Act II
- **Visual:** the badge next to the plate reads "NODAL LOCK ACHIEVED ★★★"; the lock chord plays once.
- **Narration (Charon):** "Nodal lock, three stars. Aarav found the resonance himself."
- **On screen:** "Challenge 3: at least 92% of grains on nodal lines within 6 s = ★★★".
- **Covers:** `F-05.1`.

### Block 16 (`1:15–1:20` | Frames `2250–2400` | VO ID: `block_16`) - Act II
- **Visual:** Sweep Mode runs on; it pauses at 989.0 Hz and the grains rearrange into the (1,5) pattern.
- **Narration (Charon):** "One octave up, mode one-five rings at nine eighty-nine hertz."
- **On screen:** "1² + 5² = 2 × (2² + 3²), so (1,5) = 2 × 494.5 Hz = 989.0 Hz".

### Block 17 (`1:20–1:25` | Frames `2400–2550` | VO ID: `block_17`) - Act II
- **Visual:** press Wave Tank, then Start Challenge. The trap starts at 1,715 Hz with puck A at local (−12, 1, 0) and puck B at (+7, 1, +5), in phase, so one Flip Polarity does not clear the droplet. The cursor moves puck B until the droplet 3 cm above the bench centre sits in a pressure node; stars appear.
- **Narration (Charon):** "In the wave tank, two pucks trap a droplet at a silent node."
- **On screen:** "Air at 343 m/s, λ = 20.0 cm · audible-band analogue of 40 kHz levitators `[S331]`".

### Block 18 (`1:25–1:30` | Frames `2550–2700` | VO ID: `block_18`) - Act II
- **Visual:** puck B is dragged far to the side, out of view; a chime plays and a small amber arrow appears at the view edge; bringing it back clears both.
- **Narration (Charon):** "A puck leaves his view. A chime and an amber arrow point back."
- **On screen:** "Out of view beyond ±16° sideways or ±13° up/down".
- **Covers:** `F-06`, done criterion 5.

---

### Act III: 1:30–2:15 - How it was designed and built

### Block 19 (`1:30–1:35` | Frames `2700–2850` | VO ID: `block_19`) - Act III
- **Visual:** split-screen: `devpost/design-brief.md` open at "The one spatial moment" with `status: approved`; the Interactive Preview with the locked plate.
- **Narration (Charon):** "How we designed it: one spatial moment, planned before any code."
- **On screen:** "Planned with Devpost's plan-lens skill: design brief, scope, PRD, spec".

### Block 20 (`1:35–1:40` | Frames `2850–3000` | VO ID: `block_20`) - Act III
- **Visual:** the preview from the learner's seat: the badge beside the plate, the readout on the deck slider, nothing floating in the air.
- **Narration (Charon):** "Labels sit on the objects they describe. No floating screens."
- **On screen:** "Put information on the thing it's about `[S10]`".

### Block 21 (`1:40–1:45` | Frames `3000–3150` | VO ID: `block_21`) - Act III
- **Visual:** a ghosted outline of the first design's 60 cm plate laid over the bench; a 32° × 26° view frame shows it spilling past both edges.
- **Narration (Charon):** "Our first plate was sixty centimeters wide. It didn't fit the view."
- **On screen:** "60 cm at 95 cm ≈ 41° wide".

### Block 22 (`1:45–1:50` | Frames `3150–3300` | VO ID: `block_22`) - Act III
- **Visual:** the outline shrinks to the 40 × 30 cm field region and the 24 cm plate, both inside the frame.
- **Narration (Charon):** "So the field became forty centimeters, and the plate twenty-four."
- **On screen:** "Snap's rules state ~37° tall × 32° wide; its own table implies ~26° × 38°; we design to the overlap, 32° × 26° `[S10]` · field 25.9° wide · plate 15.2° wide".

### Block 23 (`1:50–1:55` | Frames `3300–3450` | VO ID: `block_23`) - Act III
- **Visual:** split-screen: a generated over-the-shoulder still of hands resting on a desk (no faces); the preview with the deck lying on the desk below the field.
- **Narration (Charon):** "Hands rest low on the desk, never raised to eye level."
- **On screen:** "Model estimate, shoulder load: 10.1% (hands low) vs 36.9% (arm raised) of maximum effort `[S325]` `[S328]`".

### Block 24 (`1:55–2:00` | Frames `3450–3600` | VO ID: `block_24`) - Act III
- **Visual:** the deck close-up; each of the five voice buttons gets a caption with its spoken phrase, including Start Challenge. The cursor presses Flip Polarity and only puck B changes sign. `FieldModeSwitch` is labelled as a deck control, not a sixth voice command.
- **Narration (Charon):** "Five voice commands, each with a button twin for the Preview."
- **On screen:** "Calibrate · Sweep Mode · Flip Polarity · Reset Field · Start Challenge · each has a button `[S11]`".

### Block 25 (`2:00–2:05` | Frames `3600–3750` | VO ID: `block_25`) - Act III
- **Visual:** palette swatches over the preview; a puck is pushed into the other and its rim flashes coral.
- **Narration (Charon):** "Black is transparent on SPECS, so every color we use is bright."
- **On screen:** "`#00F0FF` · `#FFAA00` · `#00FF88` · `#FF3355` · `#FFFFFF` · `#000000` = transparent background".

### Block 26 (`2:05–2:10` | Frames `3750–3900` | VO ID: `block_26`) - Act III
- **Visual:** screen capture of the CLAD session: a `VirtualScene` apply creating the bench hierarchy, then `RecompileTypeScriptTool` returning its diagnostics.
- **Narration (Charon):** "CLAD built it through Lens Studio MCP: scene, scripts, compile."
- **On screen:** "CLAD + Lens Studio MCP: VirtualScene · scene-graphql · asset-graphql · RecompileTypeScriptTool `[S25]`".

### Block 27 (`2:10–2:15` | Frames `3900–4050` | VO ID: `block_27`) - Act III
- **Visual:** code close-up of one component: `onAwake()` only looks things up; every `.add(...)` sits inside `createEvent("OnStartEvent")`.
- **Narration (Charon):** "Listeners bind on start, never on awake, so nothing fires early."
- **On screen:** "InteractionKit, UIKit and voice listeners bind in OnStartEvent `[S28]`".

---

### Act IV: 2:15–3:00 - Proof, honest limits, close

### Block 28 (`2:15–2:20` | Frames `4050–4200` | VO ID: `block_28`) - Act IV
- **Visual:** the Logger panel beside the Interactive Preview as `RunAndCollectLogsTool` starts the suite registered in `Assets/Tests/LeafIndex.ts`.
- **Narration (Charon):** "Proof one: five LEAF scenarios run inside the Lens Studio Preview."
- **On screen:** "Leaf.lspkg 4.0 · @scenariosIndex · RunAndCollectLogsTool `[S30]`".

### Block 29 (`2:20–2:25` | Frames `4200–4350` | VO ID: `block_29`) - Act IV
- **Visual:** sped-up capture of the scenarios driving the Lens by themselves; each name lights up as it runs.
- **Narration (Charon):** "They calibrate, drag, sweep, press every twin, and test the arrow."
- **On screen:** "Scenario1_StandInCalibration · Scenario2_MultipoleDragStreamlines · Scenario3_ChladniEigenmodeSweep · Scenario4_VoiceAndButtonParity · Scenario5_OutOfFovAudioArrow".

### Block 30 (`2:25–2:30` | Frames `4350–4500` | VO ID: `block_30`) - Act IV
- **Visual:** the Logger panel with the real results, unedited, held still.
- **Narration (Charon):** "Five of five pass. The log stays on screen, unedited."
- **On screen:** the actual result line. Gate: change the narration if the count is not five.

### Block 31 (`2:30–2:35` | Frames `4500–4650` | VO ID: `block_31`) - Act IV
- **Visual:** terminal running `python -B scripts/verify_science.py`, then the ledger JSON open at the hero mode (494.5 Hz).
- **Narration (Charon):** "Proof two: one Python script recomputes every number we show."
- **On screen:** "Every number in this video comes from .planning/SCIENCE_CONSTANTS.json".

### Block 32 (`2:35–2:40` | Frames `4650–4800` | VO ID: `block_32`) - Act IV
- **Visual:** terminal running `npx vitest run` in `libs/eigenfield-core`.
- **Narration (Charon):** "The same core code is tested against those values with Vitest."
- **On screen:** "One physics core, shared by the Lens and its tests".

### Block 33 (`2:40–2:45` | Frames `4800–4950` | VO ID: `block_33`) - Act IV
- **Visual:** two-column card over the preview. Logic proven: calibration, drag, field lines, plate lock, button twins, arrow and chime. Feel unproven: brightness in a lit room, comfort over a whole lesson, ray pinch at 101 cm, real desk detection.
- **Narration (Charon):** "We label what Preview can't prove, like comfort over time."
- **On screen:** "logic proven · feel unproven `[S11]`".

### Block 34 (`2:45–2:50` | Frames `4950–5100` | VO ID: `block_34`) - Act IV
- **Visual:** a short card over the preview.
- **Narration (Charon):** "Nothing is recorded. No one is identified or followed."
- **On screen:** "No camera frames processed · speech matched to five phrases, then discarded · don't record, identify, or follow people `[S9]`".

### Block 35 (`2:50–2:55` | Frames `5100–5250` | VO ID: `block_35`) - Act IV
- **Visual:** back to the Interactive Preview: a slow orbit around the locked (2,3) plate with the field region behind it.
- **Narration (Charon):** "Aarav found resonance with his own hands. That is the lesson."
- **On screen:** none.

### Block 36 (`2:55–3:00` | Frames `5250–5400` | VO ID: `block_36`) - Act IV
- **Visual:** end card over the live preview: name, repository link, Devpost page link.
- **Narration (Charon):** "EigenField CymaticForge. Built with CLAD, Lens Studio, and LEAF."
- **On screen:** "Voice: Gemini TTS (Charon). Lens footage: Lens Studio Interactive Preview. Two illustrative stills are AI-generated and show no real people."

---

## 4. Recording checklist

1. Milestone 07 gate run finished; Logger panel captured unedited.
2. Preview captures recorded from the learner's seat (camera tilted about 20° down), plus one scene-view capture for block 01.
3. Narration generated from `video/vo-lines.json`; measured clip lengths copied into `video/timeline.ts` (each block still sums to 5.0 s).
4. Every on-screen number checked against the ledger or its citation.
5. No people's faces in any frame; no camera feed from a real room.
6. Mix mastered to −14 LUFS; upload is public on YouTube and under 3 minutes.
