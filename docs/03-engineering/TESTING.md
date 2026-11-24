# Testing Strategy
> Project: EigenField CymaticForge Sandbox · Owner: QA Verification, Security & Curriculum GTM Lead (ROLE-D) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [CODING_STANDARDS](CODING_STANDARDS.md) · [PERFORMANCE](PERFORMANCE.md) · [AI_EVALS](../04-ai/AI_EVALS.md) · [CICD](../05-ops/CICD.md) · [Science Ledger](../../.planning/SCIENCE_CONSTANTS.json)

## 1. Principles

1. **Science first.** Every physical number shown in the Lens is computed by [`scripts/verify_science.py`](../../scripts/verify_science.py), and the TypeScript core is tested against that output. If the ledger and the code disagree, the code is wrong.
2. **Test what judges see.** Each done criterion is a LEAF scenario that runs in Lens Studio Preview `[S11]` `[S30]`.
3. **Synthetic data only.** Fixtures are computed values and seeds. No recordings of people, no hand traces, no audio of users, no personal data `[S9]`.
4. **Status is tracked honestly.** Measured results are verified against `scripts/verify_science.py`, Vitest, `apps/web-simulator`, and `docs/verification/leaf-5of5.txt`.

## 2. The pyramid

```mermaid
flowchart BT
    L1["1. Science ledger<br/>python -B scripts/verify_science.py<br/>(NumPy reference, 0 failed assertions)"]
    L2["2. Vitest golden tests<br/>libs/eigenfield-core vs SCIENCE_CONSTANTS.json<br/>(80 unit tests + tsc)"]
    L3["3. LEAF scenarios in Preview<br/>5 x @scenariosIndex via RunAndCollectLogsTool"]
    L4["4. Web digital twin gate<br/>Build + 8 Vitest + Playwright E2E smoke"]
    L5["5. Manual Preview walkthrough<br/>the 3-minute lesson loop in Lens Studio"]
    L1 --> L2 --> L3 --> L4 --> L5
```

| Layer | Tool | Runs where | Catches | Gate |
|---|---|---|---|---|
| 1 Science ledger | Python 3.11+, NumPy | Local, CI | Wrong physics, wrong geometry, wrong budgets | `assertions_failed: []`, exit 0 |
| 2 Golden tests | Vitest 3.x (+ `tsc --noEmit`) | `libs/eigenfield-core`, CI | Core diverging from the ledger, nondeterminism | 80/80 passed |
| 3 LEAF | `Leaf.lspkg` 4.0 + `RunAndCollectLogsTool` (`waitSeconds: 15`) | Lens Studio Interactive Preview | Wiring, lifecycle, UI parity, end-to-end behaviour | `5/5 PASSED` (`docs/verification/leaf-5of5.txt`) |
| 4 Web digital twin | Vite, Vitest, Playwright | `apps/web-simulator`, CI | UI regressions, end-to-end physics drift | `npm run gate` PASS |
| 5 Manual demo | Person + Preview | Dev workstation | Feel, readability, pacing, visual polish | All steps observed |

---

## 3. Layer 2: Vitest golden tests

### 3.1 Where the expected values come from

`libs/eigenfield-core/test/fixtures/science_constants.json` is a byte-for-byte copy of [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json); copy it again whenever `verify_science.py` regenerates the ledger. Tests read expected values from the fixture; they never hard-code them. `constants.test.ts` checks that `SCIENCE` in `constants.ts` equals the fixture's values, so a stale constant fails immediately.

### 3.2 Golden cases

