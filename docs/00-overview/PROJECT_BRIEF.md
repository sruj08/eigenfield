# Project Brief - EigenField CymaticForge Sandbox
> Project: EigenField CymaticForge Sandbox · Owner: Principal Spatial Systems Architect (Lead Systems Architect) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PRD](../01-product/PRD.md) · [ARCHITECTURE](../03-engineering/ARCHITECTURE.md) · [Science Ledger JSON](../../.planning/SCIENCE_CONSTANTS.json) · Phase Prompts

---

## 0. How to Use This File

This is the **single source of truth** for the whole repository. Every other document, every phase prompt in `docs/03-engineering/`, every TypeScript constant, and every LEAF assertion must agree with it. When two files disagree, this file wins; when this file and [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json) disagree on a number, the JSON wins because it is recomputed by [`scripts/verify_science.py`](../../scripts/verify_science.py) and asserted on every run.

Three rules for every agent and every human:
1. **Numbers come from the ledger.** Never type a physical constant from memory. Run `python -B scripts/verify_science.py` and copy from the JSON.
2. **IDs are locked.** The registry in Section 6 is the full set. New capabilities are dotted sub-items of an existing ID (for example `F-04.2`), never a new top-level number. The repository's read-only E2E suite rejects any other ID.
3. **Preview first.** Every done criterion must be visible in Lens Studio's Preview on a laptop, because judges only watch the video `[S11]` `[S321]`.

---

## 1. Canonical Council Declarations

- **Subtitle:** *A tabletop physics lab for SPECS: drag two pucks and watch field lines bend, waves interfere, and sand find the silent lines of a ringing plate.*

---

## 2. Identity, Problem, Idea Type and the Secret

### 2.1 One-liner
**EigenField CymaticForge** turns the desk in front of you into a physics bench: two glowing pucks you can pinch and drag, and three instruments (Field Lines, Wave Tank, Chladni Plate) that show at real size what textbooks can only draw flat.

### 2.2 Who it is for and why it matters
- **Primary user:** first- and second-year engineering and physics undergraduates learning vector fields, waves, and vibration, and the instructors who teach them (personas P1–P2 in PERSONAS).
- **Why spatial matters (evidence, not slogans):** spatial ability predicts entry into and success in STEM across 50 years of longitudinal data `[S333]`, and spatial skill is trainable, with an average training effect of Hedges' *g* ≈ 0.47 across 217 studies `[S332]`. A lab that lets learners move sources and watch 3D structure respond is a spatial-training tool, not just a visualiser.
- **Why glasses beat a laptop here:** the lab **draws in the world** (real-size plate and field on the real desk), **leaves your body free** (hands rest low, eyes stay on the bench), and keeps the learner's view on the physical workspace they share with a lab partner `[S10]`. The closest laptop equivalent, PhET's *Wave Interference* `[S334]`, is excellent but flat and mouse-bound; EigenField's difference is real-scale placement, hands-low manipulation, and coupled instruments that share the same two sources.

### 2.3 Idea type and the secret
- **Idea type:** "Doesn't exist" synthesis of Domain 1 (embodied lab) and Domain 4 (invisible phenomena) `[S251]`.
- **The secret:** most first AR tries are a website floating in front of your face `[S10]`. Lens Studio's runtime `MeshBuilder` with `SimpleVertexBaseColor.lspkg` (asset UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) can rebuild analytic field lines, a wave surface, and a 600-grain Chladni plate every frame inside a 45 FPS budget `[S37]` `[S323]`. Every 3D object in the lens is generated in code, so there is no imported model to break, and every physical number on screen is reproducible by one Python script.

---

## 3. Hackathon Constraints (Round 2, verified 2026-11-24)

| Item | Verified fact | Source |
|---|---|---|
| Event | *Learn AR with SPECS*, **Round 2** (Round 1, Oct 15 – Nov 9, moved to its own page) | `[S321]` `[S342]` |
| Submission period | **Nov 10, 2026 12:00 PM ET → Dec 7, 2026 5:00 PM ET** (= **Dec 8, 03:30 IST**) | `[S321]` |
| Live Project Review | **Thu Dec 3, 12:00 PM ET** (22:30 IST). Post in Discord `#devpost-learn-feedback`, tag "Learn AR with SPECS" and "Will It Ship" | `[S322]` |
| Stage One (pass/fail) | New project started in the period; planned with the skill pack (`devpost/` folder at repo root); built with CLAD + Lens Studio MCP; runs in Lens Studio Preview | `[S321]` |
| Stage Two (equal weights, 25% each) | **Design** (complete, coherent product, not a tech proof of concept) · **Technical Implementation** (quality, use of CLAD, Lens Studio, MCP) · **Innovation/Idea** · **Presentation** (video shows it working end-to-end; problem, audience, why it matters) | `[S321]` |
| Deliverables | Public YouTube video **under 3:00** showing the Lens Studio Preview; GitHub/GitLab/Bitbucket repo with Lens Studio project files and `devpost/` at the root (private repo must be shared with `testing@devpost.com` and `jholmes@devpost.com`); short description | `[S321]` `[S322]` |
| Tooling | Lens Studio **5.22 or later**; if CLAD sign-in fails, Devpost recommends **5.23.2** | `[S322]` |
| Prizes | $1,250 / $750 / $500 | `[S1]` `[S321]` |
| Judges | Joe Holmes, Darlyze Calixte (Devpost); panel may change | `[S1]` `[S321]` |
| Team and calendar | 4-role pod, 14 calendar days counting both ends (Nov 24 → Dec 7). See Section 16 | HACKATHON_PLAN |

**Design implication of the Round 2 rubric:** "Design" now asks for a *complete product experience*. A physics demo alone reads as a proof of concept. The product spine is therefore a **guided 3-minute lesson loop** (calibrate → explore → three challenges with stars → explanation badge on the object), not a menu of effects.

---

## 4. v2.0 Corrections Register (what changed from v1.0 and why)

Every row below was found by checking a v1 claim against a primary source or the science ledger. Downstream documents must use the right-hand column.

