# Models and Solvers (`MODELS.md`)
> Project: EigenField CymaticForge Sandbox · Owner: Lead AI & Computational Physics Architect · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [Science Ledger JSON](../../.planning/SCIENCE_CONSTANTS.json) · [verify_science.py](../../scripts/verify_science.py) · PROMPTS · [AI_EVALS](AI_EVALS.md) · [ARCHITECTURE](../03-engineering/ARCHITECTURE.md)

---

## 0. How to Read This File

This file specifies the four model IDs of the locked registry: `M-01`, `M-02`, `M-03` (with sub-model `M-03.1`) and `M-04`. Three of them are deterministic physics or signal-processing models, and one is a deterministic lookup table. **The MVP (hackathon) contains no neural network and no large language model.** An optional LLM and an optional SnapML gesture classifier are described only as v1 (production) items.

Rules that apply to every number below:

1. Every physical value comes from [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json), which is written by [`scripts/verify_science.py`](../../scripts/verify_science.py). The script is the reference implementation of every model in this file. When this file and the JSON disagree, the JSON wins.
2. No code exists yet. All timings are **budgets** (targets) with a stated measurement method, never measured results. The only results quoted as achieved are the ledger's own numerical checks, which the script recomputes and asserts on every run (0 failed assertions on 2026-11-24).
3. The TypeScript implementation lives in the pure core `libs/eigenfield-core` (no Lens globals) and is shared by the Lens and the web twin (`ADR-0003` amendment A1). Function names in this file match the shared code contract exactly.

| ID | Model | Owning component | Features | Kind | MVP / v1 |
|---|---|---|---|---|---|
| `M-01` | Softened multipole fields + RK4 streamlines | `EigenFieldSolver` | `F-03`, `F-03.1` | Analytic field + ODE integrator | MVP |
| `M-02` | Wave tank (Helmholtz superposition) + Chladni plate + Langevin grains | `CymaticMeshGenerator` | `F-03.2`, `F-03.3`, `F-04`, `F-04.1`, `F-04.2`, `F-05.1` | Analytic modal model + stochastic particle model | MVP |
| `M-03` | One-Euro position filter | `MultipoleTokenController` | `F-02` | Adaptive first-order low-pass | MVP |
| `M-03.1` | Static shoulder-torque and %MVC estimate | design rationale chip | `F-02.2` | Rigid-segment statics | MVP (Could) |
| `M-04` | Deterministic physics explainer | `EigenmodeExplainer` (core `explain()`) | `F-05.1`, `API-05` | Lookup table | MVP; optional LLM in v1 |

Traceability: `M-01` serves `US-02` and writes `E-04`; `M-02` serves `US-03` and writes `E-03` and `E-04`; `M-03` serves `US-02` and filters `E-02`; `M-03.1` serves `US-05`; `M-04` serves `US-03` through `API-05`. All models run inside the same 60 Hz fixed step (`ADR-0001` amendment A1), are verified by `F-08` and `F-08.1`, and keep all data on the device (`ADR-0005`).

---

## 1. Shared Numerical Contract

| Item | Value | Why |
|---|---|---|
| Units | 1 scene unit = 1 cm; bench-local coordinates `(x, z)` on the desk plane, `+y` up | `ADR-0001` |
| Simulation clock | Fixed 60 Hz (`SCIENCE.SIM_HZ = 60`), `dt = 1/60 s`, decoupled from render rate | `M-02` grains and `M-03` filter must not depend on frame rate |
| Device render target | 45 FPS, 22.22 ms per frame `[S323]` | Correction C2 of the brief |
| Sub-steps per rendered frame | 1 or 2 at 45 FPS (60/45 = 1.33 on average) | Budgets below include every sub-step taken in a frame |
| Randomness | `mulberry32(20261124)` in TypeScript; `numpy.random.default_rng(20261124)` in the ledger script | Determinism for LEAF; see the note below |
| Allocation | All buffers pre-allocated once (`E-04`); zero allocation inside the step | `R-04` |
| Active instruments | Exactly one of `FIELD_LINES`, `WAVE_TANK`, `CHLADNI_PLATE` simulates at a time | Keeps the worst-case budget at 2.15 ms |

**Cross-language randomness note.** The ledger script and the TypeScript core use different seeded generators, so their random streams differ. Exact stochastic values (for example the on-resonance lock fraction 0.997) are therefore reproduced only by the Python script. TypeScript tests assert the **thresholds** the ledger asserts (≥ 0.92 on resonance, ≤ 0.40 off resonance), never the exact Python value. Within one language, a fixed seed gives bit-identical runs.

---

## 2. `M-01` - Softened Multipole Fields and RK4 Streamlines

