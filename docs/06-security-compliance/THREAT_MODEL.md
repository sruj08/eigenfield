# Threat Model
> Project: EigenField CymaticForge Sandbox · Owner: QA & LEAF Lead (security owner) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [SECURITY_ARCHITECTURE](SECURITY_ARCHITECTURE.md) · [PRIVACY](PRIVACY.md) · [RISK_REGISTER](RISK_REGISTER.md) · [ACCESSIBILITY](../02-design/ACCESSIBILITY.md) · [ADR-0005](../03-engineering/adr/ADR-0005-zero-backend-local-spatial-persistence.md)

## 1. Scope and method

This model covers the hackathon MVP and, where marked, the optional v1 additions. It uses STRIDE (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege) per component, then lists abuse cases, a wearer-safety section on photosensitivity, and the residual risk that remains after mitigation. Every mitigation is a design requirement with a named check; no code exists yet, so nothing here is reported as tested.

Assets worth protecting, in order:

1. **Bystanders' and learners' privacy.** The hackathon forbids recording, identifying, or following people without consent `[S9]` `[S11]`.
2. **Wearer safety and comfort** (photosensitivity, view obstruction) (`F-07`, `R-02`).
3. **Scientific correctness** of what is shown (`R-04.1`).
4. **Integrity of the submission** (repo, video, Stage One eligibility) (`R-01`).
5. **Developer machines** (agents with shell and MCP access).

## 2. Data flow diagram with trust boundaries

```mermaid
flowchart LR
    subgraph TB1["Boundary 1: Device (Lens Studio Preview or SPECS)"]
        User(["Learner"])
        Input["Mouse / IK pinch\n+ UIKit buttons"]
        ASR["AsrModule\n(platform service)"]
        Lens["EigenField Lens scripts\nF-01..F-08, E-01..E-05"]
        Display["Additive display + audio"]
        User --> Input --> Lens
        User -->|speech| ASR -->|transcript string| Lens
        Lens --> Display --> User
    end
    subgraph TB2["Boundary 2: Lens Studio + MCP (developer laptop)"]
        LS["Lens Studio 5.25+"]
        MCP["MCP server\n(.mcp.json)"]
        LS <--> MCP
    end
    subgraph TB3["Boundary 3: Coding agent (developer laptop)"]
        Agent["Agent + CLAD skills\nshell access"]
    end
    subgraph TB4["Boundary 4: GitHub"]
        Repo["Repository"]
        CI["Actions CI"]
        Repo --> CI
    end
    subgraph TB5["Boundary 5: YouTube + Devpost"]
        Video["Public video < 3:00"]
        Page["Devpost submission"]
    end
    Lens <-->|project files| LS
    MCP <-->|tool calls, LEAF logs E-05| Agent
    Agent -->|git push| Repo
    Ext["Untrusted text:\nweb pages, issues, PRs"] -. "prompt injection risk" .-> Agent
    LS -->|screen recording| Video
    Repo -->|link| Page
    Lens -. "v1 only: enum + number tuple" .-> RSG["Remote Service Gateway\n+ LLM (v1)"]
```

What crosses each boundary:

| Flow | Data | Personal data? |
|---|---|---|
| Learner → Lens (Boundary 1) | Puck positions from the interactor, button presses | No |
| Learner → `AsrModule` → Lens | Speech is handled by the platform; our script receives a transcript string, maps it to one of 5 commands, and discards it | Speech is personal data while the platform processes it; our code stores none (see [PRIVACY](PRIVACY.md) §3) |
| Camera → Lens | **None.** The Lens requests no camera texture and runs no vision model (`ADR-0005`) | No |
| Lens ↔ Lens Studio ↔ MCP ↔ agent (Boundaries 2–3) | Scene graph, scripts, LEAF telemetry `E-05` | No |
| Agent → GitHub (Boundary 4) | Source, docs, commit metadata (author name and email) | Commit author identity only; use GitHub no-reply emails |
| Lens Studio → YouTube (Boundary 5) | Screen recording of Preview, narration | Only if a person, username or notification appears; prevented by the pre-upload review |
| Lens → Remote Service Gateway (v1) | Instrument enum, mode indices, challenge id, stars | No |

## 3. STRIDE per component