| # | v1.0 statement | v2.0 truth | Evidence |
|---|---|---|---|
| C1 | Deadline Nov 9, 2026; 50% Design + 50% Technical | Round 2 deadline **Dec 7, 2026 5 PM ET**; **four equal criteria** | `[S321]` |
| C2 | "Locked 60 FPS" | SPECS Lens target is **45 FPS (22.2 ms/frame)**; physics runs on a fixed **60 Hz simulation clock** (sub-stepped, deterministic) independent of render rate | `[S323]` |
| C3 | FOV "37° × 32°" used as exact | Snap's own rules state ~37° tall × 32° wide, but its usable-area table implies ~24–27° tall × ~38° wide. **Design envelope = 32° wide × 26° tall** (the intersection). Consumer SPECS (2026) is rated 51° diagonal | `[S10]` `[S324]` ledger `fov` |
| C4 | Active plate 60 × 45 cm "fits the FOV" | A 60 cm plate at 95 cm spans ~41°; it does not fit. **Field region 40 × 30 cm (25.9° × 6.0°)**, **Chladni plate 24 × 24 cm (15.2° × 4.8°)**. The 80 × 60 cm desk is the stand-in surface and is intentionally larger than the view | ledger `layout` |
| C5 | Chladni (3,2) locks at 432 Hz and 864 Hz | With the measured dispersion of a 240 mm × 1 mm aluminium plate (f = C k², C = 0.222 m²/s), **(2,3) = 494.5 Hz**. 864 Hz is not a (2,3) frequency in any model. The octave of (2,3) is **(1,5) = 989.0 Hz** because 1²+5² = 2(2²+3²) | `[S329]` ledger `chladni` |
| C6 | Audio stems at 432/528/648/864 Hz "Just Intonation" | 528/432 = 11/9 is **not** a just interval (it is the "Solfeggio" number). Sonification plays the plate's own mode frequencies; the lock chord is 1 : 5/4 : 3/2 : 2 on the locked mode | ledger `audio` |
| C7 | Real-time cos(ωt) animation at audio frequency | A 494.5 Hz oscillation sampled at 45 FPS aliases (display Nyquist 22.5 Hz). The UI shows a **stroboscopic slow-motion view (0.75 Hz on screen)** and labels it "Strobe view" | ledger `frame_budget.strobe` |
| C8 | Curl paddlewheel "rotors" in the E-field | The softened Coulomb field is **curl-free everywhere** (verified numerically). The paddlewheel stays still in E-mode (the lesson) and spins only inside a wire core in **B-mode** | `[S341]` ledger `fields` |
| C9 | One-Euro gives "zero lag" | Any low-pass filter adds lag. With f_c,min = 1.2 Hz and β = 0.08 cm⁻¹: lag 0.06 cm at 0.5 cm/s, 1.59 cm at 60 cm/s; 10 Hz tremor at rest attenuated to 0.119 (−18.5 dB) | `[S327]` ledger `one_euro` |
| C10 | Tabletop < 8.4% MVC vs mid-air > 34% MVC (unsourced) | Model estimate (de Leva segments, Consumed Endurance T_max): **tabletop low pinch 10.1% MVC** (below Rohmert's 15% threshold) vs **eye-level mid-air 36.9% MVC → ~111 s endurance** (male reference; female 8.8% vs 32.5%) | `[S325]` `[S328]` ledger `biomechanics` |
| C11 | "32–45% of STEM attrition stems from spatial dimensionality collapse" | Not traceable to a primary source; **removed**. Replaced with the spatial-ability evidence in Section 2.2 | `[S332]` `[S333]` |
| C12 | SnapML INT8 bimanual gesture classifier in the MVP | Preview cannot show two-hand gestures or live camera ML `[S11]`; the classifier moves to v1. MVP explainer is a deterministic lookup | `[S11]` |
| C13 | Bench at 95 cm is touched directly | 101 cm eye-to-bench is beyond seated reach (~70 cm). On device, pucks use IK far-field ray pinch with the hand resting low; in Preview the mouse drives `MouseInteractor` | ledger `layout.reach_note` |
| C14 | Lens Studio 5.25+ only | 4.0 package names (`InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`) ship from 5.25 `[S27]`; Devpost's sign-in fallback 5.23.2 uses the pre-4.0 names. Milestone 02 probes the installed version and applies the rename map | `[S27]` `[S322]` |
| C15 | 1,024-vertex wave surface for all waves | 32 × 32 is enough for the plate (≥ 10 samples per wavelength), not for air waves at 8 kHz (λ = 4.29 cm). Wave Tank uses **64 × 48 = 3,072 vertices** (6.75 samples per wavelength) | ledger `chladni.grid`, `wave_tank.grid` |

---

## 5. Personas (summary)

| ID | Persona | Core pain | What EigenField gives them |
|---|---|---|---|
| **P1** | **Aarav Kulkarni (19)**, 2nd-year ECE student, Pune | Cannot picture how two charges shape a field or why a plate rings in patterns | Drag-and-see field lines; find the (2,3) resonance himself and watch the sand obey |
| **P2** | **Dr. Meera Krishnan (41)**, associate professor, NIT lab, Chennai | A physical Chladni rig (plate, exciter, signal generator, sand) is slow to set up and messy to share across a class | A zero-setup, real-size plate whose frequencies match a published experiment `[S329]` |
| **P3** | **Vikram Deshmukh (34)**, acoustics engineer, Bengaluru | Wants to explain interference and nodes to clients quickly | Wave Tank with a snap-in double slit and a levitation-node demo, true air wavelengths |
| **P4** | **Joe Holmes & Darlyze Calixte** (judges) | Review many videos without running code; the rules penalise floating screens and fake recognition | A 5-second hook, an honest Stand-In, a complete lesson loop, LEAF logs on screen |

---

## 6. Locked Identifier Registry

The registry is closed at **38 IDs**: `F-01`..`F-08`, `US-01`..`US-06`, `E-01`..`E-05`, `API-01`..`API-05`, `R-01`..`R-05`, `ADR-0001`..`ADR-0005` (plus the `ADR-0000` template), `M-01`..`M-04`. Sub-items use a dot suffix.

### 6.1 Features (`F-01`..`F-08`) with MoSCoW

| ID | Feature (owning component) | Specification | MoSCoW | Scope | Stories |
|---|---|---|---|---|---|
| `F-01` | **Tabletop calibration and Preview Stand-In** (`CalibrationStandInController`) | Boots with a cyan wireframe desk reticle and a big `UIKit.lspkg` `"System3"` button **"Calibrate Tabletop (Stand-In)"** at world `(0, -28, -78)` cm. Pressing it anchors `EigenFieldRoot` at `(0, -35, -95)` cm and docks the button into the Control Deck as "Recalibrate". On device, `WorldQueryModule` hit-testing replaces the stand-in (v1) | **Must** | MVP + v1 | `US-01` |
| `F-02` | **Multipole puck manipulation** (`MultipoleTokenController`) | Two procedural pucks (Ø 4.0 cm × 2.0 cm torus with Vernier ring) using `InteractionKit.lspkg` `Interactable` + `InteractableManipulation`, bound inside `OnStartEvent`. IK selects the closest interactable within the ~1.5 cm fingertip tolerance `[S28]`. Positions filtered by One-Euro (`M-03`) | **Must** | MVP + v1 | `US-02` |
| `F-02.1` | Hard-sphere and bounds clamp | Centre separation ≥ 4.0 cm (pucks touch, never overlap); pucks clamped to the field region (40 × 30 cm); contact flashes the fault colour `#FF3355` for 300 ms, at most once per second (photosensitivity limit) | **Must** | MVP | `US-02` |
| `F-02.2` | Biomechanics readout | Optional chip showing the model shoulder load for "hands low" vs "arm raised" postures (10.1% vs 36.9% MVC) as a design-rationale moment in the video; never measures the user | **Could** | MVP | `US-05` |
| `F-03` | **Field Lines instrument** (`EigenFieldSolver`) | ≤ 32 RK4 streamlines × 24 steps of 1.0 cm from Plummer-softened sources (ε = 2.5 cm), rendered as additive ribbons (1,536 vertices) via pre-allocated `MeshBuilder` buffers (`M-01`) | **Must** | MVP + v1 | `US-02` |
| `F-03.1` | E/B toggle and paddlewheel probe | E-mode: point charges; B-mode: line currents normal to the desk. A draggable paddlewheel reads analytic curl and divergence; it is still in E-mode and spins only inside a wire core in B-mode | **Should** | MVP | `US-02` |
| `F-03.2` | **Wave Tank instrument** | Air acoustics at true scale (c = 343 m/s), Helmholtz superposition of the two pucks as coherent sources with phase offset Δφ, 64 × 48 vertex surface, strobe view (`M-02`) | **Should** | MVP | `US-03` |
| `F-03.3` | Snap-in double-slit baffle | Procedural wall (40 × 4 × 1 cm) with slits at x = ±6 cm, 3 cm wide; Huygens–Fresnel secondary sources; reflections ignored and labelled | **Could** | MVP | `US-03` |
| `F-04` | **Chladni Plate instrument** (`CymaticMeshGenerator`) | The 240 mm × 1 mm aluminium plate of Tuan et al. `[S329]` at 1:1 scale: 32 × 32 vertex surface, response = Lorentzian sum of the 14 in-range (n,m) modes at Q = 60, emerald nodal contours (`M-02`) | **Must** | MVP + v1 | `US-03` |
| `F-04.1` | 600-grain nodal clustering | Seeded Langevin descent on A(f)²·W² with reflecting walls; heavy-grain model (sand to nodes) `[S330]`. Lock fraction = share of grains with \|W\| < 0.10 | **Must** | MVP | `US-03` |
| `F-04.2` | Resonance detents | When the slider is within ±2% of a mode frequency it springs to the exact mode frequency (critically damped spring, 0.35 s response) | **Must** | MVP | `US-03` |
| `F-05` | **Control Deck, frequency slider and voice twins** (`FrequencySliceController`, `EigenFieldControlStripUI`) | `UIKit.lspkg` 4.0 `"System3"` deck on the desk at world `(0, -33.8, -68.3)` cm tilted 20° toward the viewer; log slider (Plate 100–2,000 Hz, Tank 1,000–8,000 Hz); 3 instrument buttons; 5 `AsrModule` voice commands each with a 1:1 button twin; stacked layers offset +0.08 cm on +Z `[S29]` | **Must** | MVP + v1 | `US-03` |
| `F-05.1` | **3-Star Challenge engine** | Challenge 3 (Chladni lock) is Should; Challenges 1 (levitation node) and 2 (double-slit steer) are Could. Each has a 30 s timer, star thresholds from the ledger, and an explainer badge on the object | **Should** | MVP | `US-03` |
| `F-05.2` | Auto-sweep | "Sweep Mode" moves the slider across the band in 12 s of travel and pauses 1.5 s at each resonance (plate band: 14 pauses, about 33 s in total) | **Should** | MVP | `US-03` |
| `F-06` | **Spatial audio and out-of-view guidance** (`SpatialHarmonicAudioController`) | `AudioComponent` with `Audio.PlaybackMode.LowLatency` set in `OnStartEvent`; 14 pre-rendered plate-mode loops cross-faded by Lorentzian gain; lock chord; amber perimeter arrow + chime when an active puck leaves the 32° × 26° envelope (±16° / ±13°) | **Should** | MVP + v1 | `US-04` |
| `F-07` | **Additive comfort guard** (`WaveguideErgonomicsManager`) | `#000000` is transparent; content ≤ 40% of the view; luminous palette (Section 10); strobe label; nothing head-locked except the small out-of-view arrow | **Must** | MVP + v1 | `US-05` |
| `F-08` | **Verification harness** (`LeafIndex`) | 5 `Leaf.lspkg` 4.0 `@scenariosIndex` scenarios (Section 13) run through `RunAndCollectLogsTool` | **Must** | MVP + v1 | `US-06` |
| `F-08.1` | Golden-value physics tests | Pure-TypeScript core `libs/eigenfield-core/` unit-tested with Vitest against `.planning/SCIENCE_CONSTANTS.json` in CI | **Must** | MVP | `US-06` |
| `F-08.2` | WebGL digital twin | `apps/web-simulator/` (React 19 + three.js + Web Audio) reusing the same core so judges can try the physics in a browser | **Could** (only after Milestone 07 is green) | MVP stretch | `US-06` |

**Won't (MVP):** parabolic reflector (needs a boundary-element solve; a geometric-ray version is planned for v1), SnapML gesture classifier, multi-user `SyncKit`, persistent anchors, any camera-frame processing.

### 6.2 User stories (`US-01`..`US-06`)

| ID | Story | Features | Priority |
|---|---|---|---|
| `US-01` | As a learner in Lens Studio Preview, I want to press an obvious "Calibrate Tabletop (Stand-In)" button so that a real-size lab appears on a desk without any camera recognition. | `F-01` | P0 |
| `US-02` | As a learner, I want to pinch and drag two pucks with my hands low so that I can watch field lines bend and learn why the paddlewheel does not spin in an electric field. | `F-02`, `F-03` | P0 |
| `US-03` | As a learner, I want to sweep the drive frequency (100–2,000 Hz on the plate) by slider, auto-sweep, or voice with a button twin, so that I can find a resonance and see 600 grains settle on its nodal lines, and earn stars in the challenges. | `F-03`, `F-04`, `F-05` | P0 |
| `US-04` | As a wearer, I want to hear the plate ring at its true mode frequency and get a chime and arrow when a puck leaves my view. | `F-06` | P1 |
| `US-05` | As a wearer of see-through glasses, I want at least 60% of my view clear, nothing dark, and nothing stuck to my face. | `F-07` | P0 |
| `US-06` | As a judge or developer, I want to run 5 LEAF scenarios and a physics test suite and see them pass. | `F-08` | P0 |

### 6.3 Entities (`E-01`..`E-05`)

| ID | Name | Fields (types) | Scope |
|---|---|---|---|
| `E-01` | `WorkbenchAnchorState` | `anchorId: string`, `originCm: vec3 = (0,-35,-95)`, `deskCm: vec2 = (80,60)`, `fieldRegionCm: vec2 = (40,30)`, `isCalibrated: boolean`, `calibrationMode: "STAND_IN" \| "WORLD_QUERY"` | Session memory only |
| `E-02` | `MultipoleEmitterNode` | `nodeId: "A" \| "B"`, `positionLocalCm: vec3`, `strength: number` (q, I or A), `phaseRad: number`, `polarity: "SOURCE" \| "SINK"`, `isGrabbed: boolean` | Session memory |
| `E-03` | `EigenFieldGridState` | `instrument: "FIELD_LINES" \| "WAVE_TANK" \| "CHLADNI_PLATE"`, `fieldMode: "E" \| "B"`, `frequencyHz: number`, `dominantMode: [n, m]`, `modeAmplitudes: Float32Array(14)`, `qFactor: 60`, `lockFraction: number`, `baffleEnabled: boolean`, `challenge: { id: 1\|2\|3\|0, stars: 0..3, elapsedS: number }` | Session memory |
| `E-04` | `StreamlineMeshBuffer` | Pre-allocated `Float32Array` / `Uint16Array` pools: streamlines 1,536 verts; tank 3,072 verts / 17,766 indices; plate 1,024 verts / 5,766 indices; grains 2,400 verts / 3,600 indices | Allocated once in `onAwake` |
| `E-05` | `LeafScenarioTelemetryRecord` | `scenarioId`, `criterionNumber: 1..5`, `status: "PASSED" \| "FAILED"`, `durationMs`, `fpsMin`, `metric: number` (lock fraction, R, S or curl) | Logger output |

### 6.4 Local API contracts (`API-01`..`API-05`)

The REST-style names are documentation handles for in-process TypeScript calls; there is no network backend in the MVP.

| ID | Handle → TypeScript call | Input | Output |
|---|---|---|---|
| `API-01` | `POST /api/v1/workbench/calibrate` → `CalibrationStandInController.calibrateWorkbench(mode)` | `{ calibrationMode }` | `E-01` with `isCalibrated: true` |
| `API-02` | `PUT /api/v1/field/multipoles` → `EigenFieldSolver.updateMultipoleNodes(nodes, fieldMode)` | `E-02[]` | `{ streamlineCount, curlAtProbe, divAtProbe }`, refreshes `E-04` |
| `API-03` | `POST /api/v1/cymatics/eigenmode` → `CymaticMeshGenerator.setDrive(frequencyHz, instrument)` | `{ frequencyHz, instrument, baffleEnabled }` | `E-03` (dominant mode, amplitudes, lock fraction) |
| `API-04` | `GET /api/v1/telemetry/leaf-status` → `LeafIndex` via `RunAndCollectLogsTool` | `{ suite: "EigenFieldLeafSuite" }` | 5 × `E-05` |
| `API-05` | `POST /api/v1/ai/explain-eigenmode` → `EigenmodeExplainer.explain(state)` | `E-03` + `E-02[]` | ≤ 12-word badge from a deterministic table (`M-04`) |

### 6.5 Models and solvers (`M-01`..`M-04`)

| ID | Model | Formulation (exact) | Budget |
|---|---|---|---|
| `M-01` | Softened multipole fields + RK4 streamlines | E(r) = Σ q_k (r − r_k)/(\|r − r_k\|² + ε²)^{3/2}; B(r) = Σ I_k ẑ × (r − r_k)/(\|r − r_k\|² + ε²); ε = 2.5 cm; streamlines integrate dr/ds = F/\|F\| with classic RK4, h = 1.0 cm, 24 steps, seeds on a 3.0 cm circle; termination inside 1.5 cm of a sink. RK4 keeps a 6 cm wire field line within 0.1% (Euler: > 50× worse) `[S341]` | ≤ 1.0 ms |
| `M-02` | Helmholtz tank + Chladni plate + Langevin grains | Tank: Ψ = Re Σ A_k e^{i(k r_k + φ_k − ω_s t)}/√(r_k² + ε²), k = 2πf/c, c = 343 m/s, strobe ω_s = 2π·0.75 rad/s. Plate: W_{n,m}(u,v) = cos(nπu)cos(mπv) − cos(mπu)cos(nπv) (n ≠ m), f_{n,m} = C π² (n²+m²)/a², C = 0.222 m²/s, a = 0.24 m; response A(f) = Σ L(f; f_nm, Q=60) W_nm. Grains: x ← x − η A² ∇(W²) dt + σ√dt ξ, η = 0.02, σ = 0.010, dt = 1/60 s `[S329]` | tank ≤ 1.5 ms, plate + grains ≤ 1.2 ms |
| `M-03` | One-Euro filter (+ `M-03.1` shoulder-torque model) | f_c = f_c,min + β\|ẋ\|, α = 1/(1 + τ/T_e), τ = 1/(2π f_c); f_c,min = 1.2 Hz, β = 0.08 cm⁻¹, d_cutoff = 1.0 Hz `[S327]`. `M-03.1`: static shoulder torque from de Leva segments, %MVC vs T_max = F_max·L_upper-arm, Rohmert endurance `[S325]` `[S328]` | ≤ 0.15 ms |
| `M-04` | Deterministic physics explainer | Lookup keyed by (instrument, dominant mode, challenge, stars) → ≤ 12-word badge placed next to the object. Optional v1: Remote Service Gateway LLM with this table as fallback. SnapML gesture classifier deferred to v1 (cannot be shown in Preview) `[S11]` | ≤ 0.05 ms |

### 6.6 Architecture decisions (`ADR-0001`..`ADR-0005`)

| ID | Decision | v2.0 amendment |
|---|---|---|
| `ADR-0001` | Lens Studio SPECS project, centimetre world, bench anchored at `(0, -35, -95)` | **A1:** 45 FPS device target, fixed 60 Hz sim clock, FOV envelope 32° × 26°, field region 40 × 30 cm |
| `ADR-0002` | `InteractionKit.lspkg` + `UIKit.lspkg` 4.0, all listeners in `OnStartEvent` | **A1:** version probe; pre-4.0 rename map on Lens Studio 5.23.2 |
| `ADR-0003` | Runtime `MeshBuilder` + additive shaders + deterministic solvers | **A1:** pure-TS core `libs/eigenfield-core/` shared by Lens and the web twin; golden-value Vitest tests |
| `ADR-0004` | CLAD + Lens Studio MCP closed loop with LEAF | **A1:** modular milestone workflow (phase prompts, handoff ledger, state lock) |
| `ADR-0005` | Zero backend, privacy by design, no recording or identification of people | **A1:** no camera frames, no microphone audio leaves the device; ASR text is not stored |

### 6.7 Risks (`R-01`..`R-05`)

| ID | Risk | L / I | Mitigation | Owner |
|---|---|---|---|---|
| `R-01` | Preview limits: no real desk, no two-hand or camera ML in the video `[S11]` | High / Critical | Stand-In button (`F-01`); single-hand mouse path for every criterion; SnapML deferred | Lead Spatial UI Engineer |
| `R-01.1` | Round 2 "Design" judged as a tech demo | Medium / High | Guided lesson loop, star challenges, explainer badges on objects; video tells one learner's story | Product & Video Lead |
| `R-01.2` | Lens Studio version / package mismatch (5.25 vs 5.23.2) | Medium / High | Milestone 02 probe + rename map; never mix names | Core TypeScript Architect |
| `R-02` | Additive optics and narrow FOV | High / High | Palette with every channel max ≥ 128; envelope 32° × 26°; out-of-view arrow + chime | Optical Shader Lead |
| `R-03` | `onAwake` vs `OnStartEvent` lifecycle crash `[S28]` | Medium / Critical | All `.add(...)`, `AsrModule`, `LowLatency` setup in `OnStartEvent`; T5_09 audit | Core TypeScript Architect |
| `R-04` | Frame-time spikes from per-frame allocation or too many vertices | Medium / High | Pre-allocated pools (`E-04`), one active instrument, 45 FPS budget table, perf-attribution run on device | Physics Solver Lead |
| `R-04.1` | Physics wrong on screen (aliasing, wrong frequencies) | Low / Critical | Strobe view; frequencies only from the ledger; Vitest golden tests (`F-08.1`) | Physics Solver Lead |
| `R-05` | Voice unavailable in Preview `[S11]` | Medium / Medium | Every voice command has a button twin; LEAF presses buttons, not voice | QA & LEAF Lead |

---

## 7. Spatial Layout and Scene Graph (world cm, camera at origin looking down −Z)

Viewing geometry from the ledger: bench centre **101.2 cm** from the eyes, gaze pitch **−20.2°**. Field region 40 × 30 cm spans **25.9° × 6.0°**; plate 24 × 24 cm spans **15.2° × 4.8°**; the 80 × 60 cm desk spans 57.4° and is meant to exceed the view `[S10]`.

```text
Camera (Specs Base Template camera + WorldCameraFinderProvider)            world (0, 0, 0)
EigenFieldRoot                                                             world (0, -35, -95), rot (0,0,0)
├── WorkbenchStandIn          desk slab 80 × 1.2 × 60, cyan wireframe 35%  local (0, -0.6, 0)
├── FieldRegionFrame          emerald corner brackets 40 × 30              local (0, 0.05, 0)
├── MultipoleToken_A          Ø4.0 × 2.0 torus + Vernier ring, +q / A       local (-8, 1.0, 0)
├── MultipoleToken_B          Ø4.0 × 2.0 torus + Vernier ring, −q / B       local (+8, 1.0, 0)
├── ParticleProbe             paddlewheel Ø3.0 (F-03.1, disabled)          local (0, 1.5, -8)
├── AcousticBaffleNode        double slit 40 × 4 × 1, slits x = ±6, w 3    local (0, 2.0, 0)  disabled
├── CollectorRing             ring Ø3.0 (Challenge 2)                      local (4.10, 0.2, -11.28) disabled
├── LevitationTarget          droplet Ø1.2 (Challenge 1)                   local (0, 3.0, 0) disabled
├── FieldMeshContainer        RenderMeshVisual: streamlines + tank surface local (0, 0.3, 0)
├── CymaticPlateContainer     plate 24 × 24 (32 × 32) + 600 grain quads    local (0, 0.2, 0)
├── ExplainerBadge            ≤ 12-word text next to the active object      local (14, 4, -6)
├── ControlDeckFrame          UIKit Frame 36 × 7, tilted 20° to viewer     local (0, 1.2, 26.71) = world (0, -33.8, -68.29)
│   ├── RecalibrateButton · FieldLinesButton · WaveTankButton · ChladniPlateButton · FieldModeSwitch (E/B, Field Lines only)
│   ├── FrequencySlider (log) · SweepModeButton · FlipPolarityButton · ResetFieldButton · StartChallengeButton
│   └── layers stacked at +0.08 cm per level on +Z
├── SpatialAudioBank          14 plate-mode loops + chord + 3 SFX          local (0, 2, 0)
└── LeafTestRunnerRoot        LeafIndex.ts                                 local (0, 0, 0)
CalibrateStandInButton        (pre-calibration only)                       world (0, -28, -78)
OutOfFovArrow                 small amber chevron, view-edge placement     camera-relative, 80 cm
```

The deck lies in front of the field and below every sightline to it (top edge 2.39 cm high where the sightline passes at 3.68 cm), 76.2 cm from the eyes and 6.1° below gaze, so it is readable without covering the experiment.

---

## 8. Science Ledger (key numbers; full set in [SCIENCE_CONSTANTS.json](../../.planning/SCIENCE_CONSTANTS.json))

| Quantity | Value | Basis |
|---|---|---|
| Device frame | 45 FPS → 22.22 ms; worst single-instrument script budget 2.15 ms | `[S323]` |
| Simulation clock | fixed 60 Hz sub-steps, seeded PRNG (seed 20261124) | determinism for LEAF |
| FOV design envelope | 32° wide × 26° tall; out-of-view at ±16° / ±13° | `[S10]` |
| Plate dispersion | f = C k², C = 0.222 m²/s (measured; theory 0.246) | `[S329]` |
| Plate modes in 100–2,000 Hz | 14: (1,2) 190.2 · (1,3) 380.4 · **(2,3) 494.5** · (1,4) 646.7 · (2,4) 760.8 · (3,4) 951.0 · (1,5) 989.0 · (2,5) 1103.1 · (3,5) 1293.3 · (1,6) 1407.4 · (2,6) 1521.6 · (4,5) 1559.6 · (3,6) 1711.8 · (4,6) 1978.0 Hz; (5,6) 2320.4 Hz is out of range | ledger |
| Mode resolution | every neighbouring pair resolved at Q = 60 (smallest gap 38.0 Hz vs 26 Hz half-power width) | ledger |
| Grain lock | on resonance 0.997 after 6 s; off resonance (430.2 Hz) 0.11; uniform baseline 0.096 | ledger |
| Air wavelengths | 100 Hz 343 cm · 494.5 Hz 69.4 cm · 1,715 Hz 20.0 cm · 3,430 Hz 10.0 cm · 8,000 Hz 4.29 cm | c = 343 m/s |
| Field identities | curl E = 0; div E = 3qε²/(r²+ε²)^{5/2}; div B = 0; curl B = 2Iε²/(r²+ε²)² | ledger |
| One-Euro | lag 0.06 cm @ 0.5 cm/s → 1.59 cm @ 60 cm/s | `[S327]` |
| Shoulder load (male ref.) | tabletop 10.1% MVC (sustainable) vs mid-air 36.9% MVC (≈ 111 s endurance) | `[S325]` `[S328]` |

Honesty labels shown in the lens: "Strobe view (slowed)", "Model plate: real plates differ by >10%", "Levitation: audible-band analogue of 40 kHz levitators" `[S331]`, "Heavy grains go to nodes; fine powder goes to antinodes" `[S330]`.

---

## 9. Challenges (`F-05.1`)

| # | Name | Instrument and setup | Win metric | Stars |
|---|---|---|---|---|
| 1 | **Acoustic Levitation Trap** | Wave Tank at 1,715 Hz (λ = 20.0 cm); target droplet 3 cm above the bench centre, world `(0, -32, -95)` | R = \|p(target)\| / mean(\|p₁\|, \|p₂\|); symmetric antiphase gives R = 0; ★★ tolerance ±0.79 cm | ★ R ≤ 0.50 · ★★ R ≤ 0.25 · ★★★ R ≤ 0.10 held 1.0 s |
| 2 | **Double-Slit Beam Steer** | Wave Tank at 3,430 Hz (λ = 10.0 cm); baffle slits at x = ±6 cm; collector at 20° on a 12 cm arc, local `(4.10, -11.28)` | S = I(collector) / max I on the arc; centred source scores 0.115; winning source x ∈ [5.25, 8.5] cm on z = +10 | ★ S ≥ 0.60 · ★★ S ≥ 0.80 · ★★★ S ≥ 0.95 |
| 3 | **Chladni (2,3) Resonance Lock** (hero) | Plate; sweep to 494.5 Hz (detent captures within ±2%) | lock fraction of 600 grains | ★ ≥ 0.70 · ★★ ≥ 0.85 · ★★★ ≥ 0.92 within 6 s → "NODAL LOCK ACHIEVED ★★★" |

Each challenge lasts 30 s, can be retried, and ends with an explainer badge on the object (`M-04`).

---

## 10. Visual and Interaction Language

| Token | Hex | Use |
|---|---|---|
| Background | `#000000` | Renders transparent on the waveguide; never used for panels or text |
| Electric Cyan | `#00F0FF` | +q / source A, crests, Stand-In reticle |
| Solar Amber | `#FFAA00` | −q / source B, troughs, out-of-view arrow |
| Luminous Emerald | `#00FF88` | Nodal lines, locked grains, hover rings |
| Crisp White | `#FFFFFF` | Text (`textSize` 28–44), numeric readouts |
| Coral Fault | `#FF3355` | Hard-sphere contact, invalid action |

Rules: active content ≤ 40% of the view; every colour has a channel ≥ 128; motion uses critically damped springs (ζ = 1, 0.35 s response) and is interruptible; text sits on the object it describes; no head-locked panels.

---

## 11. Architecture (data flow)

```mermaid
flowchart LR
    subgraph Input
        Mouse["MouseInteractor / HandInputData"] --> Filter["M-03 One-Euro"]
        Deck["UIKit System3 Control Deck"]
        Voice["AsrModule (5 commands)"] -->|1:1 twin| Deck
        StandIn["F-01 Calibrate (Stand-In)"]
    end
    subgraph Core["libs/eigenfield-core (pure TS, 60 Hz fixed step)"]
        Fields["M-01 E/B fields + RK4"]
        Waves["M-02 tank + plate + grains"]
        Expl["M-04 explainer table"]
        Chal["F-05.1 challenge engine"]
    end
    subgraph State
        E01["E-01 anchor"]; E02["E-02 pucks"]; E03["E-03 grid state"]; E04["E-04 mesh pools"]; E05["E-05 LEAF records"]
    end
    subgraph Output
        Mesh["MeshBuilder + SimpleVertexBaseColor"]; Audio["F-06 LowLatency audio + arrow"]; Leaf["F-08 Leaf.lspkg"]
    end
    StandIn -->|API-01| E01
    Filter -->|API-02| E02
    Deck -->|API-03| E03
    E02 --> Fields --> E04
    E02 & E03 --> Waves --> E04
    E03 --> Chal --> Expl -->|API-05| Mesh
    E04 --> Mesh
    E03 --> Audio
    Mesh & Audio -->|API-04| Leaf --> E05
```

---

## 12. Technology Stack

| Layer | Choice | Version / identifier | Notes |
|---|---|---|---|
| IDE + runtime | Lens Studio (SPECS project, Base Template) | 5.25+ preferred (4.0 package line); 5.23.2 fallback | `[S27]` `[S322]` |
| Agentic build | CLAD (`ls-clad`) + Lens Studio MCP | `lens-studio-devs/ls-extensions` | `VirtualScene`, `scene-graphql`, `asset-graphql`, `RecompileTypeScriptTool`, `RunAndCollectLogsTool` `[S25]` |
| Planning | Devpost Learn skill pack | `npx skills add challengepost/learn-specs --all -y` | `plan-lens` writes/approves `devpost/` `[S8]` |
| Interaction | `InteractionKit.lspkg` | 4.0.0 | `Interactable`, `InteractableManipulation`, `WorldCameraFinderProvider` |
| UI | `UIKit.lspkg` | 4.0.0, theme `"System3"` | `Frame`, `Button`, `Slider`, `Switch`; +0.08 cm layer offset |
| Tests in engine | `Leaf.lspkg` | 4.0.0 | `@scenariosIndex`, `createIKInteractor()` |
| Procedural meshes | `MeshBuilder` + `SimpleVertexBaseColor.lspkg` | UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc` | Stride-7 (position 3 + colour 4) interleaved |
| Physics core | TypeScript 5.x, no Lens globals | `libs/eigenfield-core` | Shared with web twin |
| Unit tests | Vitest | 3.x | Golden values from the ledger |
| Asset generation | Python 3.11+, NumPy ≥ 1.24 (stdlib `wave`, `zlib`) | `scripts/generate_procedural_assets.py` | 48 kHz / 16-bit WAV, PNG LUTs |
| Web twin (Could) | React 19, three.js, Vite, Tailwind CSS v4, Web Audio | `apps/web-simulator` | `[S338]` `[S339]` |
| CI | GitHub Actions | `.github/workflows/ci.yml` | Science ledger, Vitest, E2E suite |
| Video | Remotion + Gemini TTS (voice "Charon"), −14 LUFS master | `video/` | `[S337]` |

---

## 13. Verification Contract

**In-engine (`F-08`, `Leaf.lspkg` 4.0, `@scenariosIndex` in `Assets/Tests/LeafIndex.ts`):**

| Scenario | Asserts |
|---|---|
| `Scenario1_StandInCalibration` | Button press → `E-01.isCalibrated === true`; root at `(0, -35, -95)` within 0.01 cm |
| `Scenario2_MultipoleDragStreamlines` | IK drag of token A by 10 cm moves it ≥ 9 cm; streamline count 32; \|curl E\| at probe < 1e-6; separation never < 4.0 cm |
| `Scenario3_ChladniEigenmodeSweep` | Slider set to 487 Hz → detent snaps to 494.5 Hz; dominant mode (2,3); lock fraction ≥ 0.92 within 6 s (seeded); stars = 3 |
| `Scenario4_VoiceAndButtonParity` | Each of the 5 command buttons produces the same state change as its voice handler |
| `Scenario5_OutOfFovAudioArrow` | Test hook `__testPlaceToken("A", [45, 1, 0])` puts token A ~24° off-axis (LEAF cannot rotate the Preview camera) → arrow visible and chime played; restored → arrow hidden within 0.5 s |

**Outside the engine:** `python -B scripts/verify_science.py` (0 failed assertions) → `npx vitest run` in `libs/eigenfield-core` (golden values) → `python -B e2e_verification/run_e2e_suite.py --tier all` (177/177) → `RecompileTypeScriptTool` (0 diagnostics) → `RunAndCollectLogsTool` (`waitSeconds: 15`, 5/5 `PASSED`; D10).

---

## 14. Lead Architect-to-Worker Relay (zero context loss)

| Artifact | Purpose | Size rule |
|---|---|---|
| This brief | Immutable spine | Changed only by the lead architect with a changelog row |
| [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json) | Every number | Regenerated, never hand-edited |
| `CHANGELOG.md` | One row block per finished phase: files + SHA-256, SceneObject IDs, test counts | < 50 lines per phase |
| `.planning/SCIENCE_CONSTANTS.json` | Machine-readable phase status and hashes | Overwritten each phase |
| `docs/03-engineering/` | 11 self-contained phase prompts (`Milestone 00`..`Milestone 10`) | Each prompt names the 4 files to read first |

| Phase | Output | Gate |
|---|---|---|
| Milestone 00 | Lens project created, skill pack + `plan-lens` run, `devpost/` approved | Stage One checklist all true |
| Milestone 01 | WAV stems, PNG LUTs, zero `.glb` | asset manifest hashes |
| Milestone 02 | `VirtualScene` Phase A hierarchy, shaders | `scene-graphql` matches Section 7 |
| Milestone 03 | `eigenfield-core` + `EigenFieldSolver` + `CymaticMeshGenerator` | Vitest golden tests green |
| Milestone 04 | Stand-In and token controllers | compile 0 diagnostics |
| Milestone 05 | Control Deck, voice twins, challenges | compile 0 diagnostics |
| Milestone 06 | Audio + out-of-view guidance | compile 0 diagnostics |
| Milestone 07 | Phase B wiring + LEAF suite | 5/5 `PASSED` |
| Milestone 08 | Web twin (Could) | Vitest + Playwright smoke |
| Milestone 09 | Full audit + iterative verification loop | 177/177 + 0 science failures |
| Milestone 10 | Video, PDFs, submission | Devpost checklist complete |

---

## 15. Scope: MVP (hackathon) vs v1 (production) and Non-Goals

| Dimension | MVP (hackathon, Preview) | v1 (production, SPECS hardware) |
|---|---|---|
| Surface | Stand-In button | `WorldQueryModule` desk detection, Stand-In kept as override |
| Input | Mouse = one-hand pinch; buttons; optional voice | Far-field ray pinch with hand resting low; two-hand gestures |
| Instruments | Field Lines (Must), Plate (Must), Tank (Should), baffle (Could) | Parabolic reflector (ray mode), more plate shapes |
| Explainer | Deterministic table | Optional LLM via Remote Service Gateway with table fallback |
| Multi-user | none | `SyncKit` shared bench |

**Non-goals (permanent):** floating 2D screens or head-locked dashboards; recording, identifying or following people `[S9]`; dark or opaque panels; any network physics; any claim of health effects from frequencies.

---

## 16. Calendar to Submission (IST, deadline Dec 8 03:30 IST = Dec 7 5 PM ET)

| Date | Work | Exit gate |
|---|---|---|
| Nov 24 | Bible v2.0, ledger, phase prompts | E2E 177/177, science 0 failures |
| Nov 25 | Milestone 00, Milestone 01 | Stage One checklist; assets hashed |
| Nov 26–27 | Milestone 02, Milestone 03 | hierarchy verified; Vitest green |
| Nov 28–29 | Milestone 04, Milestone 05 | compile clean; deck usable with mouse |
| Nov 30 | Milestone 06 | arrow + chime in Preview |
| Dec 1 | Milestone 07 | 5/5 LEAF `PASSED` |
| Dec 2 | Rough cut video; post build to `#devpost-learn-feedback` tagged "Will It Ship" | posted before review |
| Dec 3 | Live Project Review 22:30 IST; apply feedback | feedback list closed |
| Dec 4 | Milestone 08 (only if Dec 1 gate green) | twin deployed or cut |
| Dec 5 | Milestone 10 recording and edit | video < 3:00, −14 LUFS |
| Dec 6 | Milestone 09 final audit; submission dry run | all gates green |
| Dec 7 | Submit by 22:30 IST (12 PM ET), five-hour buffer | Devpost confirmation |

---

## 17. Lead Architect Decisions v2.0.1 (2026-11-24, binding on all phases)

| # | Question raised by workers | Decision |
|---|---|---|
| D1 | Detent windows (±2%) overlap for (3,4)/(1,5) and (2,6)/(4,5) | Snap to the nearest mode by relative distance \|f − f_nm\| / f_nm (already implemented in `snapToDetent`); Vitest covers both overlap bands |
| D2 | Auto-sweep duration | 12 s of slider travel plus 1.5 s per resonance pause (about 33 s on the plate band) |
| D3 | Deck is 36 × 7 cm but two rows of 3.0 cm buttons at 1.5× spacing need 7.5 cm | Keep 7 cm (ledger-verified non-occlusion); row pitch 4.0 cm is a documented exception; IK picks the closest target |
| D4 | No control for E/B | `FieldModeSwitch` on the deck, visible only in Field Lines; the double-slit baffle appears when Challenge 2 starts and is removed by Reset Field |
| D5 | Challenge 1 is solved by one Flip Polarity press from the default layout | Challenge 1 starts asymmetric: token A at local (−12, 1, 0), token B at (+7, 1, +5), in phase. Flip Polarity = toggle B's sign in Field Lines and add π to B's phase in the Wave Tank |
| D6 | Challenge 2 setup | Token A moves to local (0, 1, +10); token B is muted; A is clamped to z ≥ +2.5 (its side of the baffle) |
| D7 | Where the shared core lives | Single source of truth at `libs/eigenfield-core/src/`, synced into `Assets/Scripts/core/` via `scripts/sync_core_to_lens.py` (and imported directly by `apps/web-simulator`). |
| D8 | Vertex layouts | Field ribbons, tank, plate and grains: stride 7 (position 3 + colour 4). Pucks, ring, baffle (rim shader needs normals): stride 10 (position 3 + normal 3 + colour 4). Streamlines store 25 samples per line (seed + 24 steps) and draw 24 |
| D9 | Attaching scripts in Milestone 03..06 when CLAD budgets one Phase A, one Phase B and one retry | Each of Milestone 03..06 may attach only its own components to existing named SceneObjects with a minimal `VirtualScene` apply and confirm with `scene-graphql`; all `@input` wiring and reconciliation happens once in Milestone 07 Phase B. Deck controls are pre-created by Milestone 02; Milestone 05 attaches UIKit components to those named objects |
| D10 | LEAF interactor for bench drags | `DefaultLeafInteractor` for the 101 cm bench (IK reach would correctly fail there); `createIKInteractor()` only where reach is valid. `RunAndCollectLogsTool` uses `waitSeconds: 15` for the full suite |
| D11 | Phase order | Milestone 10 is split: 10a records takes after Milestone 07 (Dec 5); Milestone 09 audits (Dec 6); 10b submits (Dec 7). Milestone 08 runs only if Milestone 07 is green |
| D12 | `explain()` cannot select paddlewheel or baffle rows | Extend the state with optional `probe?: "STILL" \| "SPINNING"` and `baffle?: boolean`; table and tests updated in Milestone 03 |
| D13 | Is `AsrModule` on-device? | Not confirmed locally. Privacy claims say only that our code discards transcripts and stores nothing; Milestone 05 verifies against the CLAD `specs-asr` skill |
| D14 | `verify_science.py` rewrites the ledger JSON | Allowed as a gate: output is deterministic; a run that changes bytes without a constant change is a failure to investigate |
| D15 | Spectacles 5 "46° diagonal" | Supported by `[S343]` (comparison table); SPECS 2026 is 51° diagonal `[S324]` |
