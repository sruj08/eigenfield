# Security Architecture
> Project: EigenField CymaticForge Sandbox · Owner: QA & LEAF Lead (security owner) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [THREAT_MODEL](THREAT_MODEL.md) · [PRIVACY](PRIVACY.md) · PRIVACY_DPDP · [COMPLIANCE](COMPLIANCE.md) · [RISK_REGISTER](RISK_REGISTER.md) · [CICD](../05-ops/CICD.md) · [SECURITY policy](../../SECURITY.md)

## 1. Summary

The hackathon MVP is a Lens Studio SPECS project that runs entirely inside the Lens runtime (Lens Studio Preview on a laptop, or SPECS hardware). It has **no backend, no accounts, no network calls, no stored personal data, and no camera-frame processing** (`ADR-0005`). Its attack surface is therefore small and sits mostly in the **build chain**: the npm packages used by the pure-TypeScript core and the optional web twin, the Lens packages pulled from the Asset Library, the CLAD plugin and skills that instruct coding agents, the local Lens Studio MCP server, and the GitHub repository and CI.

This document separates two scopes everywhere:

| Scope | What exists | Security posture |
|---|---|---|
| **MVP (hackathon, Dec 7, 2026)** | Lens project (`F-01`..`F-08`), `libs/eigenfield-core` (pure TS), Python asset scripts, GitHub repo + Actions CI, YouTube video; optional static web twin (`F-08.2`, Could) | No secrets, no auth, no server. Controls focus on supply chain, repository integrity, and not leaking personal information in the repo or the video |
| **v1 (production, after the hackathon)** | Optional LLM explainer through Snap's Remote Service Gateway (`M-04`, `API-05`), optional class sync for schools, `WorldQueryModule` desk detection | Adds authentication, encryption in transit, secrets, logging, and OWASP LLM controls. Nothing in this column is built for the MVP |

No code exists yet (Milestone 00 creates the project). Every control below is a **design requirement with a named check**, not a measured result.

## 2. Attack surface inventory