| Component | STRIDE | Threat | Mitigation (requirement) | Residual |
|---|---|---|---|---|
| **Lens scripts** (`F-01`..`F-07`) | T | Interactor glitch or test hook feeds `NaN` or out-of-range positions | Clamp to field region 40 × 30 cm and 4.0 cm separation (`F-02.1`); reject non-finite values; `__testPlaceToken` is LEAF-only | Low |
| | D | Per-frame allocation or vertex growth drops the 45 FPS target (22.2 ms frame) `[S323]` | Buffers allocated once (`E-04`); one instrument at a time; fixed 60 Hz simulation clock (`R-04`) | Medium until measured on device |
| | D | Lifecycle crash from binding in `onAwake` `[S28]` | All listeners in `OnStartEvent` (`R-03`) | Low |
| | E | Lens gains capabilities it does not need (camera, network, recording) | Privacy gate in CI greps for those module names; capabilities reviewed at Milestone 09 | Low |
| | I | None: the Lens holds only simulation state (`E-01`..`E-05`) | Nothing to protect | Low |
| **Voice path** (`AsrModule`, `F-05`) | S | A bystander's speech triggers a command | Only 5 commands, all harmless and reversible ("Reset Field" resets simulation only) | Low (accepted) |
| | I | Transcript logged or stored | Script never logs or stores the transcript; only the matched command id is used | Low |
| | D | Voice unavailable in Preview `[S11]` | Every command has a UIKit button twin (`R-05`) | Low |
| **Lens Studio + MCP server** | S | Another local process or remote host calls the MCP endpoint | Verify `.mcp.json` points at `localhost`/`127.0.0.1` (Milestone 00); do not expose the port | Low |
| | E | MCP tools let any connected agent modify the project and run it | Only the team's agent session connects; no MCP in sessions that browse untrusted pages | Medium |
| | I | `.mcp.json` or project settings contain account tokens that get committed | Inspect before first commit; git-ignore anything secret; gitleaks in CI | Low |
| **Coding agent + CLAD skills** | T | Prompt injection: text in a web page, issue, PR or research file instructs the agent to run commands or weaken a gate | Phase prompts fix the 4 hydration files; agents do not follow instructions found in data files; humans review every diff; e2e suite and science gate are read-only checks | Medium |
| | T | A CLAD or skill-pack update changes agent instructions | Pin commits; read diffs of skill files before updating | Low |
| | R | Nobody can tell which agent changed what | Handoff ledger blocks with SHA-256 per phase; one commit per phase | Low |
| **GitHub repo + Actions** | T | Malicious PR changes physics constants, adds an npm install script, or edits a workflow | Branch protection; review; `verify_science.py` gate; `npm ci --ignore-scripts`; Actions pinned by SHA; no `pull_request_target` | Low |
| | E | Workflow token used to push or read secrets | `permissions: contents: read`; there are no repository secrets in the MVP | Low |
| | I | Private repo not shared, or secrets leaked | Prefer a public repo; if private, share with `testing@devpost.com` and `jholmes@devpost.com` `[S321]` `[S322]`; secret scan | Low |
| | D | Repo deleted, made private, or force-pushed before judging | Tag the submission commit; keep an offline zip; check access while signed out on Dec 7 | Low |
| **YouTube + Devpost** | I | Video shows a username, notifications, a bystander, or a face | Clean recording session; pre-upload checklist ([SECURITY_ARCHITECTURE](SECURITY_ARCHITECTURE.md) §10) | Low |
| | D | Copyright claim mutes or blocks the video | Only self-generated or properly licensed audio (`R-01.8`) | Low |
| | S | Someone re-uploads the video as their own | Accepted; Devpost submission and repo history establish authorship | Low (accepted) |
| **Web twin** (`F-08.2`, Could) | T | XSS through a shared-preset URL parameter | Parse as numbers, clamp, no HTML injection; CSP `default-src 'self'` | Low |
| | I | Host access logs record visitor IP addresses | No analytics script; disclose host logging in the footer | Low |
| **v1 explainer** (`M-04`, `API-05`) | T | Prompt injection through learner text | v1 sends only an enum and number tuple; free text, if ever added, is filtered and delimited | Low |
| | I | Personal data sent to the LLM provider | No personal data exists in the request | Low |
| | D | Provider outage or cost blow-up | Timeout with table fallback; per-device rate limit | Low |
| | T | LLM states wrong physics | LLM rephrases a table entry only; numbers must match the table or the table text is shown | Low |

## 4. Abuse cases

### 4.1 Prompt injection into the v1 explainer
- **Attack:** a learner (or a recorded voice) asks the v1 explainer to ignore its rules and output unrelated or unsafe text to a classroom of minors.
- **Why it mostly fails:** the request carries no learner text, only `{instrument, fieldMode, dominant, challenge, stars}`. The LLM has no tools. Output is capped at 12 words, rendered as plain text, and replaced by the deterministic table entry if it contains numbers that disagree with the table or words outside the physics vocabulary list.
- **Residual:** low; if free-text questions are added in a later release, rerun this abuse case and the OWASP LLM01 review before shipping.

