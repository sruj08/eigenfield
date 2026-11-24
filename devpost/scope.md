---
doc: scope
status: approved
version: 2.0
last_updated: 2026-11-24
---

# EigenField CymaticForge Sandbox
A tabletop physics lab for SPECS: drag two pucks and watch field lines bend, waves interfere, and sand find the silent lines of a ringing plate, at real size on your desk, in Lens Studio's preview.

> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [design-brief.md](design-brief.md) · [prd.md](prd.md) · [spec.md](spec.md) · [Project Brief](../docs/00-overview/PROJECT_BRIEF.md)

- **Round 2 context:** deadline Dec 7, 2026, 5:00 PM ET; Design, Technical Implementation, Innovation/Idea and Presentation are weighted equally; judges watch a video of the preview, under 3 minutes `[S321]`.

## The Unique Kernel
A real-size Chladni plate whose frequencies are a measured plate's frequencies: the learner sweeps the drive, the slider clicks into resonance at 494.5 Hz, and 600 grains settle onto the nodal lines of mode (2,3) on their own desk `[S329]`. The same two pucks also drive field lines and a wave tank, so one pair of hands-on sources teaches fields, interference and vibration in one coherent lab, with every number reproducible by one script.

## Who It's For
**Aarav Kulkarni, 19, a second-year electronics student in Pune.** He can write down Coulomb's law and the wave equation but cannot picture how two charges shape a field or why a ringing plate makes patterns. Today he looks at flat textbook figures and, at best, a mouse-driven simulation on a laptop `[S334]`.

**Dr. Meera Krishnan, 41, who runs a physics teaching lab in Chennai.** Her physical Chladni rig takes a long setup and spills sand; she wants a zero-setup plate she can trust because its numbers match a published experiment.

## The Core Loop
1. Press "Calibrate Tabletop (Stand-In)": a real-size bench appears on the desk.
2. Explore: drag the pucks, watch 32 field lines bend, see the paddlewheel refuse to turn in an electric field, and use `FieldModeSwitch` to compare wire currents.
3. Switch to the Chladni Plate and sweep the frequency until the slider clicks into a resonance and the grains lock.
4. Press "Start Challenge", earn one to three stars, and read the 12-word explanation on the object.
5. Reset and try another challenge (levitation trap or double-slit steer in the Wave Tank).

Learners come back because each challenge is short (30 s), scored, and has a physical reason that the badge explains in one line.

## Inspiration & Identity
- **Chladni and Faraday:** sand on a bowed plate, and Faraday's finding that heavy grains go to nodes while fine powder goes to antinodes `[S330]`. We model heavy grains and label it.
- **Tuan et al. (2015):** the measured resonances of a 240 mm × 1 mm aluminium plate give our dispersion (C = 0.222 m²/s) and the 14 modes in 100–2,000 Hz `[S329]`.
- **PhET *Wave Interference*:** the bar for clarity; we add real scale, depth, and low hands `[S334]`.
- **Snap's AR design rules:** use the glasses' strengths and keep information on the object `[S10]`.
- **Feel:** a quiet, precise lab at night. Bright lines on a transparent background (`#000000` is never used as a panel), Electric Cyan `#00F0FF` and Solar Amber `#FFAA00` for the two sources, Luminous Emerald `#00FF88` for nodes and success, Coral Fault `#FF3355` only for contact, Crisp White `#FFFFFF` text. Motion is calm and interruptible.

## Why This Matters to the Learner
Spatial ability predicts who enters and stays in STEM `[S333]`, and spatial skill is trainable `[S332]`. Aarav does not need another animation; he needs to move the sources himself and feel the bench respond. Finding the (2,3) resonance by hand, and hearing the plate ring at its own pitch, turns an eigenvalue into something he has done.

## What "Working" Looks Like
In Lens Studio's preview on a laptop, with no glasses:
1. One click on "Calibrate Tabletop (Stand-In)" places the bench at (0, −35, −95) cm.
2. Dragging puck A redraws 32 field lines; the paddlewheel stays still in E-mode and spins only inside a wire core in B-mode.
3. **The "oh, that's cool" beat:** on the 24 × 24 cm plate, the slider snaps from 487 Hz to 494.5 Hz, the readout says mode (2,3), the plate's tone plays, and in under 6 s the grains form the nodal pattern and the badge reads "NODAL LOCK ACHIEVED ★★★".
4. Each of the five voice commands ("Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field", "Start Challenge") has a button that does the same thing.
5. A puck dragged out of view triggers a chime and an amber arrow.
6. Five LEAF scenarios (`Scenario1_StandInCalibration` … `Scenario5_OutOfFovAudioArrow`) run and report their results.

## The POC Boundary
In (MVP, hackathon), by priority:
- **Must:** stand-in calibration (`F-01`); puck drag with clamps and hard-sphere contact (`F-02`, `F-02.1`); Field Lines (`F-03`); Chladni Plate with 600 grains and resonance detents (`F-04`, `F-04.1`, `F-04.2`); Control Deck with slider and five voice-button pairs (`F-05`); comfort guard (`F-07`); five LEAF scenarios and golden-value physics tests (`F-08`, `F-08.1`).
- **Should:** E/B toggle and paddlewheel (`F-03.1`); Wave Tank (`F-03.2`); Chladni lock challenge (`F-05.1`); auto-sweep (`F-05.2`); plate-mode audio and out-of-view arrow (`F-06`).
- **Could:** double-slit baffle (`F-03.3`); levitation and double-slit challenges (`F-05.1`); shoulder-load chip (`F-02.2`); browser twin (`F-08.2`, only after the LEAF gate is green).

## Later
- Real desk placement with `WorldQueryModule`, keeping the stand-in as an override.
- Far-field ray pinch tuned on glasses; two-hand gestures and the SnapML gesture classifier.
- A parabolic reflector in ray mode and more plate shapes.
- An optional language-model explainer through Remote Service Gateway, with the fixed table as fallback.
- A shared bench for a class (SyncKit).

## Explicitly Cut
- **Floating screens and head-locked dashboards:** they cover the experiment and break the design habits `[S10]`.
- **Camera recognition of the desk in the MVP:** the preview cannot do it `[S11]`; the stand-in button replaces it.
- **Two-hand gestures in done criteria:** a mouse cannot perform them in the preview `[S11]`.
- **Voice-only actions:** voice may not work in the preview; every phrase has a button.
- **"Healing" or "special" frequencies:** no physical basis; the Lens plays only the plate's own mode frequencies.
- **Unsourced statistics:** removed from all materials; only cited evidence is shown.
- **Recording, identifying, or following people:** this is a lab on your own desk. Don't record, identify, or follow people.