| # | Surface | MVP | v1 | Primary controls (section) |
|---|---|---|---|---|
| 1 | Lens runtime scripts (`Assets/Scripts/*.ts`) | Yes | Yes | Input clamping, no dynamic code, no network (§5) |
| 2 | Voice input (`AsrModule`, 5 commands) | Yes (optional; may not work in Preview `[S11]`) | Yes | Closed command grammar, transcript discarded, button twins (§5) |
| 3 | npm dependencies (core tests with Vitest; web twin with React, three.js, Vite) | Yes | Yes | Lockfile, `npm ci`, audit in CI, no install scripts (§7) |
| 4 | Lens packages (`InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg` 4.0, `SimpleVertexBaseColor.lspkg` UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc`) | Yes | Yes | Asset Library only, version and hash recorded in the handoff ledger (§7) |
| 5 | CLAD plugin and skill files (`ls-clad`) `[S25]` | Yes | Yes | Official repository only, pinned commit, skills reviewed as code (§7) |
| 6 | Lens Studio MCP server on the developer laptop `[S26]` | Yes | Yes (dev only) | Local only, trusted agent only, `.mcp.json` reviewed before commit (§4) |
| 7 | Developer workstations and CI with shell and MCP access | Yes | Yes | Phase prompts with fixed hydration files, human diff review (§8) |
| 8 | GitHub repository and Actions | Yes | Yes | Branch protection, least-privilege workflow token, secret scanning (§8) |
| 9 | YouTube video and Devpost page | Yes | Yes | Pre-upload review for personal data and licensed media (§9) |
| 10 | Static web twin host | Could | Yes | Content Security Policy, no analytics, HTTPS only (§6.1) |
| 11 | Remote Service Gateway explainer + LLM provider | No | Optional | OWASP LLM Top 10 controls (§6.2) |
| 12 | Class sync backend (teacher accounts, pseudonymous students) | No | Optional | OIDC, RBAC, encryption, DPDP duties (§3, PRIVACY_DPDP) |

```mermaid
flowchart LR
    subgraph Device["Lens runtime (Preview or SPECS)"]
        Lens["EigenField Lens scripts\n(F-01..F-08, no network)"]
    end
    subgraph Laptop["Developer laptop"]
        LS["Lens Studio 5.25+ (5.23.2 fallback)"]
        MCP["Lens Studio MCP server"]
        Agent["Coding agent + CLAD skills"]
        Core["libs/eigenfield-core\n(npm devDependencies)"]
    end
    subgraph Cloud["Third-party services"]
        GH["GitHub repo + Actions"]
        YT["YouTube + Devpost"]
        AL["Lens Asset Library"]
        NPM["npm registry"]
    end
    AL -->|packages| LS
    NPM -->|lockfile install| Core
    Agent <-->|tools| MCP <--> LS --> Lens
    Agent -->|git push| GH
    LS -->|screen recording| YT
    Lens -. "v1 only: state tuple" .-> RSG["Remote Service Gateway (v1)"]
```

## 3. Authentication and authorisation

| Layer | MVP | v1 |
|---|---|---|
| End-user authentication | None. The Lens opens with the Stand-In button; no login, no account, no identifier is read | Students: no personal account; join a class with a short-lived class code. Teachers: OIDC sign-in through the school's identity provider (Google Workspace for Education or Microsoft Entra ID), MFA required by policy |
| Authorisation | None needed; the Lens has one local user | Roles: `Learner` (run labs, see own stars), `Teacher` (create class, see class results), `School admin` (manage teachers, export and erase records). Deny by default; every API checks role and class membership server-side |
| Lens capabilities | The Lens uses no camera texture, no location, no network module, no recording. Milestone 07 audit greps the Lens scripts for camera-texture, recording and network module names and fails on any hit | Adds only the Remote Service Gateway capability, behind a feature flag that defaults to off |
| Developer tools | MCP is reachable only from the developer laptop (§4) | Same; LEAF scenarios and test hooks (`__testPlaceToken`) are excluded from release builds |

## 4. Lens Studio MCP and local tooling

The Lens Studio MCP server lets a coding agent read and change the open project and run it `[S25]` `[S26]`. The connection details are written to `.mcp.json` in the project folder when the project is created `[S9]`. Controls:

1. **Local only.** The agent and Lens Studio run on the same laptop. Verify: in Milestone 00, read `.mcp.json` and confirm the endpoint host is `localhost` or `127.0.0.1`; if it is any other host, stop and record the blocker in the handoff ledger.
2. **No secrets in git.** Before the first commit, open `.mcp.json` and Lens Studio project files and check for tokens or account identifiers. Anything secret goes to `.gitignore`. The Milestone 00 gate runs the secret scanner (§7.3) over the whole repo.
3. **Trusted agent only.** Only the agent session started by a team member in repository root may hold MCP access. Do not connect MCP to agents that browse arbitrary web pages in the same session.
4. **Test hooks are not product features.** `__testPlaceToken` bypasses clamps for LEAF only and is documented as such in the scene; it has no UI.

## 5. Lens runtime hardening

| Control | Requirement | Check |
|---|---|---|
| Input validation | Puck positions are clamped to the 40 × 30 cm field region and the 4.0 cm hard-sphere separation (`F-02.1`); slider frequency is clamped to 100–2,000 Hz (plate) or 1,000–8,000 Hz (tank); any `NaN` or infinite coordinate resets the puck to its last valid position | Vitest property tests on `eigenfield-core`; `Scenario2_MultipoleDragStreamlines` |
| Numeric safety | Plummer softening ε = 2.5 cm keeps fields finite at zero separation (`M-01`) `[S341]` | Golden-value tests from `.planning/SCIENCE_CONSTANTS.json` |
| Resource bounds | All mesh and particle buffers are allocated once (`E-04`); counts never grow at runtime | Milestone 03 code review; budget measured later with the CLAD perf-attribution agent `[S34]` |
| No dynamic code | No `eval`, `Function(...)`, or string-built script names | Lint rule plus grep gate in CI |
| Voice commands | `AsrModule` output is matched against exactly five phrases ("Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field", "Start Challenge"); unmatched text is dropped; the transcript is never logged or stored; every command has a button twin `[S11]` `[S40]` | `Scenario4_VoiceAndButtonParity` |
| Lifecycle | All listener registration in `OnStartEvent`, never in `onAwake` `[S28]` (`R-03`) | Milestone 09 audit |

## 6. OWASP mapping

### 6.1 OWASP Top 10 (2021 edition) for the web twin

The web twin (`apps/web-simulator`, Could) is a static single-page app with sliders and a canvas. It has no login and no server code, so several categories do not apply. The 2025 edition of the list adds an explicit software supply chain category; that topic is covered in §7.

| Category | Relevance | Control |
|---|---|---|
| A01 Broken Access Control | Not applicable (no protected resources) | Nothing to protect; host serves public files only |
| A02 Cryptographic Failures | Low | HTTPS only on the host; no data to encrypt |
| A03 Injection (including XSS) | Medium | No `innerHTML` or `dangerouslySetInnerHTML`; URL parameters (if any, for sharing a preset) are parsed as numbers and clamped; Content Security Policy `default-src 'self'` with no inline scripts |
| A04 Insecure Design | Low | Same deterministic core as the Lens; no user content |
| A05 Security Misconfiguration | Medium | Security headers (CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`); no source maps with secrets (there are none); directory listing off |
| A06 Vulnerable and Outdated Components | **High (main risk)** | Lockfile, `npm audit --audit-level=high` in CI, weekly dependency update PRs (§7) |
| A07 Identification and Authentication Failures | Not applicable | No accounts |
| A08 Software and Data Integrity Failures | Medium | `npm ci` from the lockfile; Actions pinned by commit SHA; no third-party CDN scripts (everything bundled) |
| A09 Security Logging and Monitoring Failures | Low | Static host access logs only; no analytics script |
| A10 Server-Side Request Forgery | Not applicable | No server |