### 2.1 Task
Draw up to 32 field lines from the two pucks (`E-02`) in the 40 × 30 cm field region, in electric (E) or magnetic (B) mode, and report the curl and divergence at the paddlewheel probe (`F-03.1`, `API-02`).

### 2.2 Equations
Sources are the two pucks, `Source { x, z, strength, phaseRad }`; `strength` is a charge `q` in E-mode and a line current `I` in B-mode. Display units use `k_e = 1` and `μ0/2π = 1`.

- **E-mode (point charges, Plummer-softened):**
  $$\mathbf{E}(\mathbf{r}) = \sum_k q_k \,\frac{\mathbf{r}-\mathbf{r}_k}{\left(|\mathbf{r}-\mathbf{r}_k|^2+\varepsilon^2\right)^{3/2}}, \qquad \phi(\mathbf{r}) = \sum_k \frac{q_k}{\sqrt{|\mathbf{r}-\mathbf{r}_k|^2+\varepsilon^2}},\quad \mathbf{E} = -\nabla\phi$$
- **B-mode (straight wires normal to the desk):**
  $$\mathbf{B}(\mathbf{r}) = \sum_k I_k\,\frac{\hat{\mathbf{n}}\times(\mathbf{r}-\mathbf{r}_k)}{|\mathbf{r}-\mathbf{r}_k|^2+\varepsilon^2}$$
  where $\hat{\mathbf{n}}$ is the desk normal (bench `+y`).
- **Identities (exact for the softened models):**

| Quantity | Value | Lesson |
|---|---|---|
| curl **E** | 0 everywhere, because **E** is a gradient | Paddlewheel never spins in E-mode |
| div **E** | $3q\varepsilon^2/(r^2+\varepsilon^2)^{5/2}$ per charge (Plummer core; near 0 beyond 2ε) | Charge lives in the softened core |
| div **B** | 0 everywhere | Magnetic lines never begin or end |
| curl **B** (normal component) | $2I\varepsilon^2/(r^2+\varepsilon^2)^2$ per wire | Paddlewheel spins only inside a wire core |

  `probeCurlDiv` returns these analytic values. The E-mode divergence is the full 3D divergence evaluated on the desk plane (it includes the ∂E_y/∂y term). The 2D divergence of only the in-plane components is a different quantity and is not zero away from the charges, so it must not be used.
- **Streamline ODE:** $\dfrac{d\mathbf{r}}{ds} = \dfrac{\mathbf{F}(\mathbf{r})}{|\mathbf{F}(\mathbf{r})|}$ (arc-length parameterisation, so each step advances 1.0 cm), with **F** = **E** or **B**.
- **Classic RK4 step** with $h = 1.0$ cm:
  $$\mathbf{k}_1 = \mathbf{f}(\mathbf{r}),\; \mathbf{k}_2 = \mathbf{f}(\mathbf{r}+\tfrac{h}{2}\mathbf{k}_1),\; \mathbf{k}_3 = \mathbf{f}(\mathbf{r}+\tfrac{h}{2}\mathbf{k}_2),\; \mathbf{k}_4 = \mathbf{f}(\mathbf{r}+h\mathbf{k}_3),\quad \mathbf{r} \leftarrow \mathbf{r} + \tfrac{h}{6}(\mathbf{k}_1+2\mathbf{k}_2+2\mathbf{k}_3+\mathbf{k}_4)$$

### 2.3 Parameters

| Parameter | Value | Unit | Source |
|---|---|---|---|
| Softening ε | 2.5 | cm | ledger `fields.softening_eps_cm`, `[S341]` |
| Maximum lines | 32 | lines | ledger `fields.streamlines.max_lines` |
| Steps per line | 24 | steps | ledger `fields.streamlines.rk4_steps` |
| Step length h | 1.0 | cm | ledger `fields.streamlines.step_cm` |
| Seed circle radius | 3.0 | cm | `SCIENCE.STREAMLINES.seedRadiusCm` |
| Sink capture radius | 1.5 | cm | `SCIENCE.STREAMLINES.sinkRadiusCm` |
| Ribbon vertices | 32 × 24 × 2 = 1,536 | vertices | ledger `fields.streamlines.ribbon_vertices` |
| Hard-sphere separation | 4.0 | cm | `SCIENCE.HARD_SPHERE_CM`, `F-02.1` |
| Field region | 40 × 30 | cm | `SCIENCE.FIELD_REGION_CM` |