| Area | Test | Expected (ledger key) | Tolerance |
|---|---|---|---|
| Plate modes | `PLATE_MODES.length` and order | 14 modes, ascending (`chladni.modes_in_slider_range`) | exact |
| Plate modes | every `plateModeFrequencyHz(n, m)` | `chladni.modes_in_order[*].f_hz` | ±0.1 Hz |
| Hero mode | `plateModeFrequencyHz(2, 3)` | 494.5 Hz (`chladni.hero_mode`) | ±0.1 Hz |
| Octave identity | `f(1,5)` vs `2 · f(2,3)` | 989.0 Hz (`chladni.octave_identity`) | ±0.2 Hz |
| Out of band | `plateModeFrequencyHz(5, 6)` | 2,320.4 Hz, absent from `PLATE_MODES` | ±0.1 Hz |
| Resonance | `lorentzGain(f0, f0)` | 1 | 1e-9 |
| Detent | `snapToDetent(487)` | `{ fHz: 494.5, snapped: true, modeIndex: 2 }` (within ±2%) | exact |
| Detent | `snapToDetent(470)` | `snapped: false` (4.95% away) | exact |
| Grain lock, on resonance | `GrainField(600, 20261124)`, 360 steps at 494.5 Hz, `lockFraction(2)` | ≥ 0.92 (ledger NumPy run: 0.997) | threshold |
| Grain lock, off resonance | same seed, single-mode amplitude at 430.2 Hz (0.0684, `off_resonance_amplitude`) | ≤ 0.40, below the ★ threshold of 0.70 (ledger: 0.11; uniform baseline 0.096) | threshold |
| Determinism | two `GrainField(600, 20261124)` runs, 360 steps | identical `uv` arrays | exact |
| E-field curl | `probeCurlDiv("E", …).curl` at 20 random probe points (seeded) | 0 (`fields.identities.curl_E`) | < 1e-6 |
| E-field divergence | single charge, analytic vs `3qε²/(r²+ε²)^{5/2}` | `fields.identities.div_E` | relative 1e-6 |
| B-field | `div` and `curl` for a single wire | 0 and `2Iε²/(r²+ε²)²` | 1e-9 / relative 1e-6 |
| RK4 accuracy | B-field line around one wire from r = 6 cm, 24 steps | radius error < 0.1% (ledger: 2.2e-6) | threshold |
| Streamlines | `traceStreamlines("E", defaultSources, buf)` | returns 32; `counts[i] ≤ 24` | exact |
| One-Euro lag | ramp at 60 cm/s sampled at 60 Hz, steady state | 1.59 cm (`one_euro.lag_table`) | ±0.05 cm |
| One-Euro jitter | 10 Hz sine at rest, amplitude gain | 0.119 (`one_euro.rest_gain_at_10hz`) | ±0.01 |
| Biomechanics | `percentMvc("male", shoulderTorqueNm("male", 0, 90))` and the eye-level case | 10.1% and 36.9% (`biomechanics.results.male`) | ±0.1 |
| Endurance | `rohmertEnduranceS(36.9)`; `rohmertEnduranceS(10.1)` | ≈ 111 s; `null` | ±1 s; exact |
| Levitation | `levitationRatio` symmetric antiphase / in-phase at 1,715 Hz | 0.0 / 2.0 (`wave_tank.challenge_1_levitation`) | 1e-6 / ±0.01 |
| Double slit | `doubleSlitScore` for the default centred source | 0.115 (`default_source_score`) | ±0.01 |
| Double slit | source at x = 7 cm, z = +10 cm | inside the winning window [5.25, 8.5] cm, so ≥ 0.95 | threshold |
| Stars | `starsFor(3, 0.93)`, `(3, 0.86)`, `(3, 0.71)`, `(3, 0.5)` | 3, 2, 1, 0 | exact |
| FOV | `isOutOfView(16.1, 0)`, `(15.9, 12.9)`, `(0, 13.1)` | true, false, true | exact |
| Explainer | `explain(s)` for every key in the table | ≤ 12 words, non-empty | exact |
| Forbidden values | scan of `src/` for the rejected "Solfeggio" frequencies listed in the ledger's `audio.rejected` note | no match | exact |

The on-resonance threshold (0.92) is the ★★★ star threshold, not the ledger's 0.997, because the TypeScript `mulberry32` stream differs from NumPy's generator; the physics is the same, the random draws are not.

### 3.3 Contract test

`npx tsc --noEmit` type-checks the sources and the tests, which import the contract names, so a renamed export or changed signature fails the build. Milestone 03 adds a dedicated type-level file, `test/contract.test-d.ts`, that assigns every contract export to a variable typed with the contract's exact signature. Names the core exports beyond the contract (listed in its [README](../../libs/eigenfield-core/README.md)) are for tests and audits; Lens components and the web twin use only contract names.

### 3.4 Coverage targets

Measured with Vitest's V8 coverage on `eigenfield-core/src`: lines ≥ 90%, branches ≥ 80%. These are targets. Lens components are covered by LEAF behaviour, not by line coverage.

---

