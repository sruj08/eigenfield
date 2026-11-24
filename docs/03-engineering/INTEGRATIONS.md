# External and Platform Integrations
> Project: EigenField CymaticForge Sandbox · Owner: Lead Platform Integrations Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](ARCHITECTURE.md) · [TECH_STACK](TECH_STACK.md) · [ADR-0004](adr/ADR-0004-clad-and-lens-studio-mcp-pipeline.md) · [ADR-0005](adr/ADR-0005-zero-backend-local-spatial-persistence.md)

---

## 1. Principle

The Lens has no runtime dependency on any network service in the MVP. Integrations fall into three groups:

1. **Build-time tools** that an agent or developer uses to make the Lens: Lens Studio MCP, CLAD skills, the Devpost skill pack.
2. **Runtime platform modules** inside Lens Studio: `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`, `AsrModule`, and in v1 `WorldQueryModule` and Remote Service Gateway.
3. **Submission channels** that judges see: YouTube and GitHub `[S321]`.

Every runtime integration has a fallback that keeps the Preview demo working (`R-01`, `R-05`).

---

## 2. Integration Matrix

| # | System | Group | Used for | MVP / v1 | Auth | Cost |
|---|---|---|---|---|---|---|
| 1 | Lens Studio 5.25+ (5.23.2 fallback) and its MCP server | Build | Host, Preview, MCP tools | MVP | Snap account sign-in in Lens Studio | ₹0 |
| 2 | CLAD skills (`ls-clad`) | Build | Agent recipes for scene, UI, interaction, meshes, LEAF | MVP | None (local plugin) | ₹0 |
| 3 | Devpost Learn skill pack | Build | `plan-lens` and the `devpost/` folder | MVP | None (public repository) | ₹0 |
| 4 | `InteractionKit.lspkg` 4.0 | Runtime | Puck pinch and drag, mouse in Preview | MVP | None | ₹0 |
| 5 | `UIKit.lspkg` 4.0 (`"System3"`) | Runtime | Control Deck, Stand-In button | MVP | None | ₹0 |
| 6 | `Leaf.lspkg` 4.0 | Runtime (tests) | 5 scenarios | MVP | None | ₹0 |
| 7 | `AsrModule` | Runtime | 5 voice commands with button twins | MVP | Microphone permission on device | ₹0 |
| 8 | `WorldQueryModule` | Runtime | Real desk placement | v1 | None | ₹0 |
| 9 | Remote Service Gateway | Runtime | Optional LLM rephrasing of explainer text | v1, optional | Gateway token configured in Lens Studio, never in the repository | Per Snap's terms at v1; not used in MVP |
| 10 | YouTube | Submission | Public video under 3:00 | MVP | Google account | ₹0 |
| 11 | GitHub | Submission | Repository with Lens project and `devpost/` at root; CI | MVP | GitHub account, `gh auth login` | ₹0 (public repository, free Actions minutes) |
| 12 | Discord `#devpost-learn-feedback` | Feedback | Live Project Review, Thu Dec 3 12:00 PM ET `[S322]` | MVP | Discord account | ₹0 |

---

## 3. Build-Time Integrations

### 3.1 Lens Studio and the MCP server

- **Purpose:** Hosts the SPECS project, runs Preview, and exposes MCP tools that an agent calls `[S26]`.
- **Access:** Install Lens Studio 5.25 or later and create a SPECS project from the Base Template. Configure the MCP server from Lens Studio's AI assistant settings; this writes `.mcp.json` into repository root. If CLAD sign-in fails, Devpost recommends Lens Studio 5.23.2 `[S322]`, which uses the pre-4.0 package names (see [TECH_STACK](TECH_STACK.md) Section 3).
- **Tools used and what they exchange:**

| Tool | Used in | Sends | Receives |
|---|---|---|---|
| `VirtualScene` (`read`, `apply`) | Milestone 02 (Phase A hierarchy), Milestone 07 (Phase B `@input` wiring) | Declarative scene JSON | Created object IDs, validation messages |
| `scene-graphql` | Milestone 02, Milestone 07 | Queries and mutations on scene objects and components | Scene graph; used to compare against [ARCHITECTURE](ARCHITECTURE.md) Section 8 |
| `asset-graphql` | Milestone 01, Milestone 02 | Asset queries, material binding (`SimpleVertexBaseColor.lspkg`, UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) | Asset IDs, installed package list |
| `RecompileTypeScriptTool` | After every TypeScript change | - | Diagnostics (gate: 0) |
| `RunAndCollectLogsTool` | Milestone 07, Milestone 09 (`waitSeconds: 8`, raised if the suite needs longer) | - | Console log containing the 5 `E-05` lines (`API-04`) |
| `PreviewPanelTool`, `CaptureRuntimeViewTool`, `CapturePanelScreenshotTool` | QA and video capture | - | Preview control and screenshots |