### 2.4 Assumptions and validity limits
- **Plummer softening `[S341]`.** Softening replaces the 1/r² singularity by a smooth core of radius ε. Outside about 2ε (5 cm) the field is within a few percent of the point-charge field; inside the core it is deliberately wrong so that nothing diverges when a probe or seed sits on a source. Because the pucks cannot come closer than 4.0 cm (`F-02.1`), the core never produces a numerical failure.
- **Statics only.** No radiation, induction or time dependence. E and B are separate lessons, not a coupled electromagnetic solution.
- **Display units.** Field magnitudes are relative; the lens never shows volts per metre or tesla.
- **B-mode geometry.** Infinite straight wires normal to the desk; the 2D field is exact for that idealisation.
- **Termination.** A line stops after 24 steps, on leaving the field region, or within 1.5 cm of a sink.

### 2.5 Validation evidence (ledger, reproduced 2026-11-24)

| Check | Ledger key | Ledger value | Assertion |
|---|---|---|---|
| curl **E** by central differences (h = 1e-3 cm) at (1.3, 0.7, −2.1) for charges ±1 at x = ∓6 cm | `fields.numeric_check.max_abs_curl_E` | 5.29 × 10⁻¹⁰ | < 1 × 10⁻⁶ |
| div **E** numeric vs analytic at the same point | `fields.numeric_check.div_numeric` / `div_analytic` | −0.0023809094 vs −0.0023809093 (difference 3.4 × 10⁻¹¹) | difference < 1 × 10⁻⁵ |
| RK4 radius error on a 6 cm wire field-line circle, 24 × 1 cm steps | `fields.streamlines.relative_radius_error_rk4` | 2.22 × 10⁻⁶ | < 1 × 10⁻³ |
| Euler radius error on the same circle | `fields.streamlines.relative_radius_error_euler` | 0.291 | > 50 × the RK4 error (actual ratio about 1.3 × 10⁵) |

### 2.6 Why this model, and alternatives rejected
- **Grid solvers (finite difference or finite element):** unnecessary, because the fields are known in closed form; a grid would add discretisation error and frame time.
- **Explicit Euler:** at the same 1 cm step its radius error is 0.291 against RK4's 2.2 × 10⁻⁶ (table above); a visibly spiralling "circle" would teach the wrong lesson.
- **Adaptive step (RK45):** variable step counts break the fixed 1,536-vertex buffer and the zero-allocation rule (`R-04`).

### 2.7 Inputs, outputs and budget
- **Input:** `E-02[]` (two `Source`s), `FieldMode`.
- **Output:** `StreamlineBuffers` (`points: Float32Array`, `counts: Int32Array`), lines written, and `{ curl, div }` at the probe; written into the `E-04` ribbon pool via `MeshBuilder` with `SimpleVertexBaseColor.lspkg` (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) `[S37]`.
- **Budget:** ≤ 1.0 ms per rendered frame (ledger `frame_budget.script_budget_ms.field_lines_rk4`). Measured on device with Lens Studio performance tooling `[S323]`; Vitest micro-benchmarks in Node are indicative only.

---

## 3. `M-02` - Wave Tank, Chladni Plate and Langevin Grains

`M-02` has three parts that share one drive frequency `f` from the Control Deck (`F-05`, `API-03`).

### 3.1 Wave Tank (`F-03.2`, `F-03.3`)

**Task.** Show the interference of the two pucks as coherent sound sources in air at true scale, with an optional double-slit baffle.

**Equation (complex amplitude and strobe display):**
$$P(\mathbf{r}) = \sum_k A_k\,\frac{e^{\,i(k\,r_k+\varphi_k)}}{\sqrt{r_k^2+\varepsilon^2}},\quad r_k = |\mathbf{r}-\mathbf{r}_k|,\quad k = \frac{2\pi f}{c},\qquad \Psi(\mathbf{r},t) = \operatorname{Re}\!\left[P(\mathbf{r})\,e^{-i\omega_s t}\right],\ \ \omega_s = 2\pi\cdot 0.75\ \text{rad/s}$$

`tankComplexAt` returns `Re P` and `Im P`; `tankHeight` returns Ψ at the strobe phase.

**Double slit (Huygens–Fresnel).** With the baffle enabled, each slit centre $\mathbf{s}_j$ becomes a secondary source with the amplitude and phase of the incident wave: $a_j = 1/\sqrt{|\mathbf{s}_j-\mathbf{r}_\text{src}|^2+\varepsilon^2}$, $\varphi_j = k\,|\mathbf{s}_j-\mathbf{r}_\text{src}|$.