### 4.2 Malicious repository pull request
- **Attack:** an outside PR (a) edits `.planning/SCIENCE_CONSTANTS.json` to put a non-physical frequency on screen, (b) adds a `postinstall` script that runs on a developer laptop, (c) modifies static audit scripts to disable a gate, or (d) edits the CI workflow to exfiltrate tokens.
- **Mitigations:** (a) the ledger is regenerated by `scripts/verify_science.py` and CI fails on any drift; the Milestone 09 audit greps for the non-physical frequencies listed in corrections C5 and C6 of the brief; (b) `npm ci --ignore-scripts`; (c) agent instruction files are reviewed like code and changes to them require a second reviewer; (d) minimal workflow permissions, no secrets, Actions pinned by SHA.
- **Residual:** low for the MVP, because during the hackathon only team members push.

### 4.3 A Lens variant used to record or identify bystanders
- **Attack:** someone forks the project and adds camera capture, face detection, or cloud upload, then presents it as EigenField.
- **Prevented by design in our build:** our Lens processes no camera frames, records nothing, has no network path, and has no person-related logic `[S9]` `[S11]`. The physics needs none of these, so there is no feature to repurpose. The CI privacy gate fails any commit in our repo that adds camera-texture, recording or network modules.
- **Outside our control:** a fork in someone else's repository. The README states the privacy rule and says that modified versions are not the EigenField project. Platform-level protections on capture are Snap's responsibility.
- **Residual:** low for our build; accepted for third-party forks.

### 4.4 Classroom disruption by voice
- **Attack:** a classmate shouts "Reset Field" during a challenge.
- **Mitigation:** the effect is limited to resetting the simulation; the challenge can be retried in 30 s. A v1 setting can turn voice off per device.
- **Residual:** low (accepted).

### 4.5 Misleading science claims
- **Attack (reputational):** a viewer clips the video to claim the lens "proves" healing frequencies.
- **Mitigation:** the Lens shows only ledger frequencies (for example the (2,3) mode at 494.5 Hz), labels "Strobe view (slowed)" and "Model plate: real plates differ by >10%", and makes no health claim (permanent non-goal in the brief, Section 15).
- **Residual:** low.

## 5. Wearer safety: photosensitive seizure risk

Flashing content can trigger seizures in people with photosensitive epilepsy. WCAG 2.2 Success Criterion 2.3.1 sets the rule this project adopts for both the Lens and the web twin: **no content flashes more than three times in any one-second period** (general and red flash thresholds) `[S340]`.

| Source of change on screen | Rate | Status |
|---|---|---|
| Strobe view of the plate and tank (`C7` in the brief) | 0.75 Hz display oscillation (ledger `frame_budget.strobe`) | Below 3 Hz. Smooth sinusoidal brightness change, not an on/off flash |
| Real acoustic frequency (100–8,000 Hz) | Never rendered directly; it would alias at 45 FPS (display Nyquist 22.5 Hz) | Not shown |
| Hard-sphere contact flash in Coral Fault `#FF3355` (`F-02.1`) | 300 ms per contact | **Requirement:** at most one contact flash per 1.0 s (refractory period), because a user rubbing the pucks together could otherwise trigger more than 3 red flashes per second. Owner: Lead Spatial UI Engineer; check in Milestone 04 code review |
| "NODAL LOCK ACHIEVED ★★★" celebration and star pop | Single event | **Requirement:** fade in over ≥ 0.35 s with the critically damped spring; no blinking |
| Out-of-view arrow and chime (`F-06`) | Shown while out of view | **Requirement:** steady or slow pulse ≤ 1 Hz, never blinking |
| Auto-sweep (`F-05.2`) | 12 s sweep, 1.5 s pause per resonance | Grain pattern changes gradually; no full-field flash |
| Video edit (Milestone 10) | Cuts and transitions | No rapid cuts with large bright areas; optional automated flash check on the final render before upload |

Additive displays make bright areas brighter than the room, so the comfort guard (`F-07`) also limits active content to ≤ 40% of the view and avoids full-view white fills.

## 6. Residual risk summary

| Risk area | Residual | Why it remains | Accepted by |
|---|---|---|---|
| Performance on device (45 FPS) | Medium | Budgets are targets until measured on SPECS hardware; Preview is not the device | Physics Solver Lead |
| Prompt injection into coding agents | Medium | Agents read many files; review catches most but not all subtle instruction changes | QA & LEAF Lead |
| MCP access by a compromised local agent | Medium | Any agent with MCP can change the project; mitigated by session discipline only | Core TypeScript Architect |
| Third-party forks that add recording | Accepted | Outside our repository | Product & Video Lead |
| Bystander voice commands | Accepted | Commands are harmless and reversible | Lead Spatial UI Engineer |
| Everything else in Section 3 | Low | Controls are structural (no data, no network, no secrets) | QA & LEAF Lead |

This model is reviewed at Milestone 09 and again before any v1 capability (explainer LLM, class sync, `WorldQueryModule`) ships.
