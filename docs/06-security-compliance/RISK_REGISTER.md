# Risk Register
> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead (risk owner) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · HACKATHON_PLAN · [THREAT_MODEL](THREAT_MODEL.md) · [COMPLIANCE](COMPLIANCE.md) · RUNBOOK · [ARCHITECTURE](../03-engineering/ARCHITECTURE.md)

## 1. Method: pre-mortem

Following Charlie Munger's advice to invert, the team imagined it is **8 December 2026, 03:31 IST**, the deadline has passed, and EigenField either was not submitted, failed Stage One, or scored poorly. Each row below is one story of how that happened, written as a cause, followed by what prevents it.

The five top-level risks are the locked set from the brief (Section 6.7). Sub-risks use dotted IDs and sit under the parent they most resemble:

| Parent | Family |
|---|---|
| `R-01` | Cannot show or cannot submit (Preview limits, eligibility, logistics, video) |
| `R-02` | Optics and wearer safety |
| `R-03` | Code correctness and build integrity |
| `R-04` | Performance and scientific correctness |
| `R-05` | Input modes and personal-data handling |

**Scales.** Likelihood: Low (unlikely with normal care), Medium (plausible), High (expected without mitigation). Impact: Medium (costs points), High (costs a criterion), Critical (disqualifies or the demo fails). **Status** is honest: no code exists yet, so nothing is "verified"; a row moves to *Closed* only when its check has passed and been recorded in the handoff ledger.

## 2. Register