| Parameter | Value | Unit | Source |
|---|---|---|---|
| Speed of sound c | 343 | m/s (air, 20 °C) | ledger `wave_tank.medium` |
| Tank slider band | 1,000–8,000 | Hz | `SCIENCE.TANK_HZ` |
| Wavelengths | 1,000 Hz 34.3 cm · 1,715 Hz 20.0 cm · 3,430 Hz 10.0 cm · 8,000 Hz 4.29 cm | cm | ledger `wave_tank.wavelengths_cm` |
| Surface grid | 64 × 48 = 3,072 vertices, 0.635 cm spacing, 6.75 samples per wavelength at 8 kHz | - | ledger `wave_tank.grid` |
| Softening ε | 2.5 | cm | shared with `M-01` |
| Strobe display rate | 0.75 | Hz | ledger `frame_budget.strobe` |
| Baffle | wall 40 × 4 × 1 cm, slits at x = ±6 cm, 3 cm wide | cm | `DOUBLE_SLIT`, ledger `challenge_2_double_slit` |

**Assumptions and limits.**
- **True-scale air acoustics.** c = 343 m/s, so the tank shows the real wavelength at each frequency. Below about 500 Hz the wavelength exceeds the desk and almost no ripples are visible; the ledger records this as correct physics (`wave_tank.low_frequency_lesson`).
- **Strobe view, not real time.** A 494.5 Hz (or kHz) oscillation sampled at 45 FPS aliases, because the display Nyquist frequency is 22.5 Hz. The surface is shown as a stroboscopic slow-motion view at 0.75 Hz and labelled "Strobe view (slowed)" (correction C7).
- **Free field.** No reflections from the desk, walls or baffle faces; no air absorption. The baffle reflection omission is stated in the UI (ledger `challenge_2_double_slit.model`).
- **Softened point sources.** The 1/√(r²+ε²) amplitude is a softened spherical spreading law; it is not valid inside ε.
- **Levitation challenge is an analogue.** Small dense particles in a standing wave are pushed toward pressure nodes; real levitators use 40 kHz ultrasound (λ = 8.6 mm) `[S331]`. The UI labels Challenge 1 as an audible-band analogue.

**Challenge metrics (from the ledger).**

| Challenge | Metric | Key values |
|---|---|---|
| 1 Levitation, 1,715 Hz | $R = \lvert P(\text{target})\rvert / \text{mean}(\lvert P_1\rvert, \lvert P_2\rvert)$ at the target 3 cm above the bench centre | symmetric antiphase R = 0.000000; symmetric in-phase R = 2.000; ★★ lateral tolerance 0.79 cm |
| 2 Double slit, 3,430 Hz | $S = I(\text{collector}) / \max I$ on the 12 cm arc, θ ∈ [−60°, 60°]; collector at 20°, local (4.10, −11.28) cm | centred source S = 0.115; winning source x ∈ [5.25, 8.5] cm on z = +10 cm (14 positions at 0.25 cm spacing; 8 reach ★★★) |

### 3.2 Chladni Plate (`F-04`, `F-04.2`)

**Task.** Show the vibration pattern of a real-size 24 × 24 cm plate as the drive frequency sweeps 100–2,000 Hz, with a detent at each mode.

**Mode shape (free-edge cosine basis, n ≠ m), plate coordinates u, v ∈ [0, 1]:**
$$W_{n,m}(u,v) = \cos(n\pi u)\cos(m\pi v) - \cos(m\pi u)\cos(n\pi v)$$

**Mode frequency (Kirchhoff–Love dispersion f = C k²):**
$$f_{n,m} = C\,\frac{\pi^2\,(n^2+m^2)}{a^2},\qquad a = 0.24\ \text{m},\quad C = 0.222\ \text{m}^2/\text{s}\ \Rightarrow\ f_{n,m} = 38.039\,(n^2+m^2)\ \text{Hz}$$

Theory gives $C = \dfrac{1}{2\pi}\sqrt{\dfrac{E d^2}{12\rho(1-\nu^2)}} = 0.246$ m²/s for 1 mm aluminium (E = 69 GPa, ν = 0.33, ρ = 2,700 kg/m³); Tuan et al. measured 0.222 m²/s on the real plate `[S329]`. The lens uses the **measured** value.

**Driven response (driven-oscillator gain, normalised to 1 at resonance, Lorentzian near resonance):**
$$L(f; f_0, Q) = \frac{1}{Q\sqrt{\left(1-r^2\right)^2 + \left(r/Q\right)^2}},\quad r = f/f_0,\qquad h(u,v;f) = \sum_{i=1}^{14} L(f; f_i, Q)\,W_i(u,v)$$

**Detent (`F-04.2`).** If the slider is within ±2% of a mode frequency (`SCIENCE.DETENT_FRACTION = 0.02`), `snapToDetent` moves it to the exact mode frequency with a critically damped spring (0.35 s response). Example: 487 Hz is inside the (2,3) window [484.6, 504.4] Hz and snaps to 494.5 Hz (LEAF `Scenario3_ChladniEigenmodeSweep`).