- **Failure handling:**

| Failure | Response |
|---|---|
| MCP server not reachable | Reopen the project, re-run the MCP configuration, confirm `.mcp.json` exists in repository root; the agent stops and records the blocker in the handoff ledger after 5 attempts |
| `VirtualScene apply` rejects the tree | Read the validation message, fix the JSON, re-apply; never hand-edit to work around it |
| `RecompileTypeScriptTool` reports diagnostics | Fix and recompile; LEAF is not run until the count is 0 |
| `RunAndCollectLogsTool` returns fewer than 5 `E-05` lines | Raise `waitSeconds`, re-run; a missing line counts as `FAILED` |
| CLAD sign-in fails | Switch to Lens Studio 5.23.2 and apply the rename map (`ADR-0002-A1`) |

### 3.2 CLAD skills (`ls-clad`)

- **Purpose:** Recipes that tell the agent how to use Lens Studio APIs correctly `[S25]`. The project relies on these skills, with local mirrors for offline reading:

| Skill | Local mirror in `research/00-source/` | Used for |
|---|---|---|
| `specs-experience-builder` (agent) | `track1_ls_clad_experience_builder.md` | Overall build order `[S26]` |
| `specs-package-renames` | `track1_ls_clad_package_renames.md` | 4.0 versus pre-4.0 names `[S27]` |
| `specs-interaction-recipes` | `track1_ls_clad_interaction_recipes.md` | IK, `OnStartEvent` rule, fingertip tolerance `[S28]` |
| `specs-build-ui` (UIKit 4.0 reference) | `track1_ls_clad_uikit_4_0.md` | `"System3"` buttons, slider, layer offsets `[S29]` |
| `specs-leaf-*` (install, write, run) | `track1_ls_clad_leaf_reference.md` | Scenarios, interactors, `@scenariosIndex` `[S30]` |
| `mesh-builder-scripting` | no local mirror | `MeshBuilder` vertex layouts `[S37]` |
| `update-lens-packages`, `ensure-package-installed` | referenced in the rename mirror | Safe package installation |

- **Access:** Installed into repository root by the CLAD plugin from `lens-studio-devs/ls-extensions` (`plugins/ls-clad`).
- **Data exchanged:** None at runtime; skills are text read by the agent.
- **Failure handling:** If a skill is missing or contradicts another, the package-rename skill wins for names, and the local mirror is read. Where a detail cannot be confirmed locally, phase prompts add a `Verify:` step that names the MCP query and the fallback.

### 3.3 Devpost Learn skill pack

- **Purpose:** The organiser's planning workflow. `plan-lens` authors `devpost/design-brief.md`, `scope.md`, `prd.md`, and `spec.md`, which Stage One checks `[S7]` `[S8]` `[S12]`.
- **Access:** `npx skills add challengepost/learn-specs --all -y` during initial planning.
- **Data exchanged:** Markdown files stored directly in `devpost/` at repository root.
- **Failure handling:** If `npx` fails, reference `challengepost/learn-specs` directly and maintain `devpost/` in-repo.

---

## 4. Runtime Platform Integrations

### 4.1 `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg` (4.0)

- **Purpose:** Pinch and drag for the pucks (`Interactable`, `InteractableManipulation`), the Control Deck and Stand-In button (`Frame`, `Button`, `Slider`, `Switch`, theme `"System3"`), and in-engine tests (`@scenariosIndex`, `DefaultLeafInteractor`, `createIKInteractor()`) `[S28]` `[S29]` `[S30]`.
- **Access:** Install `UIKit` first; it brings InteractionKit, Motion and Icons. Then install `Leaf`, which depends on InteractionKit and Bitmoji 3D `[S27]` `[S30]`.
- **Data exchanged:** In-process events only: manipulation updates (world position), button triggers, slider values.
- **Rules:** All `.add(...)` bindings in `OnStartEvent` (`R-03`). Pucks are Ø 4.0 cm, more than twice the ~1.5 cm fingertip tolerance. Stacked UIKit layers sit +0.08 cm apart on +Z.
- **Failure handling:**

