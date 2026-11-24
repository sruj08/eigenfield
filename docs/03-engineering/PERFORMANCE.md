# Performance
> Project: EigenField CymaticForge Sandbox · Owner: Computational Physics & Procedural Shader Lead (ROLE-B) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [FRONTEND](FRONTEND.md) · BACKEND · [HARDWARE](HARDWARE.md) · [TESTING](TESTING.md) · [Science Ledger](../../.planning/SCIENCE_CONSTANTS.json)

## 1. Status and principle

No Lens code exists yet (2026-11-24), and nothing has been profiled. Every millisecond figure below is a **budget to be measured**, taken from the ledger's `frame_budget` section, not a result. Correction C2 replaced the v1.0 "locked 60 FPS" claim: Snap's guidance is that a SPECS Lens should hold **45 FPS, about 22 ms per frame** `[S323]`. The simulation runs on a fixed 60 Hz clock independent of the render rate ([FRONTEND](FRONTEND.md) Section 3.2).

## 2. SLOs and SLIs

| SLO (target) | SLI (how it is measured) | Scope | Error budget |
|---|---|---|---|
| Hold 45 FPS on SPECS during the 3-minute lesson loop | Frame time from the device performance tools (Section 4); p95 ≤ 22.22 ms | v1 on device; checked once before the video if hardware is available | ≤ 1% of frames above 22.22 ms over the loop |
| Script time for the active instrument within its budget | In-script timing averaged over 120 frames, per component | Preview (relative) and device (absolute) | none: over budget means a fix or a ladder step |
| Zero allocation in steady state | Heap does not grow over a 60 s stress run; code review | Lens and core | 0 allocations in `UpdateEvent` |
| Zero non-finite vertices | Solver non-finite counter, asserted in LEAF | Lens | 0 |
| Input-to-mesh delay ≤ 1 rendered frame plus filter lag | Puck moves and its streamlines update in the same frame; filter lag per the ledger lag table | Lens | none |
| Lens works with no network | All features run with networking off | Lens | 0 runtime requests |
| Web twin (Could) ≥ 30 FPS on a mid-range phone, 60 FPS on a laptop browser | Browser performance panel | Web twin | best effort |

Motion-to-photon on consumer SPECS is 7 ms at the device level `[S324]`; EigenField adds at most one rendered frame of script latency plus the One-Euro lag, which grows with speed (0.06 cm at 0.5 cm/s, 0.8 cm at 10 cm/s, 1.59 cm at 60 cm/s) `[S327]`.

## 3. Frame budget

### 3.1 Script budget per component (ledger `frame_budget.script_budget_ms`)

| Component | Budget (ms per rendered frame) | Active when |
|---|---|---|
| Input and One-Euro filter (`M-03`) | 0.15 | always |
| Field Lines RK4 streamlines (`M-01`) | 1.0 | Field Lines |
| Wave Tank surface (`M-02`) | 1.5 | Wave Tank |
| Chladni plate and 600 grains (`M-02`) | 1.2 | Chladni Plate |
| Audio and FOV guard (`F-06`) | 0.2 | always |
| UI and challenge logic (`F-05`) | 0.3 | always |

Only one instrument simulates at a time (ledger rule), so the totals per instrument are:

| Active instrument | Sum (ms) | Share of 22.22 ms |
|---|---|---|
| Field Lines | 0.15 + 1.0 + 0.2 + 0.3 = 1.65 | 7.4% |
| Chladni Plate | 0.15 + 1.2 + 0.2 + 0.3 = 1.85 | 8.3% |
| Wave Tank (worst) | 0.15 + 1.5 + 0.2 + 0.3 = **2.15** | 9.7% |

The rest of the frame belongs to Lens rendering, IK hand tracking, UIKit and the OS. Budgets apply per rendered frame including all 60 Hz sub-steps in that frame (one or two at 45 FPS). That is why meshes rebuild once per rendered frame while sub-steps advance only cheap state (grains, filter, timers).

### 3.2 Geometry counts (brief `E-04`)

| Pool | Vertices | Indices | Floats (stride 7) | Bytes (vertices + indices) |
|---|---|---|---|---|
| Streamlines | 1,536 | 4,416 | 10,752 | 43,008 + 8,832 |
| Wave Tank 64 × 48 | 3,072 | 17,766 | 21,504 | 86,016 + 35,532 |
| Plate 32 × 32 | 1,024 | 5,766 | 7,168 | 28,672 + 11,532 |
| Grains 600 quads | 2,400 | 3,600 | 16,800 | 67,200 + 7,200 |
| **All pools** | 8,032 | 31,548 | 56,224 | about 288 KB, allocated once |

Largest visible set: Chladni Plate (plate + grains, 3,424 vertices). Grid resolutions come from the ledger: plate spacing 0.774 cm gives ≥ 10.3 samples per wavelength; tank spacing 0.635 cm gives 6.75 samples per wavelength at 8 kHz (λ = 4.29 cm), correction C15.

## 4. How to measure