**The 14 in-range modes (ledger `chladni.modes_in_order`):**

| (n,m) | n²+m² | f (C = 0.222) Hz | f (C = 0.246, theory) Hz |
|---|---|---|---|
| (1,2) | 5 | 190.2 | 210.8 |
| (1,3) | 10 | 380.4 | 421.6 |
| **(2,3)** hero | 13 | **494.5** | 548.1 |
| (1,4) | 17 | 646.7 | 716.7 |
| (2,4) | 20 | 760.8 | 843.2 |
| (3,4) | 25 | 951.0 | 1054.0 |
| (1,5) | 26 | 989.0 | 1096.1 |
| (2,5) | 29 | 1103.1 | 1222.6 |
| (3,5) | 34 | 1293.3 | 1433.4 |
| (1,6) | 37 | 1407.4 | 1559.9 |
| (2,6) | 40 | 1521.6 | 1686.3 |
| (4,5) | 41 | 1559.6 | 1728.5 |
| (3,6) | 45 | 1711.8 | 1897.1 |
| (4,6) | 52 | 1978.0 | 2192.2 |

(5,6) = 2320.4 Hz lies above the slider range and is excluded. The octave identity 1² + 5² = 2(2² + 3²) makes (1,5) = 989.0 Hz exactly twice (2,3) = 494.5 Hz (correction C5).

| Parameter | Value | Unit | Source |
|---|---|---|---|
| Plate | 24 × 24 cm, 1 mm aluminium | - | ledger `chladni.plate`, `[S329]` |
| C (measured / theory) | 0.222 / 0.246 | m²/s | ledger `chladni.dispersion` |
| Q | 60 | - | ledger `chladni.Q` |
| Plate slider | 100–2,000 | Hz | `SCIENCE.PLATE_HZ` |
| Smallest neighbour gap | 38.0 Hz ((3,4)–(1,5) and (2,6)–(4,5)) vs half-power widths 16.5 Hz and 26.0 Hz | Hz | ledger `chladni.neighbour_resolution` |
| Surface grid | 32 × 32 = 1,024 vertices, 0.774 cm spacing, ≥ 10.3 samples per wavelength | - | ledger `chladni.grid` |

**Assumptions and limits.**
- **Cosine-basis approximation.** True free-edge plate modes are not pure cosine products; the antisymmetric combination reproduces the characteristic nodal families and keeps the diagonal u = v nodal in every mode, but it omits the low twisting and ring-like modes of a real plate.
- **Measured vs theory C.** The 10% gap between 0.222 and 0.246 m²/s shows that idealised theory does not match the real plate. Tuan et al. also report resonance shifts and mode mixing on driven plates `[S329]`. A physical plate of the same size can deviate by more than 10% from these frequencies; the UI says so ("Model plate: real plates differ by >10%").
- **Constant Q.** One Q for all modes is a simplification chosen so that every neighbouring pair is resolved (all 13 gaps exceed the half-power width).
- **Antisymmetry.** $W_{n,n} \equiv 0$, so only n ≠ m modes exist; $W_{n,m} = -W_{m,n}$ gives the same nodal set, so each pair is listed once with n < m.

### 3.3 Langevin Grains (`F-04.1`)

**Task.** Move 600 grains over the plate so that they collect on the nodal lines of the dominant mode, and report the lock fraction used by Challenge 3.

**Equation (overdamped Langevin descent on the squared displacement, reflecting walls):**
$$\mathbf{x}_{t+\Delta t} = \mathbf{x}_t - \eta\,\nabla\!\Big(\sum_i A_i(f)^2\,W_i^2\Big)\Delta t + \sigma\sqrt{\Delta t}\;\boldsymbol{\xi},\qquad \boldsymbol{\xi}\sim\mathcal{N}(0, I)$$

with $A_i(f) = L(f; f_i, Q)$, $\nabla(W^2) = 2W\nabla W$, positions in plate coordinates u, v ∈ [0, 1], and reflection at 0 and 1. The ledger script verifies the single-mode case $A(f)^2\,\nabla(W_{2,3}^2)$; the core's `GrainField.step` uses the 14-mode weighted sum, which reduces to the same thing near a resonance.

**Lock fraction:** share of grains with $|W_{\text{mode}}(u,v)| < \delta$.

| Parameter | Value | Unit | Source |
|---|---|---|---|
| Grains | 600 | - | ledger `challenge_3_chladni_lock.params.particles` |
| Δt | 1/60 | s | fixed clock |
| η | 0.02 | plate units | ledger |
| σ | 0.010 | plate units per √s | ledger |
| δ | 0.10 | - | ledger |
| Seed | 20261124 | - | ledger |

