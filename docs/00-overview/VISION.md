# Vision - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](PROJECT_BRIEF.md) · [PITCH](PITCH.md) · HACKATHON_PLAN · ROADMAP · IMPACT

---

## 1. Canonical selection


---

## 2. Vision and mission

**Vision.** Every learner can put an invisible piece of physics on the desk in front of them, at real size, move its sources with their own hand, and see the structure respond.

**Mission.** Build a tabletop physics lab for SPECS glasses whose every number can be traced to a published measurement or a single verification script, starting with three instruments that share two sources: Field Lines, a Wave Tank in air, and a Chladni plate matched to a published experiment `[S329]`.

---

## 3. North-star metric

**Explained resonance locks per week.** A count of sessions in which a learner reaches at least two stars in any challenge and the explainer badge for that result is shown.

Why this metric:

- It requires the whole loop to work: calibrate, manipulate, find the physics, read why it happened. A session that only watches does not count.
- It is measurable without identifying anyone: the lens logs `challenge_completed` with `stars` locally ([UI_SPEC](../02-design/UI_SPEC.md) Section 7), and in v1 a classroom can export an anonymous count.

| Input metric | Definition | MVP (hackathon) evidence | v1 (production) target (planning assumption) |
|---|---|---|---|
| Time to first field | Seconds from Lens start to the first rendered field after Calibrate | Timed in the Preview recording | Under 10 s |
| Loop completion | Share of sessions that reach any challenge | Not measured (no users yet) | Half of classroom sessions |
| Physics integrity | Failed assertions in `scripts/verify_science.py` and golden tests | Must be 0 before submission | 0 in every release |
| Verification | LEAF scenarios passing | Must be 5/5 before the video is cut | 5/5 in every release |
| Frame time | Worst single-instrument script time on device | Budget 2.15 ms of a 22.2 ms frame; not yet measured | Measured on SPECS, within budget |

No figure in this table is a result. The MVP column says how the hackathon build proves each one; the v1 column is a target to be tested in pilots.

---

## 4. The picture at 1, 5 and 10 years

```mermaid
flowchart LR
    M0["MVP, Dec 2026<br/>Lens Studio Preview<br/>3 instruments, 3 challenges<br/>5 LEAF scenarios"] --> Y1["1 year, 2027<br/>SPECS in pilot labs<br/>desk detection, Indic UI<br/>shared bench for pairs"]
    Y1 --> Y5["5 years, 2031<br/>Library of instruments<br/>shared by instructors<br/>same ledger discipline"]
    Y5 --> Y10["10 years, 2036<br/>Physics on any surface<br/>glasses as ordinary<br/>lab equipment"]
```

| Horizon | What exists | What has to be true |
|---|---|---|
| **MVP (hackathon), Dec 2026** | One Lens, three instruments (Field Lines, Wave Tank, Chladni Plate), three challenges, honest Stand-In calibration, five LEAF scenarios, a science ledger reproduced by one Python script | It runs end to end in Lens Studio Preview and every on-screen number matches the ledger |
| **1 year, 2027 - v1 (production)** | The same lab on SPECS hardware in a few pilot engineering and physics labs in India; desk detection replaces the Stand-In (kept as an override); Indic-language interface (LOCALIZATION); two learners sharing one bench; a parabolic reflector instrument in ray mode | Frame time measured on device within budget; instructors say the plate lesson saves setup time; accessibility gaps in [ACCESSIBILITY](../02-design/ACCESSIBILITY.md) closed |
| **5 years, 2031** | A library of instruments (optics bench, beam deflection, heat flow) that instructors assign as short lessons, each with its own ledger entry and golden tests | Every new instrument passes the same rule: a published source or a reproducible computation for every number, and an honesty label for every simplification |
| **10 years, 2036** | Learners use glasses at a lab bench as routinely as they use an oscilloscope; the virtual instrument sits next to the real one and the two can be compared | Glasses light and comfortable enough for a full lab session, and lessons that measured better learning than the flat alternative |

