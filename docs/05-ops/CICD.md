# Continuous Integration and Delivery (`CICD.md`)
> Project: EigenField CymaticForge Sandbox · Owner: DevOps & CLAD Automation Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [TESTING](../03-engineering/TESTING.md) · [DEPLOYMENT](DEPLOYMENT.md) · OBSERVABILITY · RUNBOOK · [Science Ledger](../../.planning/SCIENCE_CONSTANTS.json)

## 1. Purpose and Scope

This file describes how every change to **EigenField CymaticForge Sandbox** is checked before it reaches the submission repository. It covers two kinds of gate:

1. **Hosted gates** that run on GitHub Actions for every push and pull request: the science ledger, the read-only E2E suite, the pure-TypeScript physics tests, and a documentation hygiene scan. The workflow is committed at `.github/workflows/ci.yml` and reproduced in full in Section 4.
2. **Local engine gates** that cannot run on a hosted runner: `RecompileTypeScriptTool` and the five `Leaf.lspkg` 4.0 scenarios (`F-08`) executed through `RunAndCollectLogsTool` `[S25]` `[S30]`. Lens Studio is a desktop application and its MCP server runs inside that application, so there is no headless runner for it. LEAF therefore runs on the developer's laptop and its log is committed as evidence (Section 5).

Nothing in this pipeline has run against product code yet; code starts in Milestone 01. The gates below are the contract the code must meet, not a record of results.

### 1.1 Changes from v1.0

| v1.0 statement | v2.0 statement | Reason |
|---|---|---|
| "Headless LEAF simulation" in a staging environment | LEAF runs only in local Lens Studio Preview; CI checks for the committed log | Lens Studio and its MCP server need the desktop app `[S25]` |
| 161 E2E checks | 177 checks | Suite grew with Tier 5 |
| Frame budget gate "> 4.2 ms" at 60 FPS | 45 FPS device target (22.22 ms frame), worst single-instrument script budget 2.15 ms, fixed 60 Hz simulation clock | Correction C2 in the brief `[S323]` |
| Python 3.13 jobs, no physics tests | Python 3.11 + NumPy for the ledger; Node 22 + Vitest for `libs/eigenfield-core` | Matches the technology stack in the brief (Section 12) |
| `dev` / `staging` / `prod` | `dev` (local Preview) and `submission` (tagged release) | The hackathon has no server to stage |

---

## 2. Pipeline Diagram

```mermaid
flowchart LR
    subgraph Local["Developer laptop (dev)"]
        Edit["Edit TS / docs"] --> Compile["RecompileTypeScriptTool<br/>0 diagnostics"]
        Compile --> Leaf["RunAndCollectLogsTool<br/>5 LEAF scenarios PASSED"]
        Leaf --> Log["Commit log to<br/>repository root/docs/verification/"]
        Edit --> Sci["python -B scripts/verify_science.py"]
    end
    subgraph Hosted["GitHub Actions (.github/workflows/ci.yml)"]
        J1["science-ledger<br/>Python 3.11 + NumPy"]
        J2["e2e-suite<br/>run_e2e_suite.py --tier all"]
        J3["core-tests<br/>Node 22 + Vitest<br/>(skips until Milestone 03)"]
        J4["docs-hygiene<br/>null bytes, unowned markers"]
    end
    subgraph Release["submission"]
        Tag["git tag v0.x.y"] --> Video["Preview video + repo<br/>+ Devpost form"]
    end
    Log --> Push["git push / PR"]
    Sci --> Push
    Push --> J1 & J2 & J3 & J4
    J1 & J2 & J3 & J4 --> Gate{"all green?"}
    Gate -->|yes| Tag
    Gate -->|no| Edit
```

---

## 3. Stages

The catalog order is lint → test → build → security scan → eval → deploy. For a Lens Studio project the stages map as follows.

