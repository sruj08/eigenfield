# Glossary
> Project: EigenField CymaticForge Sandbox · Owner: Physics Solver Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · BACKLOG · TEAM · [Science Ledger](../../.planning/SCIENCE_CONSTANTS.json) · [MODELS](../04-ai/MODELS.md) · PRIVACY_DPDP

---

## 1. How to Read This Glossary

Definitions are written for a second-year engineering student. Numbers come from [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json); where a number appears here, the ledger is the authority. "Bench-local" coordinates are centimetres relative to `EigenFieldRoot`; world coordinates are centimetres with the camera at the origin looking down −Z.

---

## 2. Physics Terms

| Term | Definition | Where it appears |
|---|---|---|
| **Eigenmode** | A shape in which a system can vibrate with every point moving at the same single frequency. For the square plate each eigenmode is labelled by two integers (n, m). The plate in EigenField has 14 eigenmodes between 100 and 2,000 Hz, from (1,2) at 190.2 Hz to (4,6) at 1978.0 Hz `[S329]`. | `F-04`, `M-02` |
| **Chladni pattern** | The figure formed when grains on a vibrating plate collect along its still lines. Named after Ernst Chladni; Faraday showed that heavy grains go to the nodal lines and very fine powder goes to the antinodes because of air currents `[S330]`. EigenField models heavy grains. | `F-04.1` |
| **Nodal line** | The set of points on a vibrating surface that do not move. In the model W(n,m)(u, v) = cos(nπu)cos(mπv) − cos(mπu)cos(nπv) (n ≠ m), the nodal lines are where W = 0. The diagonal u = v is always nodal in this basis, and W vanishes for n = m, which is why n ≠ m is required. | `F-04`, emerald contours |
| **Antinode** | The points of maximum vibration amplitude, halfway between nodal lines. In the Wave Tank, antinodes of pressure are where the out-of-view chime and the crest colour are strongest. | `F-03.2`, `F-06` |
| **Dispersion relation (plate)** | The link between frequency and wavenumber. For the 240 mm × 1 mm aluminium plate the measured law is f = C k² with C = 0.222 m²/s (thin-plate theory gives 0.246) `[S329]`, k² = π²(n² + m²)/a², a = 0.24 m. This gives (2,3) = 494.5 Hz and its octave (1,5) = 989.0 Hz, because 1² + 5² = 2(2² + 3²). | `M-02` |
| **Q factor** | Quality factor: resonance frequency divided by the half-power bandwidth. A higher Q means a sharper resonance. EigenField uses Q = 60, so the (2,3) peak at 494.5 Hz is about 8.2 Hz wide; every neighbouring pair of modes is resolved (smallest gap 38.0 Hz). | `M-02`, `F-04.2` |
| **Lorentzian (resonance response)** | The bell-shaped gain of a driven, damped oscillator near resonance. The code uses the exact oscillator form L(f) = (1/Q) / √((1 − r²)² + (r/Q)²), r = f/f₀, which equals 1 at resonance and is Lorentzian-shaped near it. At 430.2 Hz the (2,3) gain is 0.0684. | `lorentzGain`, audio cross-fade |
| **Resonance detent** | A UI behaviour: when the slider is within ±2% of a mode frequency it springs to the exact frequency (critically damped, 0.35 s response). Example: 487 Hz snaps to 494.5 Hz. | `F-04.2` |
| **Lock fraction** | Share of the 600 grains with \|W\| < 0.10. On resonance it reaches 0.997 after 6 s of simulated time; at 430.2 Hz it stays near 0.11; grains spread uniformly would give 0.096. | Challenge 3, `Scenario3_ChladniEigenmodeSweep` |
| **Helmholtz equation** | The steady-state wave equation (∇² + k²)ψ = 0 with k = 2πf/c. EigenField's Wave Tank superposes two point sources in air (c = 343 m/s) as solutions of it. Air wavelengths: 69.4 cm at 494.5 Hz, 20.0 cm at 1,715 Hz, 4.29 cm at 8,000 Hz. Below ~500 Hz the wavelength is larger than the desk, so the tank shows few ripples; that is correct physics. | `F-03.2`, `M-02` |
| **Huygens–Fresnel principle** | Each point of a wavefront acts as a new source. The double-slit baffle treats each 3 cm slit at x = ±6 cm as a secondary source; reflections from the baffle are ignored and this simplification is labelled. | `F-03.3`, Challenge 2 |
| **Standing wave** | The sum of waves travelling in opposite directions, which produces fixed nodes and antinodes. Small dense particles in an acoustic standing wave are pushed toward pressure nodes; real levitators use 40 kHz ultrasound `[S331]`, and EigenField's 1,715 Hz Challenge 1 is labelled as an audible-band analogue. | Challenge 1 |
| **Plummer softening** | Replacing 1/r² by r/(r² + ε²)^{3/2} so that a point source does not produce an infinite field at r = 0. EigenField uses ε = 2.5 cm `[S341]`. Inside about 2ε the field is smoothed; outside it matches the point-charge field. | `M-01` |
| **Curl** | A measure of local rotation of a vector field (∇ × F). A small paddlewheel spins only where the curl is non-zero. The softened electric field is curl-free everywhere (numeric maximum 5.3 × 10⁻¹⁰), so the paddlewheel stays still in E-mode; in B-mode, curl B = 2Iε²/(r² + ε²)² is non-zero only inside the softened wire core. | `F-03.1` |
| **Divergence** | A measure of how much a field spreads out of a point (∇ · F). For the softened charge, div E = 3qε²/(r² + ε²)^{5/2}, which is concentrated in the core and close to zero beyond 2ε; div B = 0 everywhere. | `F-03.1`, `probeCurlDiv` |
| **RK4 (fourth-order Runge–Kutta)** | A method for integrating dr/ds = F/\|F\| that evaluates the field four times per step. With a 1.0 cm step and 24 steps, RK4 keeps a circular wire field line within a relative radius error of 2.2 × 10⁻⁶; one-step Euler drifts by 0.29 on the same test. | `M-01`, streamlines |
| **Langevin dynamics** | Motion under a deterministic force plus random noise. The grain update is x ← x − η A² ∇(W²) dt + σ √dt ξ with η = 0.02, σ = 0.010, dt = 1/60 s and ξ a standard normal vector from the seeded generator (seed 20261124). | `F-04.1`, `GrainField` |
| **Strobe view / aliasing** | Aliasing is the false slow motion seen when a fast oscillation is sampled too slowly. A 494.5 Hz vibration drawn at 45 FPS would alias into meaningless flicker, so the lens shows a stroboscopic slow-motion view at 0.75 Hz and labels it "Strobe view (slowed)". | `F-04`, `F-03.2`, C7 |
| **Nyquist frequency** | Half the sampling rate: the highest frequency a sampled signal can represent without aliasing. At the 45 FPS device frame rate the display Nyquist frequency is 22.5 Hz `[S323]`. Audio at 48 kHz has a Nyquist frequency of 24 kHz, far above the 8,000 Hz tank limit. | Frame budget |
| **One-Euro filter** | A low-pass filter whose cutoff rises with speed: f_c = f_c,min + β\|ẋ\| `[S327]`. With f_c,min = 1.2 Hz and β = 0.08 cm⁻¹ it lags 0.06 cm at 0.5 cm/s and 1.59 cm at 60 cm/s, and passes 0.119 of a 10 Hz tremor at rest. It has measurable lag; "zero lag" is never claimed. | `M-03` |
| **%MVC (maximum voluntary contraction)** | Load as a percentage of the strongest torque a muscle group can produce. Model estimates (de Leva segments `[S328]`, Consumed Endurance method `[S325]`): hands-low tabletop pinch 10.1% MVC; arm raised to eye level 36.9% MVC, about 111 s endurance (male reference). These are estimates, not measurements, and the "no fatigue below 15%" assumption is contested `[S326]`. | `M-03.1`, `F-02.2` |
| **Fixed simulation clock** | Physics advances in steps of exactly 1/60 s regardless of render rate, so results are identical on a laptop and on the device and LEAF tests are deterministic. | `ADR-0001-A1` |