| ID | Pre-mortem story ("we lost because…") | Category | L | I | Mitigation | Owner | Status | ADR |
|---|---|---|---|---|---|---|---|---|
| **`R-01`** | Preview has no real desk and cannot show two-hand gestures or camera ML, so the lab floated or the key moments could not be shown `[S11]` | Tech | High | Critical | Stand-In button "Calibrate Tabletop (Stand-In)" (`F-01`); one-hand mouse path for every done criterion; SnapML deferred to v1 | Lead Spatial UI Engineer | Open, mitigation designed (Milestone 04, checked by `Scenario1_StandInCalibration`) | `ADR-0001` |
| `R-01.1` | Judges read the Round 2 "Design" criterion and saw a tech demo, not a complete product `[S321]` | Market | Medium | High | Guided lesson loop: calibrate → explore → three star challenges → explainer badge on the object; video follows one learner's story | Product & Video Lead | Open, designed in brief Sections 3 and 9 | `ADR-0001` |
| `R-01.2` | Lens Studio version and package names did not match (5.25 4.0 names vs 5.23.2 pre-4.0 names) and scripts failed to compile `[S27]` `[S322]` | Tech | Medium | High | Milestone 02 probes the installed version and applies the rename map; never mix names | Core TypeScript Architect | Open (Milestone 02) | `ADR-0002` |
| `R-01.3` | CLAD sign-in failed or MCP would not connect, and the team lost days `[S322]` | Ops | Medium | High | Install and sign in on Nov 25 (Milestone 00); if it fails, switch to Lens Studio 5.23.2 as Devpost recommends; note the switch in the ledger | Core TypeScript Architect | Open (Milestone 00) | `ADR-0004` |
| `R-01.4` | Stage One failed: `devpost/` missing at the repo root, project not shown as new, or pre-existing material not disclosed `[S321]` | Legal | Low | Critical | Milestone 00 Stage One checklist; README "Built with" disclosure ([COMPLIANCE](COMPLIANCE.md) §2) | Product & Video Lead | Open (Milestone 00, re-checked Milestone 10) | `ADR-0004` |
| `R-01.5` | Repo was private and not shared with `testing@devpost.com` and `jholmes@devpost.com`, so judges could not open it `[S321]` `[S322]` | Ops | Low | Critical | Public repo by default; Milestone 10 checks the link while signed out | Product & Video Lead | Open (Milestone 10) | `ADR-0004` |
| `R-01.6` | Deadline or time-zone error: the team aimed for "Dec 7 evening IST" but the deadline is Dec 7, 5:00 PM ET = **Dec 8, 03:30 IST** `[S321]`, or submitted late after an upload stalled | Ops | Medium | Critical | One calendar in IST in HACKATHON_PLAN; internal submit target Dec 7, 22:30 IST (five-hour buffer); dry run on Dec 6 | Product & Video Lead | Open | `ADR-0004` |
| `R-01.7` | Video ran over 3:00, or was unlisted or private, or did not show the Lens working end-to-end `[S321]` | Market | Medium | High | Storyboard targets 2:50; final render length checked by script; uploaded as Public and opened signed out | Product & Video Lead | Open (Milestone 10) | `ADR-0004` |
| `R-01.8` | Music or voice licence problem: a copyright claim muted or blocked the video | Legal | Low | High | Only self-generated plate tones and SFX, team or TTS narration under its terms, credits in `video/ATTRIBUTION.md` | Product & Video Lead | Open (Milestone 10) | `ADR-0003` |
| `R-01.9` | Video showed a bystander, a username in a file path, or a notification `[S9]` | Ethical | Low | High | Clean recording session; pre-upload checklist ([SECURITY_ARCHITECTURE](SECURITY_ARCHITECTURE.md) §10) | Product & Video Lead | Open (Milestone 10) | `ADR-0005` |
| `R-01.10` | Scope overrun: the web twin and Could challenges ate the days needed for the Must features and the video | Ops | Medium | High | MoSCoW in the brief; web twin starts only if Milestone 07 is green on Dec 1; cut rule on Dec 4 | Product & Video Lead | Open | `ADR-0003` |
| **`R-02`** | Additive optics and narrow field of view: dark content vanished and parts of the lab fell outside the view `[S10]` | Tech | High | High | Palette with every colour having a channel ≥ 128 (`#00F0FF`, `#FFAA00`, `#00FF88`, `#FF3355`, `#FFFFFF`); `#000000` used only as transparent background; FOV envelope 32° × 26°; field region 40 × 30 cm; out-of-view arrow and chime (`F-06`) | Optical Shader Lead | Open (Milestone 05, Milestone 06) | `ADR-0001` |
| `R-02.1` | Photosensitive risk: repeated contact flashes or a celebration effect blinked faster than 3 per second `[S340]` | Ethical | Low | High | Strobe view at 0.75 Hz; contact flash limited to one per 1.0 s; no blinking UI ([THREAT_MODEL](THREAT_MODEL.md) §5) | Optical Shader Lead | Open (Milestone 04 review) | `ADR-0003` |
| `R-02.2` | Snap's FOV figures contradict each other and the layout was sized to the wrong one | Tech | Medium | Medium | Design envelope 32° wide × 26° tall, the intersection of both readings (brief correction C3) | Optical Shader Lead | Mitigated in design (brief v2.0) | `ADR-0001` |
| **`R-03`** | Lifecycle crash: listeners bound in `onAwake` before peer components existed `[S28]` | Tech | Medium | Critical | All `.add(...)`, `AsrModule` and `LowLatency` audio setup in `OnStartEvent`; Milestone 09 audit | Core TypeScript Architect | Open (Milestone 04..06, audited Milestone 09) | `ADR-0002` |
| `R-03.1` | A coding agent invented a Lens API that does not exist, and debugging it cost a day | Tech | Medium | High | Phase prompts use only the local CLAD mirrors; every unconfirmed API has a `Verify:` step with an MCP query and fallback | Core TypeScript Architect | Open | `ADR-0004` |
| `R-03.2` | Build integrity: a compromised npm package, an unreviewed skill update, or an injected instruction changed the build | Tech | Low | High | Lockfile, `npm ci --ignore-scripts`, audit and secret scan in CI, pinned CLAD commit, human diff review ([SECURITY_ARCHITECTURE](SECURITY_ARCHITECTURE.md) §7) | QA & LEAF Lead | Open (Milestone 00 CI) | `ADR-0004` |
| **`R-04`** | Frame-time spikes from per-frame allocation or too many vertices broke the 45 FPS target (22.2 ms) `[S323]` | Tech | Medium | High | Pre-allocated pools (`E-04`); one instrument active; fixed 60 Hz simulation clock; budget table; perf-attribution run on device `[S34]` | Physics Solver Lead | Open (budgets are targets until measured) | `ADR-0003` |
| `R-04.1` | Wrong physics on screen: aliasing of real frequencies, wrong mode frequencies, or a curl shown where there is none | Tech | Low | Critical | Strobe view; frequencies only from `.planning/SCIENCE_CONSTANTS.json` (for example (2,3) = 494.5 Hz); Vitest golden tests (`F-08.1`); curl E = 0 asserted in `Scenario2_MultipoleDragStreamlines` | Physics Solver Lead | Open (Milestone 03) | `ADR-0003` |
| `R-04.2` | The writeup claimed measured FPS or passing tests that had not been measured, and a judge noticed | Ethical | Low | High | Docs state budgets and how they will be measured; results are reported only from the handoff ledger | QA & LEAF Lead | Mitigated in Bible v2.0 | `ADR-0004` |
| **`R-05`** | Voice did not work in Preview and a flow was blocked `[S11]` | Tech | Medium | Medium | Every voice command has a button twin; LEAF presses buttons, not voice (`Scenario4_VoiceAndButtonParity`) | QA & LEAF Lead | Open (Milestone 05, Milestone 07) | `ADR-0002` |
| `R-05.1` | Voice raised a privacy concern (bystander speech, transcript handling) | Ethical | Low | Medium | Five-command grammar; transcript discarded, never logged; voice optional; notice line in the Lens ([PRIVACY](PRIVACY.md) §4) | Lead Spatial UI Engineer | Open (Milestone 05) | `ADR-0005` |
| `R-05.2` | v1 launched in Indian schools without DPDP readiness for children's data (consent, notice, breach duties) | Legal | Medium | High | DPIA and consent flow before the first pilot; all duties live before 13 May 2027 `[S336]` (PRIVACY_DPDP) | Product & Video Lead | Open (v1) | `ADR-0005` |