| Stage | Where it runs | Command or tool | Fails when | IDs |
|---|---|---|---|---|
| 1. Lint | GitHub Actions `docs-hygiene` | inline Python scan of `docs/`, `devpost/`, `.planning/` | any null byte, or any placeholder marker from rule I4 without `Owner:` on the same line | `F-08` |
| 2. Science | GitHub Actions `science-ledger`; also local | `python -B scripts/verify_science.py` | any failed assertion (exit code 1). A difference from the committed ledger raises a warning, not a failure, because NumPy versions can change trailing digits | `M-01`, `M-02`, `M-03` |
| 3. Unit tests | GitHub Actions `core-tests` | `npm install --no-audit --no-fund` then `npx vitest run` in `libs/eigenfield-core` | any golden-value test fails (`F-08.1`). Skipped with a notice until `package.json` exists | `F-08.1`, `M-01`..`M-04` |
| 4. Repository audit | GitHub Actions `e2e-suite` | `python -B e2e_verification/run_e2e_suite.py --tier all --workspace "${{ github.workspace }}"` | any of the 177 checks fails | all 38 IDs |
| 5. Build | local, Lens Studio MCP | `RecompileTypeScriptTool` | any TypeScript diagnostic | `R-03`, `ADR-0002` |
| 6. Engine eval | local, Lens Studio MCP | `RunAndCollectLogsTool` (`waitSeconds: 8`) | any of `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity`, `Scenario5_OutOfFovAudioArrow` prints `FAILED`, or the run ends without the suite `[SUCCESS]` line | `F-08`, `E-05`, `API-04` |
| 7. Security scan | local + review | no secrets exist in the MVP; reviewer confirms no `.env` file, no API keys, and no camera-frame or microphone upload code before tagging | anything that looks like a credential or a network call in Lens scripts | `ADR-0005` |
| 8. Deploy | manual | tag, record Preview video, submit on Devpost (see [DEPLOYMENT](DEPLOYMENT.md)) | the submission checklist is incomplete | `US-06` |

---

## 4. GitHub Actions Workflow (complete, as committed)

Design choices:

- **Least privilege:** the workflow token has `contents: read` only. No job writes to the repository, opens issues, or publishes packages.
- **Concurrency:** one run per branch or pull request; a newer push cancels the older run.
- **No secrets:** no job reads `secrets.*`. Pull requests from forks run safely.
- **Parallel jobs:** the four jobs are independent, so a docs typo does not hide a physics failure.
- **Bytecode:** every Python call uses `-B` and `PYTHONDONTWRITEBYTECODE=1`, because the E2E suite fails on `__pycache__` folders.
- **Placeholder regex:** the hygiene step writes its pattern as `TB[D]` so that the workflow text and this document do not match their own rule.

