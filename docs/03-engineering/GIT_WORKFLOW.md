# Git Workflow
> Project: EigenField CymaticForge Sandbox · Owner: QA Verification, Security & Curriculum GTM Lead (ROLE-D) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [CODING_STANDARDS](CODING_STANDARDS.md) · [TESTING](TESTING.md) · [CICD](../05-ops/CICD.md) · HACKATHON_PLAN · Handoff Ledger

## 1. Repository & Sync

Devpost requires the Lens Studio project files (`eigenfield-lens.esproj`, `Assets/`, `Packages/`) and the `devpost/` planning folder at the root of the submitted repo `[S321]`. Everything lives in this single repository, with `scripts/sync_core_to_lens.py` syncing `libs/eigenfield-core/src/*.ts` into `Assets/Scripts/core/` and verifying zero Node-only imports. Nobody edits `Assets/Scripts/core/` directly.

## 2. Branching: trunk-based with short phase branches

- `main` is always releasable: every commit on it passed its gate.
- Work happens on a short branch per phase or per fix, merged back the same day.
- Branch names: `phase-XX/<slug>` for phase work, `fix/<slug>` for repairs, `docs/<slug>` for documentation-only changes.

| Branch | Example | Lives |
|---|---|---|
| Phase | `milestone-03/core-and-meshbuilder` | ≤ 1 day |
| Fix | `fix/onstart-binding-deck` | hours |
| Docs | `docs/bible-v2-engineering` | hours |

```mermaid
gitGraph
    commit id: "chore: SPECS Base Template saved as repository root"
    commit id: "docs(devpost): approved plan-lens specs" tag: "v0.1.0-milestone-00"
    branch milestone-01/procedural-assets
    commit id: "feat(assets): plate-mode stems and LUTs"
    checkout main
    merge milestone-01/procedural-assets tag: "v0.1.0-milestone-01"
    branch milestone-03/core-and-meshbuilder
    commit id: "feat(core): plate modes and grains (F-04)"
    commit id: "test(core): golden values from the ledger"
    checkout main
    merge milestone-03/core-and-meshbuilder tag: "v0.1.0-milestone-03"
    branch milestone-07/leaf-suite
    commit id: "test(leaf): 5 scenarios (F-08)"
    checkout main
    merge milestone-07/leaf-suite tag: "v0.1.0-milestone-07"
    commit id: "chore(release): submission build" tag: "v0.1.0"
```

Rules: no force-push to `main`; history stays linear (squash merge, or fast-forward when one person works alone); a branch whose gate fails five iterative iterations in a row is not merged, and the blocker is written into the handoff ledger.

## 3. Commit convention

[Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>(<scope>): <imperative summary, at most 72 characters>

<why the change was needed, in full sentences>

Refs: F-04, M-02
Verified: vitest 0 failed · RecompileTypeScriptTool 0 diagnostics
```

| Type | Use |
|---|---|
| `feat` | New behaviour in the Lens, core or web twin |
| `fix` | Bug fix |
| `perf` | Frame-time or memory improvement with a measurement in the body |
| `test` | LEAF scenarios, Vitest tests, fixtures |
| `docs` | `devpost/`, `docs/`, README |
| `chore` | Template, packages, sync commits, release bookkeeping |
| `ci` | `.github/workflows/` |

Scopes: `core`, `lens`, `ui`, `audio`, `leaf`, `web`, `assets`, `scripts`, `devpost`, `docs`, `ci`, `release`. Locked IDs go in the `Refs:` trailer, never in the scope. A `Verified:` line lists only checks that were actually run.

## 4. What is tracked

| Tracked | Never tracked |
|---|---|
| `*.esproj`, `Assets/**` (scripts, tests, audio, textures, shaders, materials), `Packages/*.lspkg` | `.env`, any file with credentials or tokens |
| `devpost/**`, `README.md`, `docs/**` (synced copies) | `node_modules/`, `dist/`, `coverage/` |
| `libs/eigenfield-core/**` including `test/fixtures/science_constants.json` | `__pycache__/`, `*.pyc` |
| `apps/web-simulator/**` source | Lens Studio cache and per-user workspace folders |
| `.github/workflows/ci.yml`, `.gitignore`, `.env.example` | Video renders and raw recordings (`video/renders/`) |

Starting `.gitignore` for repository root:

```gitignore
.env
.env.*
!.env.example
node_modules/
dist/
coverage/
__pycache__/
*.pyc
video/renders/
.DS_Store
Thumbs.db
```

Verify in Milestone 00: compare with any `.gitignore` the SPECS Base Template creates and add the Lens Studio cache folders it lists; keep `Packages/` tracked so a judge can open the project.

## 5. Pull request rules

Each phase branch merges through a pull request (or, when one person works alone, a local merge with the same checklist recorded in the commit body).

**PR template (`.github/pull_request_template.md`):**

```markdown
## What and why
<one paragraph>

## IDs
Refs: <F-xx / US-xx / R-xx>

## Gate evidence (paste the actual output lines)
- [ ] python -B scripts/verify_science.py -> 0 failed (repository root)
- [ ] npx vitest run (temp copy or CI) -> all passed
- [ ] RecompileTypeScriptTool -> 0 diagnostics
- [ ] RunAndCollectLogsTool -> SUMMARY passed=5/5 (from Milestone 07)
- [ ] python -B e2e_verification/run_e2e_suite.py --tier all -> TOTAL 177/177 (repository root changes)

## Review checklist
<copy from CODING_STANDARDS Section 9>
```

Merge requires: the gate for the phase green ([TESTING](TESTING.md) Section 7), the review checklist ticked, and no secret, `.env` or `node_modules` in the diff.

## 6. Tags and versions

[Semantic Versioning 2.0](https://semver.org/):

| Tag | Meaning |
|---|---|
| `v0.1.0-milestone-00` … `v0.1.0-milestone-10` | Phase gate passed on `main` (pre-release identifiers; two-digit phase numbers so they sort correctly) |
| `v0.1.0` | Hackathon submission build: the commit the Devpost entry and video point to |
| `v0.1.x` | Fixes after submission that do not change behaviour judged in the video |
| `v1.0.0` | First production release on SPECS hardware (v1 scope in the brief, Section 15) |

Tags are annotated (`git tag -a v0.1.0-milestone-03 -m "Milestone 03 gate: vitest green"`) and pushed with `git push origin --tags`. The tag message repeats the gate result recorded in the ledger.

## 7. Secrets and sharing

- Never commit secrets, tokens or `.env`. The MVP needs none; `.env.example` documents the optional v1 Remote Service Gateway settings without values.
- Before every push: `git diff --cached --name-only` must not list `.env`, and a search for key-like strings (`rg -n "(api[_-]?key|secret|token)\s*[:=]" --glob "!*.md"`) must return nothing new.
- If a secret is ever committed: revoke it first, then rewrite history; a deleted line in a later commit does not remove it.
- **Private repo:** if repository root is private at submission time, share it with `testing@devpost.com` and `jholmes@devpost.com` before the deadline (Dec 7, 2026, 5:00 PM ET) `[S321]` `[S322]`.

## 8. Release checklist (submission)

1. All phase tags up to `v0.1.0-milestone-10` exist on `main`.
2. `devpost/` at the repo root matches the approved planning copy (hashes in the ledger).
3. Lens opens from a fresh clone in Lens Studio and runs in Preview.
4. `README.md` links the YouTube video (under 3:00) and explains how to run the Lens and the tests.
5. Tag `v0.1.0`, push, and record the commit hash in the Devpost form and the ledger.