## 3. Pre-mortem map

```mermaid
flowchart TD
    Fail["Dec 8, 03:31 IST: we did not win"]
    Fail --> A["Could not show or submit (R-01)"]
    Fail --> B["Looked bad or unsafe on the glasses (R-02)"]
    Fail --> C["Code broke or was compromised (R-03)"]
    Fail --> D["Slow or scientifically wrong (R-04)"]
    Fail --> E["Input or privacy problem (R-05)"]
    A --> A1["R-01.1 tech demo · R-01.2 versions · R-01.3 CLAD sign-in"]
    A --> A2["R-01.4 Stage One · R-01.5 repo access · R-01.6 deadline"]
    A --> A3["R-01.7 video length · R-01.8 music · R-01.9 personal info · R-01.10 scope"]
    B --> B1["R-02.1 flashing · R-02.2 FOV figures"]
    C --> C1["R-03.1 invented API · R-03.2 build integrity"]
    D --> D1["R-04.1 wrong physics · R-04.2 unmeasured claims"]
    E --> E1["R-05.1 voice privacy · R-05.2 v1 DPDP"]
```

## 4. Early warnings and checks

| ID | Early warning sign | Check that closes it | When |
|---|---|---|---|
| `R-01` | Any done criterion needs real hands or camera to show | Every LEAF scenario passes with mouse and buttons only | Dec 1 (Milestone 07) |
| `R-01.3` | CLAD sign-in still failing by the evening of Nov 25 | Switch to 5.23.2; MCP `VirtualScene` read succeeds | Nov 25 |
| `R-01.6` | Video not uploaded by Dec 6 | Devpost draft complete with video link on Dec 6 | Dec 6 |
| `R-01.10` | Milestone 07 not green on Dec 1 | Web twin cut; time moved to video | Dec 1 and Dec 4 |
| `R-03` | Any listener registered outside `OnStartEvent` in review | Milestone 09 audit finds zero | Dec 6 |
| `R-04` | Script time above budget in the perf-attribution run | Budget table met on device, or the vertex counts are reduced | When hardware is available |
| `R-04.1` | Any frequency on screen not found in the ledger | `verify_science.py` 0 failures; Vitest green | Every CI run |

## 5. Decision links

Each ADR owns the risks it mitigates:

| ADR | Decision (brief Section 6.6) | Risks |
|---|---|---|
| `ADR-0001` | SPECS project, centimetre world, bench at `(0, -35, -95)`; A1: 45 FPS target, 60 Hz sim clock, FOV envelope 32° × 26° | `R-01`, `R-01.1`, `R-02`, `R-02.2` |
| `ADR-0002` | `InteractionKit.lspkg` + `UIKit.lspkg` 4.0, listeners in `OnStartEvent`; A1: version probe and rename map | `R-01.2`, `R-03`, `R-05` |
| `ADR-0003` | Runtime `MeshBuilder`, additive shaders, deterministic solvers; A1: shared pure-TS core with golden tests | `R-01.8`, `R-01.10`, `R-02.1`, `R-04`, `R-04.1` |
| `ADR-0004` | CLAD + Lens Studio MCP closed loop with LEAF; A1: modular milestone workflow | `R-01.3`..`R-01.7`, `R-03.1`, `R-03.2`, `R-04.2` |
| `ADR-0005` | Zero backend, privacy by design, no recording or identification; A1: no camera frames, no audio off device, ASR text not stored | `R-01.9`, `R-05.1`, `R-05.2` |

The register is reviewed at the end of every phase; the reviewer updates the Status column and records closed rows in the handoff ledger.
