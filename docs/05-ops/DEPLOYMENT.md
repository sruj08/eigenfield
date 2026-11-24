# Deployment and Release (`DEPLOYMENT.md`)
> Project: EigenField CymaticForge Sandbox · Owner: Release & Lens Studio Platform Engineer · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · HACKATHON_PLAN · [CICD](CICD.md) · [ENVIRONMENT_SETUP](../03-engineering/ENVIRONMENT_SETUP.md) · RUNBOOK · INFRASTRUCTURE

## 1. What "Deployment" Means Here

| Target | What is shipped | Audience | Scope |
|---|---|---|---|
| **A. Hackathon submission** | a public YouTube video (under 3:00) of the Lens running in Lens Studio Preview, the repository with the Lens Studio project and `devpost/` at its root, and the Devpost form `[S321]` | Devpost judges | MVP |
| **B. Web twin** (`F-08.2`, Could) | a static build of `apps/web-simulator` on GitHub Pages or Vercel | anyone with a browser | MVP stretch, only after Milestone 07 is green |
| **C. SPECS device release** | the Lens published through the SPECS developer portal `[S18]` | pilot classrooms | v1 |

Judges do not install anything. For Round 2 they watch the video and may open the repository, so target A is the deployment that decides the result `[S321]`.

### 1.1 Changes from v1.0

| v1.0 statement | v2.0 statement |
|---|---|
| Preview check sweeps the slider to a "Solfeggio" frequency and expects 60 FPS | The hero check sweeps to the (2,3) mode at **494.5 Hz** (detent from 487 Hz). Only the 14 plate-mode frequencies from the science ledger appear in the product (corrections C5, C6) |
| "Verify 60 FPS additive rendering" | SPECS target is 45 FPS (22.22 ms per frame) `[S323]`; Preview frame rate is not the device frame rate, so the video makes no FPS claim |
| Lens Studio 5.25+ only | 5.25+ preferred; 5.23.2 is the Devpost fallback when CLAD sign-in fails, with the pre-4.0 package names `[S322]` (correction C14) |
| Blue/green Cloud Run rollout | Removed; there is no server (see INFRASTRUCTURE) |
| Feature flags in a `FeatureFlags.ts` file and a storage-migration manager | Removed; the MVP keeps no persistent state, so there is nothing to migrate |

---

## 2. Hackathon Submission Flow

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Release Engineer
    participant LS as Lens Studio + MCP
    participant GH as GitHub (repo + Actions)
    participant YT as YouTube
    participant DP as Devpost
    Dev->>LS: RecompileTypeScriptTool (0 diagnostics)
    Dev->>LS: RunAndCollectLogsTool (5/5 PASSED)
    Dev->>GH: commit LEAF log, push, wait for CI green
    Dev->>GH: git tag -a v1.0.0-devpost
    Dev->>LS: record Preview from the tagged build
    Dev->>YT: upload public video, wait for HD processing
    Dev->>DP: fill form (video URL, repo URL, description)
    Dev->>DP: submit by Dec 7 12:00 PM ET (22:30 IST)
    Dev->>DP: check the public page while signed out