**Assumptions and limits.**
- **Heavy-grain model `[S330]`.** Heavy grains such as sand are thrown off moving regions and settle on the nodal lines. Faraday showed in 1831 that very light powders (for example lycopodium) gather at the antinodes instead, carried by air currents. EigenField models heavy grains only and states this in the honesty label "Heavy grains go to nodes; fine powder goes to antinodes".
- **No inertia or bouncing.** The overdamped descent reproduces where grains end up, not how individual grains hop.

**Validation evidence (ledger).**

| Check | Ledger value | Assertion |
|---|---|---|
| Lock fraction on resonance (2,3) after 6 s | 0.997 | ≥ 0.92 |
| Lock fraction at 430.2 Hz (0.87 × 494.5 Hz, gain 0.0684) after 6 s | 0.11 | ≤ 0.40 |
| Uniform baseline (grains placed at random) | 0.096 | ≤ 0.25, so a lock is a real signal |

### 3.4 Budgets
- Wave Tank: ≤ 1.5 ms per rendered frame (ledger `wave_tank_mesh`).
- Chladni plate + 600 grains: ≤ 1.2 ms per rendered frame (ledger `chladni_plate_and_particles`).
- Both budgets include every 60 Hz sub-step taken in that frame and are measured on device `[S323]`.

### 3.5 Why this model, and alternatives rejected
- **Finite-element plate solve:** gives better free-edge shapes but cannot run per frame on the device and adds no teaching value for the target persona; the cosine basis plus the measured C matches a published experiment `[S329]`.
- **Real-time oscillation at the drive frequency:** aliases at 45 FPS (correction C7); replaced by the labelled strobe view.
- **Boundary-element solve for reflectors:** out of MVP scope (brief Section 6.1 "Won't"); a geometric-ray version is planned for v1.

---

## 4. `M-03` - One-Euro Position Filter

### 4.1 Task
Smooth the puck position from the mouse (Preview) or hand pinch (device) so that streamlines do not flicker when the hand is still, while keeping fast drags responsive (`F-02`, `API-02`).

### 4.2 Equations `[S327]`
Per axis, at sample period $T_e = 1/60$ s:
$$\dot{x}_k = \frac{x_k - x_{k-1}}{T_e},\qquad \hat{\dot{x}}_k = \hat{\dot{x}}_{k-1} + \alpha(f_d)\,(\dot{x}_k - \hat{\dot{x}}_{k-1})$$
$$f_c = f_{c,\min} + \beta\,|\hat{\dot{x}}_k|,\qquad \alpha(f) = \frac{1}{1+\tau/T_e},\ \ \tau = \frac{1}{2\pi f},\qquad \hat{x}_k = \hat{x}_{k-1} + \alpha(f_c)\,(x_k - \hat{x}_{k-1})$$

The speed estimate uses the **previous raw sample** $x_{k-1}$. With this choice the steady-state lag of the discrete filter for a constant speed v is exactly $v\,\tau(f_c)$, which is the quantity in the ledger lag table; using the previous filtered sample instead would change the lag.

### 4.3 Parameters

| Parameter | Value | Unit |
|---|---|---|
| $f_{c,\min}$ | 1.2 | Hz |
| β | 0.08 | Hz per (cm/s), i.e. cm⁻¹ |
| $f_d$ (derivative cutoff) | 1.0 | Hz |
| Sample rate | 60 | Hz |

### 4.4 Validation evidence: lag is real (correction C9)

| Speed (cm/s) | Cutoff (Hz) | τ (ms) | Steady lag (cm) |
|---|---|---|---|
| 0.5 | 1.24 | 128.4 | 0.06 |
| 2.0 | 1.36 | 117.0 | 0.23 |
| 10.0 | 2.00 | 79.6 | 0.80 |
| 30.0 | 3.60 | 44.2 | 1.33 |
| 60.0 | 6.00 | 26.5 | 1.59 |
| 100.0 | 9.20 | 17.3 | 1.73 |

A 10 Hz tremor at rest is attenuated to a gain of 0.119 (−18.5 dB) in the continuous-time model (ledger `one_euro.rest_gain_at_10hz`). In discrete time at 60 Hz the gain is 0.118, and with a 0.1 cm tremor the small residual speed estimate raises the cutoff slightly, giving about 0.121. "Zero lag" is not a valid claim for any low-pass filter.

### 4.5 Assumptions and limits
- Steady-state lag assumes constant speed; lag during acceleration is transient and smaller than the table value at the final speed.
- The filter resets on manipulation end or tracking loss so a stale speed estimate cannot cause a jump.
- **Alternatives rejected:** a fixed exponential moving average must choose between jitter at rest and lag in motion; the One-Euro filter adapts by speed. A Kalman filter needs a motion model and noise covariances the team cannot measure in Preview.