| Failure | Response |
|---|---|
| Legacy and 4.0 copies both installed | Stop, remove one with `update-lens-packages`; never keep both `[S27]` |
| Imports fail after an upgrade | Imports follow the installed folder name; re-run the version probe (`ADR-0002-A1`) |
| A LEAF IK reach fails at the bench | Expected: the bench is beyond seated reach (C13). Use `DefaultLeafInteractor` for bench drags; IK reach checks the Control Deck |
| UIKit callback fires before the frame is ready | Binding moved to `OnStartEvent`; T5_09 audits it |

### 4.2 `AsrModule`

- **Purpose:** Five voice commands: "Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field", "Start Challenge" `[S40]`.
- **Access:** Set up the ASR session in `OnStartEvent`. On device the wearer grants microphone permission through Snap OS.
- **Data exchanged:** The module returns transcript text. The controller lowercases it, matches it against the five phrases, calls the same session method as the button twin, and discards the text. Audio never leaves the device and transcripts are not stored (`ADR-0005-A1`).
- **Failure handling:** In Preview without a microphone, or if ASR reports an error, nothing breaks: each command has a button twin and LEAF presses the buttons (`R-05`). Unmatched phrases are ignored without feedback.
- Verify: the exact `AsrModule` option names have no local CLAD mirror. Milestone 05 checks them with the CLAD ASR skill or the Lens Studio API reference; fallback is buttons only, with voice listed as a v1 item.

### 4.3 `WorldQueryModule` (v1)

- **Purpose:** On SPECS hardware, hit-test a real desk and place `EigenFieldRoot` on it (`calibrationMode: "WORLD_QUERY"`) `[S39]`.
- **Data exchanged:** A hit position and normal from the platform; no camera frames are read by Lens code.
- **Failure handling:** No hit, or a hit outside 60–120 cm from the camera, keeps the Stand-In path. The Stand-In button stays available as an override on device.

### 4.4 Remote Service Gateway (v1, optional)

- **Purpose:** Optional rephrasing of explainer badges by an LLM. The deterministic table (`M-04`) stays the source of truth and the fallback.
- **Data exchanged:** Only the state tuple (instrument, field mode, dominant mode, challenge, stars) and the table text. No audio, no images, no transcripts, no identifiers.
- **Auth:** Gateway credentials are configured in Lens Studio for the v1 build and never committed. `.env.example` documents the variable name only.
- **Failure handling:** The table text is shown immediately; a gateway reply replaces it only if it arrives within the timeout chosen at v1 and has at most 12 words. Any error keeps the table text. The MVP does not include this integration.

---

## 5. Submission Channels

### 5.1 YouTube

- **Purpose:** The judges watch only a public video under 3:00 showing the Lens Studio Preview `[S321]`.
- **Access:** Upload from the team account as Public; paste the link into Devpost.
- **Data exchanged:** The rendered video (Preview capture, synthetic narration, generated audio). No footage of bystanders.
- **Failure handling:**

| Failure | Response |
|---|---|
| Processing delay or HD not ready | Upload by Dec 6 so processing finishes before the Dec 7 5:00 PM ET deadline |
| Copyright claim on audio | Use only project-generated audio; re-upload without the claimed segment |
| Video runs over 3:00 | Cut in Remotion and re-render; the length check is part of Milestone 10 |

### 5.2 GitHub

- **Purpose:** The repository judges may open: Lens Studio project files and `devpost/` at the root `[S321]` `[S322]`. GitHub Actions runs the science ledger check, Vitest and the E2E suite.
- **Access:** repository root is the repository. Push with `gh` after `gh auth login`. If the repository is private, share it with `testing@devpost.com` and `jholmes@devpost.com` `[S322]`.
- **Data exchanged:** Source, docs, generated assets. No secrets, no personal data.
- **Failure handling:**

| Failure | Response |
|---|---|
| Large or generated Lens Studio cache files | Excluded by `.gitignore` before the first push |
| Push rejected (auth) | `gh auth login` again; never embed tokens in remotes |
| CI red on a docs-only change | Fix the cause; CI must be green at submission |
| `devpost/` missing at root | `scripts/sync_core_to_lens.py` re-copies it; Milestone 10 checklist verifies it |

---

## 6. Privacy Summary Across Integrations

| Integration | Personal data sent | Notes |
|---|---|---|
| Lens Studio MCP, CLAD, Devpost pack | None | Build-time, local |
| InteractionKit, UIKit, Leaf | None | In-process events |
| `AsrModule` | None leaves the device | Text matched then discarded |
| `WorldQueryModule` (v1) | None | Platform hit result only |
| Remote Service Gateway (v1) | None | State tuple and table text only |
| YouTube, GitHub | Team account details only | Public artefacts made by the team |

See [PRIVACY](../06-security-compliance/PRIVACY.md) and `ADR-0005`.