```

---

## 3. Step-by-Step: Hackathon Submission (target A)

Times are the plan from the brief's calendar (Section 16). The hard deadline is **Dec 7, 2026 5:00 PM ET = Dec 8, 03:30 IST**; the team submits by **Dec 7, 12:00 PM ET = 22:30 IST** to keep a five-hour buffer `[S321]`.

### 3.1 Stage One eligibility (pass/fail) `[S321]`

Confirm each item before recording; a single "no" disqualifies the entry regardless of quality.

| # | Requirement | How we show it |
|---|---|---|
| 1 | New project started in the submission period (Nov 10 → Dec 7, 2026) | first commit in repository root is dated on or after Nov 25, 2026 (Milestone 00) |
| 2 | Planned with the Learn skill pack; `devpost/` at the repository root | `devpost/design-brief.md`, `scope.md`, `prd.md`, `spec.md` present and approved |
| 3 | Built with CLAD and Lens Studio MCP | phase ledger blocks name the MCP tools used; video shows the MCP log briefly |
| 4 | Runs in Lens Studio Preview | the whole video is recorded from Preview |

### 3.2 Freeze and verify (Dec 6, Milestone 09)

1. On `main` in repository root, run `RecompileTypeScriptTool` and expect 0 diagnostics.
2. Run `RunAndCollectLogsTool` (`waitSeconds: 8`) and expect `PASSED` for `Scenario1_StandInCalibration`, `Scenario2_MultipoleDragStreamlines`, `Scenario3_ChladniEigenmodeSweep`, `Scenario4_VoiceAndButtonParity` and `Scenario5_OutOfFovAudioArrow`. Save the log to `repository root/docs/verification/` and commit it.
3. In repository root, run `python -B scripts/verify_science.py` (0 failed assertions) and `python -B e2e_verification/run_e2e_suite.py --tier all` (177/177).
4. Push and wait for every GitHub Actions job to finish green ([CICD](CICD.md)).
5. Tag the release: `git tag -a v1.0.0-devpost -m "Devpost Round 2 submission build"` and `git push origin v1.0.0-devpost`.

### 3.3 Record the video (Dec 5, Milestone 10)

1. Open the tagged build in Lens Studio. Close other heavy applications; plug in the laptop.
2. In Preview, follow `devpost/VIDEO_STORYBOARD_180S.md`: press **Calibrate Tabletop (Stand-In)**, drag a puck in Field Lines, sweep the plate to 494.5 Hz until "NODAL LOCK ACHIEVED", run one challenge, show the out-of-view arrow, show the five LEAF `PASSED` lines.
3. Keep the on-screen honesty labels visible ("Strobe view (slowed)", "Model plate", the Stand-In label) `[S11]`.
4. Edit and master the narration to −14 LUFS integrated loudness `[S337]`. Final length must be under 3:00 `[S321]`.

### 3.4 Publish the video

1. Upload to YouTube as **Public** (not Unlisted or Private) `[S321]`.
2. Wait until YouTube shows HD processing finished; this can take longer than the upload for a 1080p file. Upload by Dec 7, 09:00 ET (19:30 IST) at the latest so processing completes before submission.
3. Open the link in a signed-out browser window and confirm it plays.

### 3.5 Prepare the repository

1. Confirm the root of the submission repository contains the Lens Studio project files and the `devpost/` folder `[S321]`.
2. Confirm `README.md` explains how to open the project in Lens Studio 5.25+ (or 5.23.2 with the rename map) and how to run LEAF.
3. **Public repository (default):** open the URL in a signed-out window and confirm it loads.
4. **Private repository (only if unavoidable):** in GitHub, open Settings → Collaborators and invite **`testing@devpost.com`** and **`jholmes@devpost.com`** before submitting `[S321]`. Record the invitation date in the handoff ledger. A private repository that judges cannot open counts as missing.
5. Confirm no secrets, `.env` files, personal recordings, or `node_modules` are committed.

### 3.6 Fill and submit the Devpost form

1. Project name, tagline and the short description (problem, audience, why spatial matters).
2. Video URL (YouTube, public) and repository URL.
3. "Built with": Lens Studio, CLAD, Lens Studio MCP, TypeScript, SPECS.
4. Add team members so every member is listed before the deadline.
5. Press **Submit** by **Dec 7, 12:00 PM ET (22:30 IST)**. Devpost submissions can normally be edited until the deadline (confirm on the form), so submit early and refine rather than submitting late.
6. Signed out, open the public project page and confirm the video embeds and both links work.

---

## 4. Release Process and Versioning

| Version | Meaning | Tag |
|---|---|---|
| `v0.N.0` | end of phase N (internal) | optional |
| `v1.0.0-devpost` | the submitted build | required, never moved |
| `v1.0.x-devpost` | post-submission fix (only before the deadline, and only with a re-recorded video if the visuals change) | as needed |
| `v1.1.0` and later | v1 device releases | per portal release |

There is no database, so there are no migrations. The MVP keeps only session memory (`E-01`..`E-05`), so every launch starts clean.

---

## 5. v1: SPECS Device Release (target C)

The device path starts after the hackathon. Steps:

1. **Performance gate.** On physical SPECS, the Lens must hold **45 FPS (about 22 ms per frame)** with the heaviest instrument active `[S323]`. Measure with the Lens Studio performance tools and the on-device monitor described in OBSERVABILITY Section 6, using the per-instrument script budgets from the science ledger (worst single instrument 2.15 ms). A Lens that throttles fails this gate.
2. **Desk detection.** Replace the Stand-In default with `WorldQueryModule` hit-testing (`F-01`, v1) and keep the Stand-In as an override `[S39]`.
3. **Comfort review.** Re-check the 32° × 26° FOV envelope, ≤ 40% active content, and the luminous palette on the glasses, not in Preview (`F-07`).
4. **Privacy review.** Confirm the Lens sends nothing off the device unless the institution opted in to the gateway explainer, and that the payload has no user identifiers (PRIVACY_DPDP).
5. **Publish.** Submit the Lens through the SPECS developer portal `[S18]` and follow its review process. Verify: the current portal submission fields and review rules on the portal itself at publishing time; they are not mirrored in this repository.
6. **Release notes.** Tag `v1.x.y`, update `CHANGELOG.md`, and announce to pilot instructors per the update cadence in SLA.

---

## 6. Web Twin Deployment (target B, Could)

Only after Milestone 07 is green (the brief's Dec 1 gate). If the gate slips, the twin is cut and this section does not apply.

### 6.1 GitHub Pages (default)

1. In `apps/web-simulator/vite.config.ts`, set `base` to `"/<repository-name>/"` so asset paths work under the project URL.
2. Add `.github/workflows/pages.yml` that, on push to `main`, runs `npm ci` and `npm run build` in `apps/web-simulator`, uploads `apps/web-simulator/dist` with `actions/upload-pages-artifact`, and deploys with `actions/deploy-pages`. Give only that job `permissions: pages: write, id-token: write`.
3. In repository Settings → Pages, set Source to "GitHub Actions".
4. Open the published URL in a signed-out window; confirm the plate rings at 494.5 Hz and audio starts only after a click (browsers block autoplay `[S338]`).

### 6.2 Vercel (alternative)

1. Import the repository in Vercel; set Root Directory to `apps/web-simulator`, framework preset Vite, build command `npm run build`, output directory `dist`.
2. No environment variables are needed.
3. Every pull request gets a preview URL; production deploys from `main`. Rollback is "Promote" on the previous deployment.

Both options serve static files only. Neither needs secrets, and both deploy atomically, so there is no partial-update window.
