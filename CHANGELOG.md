# Changelog

All notable changes to **EigenField CymaticForge Sandbox** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and version numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-06

### Added
- Hosted interactive Three.js + Web Audio browser digital twin (`apps/web-simulator`) wired directly to the shared `@eigenfield/core` TypeScript physics engine (`libs/eigenfield-core`).
- GitHub Actions CI (`ci.yml`) and GitHub Pages deployment (`web-simulator-pages.yml`).
- Minimalist monochrome branding (`docs/media/eigenfield-mark.svg`, `eigenfield-logo-512.png`, `eigenfield-hero-banner.png`).

### Fixed
- Added explicit `input_vec4 baseColor` (`Node5`) to `AdditiveCornsweetRim.graphShader` and `AdditiveCornsweetRim.mat` so pucks render in Electric Cyan (`#00F0FF`) and Solar Amber (`#FFAA00`) with Coral (`#FF3355`) contact feedback.
- Added `0.75 Hz` stroboscopic oscillation and Gaussian nodal contour anti-aliasing in `CymaticMeshGenerator.ts`.
- Set `autoRunOnStart = false` default on `LeafTestRunnerRoot` so interactive Preview boots directly to `Calibrate Tabletop (Stand-In)`.
- Balanced System3 Control Deck button spacing in `EigenFieldControlStripUI.ts` and hid multipole pucks when switching to the Chladni plate.
- Refined web simulator topbar alignment, pre-calibration bench preview, and responsive full-bleed layout.

## [1.0.0] - 2026-12-05

### Added
- Lens Studio `5.25` SPECS project (`eigenfield-lens.esproj`, `Assets/Scene.scene`) built with Snap CLAD, `InteractionKit.lspkg` 4.0, `UIKit.lspkg` 4.0 System3, `Leaf.lspkg` 4.0, and `SimpleVertexBaseColor.lspkg`.
- Pure TypeScript physics core (`libs/eigenfield-core`) with 80 Vitest unit tests covering Maxwell softened `E/B` fields, 32 RK4 streamlines, `343 m/s` Helmholtz acoustics, 14-mode Tuan et al. (2015) Chladni dispersion, 600-grain Langevin dynamics, One-Euro filtering, and biomechanics estimates.
- 17 procedural `48 kHz` WAV audio assets and 2 lookup textures generated deterministically by `scripts/generate_procedural_assets.py`.
- 5 automated `Leaf.lspkg` 4.0 integration scenarios (`Assets/Tests/`) passing `5/5` (`docs/verification/leaf-5of5.txt`).
- Reproducible science verification script (`scripts/verify_science.py` -> `.planning/SCIENCE_CONSTANTS.json`), lifecycle audit (`scripts/audit_lifecycle.py`), and `F-06` static gate (`tools/check_f06_static.py`).
- Devpost planning suite in `devpost/` (`design-brief.md`, `scope.md`, `prd.md`, `spec.md`, `CLAD_MCP_EXECUTION_SCRIPT.md`, `VIDEO_STORYBOARD_180S.md`).
