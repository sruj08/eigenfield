<p align="center">
  <img src="docs/media/eigenfield-hero-banner.png" alt="EigenField CymaticForge: Tabletop Field, Wave, and Cymatics Workbench for Snap SPECS" width="100%" />
</p>

<p align="center">
  <a href="https://youtu.be/xhyJdj_c_ME"><img src="https://img.shields.io/badge/YouTube-Watch_Demo-0F131A?style=flat-square&logo=youtube&logoColor=FF3355&labelColor=1B222C" alt="Watch Demo on YouTube" /></a>
  <a href="https://sruj08.github.io/eigenfield/"><img src="https://img.shields.io/badge/Live_Web_Twin-Launch-0F131A?style=flat-square&labelColor=1B222C" alt="Live Web Twin" /></a>
  <img src="https://img.shields.io/badge/Lens_Studio-5.25%2B_%7C_SPECS_27-0F131A?style=flat-square&labelColor=1B222C" alt="Lens Studio 5.25+ SPECS 27" />
  <img src="https://img.shields.io/badge/Packages-IK_4.0_%7C_UIKit_4.0_%7C_LEAF_4.0-0F131A?style=flat-square&labelColor=1B222C" alt="Packages 4.0" />
  <img src="https://img.shields.io/badge/Science_Ledger-0_Failed_Assertions-0F131A?style=flat-square&labelColor=1B222C" alt="Science Ledger 0 Failed" />
  <img src="https://img.shields.io/badge/Tests-Vitest_88%2F88_%7C_LEAF_5%2F5-0F131A?style=flat-square&labelColor=1B222C" alt="Tests Passing" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/Code-MIT-0F131A?style=flat-square&labelColor=1B222C" alt="MIT License" /></a>
  <a href="LICENSE-DOCS"><img src="https://img.shields.io/badge/Docs-CC_BY_4.0-0F131A?style=flat-square&labelColor=1B222C" alt="CC BY 4.0" /></a>
</p>

---

**EigenField CymaticForge Sandbox** is an interactive tabletop physics laboratory for **Snap SPECS** (`Lens Studio 5.25+`, `SPECS 27`), planned with the Devpost *Learn AR with SPECS* skill pack (`plan-lens`) and built end-to-end with **Snap CLAD** and the **Lens Studio MCP** server.

Two luminous 4.0 cm multipole pucks on a true-scale virtual desk drive three coupled physical instruments inside a single optical bench:

1. **Field Lines (`M-01`)**: Plummer-softened Maxwell electric ($\mathbf{E}$) and magnetic ($\mathbf{B}$) fields with 32 fourth-order Runge-Kutta (`RK4`) streamlines and a draggable curl/divergence paddlewheel (`ParticleProbe`).
2. **Wave Tank (`M-02`)**: True-scale `343 m/s` Helmholtz acoustic interference in air (`1,000-8,000 Hz`, `64 x 48` mesh, `0.75 Hz` strobe view) with acoustic levitation and double-slit diffraction challenges.
3. **Chladni Plate (`M-02`)**: Modeled on the `240 mm x 1 mm` aluminium plate of Tuan et al. (2015) across 14 modes in `100-2,000 Hz`, snapping onto hero mode `(2,3) = 494.5 Hz` (`±2%` spring detent) while 600 Langevin sand grains lock onto emerald nodal lines.