## 4. Layer 3: LEAF scenarios (`F-08`, `US-06`)

All five live in `Assets/Tests/` and are registered in `LeafIndex.ts` with `@scenariosIndex`. They run sequentially against one live Lens, so each scenario starts by pressing `ResetFieldButton` and asserts deltas rather than absolute start values `[S30]`. Each waits `sleep(1500)` at the start for deferred initialization. Waits for physics use simulated time (`tSimS` from the session), not wall-clock time, so results do not depend on the laptop's speed.

| Scenario | Driver | Steps | Asserts |
|---|---|---|---|
| `Scenario1_StandInCalibration` | `DefaultLeafInteractor` | trigger `CalibrateStandInButton` | `E-01.isCalibrated === true`; `EigenFieldRoot` at (0, −35, −95) within 0.01 cm; the button now reads "Recalibrate" |
| `Scenario2_MultipoleDragStreamlines` | `createIKInteractor()` (inside `run()`) | IK drag of `MultipoleToken_A` by `vec3(10, 0, 0)` world cm; then drag it into `MultipoleToken_B` | token moved ≥ 9 cm (One-Euro lag and clamps allow < 10); streamline count 32; \|curl E\| at the probe < 1e-6; separation never < 4.0 cm |
| `Scenario3_ChladniEigenmodeSweep` | `DefaultLeafInteractor` | trigger `ChladniPlateButton`, `StartChallengeButton`; set the slider to 487 Hz; wait 6 s of simulated time after the detent settles | frequency snapped to 494.5 Hz; dominant mode (2,3); lock fraction ≥ 0.92 (seeded); stars = 3 |
| `Scenario4_VoiceAndButtonParity` | `DefaultLeafInteractor` + voice handler entry point | for each of the 5 commands: reset, press the button, snapshot state; reset, call the voice handler with the command id, snapshot state | the two snapshots are equal for all 5 commands |
| `Scenario5_OutOfFovAudioArrow` | session test hook | `__testPlaceToken("A", [45, 1, 0])` (~25° off-axis; LEAF cannot rotate the Preview camera); then restore | arrow enabled and chime count +1; after restore the arrow is hidden within 0.5 s |

Notes:

- **Far-field routing is expected for the pucks.** The bench is 101 cm from the eyes, beyond seated reach, so the IK interactor reaches the puck with a far-field ray. For a deck button the CLAD guidance treats far-field routing as a reachability finding `[S30]`; for the pucks it is the intended input (correction C13).
- **Setting the slider.** Preferred: drive the UIKit `Slider` through its value property or a LEAF drag. Verify the property name with an `asset-graphql` query in Milestone 07; fallback: call `EigenFieldSession.instance.setFrequency(487)`, which is the same method the slider handler calls.
- **Voice in Preview.** Voice may not work in Preview `[S11]`, so Scenario 4 calls `FrequencySliceController`'s command handler directly with the matched command id, the same function `AsrModule` results are routed to.
- **Output.** Each scenario prints one line in the format of [CODING_STANDARDS](CODING_STANDARDS.md) Section 6.2, carrying the `E-05` fields (`scenarioId`, `criterionNumber`, `status`, `durationMs`, `fpsMin`, `metric`). Preview `fpsMin` is logged for regression tracking only; it is not a device frame-rate claim ([PERFORMANCE](PERFORMANCE.md) Section 4).

Run: `RecompileTypeScriptTool` (0 diagnostics) → `RunAndCollectLogsTool` with `waitSeconds: 8` → expect five `PASSED` lines and `SUMMARY passed=5/5`.

---

## 5. Other test types

| Type | What | Tool / method | Gate |
|---|---|---|---|
| Unit | Core functions | Vitest | Section 3 |
| Integration | Session + components in the running Lens | LEAF | Section 4 |
| End-to-end (repository) | Bible integrity | E2E suite, 177 checks | 177/177 |
| Contract | Core exports vs shared contract; `api/openapi.yaml` lists exactly `API-01`..`API-05` and `E-01`..`E-05` | `tsc --noEmit`; E2E check | 0 errors |
| Load / performance | Frame time under stress | Scenarios in [PERFORMANCE](PERFORMANCE.md) Section 5 | Budgets met on device |
| Security / privacy | No secrets; no network calls in MVP code; no camera-frame access; ASR text never logged | `rg` audits in CI: `fetch\(`, `XMLHttpRequest`, `RemoteServiceModule`, `CameraModule`, key-like strings | 0 matches in MVP code |
| Accessibility | Palette channel ≥ 128; text size 28–44; web twin contrast | Review checklist; WCAG 2.2 checks on the web twin `[S340]` | Checklist ticked |
| AI explainer | Badge text ≤ 12 words, deterministic | Vitest (`explain`) and [AI_EVALS](../04-ai/AI_EVALS.md) | 0 failures |
| Web twin (Could) | Page loads, drag works, instrument switch works | Playwright smoke (desktop + 2 mobile profiles) | Only if Milestone 08 runs |

