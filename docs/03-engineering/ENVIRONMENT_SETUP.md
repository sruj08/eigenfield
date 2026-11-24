# Environment Setup
> Project: EigenField CymaticForge Sandbox · Owner: Principal Spatial Architect & CLAD/MCP Lead (ROLE-A) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [GIT_WORKFLOW](GIT_WORKFLOW.md) · [TESTING](TESTING.md) · [CODING_STANDARDS](CODING_STANDARDS.md) · Phase Index · Handoff Ledger

## 1. Repository Layout

All documentation, Lens Studio project files (`eigenfield-lens.esproj`, `Assets/`, `Packages/`), the shared physics core (`libs/eigenfield-core/`), and the companion web simulator (`apps/web-simulator/`) live together in one unified repository.

Windows 11 with PowerShell is the primary platform. macOS notes are in Section 7.

## 2. Prerequisites

| Tool | Version | Why | Check |
|---|---|---|---|
| Lens Studio | **5.25 or later** (4.0 package line); **5.23.2** if CLAD sign-in fails `[S322]` | Build, Preview, MCP server | Help → About |
| Lens Studio account | Snap account signed in | CLAD and Asset Library | Sign-in state in Lens Studio |
| Coding agent with MCP | MCP-capable Lens Studio workstation | Runs CLAD skills and Lens Studio MCP tools `[S25]` | Agent's MCP panel shows `lens-studio` connected |
| Node.js | 22 LTS | `npx skills`, Vitest, web twin | `node --version` |
| Python | 3.11 or later | Science ledger, asset generator, E2E suite | `python --version` |
| NumPy | ≥ 1.24 | Science ledger and asset generator | `python -B -c "import numpy; print(numpy.__version__)"` |
| Git | 2.40 or later | Version control | `git --version` |
| SPECS glasses | Not required | Judging uses the Preview video `[S11]` `[S321]` | - |

## 3. Step by step (Windows)

### Step 1: Install Lens Studio

1. Download Lens Studio from `https://ar.snap.com/download` and install it.
2. Start it and sign in.
3. Note the version. On 5.25 or later use the 4.0 package names (`InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`). If CLAD sign-in fails, install 5.23.2 as Devpost recommends `[S322]` and use the pre-4.0 names (Section 6, row "package name mismatch").

### Step 2: Create the project from the SPECS Base Template

1. On the Lens Studio home screen choose the SPECS Base Template (the template label may read "Spectacles" on some versions).
2. Immediately use **File → Save As** and save into repository root, naming the project `EigenFieldCymaticForge`. The folder must contain the `.esproj` file at its root, because Devpost wants the Lens Studio project at the repo root `[S321]`.
3. Leave Lens Studio **open** with this project loaded. The MCP server only answers while the project is open.

### Step 3: Open the project in Lens Studio

Open the repository root folder containing `eigenfield-lens.esproj` in Lens Studio 5.25+. Keep it open when running CLAD or Lens Studio MCP tools so the local MCP endpoint in `.mcp.json` stays active.

### Step 4: Install the CLAD plugin and connect MCP

1. Follow Snap's CLAD guide for your agent (plugin repository `lens-studio-devs/ls-extensions`, plugin `ls-clad`) `[S25]`. It installs the CLAD skills (`specs-experience-builder`, `specs-interaction-recipes`, `specs-build-ui`, `specs-leaf-write-scenarios`, `mesh-builder-scripting`, and others) and registers the Lens Studio MCP server with the agent.
2. Restart the agent after the plugin is installed.
3. Test the connection by calling the MCP tool `ListInstalledPackagesTool`. A package list means MCP works.

### Step 5: Install the Devpost skill pack and plan

In a PowerShell terminal in repository root:

```powershell
Set-Location "the project repository"
npx skills add challengepost/learn-specs --all -y
```

This installs `plan-lens` and its references (AR design rules, Preview limits, brief template) `[S8]` `[S322]`. Milestone 00 runs `plan-lens` to write and approve `devpost/` at the repo root.

### Step 6: Install Lens packages