```yaml
# EigenField CymaticForge Sandbox - repository CI (Bible v2.0, 2026-11-24)
# Documented in docs/05-ops/CICD.md. Lens Studio, CLAD, MCP and LEAF cannot run on a
# hosted runner; LEAF runs locally through RunAndCollectLogsTool and its log is committed
# to repository root/docs/verification/.
name: EigenField CI

on:
  push:
    branches: ["main"]
    tags: ["v*"]
  pull_request:
  workflow_dispatch:

concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read

env:
  PYTHONDONTWRITEBYTECODE: "1"

jobs:
  science-ledger:
    name: Science ledger (verify_science.py)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Check out repository
        uses: actions/checkout@v5

      - name: Set up Python 3.11
        uses: actions/setup-python@v6
        with:
          python-version: "3.11"

      - name: Install NumPy
        run: python -m pip install --disable-pip-version-check numpy

      - name: Recompute ledger and assert 0 failed assertions
        run: python -B scripts/verify_science.py

      - name: Report ledger drift (advisory)
        shell: bash
        run: |
          if git diff --quiet --ignore-cr-at-eol -- .planning/SCIENCE_CONSTANTS.json; then
            echo "Ledger matches the committed .planning/SCIENCE_CONSTANTS.json."
          else
            echo "::warning title=Ledger drift::Recomputed SCIENCE_CONSTANTS.json differs from the committed file. Re-run scripts/verify_science.py locally and commit the result."
            git --no-pager diff --stat --ignore-cr-at-eol -- .planning/SCIENCE_CONSTANTS.json
          fi

  e2e-suite:
    name: E2E suite (run_e2e_suite.py --tier all)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Check out repository
        uses: actions/checkout@v5

      - name: Set up Python 3.11
        uses: actions/setup-python@v6
        with:
          python-version: "3.11"

      - name: Run all tiers
        run: python -B e2e_verification/run_e2e_suite.py --tier all --workspace "${{ github.workspace }}"

  core-tests:
    name: eigenfield-core golden tests (Vitest)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Check out repository
        uses: actions/checkout@v5

      - name: Detect libs/eigenfield-core
        id: detect
        shell: bash
        run: |
          if [ -f libs/eigenfield-core/package.json ]; then
            echo "present=true" >> "$GITHUB_OUTPUT"
          else
            echo "present=false" >> "$GITHUB_OUTPUT"
            echo "::notice title=core-tests skipped::libs/eigenfield-core/package.json does not exist yet (created in Milestone 03)."
          fi

      - name: Set up Node 22
        if: steps.detect.outputs.present == 'true'
        uses: actions/setup-node@v5
        with:
          node-version: "22"

      - name: Install dependencies
        if: steps.detect.outputs.present == 'true'
        working-directory: libs/eigenfield-core
        run: npm install --no-audit --no-fund

      - name: Run Vitest once
        if: steps.detect.outputs.present == 'true'
        working-directory: libs/eigenfield-core
        run: npx vitest run

  docs-hygiene:
    name: Docs hygiene (null bytes, unowned placeholders)
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - name: Check out repository
        uses: actions/checkout@v5

      - name: Set up Python 3.11
        uses: actions/setup-python@v6
        with:
          python-version: "3.11"

      - name: Scan docs/, devpost/ and .planning/
        shell: bash
        run: |
          python -B - <<'PY'
          import pathlib, re, sys
          marker = re.compile(r"\bTB[D]\b")
          owned = re.compile(r"(?i)owner\s*[:=]")
          problems = []
          scanned = 0
          for top in ("docs", "devpost", ".planning"):
              root = pathlib.Path(top)
              if not root.is_dir():
                  continue
              for path in sorted(p for p in root.rglob("*") if p.is_file()):
                  raw = path.read_bytes()
                  scanned += 1
                  if b"\x00" in raw:
                      problems.append(f"{path}: contains a null byte")
                      continue
                  if path.suffix.lower() != ".md":
                      continue
                  text = raw.decode("utf-8", errors="replace")
                  for number, line in enumerate(text.splitlines(), start=1):
                      if marker.search(line) and not owned.search(line):
                          problems.append(f"{path}:{number}: placeholder without 'Owner:' -> {line.strip()[:100]}")
          for problem in problems:
              print(f"::error::{problem}")
          print(f"Scanned {scanned} files; {len(problems)} problem(s).")
          sys.exit(1 if problems else 0)
          PY
```

### 4.1 Workflow Location

The CI workflow lives in `.github/workflows/ci.yml` and runs the science ledger (`scripts/verify_science.py`), lifecycle & `F-06` static audits (`scripts/audit_lifecycle.py`, `tools/check_f06_static.py`), `libs/eigenfield-core` Vitest/typecheck, `apps/web-simulator` build/tests, and Markdown hygiene checks.

### 4.2 Running the same gates locally (Windows PowerShell)

```powershell
python -B scripts/verify_science.py                      # expect "Assertions failed: 0"
python -B scripts/audit_lifecycle.py                     # expect "violations=0"
python -B tools/check_f06_static.py                      # expect "F06_STATIC 7/7 PASS"
cd libs/eigenfield-core; npx vitest run; npx tsc --noEmit
```

---

## 5. Lens Studio and LEAF Gate (local only)