The horizons beyond v1 are direction, not commitments; each one depends on the evidence gathered in the one before it.

---

## 5. Principles

1. **Science wins.** If the physics and the spectacle disagree, the physics stays and the spectacle changes. The plate's hero mode is (2,3) at 494.5 Hz because that is what the measured dispersion of a 240 mm × 1 mm aluminium plate gives `[S329]`; the paddlewheel stays still in an electric field because curl E = 0.
2. **Label every simplification.** "Strobe view (slowed)", "Model plate: real plates differ by >10%", "Levitation: audible-band analogue of 40 kHz levitators" `[S331]`, "Heavy grains go to nodes; fine powder goes to antinodes" `[S330]`.
3. **Draw in the world, not in front of the face** `[S10]`. Information sits on the object it describes; nothing is head-locked except a small out-of-view arrow.
4. **Hands low, eyes on the bench.** The model shoulder load for a tabletop low pinch is 10.1% MVC against 36.9% MVC for an eye-level mid-air panel (model estimate) `[S325]` `[S328]`.
5. **Honest stand-ins.** Preview cannot see a desk, so the lens shows a button that says it stands in `[S11]`. No faked recognition.
6. **Private by default.** No camera frames, no microphone audio, no identities leave the device (`ADR-0005-A1`).
7. **Verified, not asserted.** A claim is done when a test proves it: the science script, the golden tests, the five LEAF scenarios.

---

## 6. Why now

| Shift | What changed | Why it matters for this product | Source |
|---|---|---|---|
| Consumer glasses | Snap announced consumer SPECS in 2026, with a 51° diagonal field of view and 7 ms motion-to-photon latency | A tabletop lab can target hardware that students may actually wear, not only developer kits | `[S324]` |
| Agentic Lens building | Devpost's Round 2 asks builders to plan with the skill pack and build with CLAD and the Lens Studio MCP | A small team can build, test and iterate a physics Lens with agents, provided the specification is exact; our ledger and phase prompts are that specification | `[S321]` `[S322]` |
| Preview-first evaluation | Judges review a recording of Lens Studio Preview | Every lesson must be demonstrable with a mouse, which forced the single-pointer, button-twin design that also serves accessibility | `[S11]` `[S321]` |
| Mature procedural meshes | Runtime `MeshBuilder` with `SimpleVertexBaseColor.lspkg` | Analytic fields, wave surfaces and 600 grains can be regenerated each frame without imported models | `[S37]` |
| Performance guidance | Snap documents a 45 FPS target for SPECS Lenses | The budgets are designed against the real target (22.2 ms per frame), with physics on a fixed 60 Hz clock | `[S323]` |

---

## 7. Impact thesis

**Claim.** Letting learners move sources and watch real-scale spatial structure respond is spatial training, and spatial training matters for STEM.

**Evidence it rests on.**

- Spatial ability predicts who enters and succeeds in STEM fields, across about 50 years of longitudinal data `[S333]`.
- Spatial skills are malleable: a meta-analysis of 217 training studies found an average effect of Hedges' g ≈ 0.47, with gains that last and transfer `[S332]`.

**What we do not claim.** We do not claim EigenField improves exam scores, reduces attrition, or replaces physical labs. Those are hypotheses for v1 pilots.

**How v1 would test it.**

| Question | Method | Measure |
|---|---|---|
| Do learners understand the lesson better than with a flat simulation? | Two sections of one course: one uses EigenField, one uses PhET *Wave Interference* `[S334]` for the same lesson | Pre/post concept questions on interference, nodes and curl |
| Does the plate lesson save instructor time? | Instructor log of setup and clean-up time with a physical Chladni rig vs EigenField | Minutes per session |
| Is it comfortable? | Short comfort questionnaire after 15 minutes | Reported discomfort, dropouts |

Results would be reported whatever they show. The business case in IMPACT depends on them and is not assumed here.
