# ADR-0003: Runtime `MeshBuilder`, Additive Shaders and Deterministic Solvers
> Project: EigenField CymaticForge Sandbox · Owner: Principal Physics Simulation & Shader Architect · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](../ARCHITECTURE.md) · [DATA_MODEL](../DATA_MODEL.md) · [ADR-0002](ADR-0002-sik-bimanual-spatial-interaction.md) · [ADR-0004](ADR-0004-clad-and-lens-studio-mcp-pipeline.md)

## Status

- **State:** Accepted (amended by A1)
- **Date:** 2026-11-23 (accepted) · 2026-11-24 (Amendment A1)
- **Governs:** `F-03`, `F-04`, `F-05`, `F-07`, `F-08` · `US-02`, `US-03`, `US-05`, `US-06` · `E-03`, `E-04` · `API-02`, `API-03`, `API-05` · `M-01`, `M-02`, `M-04` · `R-02`, `R-04`

The file name keeps its original slug for link stability; SnapML is no longer part of the MVP (A1).

## Context and Problem Statement

Field lines, a wave surface and a 600-grain Chladni plate must change every frame as the learner drags pucks or sweeps frequency. The pipeline must:

1. Rebuild up to 3,072 vertices for the active instrument inside a frame budget of 22.22 ms at 45 FPS `[S323]`, without per-frame allocation (`R-04`) `[S37]`.
2. Stay finite when a puck sits near a probe or seed point.
3. Read well on an additive display where `#000000` is transparent (`R-02`) `[S10]`, and explain itself offline (`API-05`) `[S11]`.

## Decision Drivers

1. Pre-allocated typed-array pools, written in place (`E-04`).
2. Exact, deterministic maths: Plummer softening (ε = 2.5 cm) and classic RK4 (`M-01`); analytic plate modes with a Lorentzian response at Q = 60 and seeded Langevin grains (`M-02`) `[S329]` `[S341]`.
3. Additive, high-luminance colours: Electric Cyan `#00F0FF`, Solar Amber `#FFAA00`, Luminous Emerald `#00FF88`, Coral Fault `#FF3355`, Crisp White `#FFFFFF`; every colour has a channel ≥ 128.
4. A deterministic explainer that never waits on a network (`M-04`).

## Considered Options

1. **Pre-allocated `MeshBuilder` pools with `SimpleVertexBaseColor.lspkg`, analytic solvers, additive Shader Graph / VFX Graph materials, deterministic explainer table** (chosen).
2. Hundreds of prefab instances (arrows, grains) moved every frame.
3. Physics or explanations streamed from a cloud service.

## Decision Outcome

Chosen option 1.

- Meshes use `MeshBuilder` with attributes `position` (3) and `color` (4), stride 7 floats (28 bytes), `MeshTopology.Triangles`, `MeshIndexType.UInt16`, bound to `SimpleVertexBaseColor.lspkg` (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) `[S37]`, following the CLAD mesh-builder pattern in `devpost/CLAD_MCP_EXECUTION_SCRIPT.md`.
- Pools (allocated once): ribbons 1,536 vertices; tank 3,072 vertices and 17,766 indices; plate 1,024 vertices and 5,766 indices; grains 2,400 vertices and 3,600 indices ([DATA_MODEL](../DATA_MODEL.md) Section 5).
- Only one instrument simulates and renders at a time; worst-case script budget 2.15 ms per frame (a target, measured in Milestone 09).
- Plate and tank motion is shown as a stroboscopic slow-motion view at 0.75 Hz and labelled "Strobe view (slowed)", because a 494.5 Hz oscillation sampled at 45 FPS aliases (C7).
- Shader Graph and VFX Graph add rim glow and particle accents `[S38]`; no material uses dark or opaque surfaces.

### Consequences

- Positive: no imported models to break; geometry follows the maths; no per-frame heap churn if the in-place update path is confirmed (A1 and [ARCHITECTURE](../ARCHITECTURE.md) Section 7.4).
- Negative: vertex interleaving and index patterns are written by hand; streamline count and grid sizes are capped.

### Verification

- Vitest golden tests on the core (A1); `RecompileTypeScriptTool` 0 diagnostics; `Scenario2_MultipoleDragStreamlines` (32 streamlines, \|curl E\| < 1e-6) and `Scenario3_ChladniEigenmodeSweep` (lock ≥ 0.92 within 6 s).

## Pros and Cons of the Options

### Option 1: Pre-allocated `MeshBuilder` + analytic solvers (chosen)
- Good: one draw call per pool; exact physics; offline.
- Bad: manual buffer code.

### Option 2: Prefab instances per element
- Good: simple transform API.
- Bad: hundreds of scene-graph updates and draw calls per frame (`R-04`).

### Option 3: Cloud physics or explanations
- Good: offloads computation.
- Bad: network latency breaks direct manipulation; fails in an offline Preview `[S11]`; sends data off the device (`ADR-0005`).

---

## Amendment A1 (2026-11-24)

- **ID:** `ADR-0003-A1`
- **Change 1: pure-TypeScript core.** All physics and maths move into `libs/eigenfield-core` (pure TypeScript, no Lens globals, no DOM, no Node APIs). Modules: `types`, `constants`, `rng`, `fields`, `plate`, `grains`, `tank`, `oneEuro`, `biomech`, `challenges`, `explainer`, `fov` ([ARCHITECTURE](../ARCHITECTURE.md) Section 6). The Lens imports a copy in `Assets/Scripts/core/` made by `scripts/sync_core_to_lens.py`; the web twin (`F-08.2`) imports the same source.
- **Change 2: golden-value tests.** Vitest runs on the core in repository root and checks values from `.planning/SCIENCE_CONSTANTS.json`: 14 plate modes in 100–2,000 Hz with (2,3) = 494.5 Hz and (1,5) = 989.0 Hz; \|curl E\| below 1e-6 at test points; RK4 radius error on a wire field line within the ledger value; One-Euro lag table; grain lock ≥ 0.92 within 6 s on resonance with seed 20261124; every explainer entry ≤ 12 words (`F-08.1`).
- **Change 3: SnapML moved to v1.** Preview cannot show two-hand gestures or live camera ML `[S11]`, so the INT8 gesture classifier is removed from the MVP. `M-04` in the MVP is the deterministic lookup table only (C12).
- **Change 4: corrected facts from v1.0.** Vertex stride is 7 (position + colour), not 10; the plate grid is 32 × 32 (1,024 vertices) and the tank grid 64 × 48 (3,072 vertices), not 32 × 24 (C15); the frame target is 45 FPS, not 60; the v1.0 millisecond and FPS figures were not measurements and are withdrawn; the palette uses the v2.0 hex values.
- **Reason:** one physics codebase tested outside Lens Studio removes the risk of the screen and the tests disagreeing (`R-04.1`); C7, C12 and C15 in the brief.
- **Effect on code and tests:** Milestone 03 writes the core and its tests before the Lens components; the CI workflow runs `npx vitest run` in `libs/eigenfield-core`; Lens components may not contain physics formulas of their own.