---

## 3. AR and SPECS Terms

| Term | Definition | Where it appears |
|---|---|---|
| **Additive waveguide** | The see-through display in SPECS adds light to the real world and cannot darken it. Pure black `#000000` therefore renders transparent, dark colours disappear, and every colour in EigenField has at least one channel ≥ 128 `[S10]`. | `F-07`, `R-02` |
| **FOV envelope** | The part of the view EigenField designs for: 32° wide × 26° tall. Snap's own pages give inconsistent numbers (about 37° tall × 32° wide in the design rules, but a usable-area table implying roughly 24–27° tall × 38° wide), so the envelope is their intersection `[S10]`. Consumer SPECS (2026) is rated 51° diagonal `[S324]`. Out of view means \|h\| > 16° or \|v\| > 13°. | `F-06`, C3 |
| **Field region / plate / desk** | The 40 × 30 cm field region (25.9° × 6.0° at the bench) and the 24 × 24 cm plate (15.2° × 4.8°) fit the envelope. The 80 × 60 cm desk is the Stand-In surface and is intentionally larger than the view (57.4° wide). | `E-01`, C4 |
| **Stand-In** | An obvious in-scene substitute for something Preview cannot do. Lens Studio Preview has no real desk, so the button "Calibrate Tabletop (Stand-In)" places the bench; on device, `WorldQueryModule` desk detection replaces it in v1 `[S11]`. | `F-01`, `R-01` |
| **Far-field pinch** | Selecting and dragging an object at a distance with a hand ray and a pinch gesture, instead of touching it. The bench centre is about 101 cm from the eyes, beyond seated reach (~70 cm), so pucks are moved with far-field pinch while the hand rests low; in Preview the mouse plays this role. | `F-02`, C13 |
| **IK fingertip tolerance** | InteractionKit selects the closest interactable within about 1.5 cm of the fingertip `[S28]`. The 4.0 cm pucks are larger than this tolerance. | `F-02` |
| **Head-locked** | Content that moves with the head. EigenField allows only the small out-of-view arrow to be head-relative; everything else is anchored to the bench `[S10]`. | `F-07` |
| **Motion-to-photon latency** | Time from head motion to the updated image. Snap rates consumer SPECS at 7 ms `[S324]`. | Context for `R-04` |
| **Lens Studio Preview** | The desktop simulator in Lens Studio. Judges see only a video of it, so every done criterion must be visible there `[S11]` `[S321]`. | All features |
| **45 FPS target** | Lens Studio's guidance for SPECS Lenses: hold 45 FPS, about 22.2 ms per frame `[S323]`. EigenField's worst single-instrument script budget is 2.15 ms, to be measured on device. | `R-04`, C2 |