### 4.6 Budget
≤ 0.15 ms per rendered frame for input and filtering together (ledger `input_and_filter`).

---

## 5. `M-03.1` - Static Shoulder Torque and %MVC (design rationale only)

### 5.1 Task
Estimate, for two 50th-percentile reference adults, how much shoulder effort the "hands low on the desk" posture costs compared with touching a panel at eye height. The number supports the design choice of tabletop interaction (`F-02.2`, `US-05`). **It never measures or infers anything about the user.**

### 5.2 Equations `[S325]` `[S328]`
Segments: upper arm (ua), forearm (fa), hand (h), each with mass fraction $m_i$ of body mass $M$, centre-of-mass fraction $c_i$ and length $L_i$ (de Leva). Shoulder flexion α and elbow flexion γ, $\beta = \alpha + \gamma$:
$$\tau = gM\Big[m_{ua}\,c_{ua}L_{ua}\sin\alpha + m_{fa}\big(L_{ua}\sin\alpha + c_{fa}L_{fa}\sin\beta\big) + m_h\big(L_{ua}\sin\alpha + (L_{fa}+c_hL_h)\sin\beta\big)\Big]$$
$$T_{\max} = F_{\max,\text{elbow}}\cdot L_{ua},\qquad \%\text{MVC} = 100\,\tau/T_{\max},\qquad ET(s) = \frac{1236.5}{(\%\text{MVC}-15)^{0.618}} - 72.5\ \ \text{for}\ \%\text{MVC} > 15$$

### 5.3 Parameters (ledger `biomechanics`, script `DE_LEVA`)

| Reference | Body mass | Upper arm (m, c, L) | Forearm (m, c, L) | Hand (m, c, L) | F_max elbow | T_max |
|---|---|---|---|---|---|---|
| Male | 73.0 kg | 0.0271, 0.5772, 0.2817 m | 0.0162, 0.4574, 0.2689 m | 0.0061, 0.7900, 0.0862 m | 101.6 N | 28.62 N·m |
| Female | 61.9 kg | 0.0255, 0.5754, 0.2751 m | 0.0138, 0.4559, 0.2643 m | 0.0056, 0.7474, 0.0780 m | 87.2 N | 23.99 N·m |

### 5.4 Results (model estimates, not measurements)

| Posture | Male torque / %MVC / endurance | Female torque / %MVC / endurance |
|---|---|---|
| Tabletop low pinch (upper arm vertical, elbow 90°) | 2.90 N·m / **10.1%** / below the 15% threshold | 2.11 N·m / **8.8%** / below the 15% threshold |
| Tabletop reach (shoulder 30°, forearm horizontal) | 6.73 N·m / 23.5% / 257 s | 4.95 N·m / 20.6% / 352 s |
| Mid-air eye-level panel (shoulder 90°, elbow straight) | 10.55 N·m / **36.9%** / **111 s** | 7.80 N·m / **32.5%** / 138 s |

The script reproduces Rohmert's published example (18% MVC → 555 s) as a self-check.

### 5.5 Assumptions and limits
- **Reference bodies only.** de Leva's adjusted segment parameters `[S328]` for adult male and female reference subjects; no other body types are modelled and nothing is personalised.
- **Statics only.** No dynamics, no co-contraction, no hand load.
- **Consumed Endurance `[S325]`** defines $T_{\max}$ and uses Rohmert's curve; the "unbounded endurance below 15% MVC" assumption is contested by the NICE re-examination `[S326]`. EigenField therefore reports %MVC as the primary number and the endurance time only above 15%.

### 5.6 Budget
Not run per frame; the values are constants displayed by the optional chip.

---

## 6. `M-04` - Deterministic Physics Explainer

### 6.1 Task
Place a short explanation badge (≤ 12 words) next to the active object after a state change: field mode, dominant plate mode, off-resonance, challenge start and star levels (`F-05.1`, `API-05`). The complete table is in PROMPTS.

### 6.2 Model
`explain(state)` is a pure function over `{ instrument, fieldMode?, dominant?, challenge?, stars? }` that returns one string from a versioned table. Lookup order: an active challenge selects its star row; otherwise the instrument selects the field-mode row, the dominant-mode row, or the off-resonance row. Identical input always gives identical output.