### 6.2 OWASP Top 10 for LLM Applications (2025) for the v1 explainer only

The MVP explainer (`M-04`) is a deterministic lookup table and is not an LLM. In v1 an optional LLM may rephrase the table entry through Snap's Remote Service Gateway `[S40]`, with the table as fallback (Section 6.5 of the brief).

| Category | v1 control |
|---|---|
| LLM01 Prompt Injection | The request carries only an enum and number tuple (instrument, field mode, dominant mode, challenge, stars). No free text from the learner enters the prompt. If v1 later accepts spoken "why" questions, they pass through a topic filter and are placed in a delimited user field, never in the system instructions |
| LLM02 Sensitive Information Disclosure | No personal data, transcript, camera frame or identifier is sent; the request has nothing to disclose |
| LLM03 Supply Chain | Model and provider are chosen through the Remote Service Gateway only; model version recorded in config |
| LLM04 Data and Model Poisoning | No fine-tuning or retrieval store in v1 |
| LLM05 Improper Output Handling | Output is plain text, truncated to 12 words, rendered as a text label (never as code or markup); numbers in the output must match the table entry or the table text is shown instead |
| LLM06 Excessive Agency | The LLM has no tools and cannot change scene state |
| LLM07 System Prompt Leakage | The system prompt contains no secrets; leakage has no impact |
| LLM08 Vector and Embedding Weaknesses | Not applicable (no retrieval) |
| LLM09 Misinformation | Physics facts come from the deterministic table, which is generated from `.planning/SCIENCE_CONSTANTS.json`; the LLM only rephrases. AI_EVALS checks numeric agreement |
| LLM10 Unbounded Consumption | One request per explainer event, rate limited per device, short timeout with table fallback |

## 7. Supply chain

### 7.1 npm (core tests and web twin)

1. All packages are `devDependencies` of `libs/eigenfield-core` or dependencies of `apps/web-simulator`; the Lens itself imports no npm package at runtime (the core is copied into `Assets/Scripts/core/` as plain TypeScript by `scripts/sync_core_to_lens.py`).
2. Commit `package-lock.json`; install with `npm ci --ignore-scripts` in CI and in local test copies.
3. Test `libs/eigenfield-core` directly inside `libs/eigenfield-core/` (`npx vitest run`) and `apps/web-simulator/` (`npm run gate`).
4. Generate a software bill of materials with `npm sbom --sbom-format cyclonedx` at release and keep `THIRD_PARTY_NOTICES.md` at the repo root (see [COMPLIANCE](COMPLIANCE.md) §4).
5. Prefer few, well-known packages: Vitest, TypeScript, React, three.js, Vite, Tailwind CSS. Adding any other package needs a one-line justification in the PR.

### 7.2 Lens packages and CLAD