Through the agent (CLAD's package skills) or the Asset Library:

1. Install `UIKit` first; UIKit 4.0 brings InteractionKit, Motion and Icons as dependencies `[S27]`.
2. Check that InteractionKit is present before installing it separately; never install a second copy.
3. Install `Leaf` (it depends on InteractionKit and Bitmoji 3D) `[S30]`.
4. Confirm with `ListInstalledPackagesTool` and record the names and versions in the handoff ledger.
5. `SimpleVertexBaseColor.lspkg` (UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) comes from the `mesh-builder-scripting` skill resources `[S37]`.

### Step 7: Initialise git in repository root

```powershell
git init
git add .
git commit -m "chore: SPECS Base Template saved as repository root"
```

Add the `.gitignore` from [GIT_WORKFLOW](GIT_WORKFLOW.md) Section 4 before the first push. Never commit `.env`.

### Step 8: Python and the science ledger (repository root)

```powershell
Set-Location "the project repository"
python -m pip install "numpy>=1.24"
python -B scripts/verify_science.py
```

Expected: a table of constants, exit code 0, and `"assertions_failed": []` at the end of [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json). Always pass `-B` so Python writes no `__pycache__` into the workspace. If several Python versions are installed, `py -3.11 -B scripts/verify_science.py` selects one explicitly.

### Step 9: Run Vitest unit tests

```powershell
cd libs/eigenfield-core
npm install --no-audit --no-fund
npx vitest run
npx tsc --noEmit
```

Expected: Vitest reports 0 failed and `tsc` prints nothing. `robocopy` returns exit codes 0–7 on success, so a non-zero `$LASTEXITCODE` below 8 after that line is normal. The `Copy-Item` line refreshes the test fixture from the current ledger in the temporary copy only; refresh the committed fixture the same way after the ledger changes ([core README](../../libs/eigenfield-core/README.md)). In repository root the synced package may be tested in place because that repo ignores `node_modules/`.

### Step 10: Compile and run LEAF (repository root, from Milestone 07)

With Lens Studio open and the agent connected:

1. Call `RecompileTypeScriptTool`; expect 0 diagnostics.
2. Call `RunAndCollectLogsTool` with `waitSeconds: 15` (PROJECT_BRIEF §17 D10); expect five `[EigenField][LeafIndex] … PASSED` lines and `SUMMARY passed=5/5` ([TESTING](TESTING.md) Section 4).

### Step 11: Repository checks (repository root)

```powershell
python -B e2e_verification/run_e2e_suite.py --tier all
```

Expected: `TOTAL: 177/177 passed`.

## 4. Seed data and defaults

The Lens needs no external data. On start the session uses these deterministic defaults (brief Sections 6–7 and the ledger):

| Item | Default |
|---|---|
| `E-01` | `isCalibrated: false` until the Stand-In is pressed; then origin (0, −35, −95) cm, desk 80 × 60 cm, field region 40 × 30 cm, `calibrationMode: "STAND_IN"` |
| `E-02` | Puck A at local (−8, 1, 0), +q, Electric Cyan; puck B at local (+8, 1, 0), −q, Solar Amber |
| `E-03` | Instrument `FIELD_LINES`, field mode `E`, Q = 60, baffle off, no challenge |
| Frequencies | Plate slider starts at the band floor (100 Hz) so the learner sweeps up to find (2,3) at 494.5 Hz; tank slider starts at 1,000 Hz |
| Randomness | `mulberry32(20261124)` |

"Reset Field" restores exactly these values (BACKEND Section 6.2).

## 5. Environment variables

The MVP needs none. `.env.example` documents only the optional v1 Remote Service Gateway settings without values; copy it to `.env` only for v1 work, and never commit `.env` ([GIT_WORKFLOW](GIT_WORKFLOW.md) Section 7).

## 6. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| MCP tools missing or "not connected" | Lens Studio closed, project not open, agent opened in the wrong folder, or agent not restarted after installing the plugin | Open the project in Lens Studio first, open the agent in repository root, restart the agent, retry `ListInstalledPackagesTool` |
| CLAD sign-in fails | Known issue with some Lens Studio versions | Install Lens Studio **5.23.2** as Devpost recommends `[S322]`, then apply the package rename map below |
| Package name mismatch: `SpectaclesInteractionKit` / `SpectaclesUIKit` present, or imports fail | Project is on the pre-4.0 line (5.23.2) or has two copies of one framework | Read imports through the rename table: `SpectaclesInteractionKit.lspkg` ↔ `InteractionKit.lspkg`, `SpectaclesUIKit.lspkg` ↔ `UIKit.lspkg`, `SIK` ↔ `IK`. Use the names of the installed package only; never install the 4.0 package beside a legacy one; never "Pull Update" a legacy package in place `[S27]` |
| `Cannot read property 'add' of undefined` at start | An event listener was added in `onAwake` | Move every `.add(...)` into `createEvent("OnStartEvent").bind(...)` `[S28]` |
| Button "does nothing" in Preview | Overlapping hit zones, or a large collider between the camera and the button | Space controls ≥ 1.5× width apart; disable colliders that serve no purpose `[S28]` |
| Flickering checkerboard on the deck | Coplanar UIKit layers | Give the deck a Canvas and offset stacked layers by `+0.08 cm` on +Z `[S29]` |
| Voice command ignored in Preview | Voice may not work in Preview | Use the button twin; LEAF presses buttons `[S11]` |
| LEAF: `IK "left" hand rig has not loaded` | IK interactor created outside `run()` | Create it inside `run()` `[S30]` |
| LEAF cannot find a button | Lens built the deck after the scenario started | Keep `await sleep(1500)` at the start of `run()` `[S30]` |
| `python` opens the Microsoft Store | App-execution alias | Install Python from python.org, or use `py -3.11` |
| `ModuleNotFoundError: numpy` | NumPy not installed for that interpreter | `python -m pip install "numpy>=1.24"` with the same interpreter |
| `__pycache__` appeared in repository root | Python run without `-B` | Delete the folder; always use `python -B` |
| `node_modules` appeared in repository root | `npm` run in the workspace | Delete it; use the temp-copy procedure in Step 9 |
| Vitest cannot find `test/fixtures/science_constants.json`, or `constants.test.ts` fails after a ledger change | Fixture missing or stale | Re-run the `Copy-Item` line in Step 9 |
| Lens Studio shows errors from `libs/eigenfield-core` after a sync | On Windows `packages/` is the same folder as Lens Studio's `Packages/` | Apply the Milestone 00 fallback in [FRONTEND](FRONTEND.md) Section 6.1 |

## 7. macOS and Linux notes

- **macOS:** Lens Studio runs on macOS; all steps are the same with POSIX paths, `python3 -B` and `cp -R` / `rsync -a --exclude node_modules` instead of `robocopy`.
- **Linux:** Lens Studio is not available, so Linux is for the science ledger, Vitest and the E2E suite only (for example in CI). LEAF and compilation need a Windows or macOS machine with Lens Studio.