| Property | MVP (hackathon) | v1 (production) |
|---|---|---|
| Model | Lookup table compiled into the core | Same table; optional LLM rewording via Snap's Remote Service Gateway |
| Provider / version | In-repo table, versioned with the core | LLM chosen in v1 from models available through the gateway; none is selected for the MVP |
| Runs on | Device / Preview, offline | Table on device; LLM in the cloud, opt-in |
| Latency budget | ≤ 0.05 ms | Table ≤ 0.05 ms; LLM result shown only if it arrives within the timeout set in v1, else the table string stays |
| Cost per call | ₹0 (no network) | Per-call LLM cost to be set from the provider's price list in v1 (Owner: Lead AI & Computational Physics Architect) |
| Context limit | Not applicable | The prompt carries only the state key and the table row (under 1,000 tokens) |
| Fallback | Not needed | Always the table |
| Languages | English | Additional languages only after review by a physics-literate native speaker |

### 6.3 Why deterministic, and why SnapML is deferred
- **Preview first.** Judges see only the Lens Studio Preview video `[S321]`. Preview cannot show two-hand gestures or live camera ML `[S11]`, so a SnapML gesture classifier would be invisible in the submission. It moves to v1 (correction C12); the v1 plan is in FINE_TUNING.
- **No hallucinated physics.** Every number in a badge comes from the ledger; an LLM could state a wrong frequency or a health claim. The table is reviewed once and tested on every commit ([AI_EVALS](AI_EVALS.md)).
- **No network.** The MVP has no backend (`ADR-0005`), so it runs identically offline and in LEAF.

---

## 7. Latency Budget Summary (45 FPS device frame = 22.22 ms)

| Stage | Model | Budget (ms) | Ledger key |
|---|---|---|---|
| Input and filter | `M-03` | 0.15 | `input_and_filter` |
| Field lines | `M-01` | 1.0 | `field_lines_rk4` |
| Wave tank | `M-02` | 1.5 | `wave_tank_mesh` |
| Plate and grains | `M-02` | 1.2 | `chladni_plate_and_particles` |
| Audio and out-of-view guard | `F-06` | 0.2 | `audio_and_fov_guard` |
| UI, challenge logic and explainer | `F-05.1`, `M-04` | 0.3 (explainer ≤ 0.05 of this) | `ui_and_challenge_logic` |
| **Worst single active instrument** | - | **2.15** | `worst_active_instrument_ms` |

These are targets. They will be measured on SPECS hardware with Lens Studio performance tooling `[S323]` during Milestone 09 and recorded in the handoff ledger; nothing in this table has been measured yet.

---

## 8. Model Cards

| Field | `M-01` fields | `M-02` tank, plate, grains | `M-03` One-Euro | `M-03.1` shoulder model | `M-04` explainer |
|---|---|---|---|---|---|
| Intended use | Teaching the shape of static E and B fields and the meaning of curl and divergence | Teaching interference, resonance and nodal patterns | Smoothing puck positions | Explaining why the lab is used with hands low | Short, correct explanations next to objects |
| Users | Undergraduate learners and instructors (personas P1–P3) | Same | Same | Video viewers and designers | Same as `M-01` |
| Not intended for | Engineering field calculations, safety analysis, any absolute units | Measuring or predicting a real plate, room acoustics, or levitation hardware | Motion capture or biometrics | Assessing any person's fitness, fatigue or health | Tutoring beyond the table, health or personal advice |
| Key limitation | Softened core within 2.5 cm of a source; statics only | Cosine-basis plate; measured C; real plates deviate by more than 10%; free-field air; heavy grains only | Adds lag (0.06–1.73 cm over 0.5–100 cm/s) | 50th-percentile reference adults only; endurance below 15% MVC contested `[S326]` | Fixed vocabulary; English only in MVP |
| Honesty label shown | "Field lines (display units)" in the readout | "Strobe view (slowed)", "Model plate: real plates differ by >10%", "Heavy grains go to nodes; fine powder goes to antinodes", "Levitation: audible-band analogue of 40 kHz levitators" | none needed | "Model estimate, not a measurement of you" | not applicable |
| Evidence | Ledger `fields` | Ledger `chladni`, `challenge_3_chladni_lock`, `wave_tank` | Ledger `one_euro` | Ledger `biomechanics` | Table tests in [AI_EVALS](AI_EVALS.md) |

**Overall statement.** EigenField is a teaching instrument, not a measurement instrument. Its numbers are exact for the stated models and are reproducible with one script, but the models are idealisations, and the lens says so where it matters.

---

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-11-23 | Initial models file |
| v2.0 | 2026-11-24 | Rewritten against the science ledger: 45 FPS device target with 60 Hz fixed clock (C2); measured plate constant and (2,3) = 494.5 Hz (C5); strobe view (C7); curl E = 0 and paddlewheel lesson (C8); One-Euro lag table (C9); `M-03.1` biomechanics with caveats (C10); SnapML moved to v1 (C12); all timing figures restated as budgets; unverified latency and accuracy results removed |