| Item | Source | Control |
|---|---|---|
| `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg` 4.0 | Lens Studio Asset Library | Install only from the Asset Library inside Lens Studio; record name, version and file hash in the handoff ledger at Milestone 02; on Lens Studio 5.23.2 apply the pre-4.0 rename map `[S27]` `[S322]` (`R-01.2`) |
| `SimpleVertexBaseColor.lspkg` | Asset Library, UUID `70d03593-c7b4-410a-ae5c-75cb82ee32dc` `[S37]` | Confirm the UUID with `asset-graphql` before binding |
| CLAD plugin `ls-clad` | `lens-studio-devs/ls-extensions` `[S25]` | Install from the official repository; record the commit; read changed skill files before updating, because skills are instructions that agents execute |
| Devpost skill pack | `challengepost/learn-specs` `[S7]` | Installed with `npx skills add challengepost/learn-specs --all -y`; record the commit |

### 7.3 Dependency and secret scanning in CI

The GitHub Actions workflow (`.github/workflows/ci.yml`, created in Milestone 00 in repository root) runs on every push and pull request:

| Job | Tool | Fails when |
|---|---|---|
| Secret scan | `gitleaks detect --redact` | Any secret pattern in the tree or history |
| Dependency audit | `npm audit --audit-level=high` in each npm workspace | Any high or critical advisory without a recorded exception |
| Static analysis | GitHub CodeQL for JavaScript/TypeScript (free for public repos) | New high-severity alert |
| Privacy gate | Grep of `Assets/Scripts` for camera-texture, recording and network module names | Any match outside an allow-listed comment |
| Science gate | `python -B scripts/verify_science.py` | Any failed assertion |
| Unit tests | `npx vitest run` | Any failed golden-value test |

Dependabot (or Renovate) opens weekly update PRs for npm and for pinned Actions. Workflows set `permissions: contents: read`, pin third-party Actions by commit SHA, and never use `pull_request_target`.

## 8. Secure SDLC

| Stage | Control |
|---|---|
| Plan | Each phase prompt names its threat-relevant checks; this document and [THREAT_MODEL](THREAT_MODEL.md) are updated when a phase adds a capability |
| Build | Coding agents read only the four hydration files plus the phase block; untrusted text (web pages, issues, PR descriptions from strangers) is never pasted into a session that has MCP or shell access |
| Review | Every agent change is reviewed as a diff by a team member before merge; `main` is protected (PR required, CI green) |
| Test | Vitest golden values, LEAF 5/5, privacy gate, secret scan |
| Release | Tag the submission commit; record SHA-256 of key files in the handoff ledger; confirm the repo is reachable while signed out |
| Respond | Vulnerability reports go to the contact in [SECURITY policy](../../SECURITY.md); incident steps live in RUNBOOK |

## 9. Secrets, encryption and key management

| Topic | MVP | v1 |
|---|---|---|
| Secrets | **None.** No API keys are needed to build, test or run the Lens. [`.env.example`](../../.env.example) documents optional variables only; `.env` is git-ignored | Provider keys live in the Remote Service Gateway or a cloud secret manager, never in the Lens or the repo |
| Encryption in transit | Not applicable (no network) | TLS 1.2 or higher (prefer 1.3) for every call; HSTS on web endpoints |
| Encryption at rest | Not applicable (nothing stored) | Provider-managed encryption for the class-sync database; keys in a managed KMS with rotation |
| Key management | Not applicable | Least-privilege service accounts; keys rotated at least yearly and on staff change |

## 10. Publication hygiene (video and Devpost)

The video and the public repo are the only things the MVP publishes. Before upload:

1. Record Preview in a clean OS user session: no notifications, no other windows, no file paths showing a personal username.
2. Show no people except team members who agreed to appear `[S9]`.
3. Use only audio the team generated (plate tones from `scripts/generate_procedural_assets.py`) or audio with a licence that allows YouTube use.
4. Check the Devpost description for personal phone numbers or emails.

## 11. Penetration test plan

| Scope | MVP | v1 |
|---|---|---|
| Approach | Self-review against this document and the STRIDE table in [THREAT_MODEL](THREAT_MODEL.md) during Milestone 09 | External web and API test before the first school pilot, repeated yearly and after major changes |
| Focus | Supply chain, secrets, privacy gate, publication hygiene | Class-code guessing, role bypass, data export and erasure, explainer abuse (OWASP LLM Top 10) |
| Exit criteria | Zero open high findings | Zero open critical or high findings; medium findings have owners and dates |