---

## 4. Tooling Terms

| Term | Definition |
|---|---|
| **CLAD (`ls-clad`)** | Snap's plugin that connects AI coding agents to Lens Studio, so an agent can build scenes, write scripts and run tests through MCP `[S25]`. |
| **MCP (Model Context Protocol)** | The protocol through which an agent calls Lens Studio tools. The ones EigenField uses: `VirtualScene`, `scene-graphql`, `asset-graphql`, `RecompileTypeScriptTool`, `RunAndCollectLogsTool`, `PreviewPanelTool`, `CaptureRuntimeViewTool`, `CapturePanelScreenshotTool` `[S25]` `[S26]`. |
| **VirtualScene** | MCP tool that reads (`mode: "read"`) or applies (`mode: "apply"`) a scene hierarchy as a whole. EigenField uses it in Phase A (Milestone 02, objects and transforms) and Phase B (Milestone 07, components and references). |
| **scene-graphql / asset-graphql** | MCP query tools that read the scene graph or the asset library, used to verify names, transforms, components and package UUIDs. |
| **RecompileTypeScriptTool** | MCP tool that recompiles all scripts and returns diagnostics; every phase gate requires 0. |
| **RunAndCollectLogsTool** | MCP tool that runs Preview for a set time (`waitSeconds: 8` here) and returns the logs, which is how LEAF results are collected (`API-04`). |
| **LEAF (`Leaf.lspkg` 4.0)** | Lens Studio's in-engine test framework. Tests are scenarios that drive interactors and assert on scene state `[S30]`. |
| **`@scenariosIndex`** | The LEAF decorator that registers the list of scenarios to run. EigenField registers exactly five: `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity`, `Scenario5_OutOfFovAudioArrow`. |
| **InteractionKit / UIKit (4.0)** | `InteractionKit.lspkg` provides `Interactable` and `InteractableManipulation`; `UIKit.lspkg` provides `Frame`, `Button`, `Slider` and `Switch` with the `"System3"` theme. Stacked UIKit layers are offset +0.08 cm on +Z `[S27]` `[S29]`. On Lens Studio 5.23.2 the pre-4.0 names apply (C14). |
| **`OnStartEvent` rule** | Listeners and reads of peer components are registered in `OnStartEvent`, never in `onAwake`, because peers may not exist yet during `onAwake` `[S28]`. |
| **MeshBuilder / SimpleVertexBaseColor** | Lens Studio's runtime mesh API and the vertex-colour material package (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) used to draw every object procedurally `[S37]`. |
| **`eigenfield-core`** | The pure TypeScript physics package shared by the lens and the web twin, unit-tested with Vitest against the science ledger (`F-08.1`). |
| **CHANGELOG / Ledger** | `CHANGELOG.md` records completed milestones; `.planning/SCIENCE_CONSTANTS.json` holds verified physical constants. |
| **Science ledger** | [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json), regenerated by [`scripts/verify_science.py`](../../scripts/verify_science.py), which also asserts every claim. |

