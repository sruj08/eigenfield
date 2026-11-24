# Technology Stack
> Project: EigenField CymaticForge Sandbox · Owner: Lead Platform & Rendering Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](ARCHITECTURE.md) · [INTEGRATIONS](INTEGRATIONS.md) · [ADR-0002](adr/ADR-0002-sik-bimanual-spatial-interaction.md) · [ENVIRONMENT_SETUP](ENVIRONMENT_SETUP.md)

---

## 1. Principles

1. **Use what the platform gives.** Lens Studio, its SPECS packages, and the CLAD skills are the hackathon's required tools `[S321]`. Every extra dependency must earn its place.
2. **One physics codebase.** The physics lives in a pure TypeScript package that the Lens, the web twin, and the unit tests all import (`ADR-0003-A1`).
3. **No server.** Nothing in the MVP needs a network; there is no database, queue, cache, auth or payment layer (`ADR-0005`).
4. **Numbers from the ledger.** Constants come from [SCIENCE_CONSTANTS.json](../../.planning/SCIENCE_CONSTANTS.json), which a Python script recomputes on every run.

Versions are what the project targets. No code exists yet; Milestone 00 records the versions actually installed in the handoff ledger.

---

## 2. Stack Table

| Layer | Choice | Version / identifier | Why | Alternatives rejected | Licence |
|---|---|---|---|---|---|
| IDE and runtime | Lens Studio, SPECS project from the Base Template | **5.25+ preferred** (4.0 package line); **5.23.2 fallback** if CLAD sign-in fails | Required by the hackathon; Preview is what judges see; native MCP server `[S321]` `[S322]` | Unity, Unreal, WebXR: cannot produce a SPECS Lens or use Lens Studio MCP | Lens Studio licence (free) |
| Agentic build | CLAD (`ls-clad`) skills + Lens Studio MCP | `lens-studio-devs/ls-extensions` (current at Milestone 00) | Builds the scene with `VirtualScene`, edits with `scene-graphql` / `asset-graphql`, compiles with `RecompileTypeScriptTool`, runs tests with `RunAndCollectLogsTool` `[S25]` `[S26]` | Manual scene editing: not reproducible and not what "Technical Implementation" rewards | Apache-2.0 (per SPDX header in the CLAD skill files) |
| Planning | Devpost Learn skill pack | `npx skills add challengepost/learn-specs --all -y` | `plan-lens` writes and approves the `devpost/` folder that Stage One checks `[S7]` `[S8]` | Free-form planning docs: Stage One asks for the skill-pack output | As published in `challengepost/learn-specs` (check the repository licence at install) |
| Interaction | `InteractionKit.lspkg` | 4.0.0 (`SpectaclesInteractionKit.lspkg` on 5.23.2) | `Interactable`, `InteractableManipulation`, `WorldCameraFinderProvider`; mouse works as a one-hand pinch in Preview; IK picks the closest interactable within ~1.5 cm of the fingertip `[S27]` `[S28]` | Raw `GestureModule` polling: no mouse path in Preview, no LEAF interactor support | Snap package terms |
| UI | `UIKit.lspkg`, theme `"System3"` | 4.0.0 (`SpectaclesUIKit.lspkg` on 5.23.2) | `Frame`, `Button`, `Slider`, `Switch`; designed for additive displays; stacked layers offset +0.08 cm on +Z `[S29]` | Custom `ScreenTransform` HUD: head-locked 2D panel, which the design rules reject `[S10]` | Snap package terms |
| In-engine tests | `Leaf.lspkg` | 4.0.0 (name unchanged on the older line) | `@scenariosIndex`, `DefaultLeafInteractor`, `createIKInteractor()`, `expect`; runs in Preview through MCP `[S30]` | Manual QA only: not repeatable, not visible as evidence | Snap package terms |
| Procedural meshes | `MeshBuilder` + `SimpleVertexBaseColor.lspkg` | material UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc` | Vertex-colour meshes rebuilt from typed arrays; stride 7 (position 3 + colour 4); no imported models to break `[S37]` | Hundreds of prefab instances per frame: one draw call and transform each | Built into Lens Studio |
| Shaders and VFX | Lens Studio Shader Graph and VFX Graph | built in | Additive rim shading and glow on the waveguide `[S38]` | Opaque PBR materials: dark surfaces render as nothing on an additive display | Built into Lens Studio |
| Voice | `AsrModule` | built in | 5 commands, each with a button twin `[S40]` | Cloud speech APIs: network dependency and microphone audio leaving the device | Built into Lens Studio |
| Audio | `AudioComponent`, `Audio.PlaybackMode.LowLatency` | built in | Low-latency playback of pre-rendered plate-mode loops | Real-time synthesis in script: per-sample work in TypeScript does not fit the frame budget | Built into Lens Studio |
| Surface detection (v1) | `WorldQueryModule` | built in | Hit test on a real desk on device `[S39]` | Camera-frame CV: privacy cost and no Preview support | Built into Lens Studio |
| Physics core | TypeScript, pure, no Lens globals | TypeScript 5.x; `libs/eigenfield-core` | Shared by Lens, web twin, and Vitest; deterministic | Physics inside Lens components: cannot be unit-tested outside Lens Studio | Apache-2.0 (TypeScript); project code under the repository licence |
| Unit tests | Vitest | 3.x, run on Node 22 in repository root | Fast TS tests; golden values from the ledger (`F-08.1`) | Jest: heavier TS setup for no gain here | MIT |
| Science ledger | Python + NumPy | Python 3.11+, NumPy ≥ 1.24; `scripts/verify_science.py` | Recomputes every physical number and asserts it | Hand-typed constants: the source of the v1 errors (C5, C6) | PSF (Python), BSD-3-Clause (NumPy) |
| Asset generation | Python stdlib `wave`, `zlib` + NumPy | `scripts/generate_procedural_assets.py` | 48 kHz / 16-bit mono WAV loops at exact mode frequencies; PNG lookup tables | Downloaded sound packs: wrong frequencies, licence risk | PSF, BSD-3-Clause |
| Web twin (Could) | React 19, three.js, Vite, Tailwind CSS v4, Web Audio API | `apps/web-simulator`; three.js and Vite pinned in the lock file at Milestone 08 | Lets anyone try the same physics in a browser `[S338]` `[S339]` | Unity WebGL: large download, separate physics code | MIT (React, three.js, Vite, Tailwind CSS); W3C standard (Web Audio) |
| Web twin smoke test | Playwright | current at Milestone 08 | One scripted check that the page loads and the plate locks | None needed beyond this | Apache-2.0 |
| CI | GitHub Actions | `.github/workflows/ci.yml` | Runs the ledger check, Vitest, and the E2E suite on every push | Local-only checks: no evidence for judges | Service terms |
| Video | Remotion + Gemini TTS (voice "Charon"); loudness −14 LUFS | `video/` | Scripted, repeatable edit; loudness per ITU-R BS.1770 `[S337]` | Hand editing only: hard to re-cut after feedback | Remotion licence (free tier conditions apply); Google API terms |

### 2.1 Layers deliberately not used

| Layer | Status | Reason |
|---|---|---|
| Backend, database, cache, queue | Not used | All state is session memory on the device (`ADR-0005`) |
| Authentication, payments | Not used | No accounts and nothing to sell in the Lens |
| Monitoring service | Not used in MVP | Logs go to the Lens Studio console and are collected by `RunAndCollectLogsTool` |
| SnapML gesture classifier | Moved to v1 | Preview cannot show two-hand gestures or live camera ML `[S11]` (C12) |
| Remote Service Gateway LLM | v1, optional | The deterministic explainer table (`M-04`) covers the MVP |

---

## 3. Lens Studio Version: 5.25+ Versus 5.23.2 Fallback

From Lens Studio 5.25 every SPECS package is published on one aligned 4.0.0 line and the packages dropped their `Spectacles` prefix `[S27]`. Devpost's Round 2 FAQ recommends Lens Studio 5.23.2 if CLAD sign-in fails `[S322]`. That older version serves the pre-4.0 names. The project therefore supports both lines but never mixes them.

| Item | Lens Studio 5.25+ (preferred) | Lens Studio 5.23.2 (fallback) |
|---|---|---|
| Interaction package | `InteractionKit.lspkg` | `SpectaclesInteractionKit.lspkg` |
| IK entry import | `import {IK} from "InteractionKit.lspkg/IK"` | `import {SIK} from "SpectaclesInteractionKit.lspkg/SIK"` |
| Log level provider | `IKLogLevelProvider` | `SIKLogLevelProvider` |
| Prefab and scene object | `Prefabs/InteractionKit.prefab`, `InteractionKit` | `Prefabs/SpectaclesInteractionKit.prefab`, `SpectaclesInteractionKit` |
| UI package | `UIKit.lspkg` | `SpectaclesUIKit.lspkg` |
| Sync (v1) | `SyncKit.lspkg` | `SpectaclesSyncKit.lspkg` |
| Remote Service Gateway (v1) | `RemoteServiceGateway` | `Remote Service Gateway` |
| Test package | `Leaf.lspkg` | `Leaf.lspkg` (name unchanged) |
| Install order | `UIKit` first (it brings InteractionKit, Motion and Icons) | Use what the template ships; do not pull-update a legacy package in place |

Rules (from the CLAD rename skill `[S27]`):

1. A package under either name counts as installed. Never install the second name beside the first; two copies break the compile.
2. Import prefixes follow the installed package folder name.
3. Never pull-update a legacy package in place; that swaps in the 4.0 package under the legacy file name and crashes Lens Studio.
4. Milestone 02 runs the version probe in `ADR-0002-A1` and writes the detected line to the handoff ledger before any script is written.

Verify: whether `UIKit` theme `"System3"` and `Leaf.lspkg` 4.0 behaviour are available on the 5.23.2 line cannot be confirmed from the local CLAD mirrors. Milestone 02 checks the installed package versions in the project's `Packages/` folder through `asset-graphql`. Fallback: if they are missing, stay on Lens Studio 5.25+ and retry CLAD sign-in; if that also fails, record the blocker in the handoff ledger.

---

## 4. Sponsor and Organiser Technology Used

| Provider | Technology | Where it appears |
|---|---|---|
| Snap | Lens Studio, SPECS Base Template, Preview | Whole Lens (`ADR-0001`) |
| Snap | `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`, `SimpleVertexBaseColor.lspkg` | `F-01`, `F-02`, `F-05`, `F-08`, `F-03`, `F-04` |
| Snap | CLAD skills and Lens Studio MCP tools | Build and test loop (`ADR-0004`) `[S25]` `[S26]` |
| Snap | `AsrModule`, `AudioComponent`, `WorldQueryModule` (v1), Remote Service Gateway (v1) | `F-05`, `F-06`, `F-01`, `M-04` |
| Devpost | Learn skill pack (`plan-lens`) and the `devpost/` folder | Stage One evidence `[S7]` `[S8]` |

---

## 5. Version Pinning and Upgrades

- Lens Studio packages are pinned by the project file; Milestone 00 records the exact versions and the Lens Studio build number in the handoff ledger.
- `libs/eigenfield-core` and `apps/web-simulator` pin npm dependencies through `package-lock.json` in repository root.
- Python scripts use only the standard library plus NumPy; the version is printed by `python -B scripts/verify_science.py`.
- Upgrading Lens Studio mid-hackathon is not allowed after Milestone 02 unless a blocker forces it; if it happens, the version probe and rename map are re-run and the result is appended to the ledger.