## 6. Test data

- Seed 20261124 everywhere (`mulberry32` in TypeScript, `numpy.random.default_rng` in Python).
- Default bench: pucks at local (−8, 1, 0) and (+8, 1, 0), field mode `E`, Field Lines instrument.
- Fixed physics inputs: 487 Hz (detent capture), 494.5 Hz (hero mode), 430.2 Hz (off-resonance), 1,715 Hz and 3,430 Hz (challenges).
- No personal data of any kind. Screenshots and logs contain only the Lens.

## 7. CI and phase gates

| Where | Job | Command | Blocks merge |
|---|---|---|---|
| repository root GitHub Actions | Golden tests | `npm install && npx vitest run` in `libs/eigenfield-core/` | Yes |
| repository root GitHub Actions | Contract | `npx tsc --noEmit` in `libs/eigenfield-core/` | Yes |
| repository root GitHub Actions | Audits | `rg` security and forbidden-value searches | Yes |
| repository root (local) | Science ledger | `python -B scripts/verify_science.py` | Yes |
| repository root (local) | E2E | `python -B e2e_verification/run_e2e_suite.py --tier all` | Yes |
| Dev laptop with Lens Studio | Compile + LEAF | `RecompileTypeScriptTool`, `RunAndCollectLogsTool` | Yes, from Milestone 07; logs pasted into the ledger |

LEAF cannot run in hosted CI because it needs the Lens Studio editor; its result is recorded in the handoff ledger with the log lines.

Phase gates (from the brief, Section 14): Milestone 03 Vitest green · Milestone 04/05/06 compile 0 diagnostics · Milestone 07 LEAF 5/5 · Milestone 08 Vitest + Playwright smoke · Milestone 09 177/177 and 0 science failures. Loop rule: fix and re-run until green, at most 5 iterations, then stop and write the blocker into the ledger.

## 8. Manual Preview demo script (layer 5)

Run in Lens Studio Preview before recording the video. Each step lists what a person must see.

| # | Time | Action | Must see |
|---|---|---|---|
| 1 | 0:00 | Open Preview | Cyan desk reticle and the "Calibrate Tabletop (Stand-In)" button just below gaze; nothing else lit |
| 2 | 0:10 | Click the button | Bench appears at real size; button docks into the deck as "Recalibrate" |
| 3 | 0:20 | Walk with WASD a few steps, look back | Bench stays fixed on the desk (world-locked) |
| 4 | 0:30 | Drag puck A toward puck B | Field lines bend live; at contact the pucks stop at 4.0 cm and flash Coral Fault |
| 5 | 0:50 | Drag the paddlewheel near a charge | It stays still in E-mode; switch to B-mode, place it in a wire core, it turns |
| 6 | 1:10 | Press "Chladni Plate", drag the slider up from 100 Hz | Sand scatters off resonance; near 494.5 Hz the slider springs into the detent and grains settle on the (2,3) nodal lines; "Strobe view (slowed)" label visible |
| 7 | 1:40 | Press "Start Challenge" | 30 s timer; "NODAL LOCK ACHIEVED ★★★" when lock ≥ 0.92; explainer badge on the plate |
| 8 | 2:10 | Press "Wave Tank", then a challenge | Interference pattern at true wavelength; stars awarded per the ledger thresholds |
| 9 | 2:30 | Drag a puck far to the side | Amber arrow at the view edge and a chime; returns hide the arrow |
| 10 | 2:40 | Run the LEAF suite, show the Logger | Five `PASSED` lines and `SUMMARY passed=5/5` |

Fallbacks: if voice does not respond, use the button twin (expected in Preview); if a step fails, stop, log it in the ledger, and fix before recording.