---

## 5. Indian Context Terms

| Term | Definition | Relevance |
|---|---|---|
| **AICTE** | All India Council for Technical Education, the statutory body under the Ministry of Education that approves and regulates technical institutions, including most engineering colleges. | Sets the curriculum frame for the target physics and ECE labs (GTM) |
| **IIT** | Indian Institutes of Technology, autonomous public institutes established under the Institutes of Technology Act, 1961. | Candidate pilot site |
| **NIT** | National Institutes of Technology, autonomous public institutes governed by the National Institutes of Technology, Science Education and Research Act, 2007. | Candidate pilot site; persona P2 works at an NIT lab |
| **GeM** | Government e-Marketplace, the national online portal through which central and state government buyers, including many public institutions, procure goods and services. | v1 procurement path, described as a plan in PROCUREMENT |
| **GFR** | General Financial Rules, the Government of India's rules for financial management and procurement by central bodies. | Determines purchase thresholds and the use of GeM; values are checked before any quote |
| **GST** | Goods and Services Tax; registration is needed to issue tax invoices to institutions. | Prerequisite for paid licences |
| **DPDP Act** | Digital Personal Data Protection Act, 2023. Its commencement was notified in phases `[S335]`; the consent-manager framework is in effect and remaining duties commence on 13 May 2027 `[S336]`. The MVP processes no personal data; pilot research data would be handled by the institution under consent. | PRIVACY_DPDP, IMPACT |
| **CERT-In** | Indian Computer Emergency Response Team under MeitY, the national agency for cyber-security incidents. Its April 2022 directions require reporting specified incidents within 6 hours and keeping ICT logs for 180 days. | Applies to any v1 hosted service; the MVP has no backend |
| **Bhashini** | The Government of India's National Language Translation Mission platform (MeitY), offering Indian-language speech recognition, translation and speech synthesis services. | Candidate v1 path for Indian-language UI and narration (LOCALIZATION) |
| **MeitY** | Ministry of Electronics and Information Technology. | Issues DPDP rules and runs CERT-In and Bhashini |
| **Lakh / crore** | Indian number units: 1 lakh = 1,00,000; 1 crore = 1,00,00,000. Rupee amounts in this bible use Indian digit grouping. | Business documents |
| **IST** | India Standard Time, UTC+05:30, no daylight saving. | All internal schedules (TEAM Section 7) |

---

## 6. Project Identifiers

| Prefix | Meaning | Set |
|---|---|---|
| `F-` | Feature | `F-01`..`F-08`, sub-items like `F-04.2` |
| `US-` | User story | `US-01`..`US-06` |
| `E-` | Entity (session state) | `E-01`..`E-05` |
| `API-` | Local in-process API handle (no network) | `API-01`..`API-05` |
| `R-` | Risk | `R-01`..`R-05`, sub-items like `R-01.1` |
| `ADR-` | Architecture decision | `ADR-0001`..`ADR-0005`, template `ADR-0000`, amendments like `ADR-0003-A1` |
| `M-` | Model or solver | `M-01`..`M-04`, sub-items like `M-03.1` |
| `EF-` | Backlog ticket | BACKLOG |
| `PHASE-` | Execution phase | Milestone 00..Milestone 10 |
| `C1`..`C15` | v2.0 corrections to v1 claims | [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) Section 4 |
| `[S#]` | Registered source | `[S1]`..`[S343]` |