| Tool | What it gives | When |
|---|---|---|
| Lens Studio performance guidance and profiling tools `[S323]` | Frame time and per-frame cost in the editor and on a connected device | Milestone 03 onward |
| Device performance monitoring for SPECS `[S323]` | Frame rate and thermal behaviour on hardware | v1 on-device pass |
| CLAD `perf-attribution-runner` agent `[S34]` | Captures a trace and attributes frame time to scripts, shaders and draw calls; pairs with the perf-fix skills | Before the video if hardware is available; always in v1 |
| In-script timing | Average milliseconds per component over 120 frames, logged as `[EigenField][Perf] component=<name> avgMs=<float>` every 5 s | Development only; stripped from the submission build |
| LEAF `fpsMin` | Lowest frame rate seen during each scenario | Every LEAF run (regression signal) |

Verify in Milestone 03: the exact names of the Lens Studio performance overlay and the SPECS monitoring tool, and the high-resolution timer available to scripts, using the `lens-api` skill and [S323]. Fallback for timing: average `getDeltaTime()` deltas with the component enabled versus disabled over 600 frames.

**Preview frame rate is not device frame rate.** A laptop CPU is much faster than the glasses' processor, Preview does not throttle thermally, and it renders at the laptop's refresh rate. A smooth Preview is necessary, never sufficient. No document, video or Devpost text may present a Preview number as SPECS performance.

## 5. Load and stress tests

| Test | Setup | Pass criterion |
|---|---|---|
| A. Continuous drag | Drag puck A around a figure-8 at high speed for 60 s in Field Lines, then in Wave Tank | Component averages within budget; no heap growth; no non-finite counter increments |
| B. Contact pressure | Hold A against B at the 4.0 cm hard-sphere limit for 300 frames | Field magnitude bounded by the Plummer softening; no RK4 oscillation |
| C. Sweep | Auto-sweep the full plate band (12 s, pauses at 14 resonances), three times | Plate + grains within 1.2 ms; detents capture every mode |
| D. Instrument thrash | Switch instruments every 0.5 s for 30 s | No pool reallocation; only one instrument's visuals enabled at any time |
| E. Long session | Run the 3-minute lesson loop five times back to back (device) | No drift in frame time between the first and fifth loop |

## 6. Degradation ladder

If the device misses the 45 FPS target, the Lens steps down one rung at a time. Trigger: the 2-second rolling average frame time exceeds 22.22 ms in three consecutive windows. Recovery: step back up after 10 s below 18 ms (hysteresis). Each step logs `[EigenField][Perf] degrade level=<n> <what changed>`. LEAF in Preview always runs at level 0, so the seeded test values stay valid.

| Level | Change | Saves | Physics consequence |
|---|---|---|---|
| 1 | Streamlines 32 → 16 | about half of the 1.0 ms RK4 budget | Field values are unchanged (analytic); only the drawing is sparser. Seed spacing around each seeded source doubles (360°/N per source), so fine structure near a dipole's axis is drawn with fewer lines. The curl/div probe is unaffected |
| 2 | Wave Tank grid 64 × 48 → 48 × 36 (1,728 vertices, 9,870 indices) | about 44% of tank vertices | Spacing grows from 0.635 cm to about 0.85 cm, so at 8 kHz the surface has about 5.0 samples per wavelength instead of 6.75: still above the sampling limit but visibly faceted. To keep ≥ 6.75 samples per wavelength, the tank slider is capped at 5,900 Hz at this level (λ = 5.81 cm). Challenges at 1,715 Hz (λ = 20.0 cm) and 3,430 Hz (λ = 10.0 cm) are unaffected |
| 3 | Grains 600 → 400 | a third of grain work and vertices | Lock-fraction thresholds stay the same, but the statistical noise of the measured fraction grows from about ±0.011 to ±0.014 (one standard deviation at 0.92, √(p(1−p)/N)). Patterns remain readable with fewer grains |
| 4 | Disable the sparkle `.graphVfx` | GPU fill, not script time | None; purely cosmetic `[S38]` |

Derived values in this table (spacing, samples per wavelength, vertex counts, noise) are computed from the ledger's grid sizes, region size and speed of sound; they are not separate ledger entries.

## 7. Caching and cost–performance trade-offs

| Choice | Benefit | Cost |
|---|---|---|
| Analytic fields and modal plate instead of a grid PDE solver | Exact values at any point; budgets in the 1 ms range | Ideal plate model; real plates differ by > 10% (label shown in the Lens) |
| Precomputed plate basis (14 × 1,024 floats) | Plate surface becomes 14 multiply-adds per vertex | 57 KB of memory |
| Cached tank complex amplitude | Idle tank costs two multiply-adds per vertex per frame | Recompute when a source, phase, frequency or baffle changes |
| Skip streamline re-trace when pucks are still | Field Lines idle cost drops to the check | Needs a movement threshold (0.02 cm after filtering) |
| One active instrument | Worst case 2.15 ms instead of the sum of all three | Instruments are not shown simultaneously |
| Strobe view at 0.75 Hz | Physically honest picture without aliasing (display Nyquist 22.5 Hz) | Motion is slowed and labelled |

Runtime cloud cost is ₹0: there is no server (BACKEND).

## 8. Low-end devices and slow networks

- **Lens:** no runtime network use, so link speed does not matter. On SPECS the degradation ladder is the low-end strategy.
- **Laptop Preview:** any laptop that runs Lens Studio; the judged video is recorded from Preview `[S321]`.
- **Web twin (Could):** initial JavaScript ≤ 400 KB gzipped; audio is synthesized with Web Audio oscillators rather than downloaded `[S338]`; touch devices start at ladder level 3 (16 streamlines, 48 × 36 tank, 400 grains) (MOBILE).