| Step | Tool | Expected output | Evidence kept |
|---|---|---|---|
| 1 | `RecompileTypeScriptTool` | 0 diagnostics | count in the handoff ledger block |
| 2 | `RunAndCollectLogsTool` with `waitSeconds: 8` | five `[EigenField][LeafIndex] ... status=PASSED` lines and the runner's `[SUCCESS] All scenarios passed.` line `[S30]` | full log text |
| 3 | Save the log | `repository root/docs/verification/leaf-<YYYYMMDD>-<HHMM>-IST.log` | committed with the code change it verifies |
| 4 | Record the result | `Tests: ... LEAF 5/5` in `CHANGELOG.md` and `.planning/SCIENCE_CONSTANTS.json` | ledger block per phase |

Rules:

- A commit that changes any file under `repository root/Assets/Scripts/` or `repository root/Assets/Tests/` must add a new LEAF log in the same commit or the next one. The reviewer checks this by eye during the hackathon; v1 can add a CI check that the newest log is newer than the newest script change.
- LEAF scenarios use the seeded PRNG (`SEED` = 20261124) and the fixed 60 Hz simulation step, so a re-run with the same build produces the same metrics. A scenario that passes and fails on identical code is a bug, handled in RUNBOOK playbook 5.
- The log contains no personal data (see OBSERVABILITY Section 5).

---

## 6. Environments

| Environment | What it is | Who uses it | Promotion rule |
|---|---|---|---|
| `dev` | Lens Studio Preview on the developer's laptop (5.25+ preferred, 5.23.2 fallback `[S322]`), with MCP connected for CLAD | the 4-role pod | local gates in Section 5 green |
| CI | GitHub Actions on `ubuntu-latest` | automatic on push and pull request | all four jobs green |
| `submission` | an annotated git tag (`v0.x.y`) on `main` of the submission repo, plus the YouTube video recorded from that tag | judges `[S321]` | CI green, LEAF log for the tagged commit present, Devpost checklist complete |
| v1 `device` (later) | a Lens published to SPECS hardware through the developer portal `[S18]` | pilot classrooms | holds 45 FPS on device `[S323]`; see [DEPLOYMENT](DEPLOYMENT.md) Section 5 |

There is no staging server because the MVP has no server (`ADR-0005`). Preview deploys for pull requests are not used for the Lens. If the web twin (`F-08.2`, Could) ships, Vercel or GitHub Pages preview URLs serve that role (see [DEPLOYMENT](DEPLOYMENT.md) Section 6).

---

## 7. Secrets Handling

- **MVP: no secrets are needed.** The lens makes no network calls, the workflow reads no `secrets.*`, and the repository contains no `.env` file. `.env.example` documents optional v1 variables with empty values only.
- **v1:** if the optional Remote Service Gateway explainer is enabled `[S40]`, the credential is held by Snap's gateway configuration, never in Lens scripts or in git. Any CI job that later needs a token stores it as a GitHub Actions encrypted secret scoped to a protected environment, and the job's `permissions` block stays at the minimum it needs.
- **If a secret is committed by mistake:** revoke it first, then remove it from history; follow RUNBOOK playbook 9.

---

## 8. Rollback

The repository is the deployable artifact, so rollback is a git operation.

1. Identify the last good tag: `git tag --sort=-creatordate | Select-Object -First 5`.
2. Revert every commit after the last good one on `main`: `git revert --no-edit <last-good-sha>..HEAD` (preferred, keeps history), then push. Do not force-push a branch judges may already have cloned.
3. If the bad state was tagged, create a new tag (`v0.x.y+1`) on the reverted commit. Never move or delete a tag that was submitted.
4. Re-open the project in Lens Studio, run `RecompileTypeScriptTool` and `RunAndCollectLogsTool`, and commit the fresh LEAF log.
5. If the video was recorded from the bad build, re-record from the good tag (see RUNBOOK Section 4 for the deadline-day cut-off).

Scene state is rebuilt from scripts and the `VirtualScene` description in `devpost/CLAD_MCP_EXECUTION_SCRIPT.md`, so reverting files is enough; there is no database to roll back.