Every 3D mesh is synthesized procedurally at runtime with `MeshBuilder` (`SimpleVertexBaseColor.lspkg`), every physical constant is verified by `scripts/verify_science.py` against `.planning/SCIENCE_CONSTANTS.json`, and the exact same zero-dependency TypeScript solver (`libs/eigenfield-core`) powers both the Lens Studio runtime (`Assets/Scripts/core/`) and the [live browser digital twin](https://sruj08.github.io/eigenfield/).

---

## Demo Video (Lens Studio 5.25 Interactive Preview)

<p align="center">
  <a href="https://youtu.be/xhyJdj_c_ME">
    <img src="docs/media/eigenfield-youtube-card.png" alt="Watch the EigenField CymaticForge Demo Video on YouTube" width="90%" />
  </a>
  <br />
  <sub>
    <strong><a href="https://youtu.be/xhyJdj_c_ME">Watch the 2:47 Launch &amp; Lens Studio 5.25 Preview Demo on YouTube</a></strong>
    &nbsp;|&nbsp;
    <a href="https://sruj08.github.io/eigenfield/">Try Live Web Digital Twin</a>
  </sub>
</p>

> Direct link: https://youtu.be/xhyJdj_c_ME

---

## Visual Walkthrough

### Lens Studio 5.25 Interactive Preview (`SPECS 27`)

<table width="100%">
  <thead>
    <tr>
      <th width="33.3%" align="center">1. Stand-In Calibration (<code>S0</code>)</th>
      <th width="33.3%" align="center">2. Electric Field Lines (<code>∇×E = 0</code>)</th>
      <th width="33.3%" align="center">3. Magnetic Currents (<code>∇×B ≠ 0</code>)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <img src="docs/media/01-standin-calibration.png" alt="Calibrate Tabletop Stand-In in Lens Studio 5.25 Interactive Preview" width="100%" />
      </td>
      <td align="center">
        <img src="docs/media/02-field-lines-maxwell.png" alt="Electric Cyan and Solar Amber pucks driving 32 RK4 streamlines and live Maxwell probe in Lens Studio Preview" width="100%" />
      </td>
      <td align="center">
        <img src="docs/media/06-field-b-paddlewheel.png" alt="Magnetic line-current streamlines and spinning paddlewheel probe inside Lens Studio Preview" width="100%" />
      </td>
    </tr>
    <tr>
      <td align="center"><sub>Honest <code>Calibrate Tabletop (Stand-In)</code> capsule anchoring <code>EigenFieldRoot</code> at <code>(0, -35, -95) cm</code>.</sub></td>
      <td align="center"><sub>32 RK4 streamlines between <code>+q A</code> and <code>-q B</code> with <code>∇×E = 0</code> paddlewheel readout.</sub></td>
      <td align="center"><sub>Flipping <code>FieldModeSwitch</code> to <code>B</code> produces circular streamlines and spins the probe at wire cores.</sub></td>
    </tr>
  </tbody>
</table>

<table width="100%">
  <thead>
    <tr>
      <th width="33.3%" align="center">4. Acoustic Wave Tank (<code>343 m/s</code>)</th>
      <th width="33.3%" align="center">5. Chladni Hero Lock (<code>494.5 Hz</code>)</th>
      <th width="33.3%" align="center">6. Out-of-FOV Wayfinding (<code>±16° / ±13°</code>)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <img src="docs/media/03-wave-tank-interference.png" alt="True-scale 343 m/s acoustic interference wave tank in Lens Studio Preview" width="100%" />
      </td>
      <td align="center">
        <img src="docs/media/07-chladni-hero-ls.png" alt="Chladni Plate hero mode (2,3) at 494.5 Hz with 600 Langevin grains achieving 3-star nodal lock in Lens Studio Preview" width="100%" />
      </td>
      <td align="center">
        <img src="docs/media/08-out-of-fov-arrow.png" alt="Solar Amber OutOfFovArrow spatial guidance chevron in Lens Studio Preview" width="100%" />
      </td>
    </tr>
    <tr>
      <td align="center"><sub><code>3,430 Hz</code> (<code>λ = 10.0 cm</code>) Helmholtz interference with <code>0.75 Hz</code> stroboscopic slow-motion label.</sub></td>
      <td align="center"><sub>Tuan et al. (2015) mode <code>(2,3) = 494.5 Hz</code> with <code>NODAL LOCK ACHIEVED ★★★</code> across 600 grains.</sub></td>
      <td align="center"><sub>Solar Amber <code>OutOfFovArrow</code> and spatial chime appear when an active puck exits the <code>32° x 26°</code> envelope.</sub></td>
    </tr>
  </tbody>
</table>

<p align="center">
  <img src="docs/media/05-lens-studio-ide.png" alt="Full Snap Lens Studio 5.25 workspace showing Scene Hierarchy, 3D Scene View, TypeScript status, and Interactive Preview" width="100%" />
  <br />
  <sub>Full <strong>Snap Lens Studio 5.25</strong> workspace: <code>EigenFieldRoot</code> scene hierarchy, 3D hand rig, zero-diagnostic TypeScript status, and live Interactive Preview.</sub>
</p>

### Companion WebGL Digital Twin (`apps/web-simulator`)

<p align="center">
  <img src="docs/media/04-web-digital-twin.png" alt="EigenField WebGL Three.js Digital Twin locked on Chladni mode (2,3) at 494.5 Hz" width="100%" />
  <br />
  <sub>Hosted <a href="https://sruj08.github.io/eigenfield/">browser digital twin</a> executing the identical <code>@eigenfield/core</code> physics at hero mode <code>(2,3) = 494.5 Hz</code> (<code>98%</code> grain lock, 3 stars).</sub>
</p>

<table width="100%">
  <thead>
    <tr>
      <th width="50%" align="center">Web Twin: Magnetic Currents (<code>Field B</code>)</th>
      <th width="50%" align="center">Web Twin: Double-Slit Beam Steer (<code>Challenge 2</code>)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <img src="docs/media/09-web-field-b.png" alt="WebGL digital twin in Magnetic Field B mode showing emerald curl loops and vector potential" width="100%" />
      </td>
      <td align="center">
        <img src="docs/media/10-web-wave-tank.png" alt="WebGL digital twin in Wave Tank Challenge 2 showing double-slit diffraction baffle and collector ring" width="100%" />
      </td>
    </tr>
    <tr>
      <td align="center"><sub><code>Field B (currents)</code> mode with live <code>∇·B = 0.000</code> and vector potential <code>Ay</code> readout.</sub></td>
      <td align="center"><sub><code>3,430 Hz</code> double-slit baffle (<code>x = ±6 cm</code>, <code>3 cm</code> slits) steering fringes onto <code>CollectorRing</code>.</sub></td>
    </tr>
  </tbody>
</table>

---

## Why This Belongs on Snap SPECS

| Principle | How EigenField Implements It | Engineering Evidence |
|---|---|---|
| **Draws in the world at 1:1 scale** | The `40 x 30 cm` active region (`25.9° x 6.0°`), `Ø 4.0 cm` pucks, and `24 x 24 cm` aluminium plate (`15.2° x 4.8°`) sit on the physical desk inside the conservative `32° x 26°` waveguide design envelope (`<= 40%` active view coverage, `#000000` rendered transparent). | `EigenFieldRoot`, `WaveguideErgonomicsManager.ts`, `.planning/SCIENCE_CONSTANTS.json` |
| **Leaves your body free (hands-low)** | All interaction rests on the desk plane (`-20.2°` gaze pitch, `101.2 cm` viewing distance), with the `UIKit 4.0 System3` Control Deck tilted `20°` at `world (0, -33.8, -68.29) cm` below the sightline (`2.39 cm` top edge vs `3.68 cm` sightline). Static biomechanics modeling (de Leva 1996 / Rohmert 1960) estimates **10.1% MVC** for low tabletop pinches versus **36.9% MVC** (`~111 s` endurance limit) for an eye-level mid-air panel. | `libs/eigenfield-core/src/biomech.ts`, `MultipoleTokenController.ts`, `EigenFieldControlStripUI.ts` |
| **Information sits on the object** | Live curl/divergence (`∇×E`, `∇·E`, `∇×B`, `∇·B`) hovers above `ParticleProbe`, charge/phase labels track `MultipoleToken_A` and `MultipoleToken_B`, `Lock %` sits on the plate border, and `<= 12`-word explainers (`M-04`) sit beside the bench. Nothing is head-locked except the `2.0 cm` Solar Amber `OutOfFovArrow` when an active puck leaves `±16° / ±13°`. | `EigenFieldBenchUI.ts`, `SpatialHarmonicAudioController.ts`, `libs/eigenfield-core/src/explainer.ts` |

---

## Mathematical & Physical Core (`libs/eigenfield-core`)

Every solver in `libs/eigenfield-core/src/` runs deterministically on a fixed `60 Hz` simulation clock (`dt = 1/60 s`, max 4 sub-steps per rendered frame, PRNG `mulberry32` seed `20261124`) inside a `45 FPS` (`22.22 ms`) frame budget:

### 1. Maxwell Field Lines & RK4 Streamlines (`fields.ts`, `M-01`)

- **Plummer-softened Electric Field** ($\varepsilon = 2.5\text{ cm}$):

$$\mathbf{E}(\mathbf{r}) = -\nabla V(\mathbf{r}) = \sum_{k=1}^{2} \frac{q_k (\mathbf{r} - \mathbf{r}_k)}{\left(|\mathbf{r} - \mathbf{r}_k|^2 + \varepsilon^2\right)^{3/2}}, \qquad \nabla \times \mathbf{E} = \mathbf{0}, \qquad \nabla \cdot \mathbf{E} = \sum_{k=1}^{2} \frac{3 q_k \varepsilon^2}{\left(|\mathbf{r} - \mathbf{r}_k|^2 + \varepsilon^2\right)^{5/2}}$$

- **Softened Line-Current Magnetic Field** (currents along $+y$ normal to the bench):

$$\mathbf{B}(\mathbf{r}) = \nabla \times (A_y \hat{\mathbf{y}}) = \sum_{k=1}^{2} \frac{I_k \left(\hat{\mathbf{y}} \times (\mathbf{r} - \mathbf{r}_k)\right)}{|\mathbf{r} - \mathbf{r}_k|^2 + \varepsilon^2}, \qquad \nabla \cdot \mathbf{B} = 0, \qquad (\nabla \times \mathbf{B})_y = \sum_{k=1}^{2} \frac{2 I_k \varepsilon^2}{\left(|\mathbf{r} - \mathbf{r}_k|^2 + \varepsilon^2\right)^2}$$

- **RK4 Streamline Integration**: Traces up to `32` ribbons $\times$ `24` steps ($\Delta s = 1.0\text{ cm}$), holding closed circular wire orbits within `< 0.1%` radial drift (`> 50x` more accurate than explicit Euler at the same step). Because $\nabla \times \mathbf{E} = \mathbf{0}$ everywhere, the draggable `ParticleProbe` paddlewheel stays still in `E`-mode and spins only inside the softened current core of `B`-mode.

### 2. True-Scale Air Acoustics & Challenges (`tank.ts`, `M-02`)

- **Helmholtz Superposition** ($c = 343\text{ m/s}$ at $20^\circ\text{C}$, $k = 2\pi f / c$, $f \in [1000, 8000]\text{ Hz}$, $\lambda \in [4.3, 34.3]\text{ cm}$ on a `64 x 48` grid):

$$p(\mathbf{r}) = \sum_{k} \frac{A_k e^{i(k|\mathbf{r} - \mathbf{r}_k| + \phi_k)}}{\sqrt{|\mathbf{r} - \mathbf{r}_k|^2 + \varepsilon^2}}, \qquad h(\mathbf{r}, t) = \mathrm{Re}\left(p(\mathbf{r}) e^{-i 2\pi f_{\text{strobe}} t}\right), \quad f_{\text{strobe}} = 0.75\text{ Hz}$$

- **Challenge 1 (Acoustic Levitation Trap, `1,715 Hz`, `λ = 20.0 cm`)**: Flip phase by $\pi$ (`FlipPolarityButton`) and balance distances to `LevitationTarget` at `(0, 3, 0) cm` so the normalized pressure ratio $R = |p_{\text{total}}| / \overline{|p_k|} \le 0.10$ holds for `1.0 s` (3 stars).
- **Challenge 2 (Double-Slit Beam Steer, `3,430 Hz`, `λ = 10.0 cm`)**: Uses Huygens-Fresnel secondary sources at `x = ±6 cm` (`3 cm` slits, baffle reflections ignored); sliding source A along `z = +10 cm` steers constructive interference onto `CollectorRing` (`20°` on a `12 cm` arc) for normalized intensity $S \ge 0.95$.

### 3. Tuan et al. (2015) Chladni Plate & Langevin Grains (`plate.ts`, `grains.ts`, `M-02`)

- **Kirchhoff-Love Dispersion & Free-Edge Basis** (`a = 240 mm`, `d = 1 mm` Al, `C = 0.222 m^2/s`, `Q = 60`):

$$f_{n,m} = C \frac{\pi^2 (n^2 + m^2)}{a^2}, \qquad W_{n,m}(u,v) = \cos(n\pi u)\cos(m\pi v) - \cos(m\pi u)\cos(n\pi v)$$

$$L(f; f_{n,m}, Q) = \frac{1 / Q}{\sqrt{\left(1 - (f / f_{n,m})^2\right)^2 + \left(f / (Q f_{n,m})\right)^2}}, \qquad A(f) = \sum_{n < m \le 6} L(f; f_{n,m}, Q) W_{n,m}$$

- **Hero Mode & Exact Octave Identity**: Mode `(2,3)` has $n^2 + m^2 = 13 \implies f_{2,3} = 494.5\text{ Hz}$, and mode `(1,5)` has $n^2 + m^2 = 26 \implies f_{1,5} = 2 f_{2,3} = 989.0\text{ Hz}$. Logarithmic slider detents (`±2%`) engage a critically damped `CriticalSpring1D` (`0.35 s`, $\zeta = 1$).
- **Challenge 3 (Seeded Langevin Nodal Lock, `600` grains)**:

$$\mathbf{x}_{t+\Delta t} = \mathbf{x}_t - \eta A(f)^2 \nabla(W^2) \Delta t + \sigma \sqrt{\Delta t}\,\boldsymbol{\xi}_t \quad (\eta = 0.02,\; \sigma = 0.010,\; \delta = 0.10)$$

Within `6 s` at `494.5 Hz`, `99.3%` (`>= 92%` threshold) of grains settle on $|W| < 0.10$ nodal lines (`NODAL LOCK ACHIEVED ★★★`) while `SpatialHarmonicAudioController` plays the plate's true modal WAV loop and lock chord (`1 : 5/4 : 3/2 : 2`).

### 4. One-Euro Smoothing & Biomechanics (`oneEuro.ts`, `biomech.ts`, `M-03`)

$$f_c = f_{c,\min} + \beta |\dot{x}| \quad (f_{c,\min} = 1.2\text{ Hz},\; \beta = 0.08\text{ cm}^{-1},\; f_{d} = 1.0\text{ Hz}), \qquad \alpha = \frac{1}{1 + \tau / T_e}, \quad \tau = \frac{1}{2\pi f_c}$$

---

## System Architecture

```mermaid
flowchart LR
  Ledger[".planning/SCIENCE_CONSTANTS.json<br/>scripts/verify_science.py"] -->|"golden assertions"| Core

  subgraph Core["Shared Physics Core (libs/eigenfield-core/src)"]
    C1["fields.ts: E/B + RK4"]
    C2["tank.ts: Helmholtz + Slits"]
    C3["plate.ts + grains.ts: Chladni + Langevin"]
    C4["oneEuro.ts · biomech.ts · challenges.ts · fov.ts · explainer.ts"]
  end

  Core -->|"scripts/sync_core_to_lens.py"| Lens["Snap SPECS Lens (Assets/Scripts)<br/>EigenFieldSession · EigenFieldSolver · CymaticMeshGenerator<br/>IK 4.0 · UIKit 4.0 System3 · MeshBuilder · LowLatency Audio"]
  Core -->|"Vite alias @eigenfield/core"| Web["WebGL Digital Twin (apps/web-simulator)<br/>React 19 · HeroUI v3 · Three.js · Web Audio"]
  Lens -->|"RunAndCollectLogsTool"| LEAF["LEAF 4.0 Suite (Assets/Tests)<br/>5/5 PASSED (docs/verification/leaf-5of5.txt)"]
```

### Spatial Optical Bench Layout

```mermaid
flowchart TB
  Eye["Wearer Gaze Origin (0, 0, 0)<br/>32° H x 26° V Design Envelope"] -->|"-20.2° pitch · 101.2 cm"| Root["EigenFieldRoot @ world (0, -35, -95) cm<br/>40 x 30 cm Field · 24 x 24 cm Plate"]
  Eye -->|"-19.7° pitch · 82.9 cm"| StandIn["CalibrateStandInButton @ world (0, -28, -78) cm<br/>Docks into RecalibrateButton"]
  Eye -->|"-26.3° pitch · 76.2 cm"| Deck["ControlDeckFrame @ world (0, -33.8, -68.29) cm<br/>37.5 x 8.2 cm UIKit System3 · 20° tilt"]
  Eye -->|"Head-tracked edge only"| Arrow["OutOfFovArrow (80 cm out)<br/>Active only past ±16° H / ±13° V"]
```

---

## Key Files & Directory Map

```text
eigenfield-lens/
├── eigenfield-lens.esproj                   # Lens Studio 5.25+ SPECS 27 project
├── Assets/
│   ├── Scene.scene                          # Wired scene graph (EigenFieldRoot, ControlDeckFrame, SpatialAudioBank, LeafTestRunnerRoot)
│   ├── Scripts/
│   │   ├── EigenFieldSession.ts             # Fixed 60 Hz deterministic clock, challenge & state coordinator
│   │   ├── EigenFieldSolver.ts              # 32 x 24 RK4 streamlines, particle probe curl/div, 64 x 48 wave tank mesh
│   │   ├── CymaticMeshGenerator.ts          # 32 x 32 Chladni plate, 0.75 Hz strobe, 600 Langevin grain quads
│   │   ├── CalibrationStandInController.ts  # Stand-In anchor at (0, -35, -95) cm and deck dock transition
│   │   ├── MultipoleTokenController.ts      # IK 4.0 pinch/drag, One-Euro filter, 4.0 cm hard-sphere clamp, biomech chip
│   │   ├── FrequencySliceController.ts      # Log slider law, ±2% spring detents, 5 AsrModule voice/button twins
│   │   ├── EigenFieldControlStripUI.ts      # UIKit 4.0 System3 buttons, slider, mode ticks, and switch
│   │   ├── EigenFieldBenchUI.ts             # Diegetic bench labels, puck/probe readouts, and explainer badge
│   │   ├── ChallengeController.ts           # Challenges 1-3 state machine, star scoring, droplet/collector props
│   │   ├── SpatialHarmonicAudioController.ts# 14 LowLatency plate loops, lock chord, OutOfFovArrow + spatial chime
│   │   ├── WaveguideErgonomicsManager.ts    # Additive palette guard, strobe honesty labels, coverage audit
│   │   ├── ProceduralMeshLibrary.ts         # Runtime stride-7 & stride-10 MeshBuilder geometry builders
│   │   ├── EigenFieldShared.ts              # Palette tokens, CriticalSpring1D/Vec3, scene helpers
│   │   └── core/                            # Auto-synced copy of libs/eigenfield-core/src/*.ts
│   ├── Shaders/ & Materials/                # AdditiveCornsweetRim.graphShader (baseColor Node5), AdditiveGrain, VertexColorAdditive
│   ├── Audio/ & Textures/                   # 17 deterministic 48 kHz WAVs + 2 PNG LUTs + asset_manifest.json
│   └── Tests/                               # LeafIndex.ts + Scenario1..Scenario5 (5/5 LEAF 4.0 suite)
├── devpost/                                 # Required plan-lens planning & CLAD execution records
│   ├── design-brief.md                      # Spatial design brief and waveguide envelope derivation
│   ├── scope.md                             # MVP vs v1 scope boundaries
│   ├── prd.md                               # Product requirements
│   ├── spec.md                              # Technical architecture & constants spec
│   ├── CLAD_MCP_EXECUTION_SCRIPT.md         # CLAD & Lens Studio MCP build log
│   └── VIDEO_STORYBOARD_180S.md             # Demo video storyboard
├── libs/eigenfield-core/                    # Canonical zero-dependency TypeScript core + 80 Vitest tests
├── apps/web-simulator/                      # React 19 + HeroUI v3 + Three.js + Web Audio live digital twin
├── scripts/
│   ├── verify_science.py                    # Recomputes and asserts all constants into .planning/SCIENCE_CONSTANTS.json
│   ├── generate_procedural_assets.py        # Synthesizes deterministic WAVs, PNG LUTs, and SHA-256 manifest
│   ├── audit_lifecycle.py                   # Static OnStartEvent lifecycle and UI separation gate
│   ├── sync_core_to_lens.py                 # Syncs libs/eigenfield-core/src -> Assets/Scripts/core
│   └── hash_files.py                        # File SHA-256 integrity helper
├── tools/check_f06_static.py                # Static gate for audio stems, palette, and zero-camera privacy
├── .planning/SCIENCE_CONSTANTS.json         # Deterministic science ledger
└── docs/                                    # Architecture, ADRs (ADR-0001..0005), Design System, Testing, Security & leaf-5of5.txt
```

---

## Competition Alignment (*Learn AR with SPECS*, Round 2)

- **Planned with Devpost Skill Pack (`plan-lens`):** Complete planning documentation resides in [`devpost/`](devpost/design-brief.md).
- **Built with Snap CLAD & Lens Studio MCP:** Scene graph authored and wired via `VirtualScene`, `scene-graphql`, and `asset-graphql`; compiled with zero diagnostics via `RecompileTypeScriptTool`; validated in-engine via `RunAndCollectLogsTool` + `Leaf.lspkg` 4.0.
- **Strict `OnStartEvent` Lifecycle (`R-03`):** Every `.add(...)` listener, `AsrModule` start, and `Audio.PlaybackMode.LowLatency` setup runs inside `OnStartEvent`, enforced statically by `scripts/audit_lifecycle.py` and `tools/check_f06_static.py`.
- **1:1 Voice-to-Button Parity & Preview Honesty:** All 5 voice commands (`Calibrate`, `Sweep Mode`, `Flip Polarity`, `Reset Field`, `Start Challenge`) have clickable button twins, and the Lens boots cleanly to `Calibrate Tabletop (Stand-In)` for deterministic Preview demos.

---

## Verification Ledger

| Gate | Command / Tool | Result |
|---|---|---|
| Science Constants Ledger | `python -B scripts/verify_science.py` | **0 failed assertions** |
| Procedural Assets Checksum | `python -B scripts/generate_procedural_assets.py --check` | **19/19 assets verified, 0 `.glb`** |
| Lifecycle & UI Separation (`R-03`) | `python -B scripts/audit_lifecycle.py` | **13 files, 0 violations** |
| Audio & Privacy Static Gate (`F-06`) | `python -B tools/check_f06_static.py` | **7/7 PASS** |
| Pure TypeScript Core | `cd libs/eigenfield-core && npx vitest run && npx tsc --noEmit` | **80/80 Vitest passed, 0 TS errors** |
| Lens Studio TypeScript Compile | `RecompileTypeScriptTool` | **0 diagnostics** |
| In-Engine LEAF 4.0 Integration | `RunAndCollectLogsTool` ([`docs/verification/leaf-5of5.txt`](docs/verification/leaf-5of5.txt)) | **5/5 PASSED** (`S1=0`, `S2=26`, `S3=0.9933`, `S4=5`, `S5=24.04`) |
| Web Digital Twin Gate | `cd apps/web-simulator && npm run gate` | **Build 0 · 8/8 Vitest · 1/1 Playwright PASS** |

---

## Quick Start

### 1. Run in Lens Studio (`5.25+`)

1. Open `eigenfield-lens.esproj` in **Lens Studio 5.25+** (Target: `SPECS 27`, Interactive Preview).
2. Click **`Calibrate Tabletop (Stand-In)`** in Preview to anchor the `80 x 60 cm` optical bench and reveal the pucks, instruments, and Control Deck.
3. Drag **Puck A** (Cyan) or **Puck B** (Amber), drag the **Paddlewheel** (`ParticleProbe`), flip `E / B`, switch between **Field**, **Tank**, and **Plate**, and press **Start** for guided 3-star challenges.
4. To auto-run all 5 LEAF scenarios on Preview boot, toggle `autoRunOnStart = true` on `LeafTestRunnerRoot` in the Inspector (`false` by default so interactive demos start immediately).

### 2. Verify Physics, Static Audits, and Web Twin Locally

```powershell
# 1. Recompute and assert every physical constant (0 failed assertions)
python -B scripts/verify_science.py

# 2. Verify procedural WAV/LUT hashes, OnStartEvent lifecycle, and F-06 static gates
python -B scripts/generate_procedural_assets.py --check
python -B scripts/audit_lifecycle.py
python -B tools/check_f06_static.py

# 3. Run pure-TypeScript core physics & identity tests (80/80)
cd libs/eigenfield-core
npm install --no-audit --no-fund
npx vitest run
npx tsc --noEmit

# 4. Run the interactive browser digital twin (http://127.0.0.1:5173)
cd ../../apps/web-simulator
npm ci
npm run dev
# Or run full production build + unit + Playwright E2E gate:
npm run gate
```

---

## Epistemic Honesty: Proven in Preview vs. Hardware Validation

| Subsystem | Proven in Lens Studio Preview & Tests | Requires Physical Snap SPECS Hardware (v1) |
|---|---|---|
| Tabletop Calibration (`F-01`) | Stand-In anchors `EigenFieldRoot` at `(0, -35, -95) cm` within `< 0.01 cm` (`LEAF Scenario 1`). | `WorldQueryModule` desk surface hit-testing on cluttered physical tables. |
| Multipole Manipulation (`F-02`, `F-03`) | IK 4.0 drag, One-Euro filter, `4.0 cm` hard-sphere clamp, Coral flash, 32 RK4 streamlines, `\|curl E\| < 1e-6` (`LEAF Scenario 2`). | Far-field optical ray-pinch ergonomics at `101.2 cm` (`10.1%` vs `36.9%` MVC is a static model estimate). |
| Chladni Plate & Grains (`F-04`) | `487 Hz` snaps via `±2%` detent to `494.5 Hz` `(2,3)` and locks `99.3%` of 600 grains in `6 s` (`LEAF Scenario 3`). | Additive waveguide brightness/contrast in sunlit rooms; real driven plates deviate by `> 10%` (labeled on screen). |
| Voice & Button Parity (`F-05`) | All 5 Control Deck buttons match paired `AsrModule` handlers (`LEAF Scenario 4`). | Microphone ASR latency and recognition accuracy in noisy classrooms. |
| Out-of-FOV Guidance (`F-06`, `F-07`) | Off-axis detection past `±16° / ±13°` shows `OutOfFovArrow`, plays spatial chime, and clears `< 0.5 s` (`LEAF Scenario 5`). | Peripheral glance comfort and speaker localization on physical SPECS hardware. |

---

## Security, Privacy & License

- **Zero Backend & On-Device Privacy ([`ADR-0005`](docs/03-engineering/adr/ADR-0005-zero-backend-local-spatial-persistence.md)):** All physics solvers, `MeshBuilder` geometry, and audio run 100% locally. The Lens never reads camera frames, never records or identifies people, and discards ASR transcripts immediately after matching. See [`SECURITY.md`](SECURITY.md).
- **Documentation Index:** Full specifications, ADRs, and design tokens are indexed in [`MAP.md`](MAP.md).
- **License:** Source code is licensed under the **[MIT License](LICENSE)**; documentation is licensed under **[CC BY 4.0](LICENSE-DOCS)**. Snap Lens Studio packages (`InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`, `Motion.lspkg`, `Icons.lspkg`, `SimpleVertexBaseColor.lspkg`) remain subject to Snap Inc.'s terms.
