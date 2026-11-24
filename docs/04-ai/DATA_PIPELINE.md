# Data Pipeline and Science Ledger Lineage (`DATA_PIPELINE.md`)
> Project: EigenField CymaticForge Sandbox · Owner: Data & Spatial Compute Pipeline Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [MODELS](MODELS.md) · [AI_EVALS](AI_EVALS.md) · [DATA_MODEL](../03-engineering/DATA_MODEL.md) · [PRIVACY](../06-security-compliance/PRIVACY.md) · [Science Ledger JSON](../../.planning/SCIENCE_CONSTANTS.json)

---

## 1. Summary

1. **No user data is collected**, in the MVP (hackathon) or in v1 (production). No camera frames, no microphone audio, no ASR text, no hand-tracking history, no identifiers and no analytics leave the device or are written to storage (`ADR-0005`, amendment A1).
2. **The only data the product is built from** are published physical constants, published experimental results and Snap's own platform documentation, listed in Section 2.
3. **The pipeline is a constants pipeline**, not a machine-learning pipeline: one Python script computes and asserts every number, writes one JSON ledger, and every consumer (TypeScript core, Lens scripts, tests, generated assets, explainer table, documents) reads from that ledger.
4. **No embeddings, vector store or retrieval-augmented generation** are used. The explainer is a fixed table (PROMPTS); there is nothing to retrieve.

---

## 2. Data Sources

All sources are cited, not redistributed. EigenField reuses numeric values and equations with citation; no text, figures or datasets from these works are copied into the repository.

| Source | What EigenField takes from it | Where it is used | Link | Terms of use |
|---|---|---|---|---|
| Tuan et al. 2015, J. Acoust. Soc. Am. `[S329]` | Plate size 240 mm × 1 mm aluminium; dispersion f = C k²; measured C = 0.222 m²/s; theoretical C = 0.246 m²/s; note on resonance shifts and mode mixing | `M-02` plate, 14 mode frequencies, honesty label | `https://doi.org/10.1121/1.4916704` | Journal article; values cited, not copied |
| Faraday 1831, Phil. Trans. `[S330]` | Heavy grains go to nodes; light powders go to antinodes | `M-02` grain model scope and label | `https://doi.org/10.1098/rstl.1831.0018` | Public domain by age |
| Marzo et al. 2015, Nature Communications `[S331]` | Real acoustic levitators work in ultrasound (40 kHz) | Challenge 1 honesty label | `https://doi.org/10.1038/ncomms9661` | Open-access article; cited only |
| Dehnen 2001, MNRAS `[S341]` | Plummer softening of point-source fields | `M-01`, `M-02` tank | `https://doi.org/10.1046/j.1365-8711.2001.04237.x` | Journal article; method cited |
| Casiez, Roussel & Vogel 2012, CHI `[S327]` | One-Euro filter algorithm | `M-03` | `https://gery.casiez.net/1euro/` | Algorithm description; reimplemented from the paper |
| de Leva 1996, J. Biomechanics `[S328]` | Segment mass, centre-of-mass and length parameters for reference adults | `M-03.1` | `https://doi.org/10.1016/0021-9290(95)00178-6` | Journal article; table values cited |
| Hincapié-Ramos et al. 2014, CHI `[S325]` | Consumed Endurance: T_max definition and Rohmert endurance curve | `M-03.1` | `https://hci.cs.umanitoba.ca/assets/publication_files/Consumed_Endurance_-_CHI_2014.pdf` | Conference paper; method cited |
| NICE, ACM VRST 2023 `[S326]` | Caveat on the "unbounded endurance below 15% MVC" assumption | `M-03.1` caveat | `https://dl.acm.org/doi/10.1145/3611659.3615702` | Conference paper; cited |
| Snap AR design rules `[S10]` | Stated FOV and usable-area table | FOV envelope 32° × 26° | skill pack (`[S10]` in the source registry) | Snap documentation; cited |
| Lens Studio performance guidance `[S323]` | 45 FPS SPECS target (22.2 ms per frame) | Frame budget | `https://docs.lensstudio.com/publish/performance-and-optimization/optimizing-lens-performance` | Snap documentation; cited |
| Aluminium properties E = 69 GPa, ν = 0.33, ρ = 2,700 kg/m³ and speed of sound c = 343 m/s at 20 °C | Standard handbook values; the aluminium values reproduce Tuan's theoretical C = 0.246 m²/s, which the script asserts | `M-02` | - | Physical constants |

The full source registry is maintained in the repository's source list (`[S1]`–`[S343]`); this file cites only registered tags.

---

## 3. Ledger Pipeline and Lineage

### 3.1 Stages

| # | Stage | Input | Output | Check |
|---|---|---|---|---|
| 1 | Compute and assert | Constants typed once in [`scripts/verify_science.py`](../../scripts/verify_science.py), each with a source comment | In-memory results | Every design invariant is an assertion; exit code 1 on any failure |
| 2 | Write ledger | Stage 1 results | [`.planning/SCIENCE_CONSTANTS.json`](../../.planning/SCIENCE_CONSTANTS.json) (schema `eigenfield.science-constants/v2`) | `assertions_failed` must be an empty list |
| 3 | Hash | Ledger JSON | SHA-256 recorded with [`scripts/hash_files.py`](../../scripts/hash_files.py) | Hash verified in CI |
| 4 | Core constants and test fixture | Ledger JSON | `libs/eigenfield-core/src/constants.ts` (the `SCIENCE` object) and a byte-identical fixture copy for Vitest | Vitest asserts every `SCIENCE` field equals the fixture value and recomputes the golden values ([AI_EVALS](AI_EVALS.md)) |
| 5 | Sync to Lens | Core sources | `repository root/Assets/Scripts/core/` via the sync script (`scripts/sync_core_to_lens.py`, created in Milestone 03) | File hashes before and after copy must match; `RecompileTypeScriptTool` reports 0 diagnostics |
| 6 | Generate assets | Ledger `audio` section | 14 plate-mode WAV loops (48 kHz, 16-bit, mono, −3 dBFS peak) and the lock chord, via `scripts/generate_procedural_assets.py` (Milestone 01) | Asset manifest lists frequency, loop cycles and SHA-256 per file |
| 7 | Explainer table | Ledger values | Table rows in PROMPTS, compiled into the core | Numeric allowlist test XE-04 |
| 8 | Documents | Ledger values | Every number quoted in `docs/` | Reviewers copy from the JSON; the brief rule "the JSON wins" settles conflicts |
| 9 | In-engine verification | Lens build | 5 LEAF scenarios emit `E-05` records through `API-04` | `RunAndCollectLogsTool` shows 5 of 5 `PASSED` |

### 3.2 Lineage diagram

```mermaid
flowchart LR
    subgraph Sources["Published sources (cited, not copied)"]
        P1["Tuan 2015 [S329]\nplate, C = 0.222"]
        P2["Dehnen 2001 [S341]\nsoftening"]
        P3["Casiez 2012 [S327]\nOne-Euro"]
        P4["de Leva 1996 [S328]\nCE 2014 [S325]"]
        P5["Snap docs [S10] [S323]\nFOV, 45 FPS"]
    end
    Script["scripts/verify_science.py\n(asserts every invariant)"]
    Ledger[".planning/SCIENCE_CONSTANTS.json\n(single source of numbers)"]
    Hash["hash_files.py\nSHA-256 verification"]
    Core["libs/eigenfield-core\nconstants.ts + Vitest fixture"]
    Tests["Vitest golden tests\n(GV and XE suites)"]
    Sync["sync script\n(Milestone 03)"]
    Lens["repository root Assets/Scripts/core\n+ Lens components (M-01..M-04)"]
    Assets["generate_procedural_assets.py\nWAV stems, LUTs"]
    Table["Explainer table\n(PROMPTS.md)"]
    Leaf["LEAF scenarios (F-08)\nE-05 via API-04"]
    Docs["docs/ (quote only)"]

    P1 & P2 & P3 & P4 & P5 --> Script --> Ledger
    Ledger --> Hash
    Ledger --> Core --> Tests
    Core --> Sync --> Lens --> Leaf
    Ledger --> Assets --> Lens
    Ledger --> Table --> Core
    Ledger --> Docs
```

### 3.3 Rules
- **Never hand-edit the JSON.** Change the constant in the script, re-run `python -B scripts/verify_science.py`, and commit the script and the regenerated JSON together.
- **Never type a physical number from memory** in code, tests or documents; copy it from the JSON.
- **One direction only.** Data flows from the script outward. No consumer writes back to the ledger.

---

## 4. Refresh Cadence

The ledger is regenerated **on any change to a constant, an equation or an assertion** in the script, and on nothing else. There is no scheduled refresh, because published constants do not change on a schedule.

| Trigger | Required steps | Gate |
|---|---|---|
| A constant or equation changes in the script | Re-run the script; commit script and JSON together; update affected explainer rows and documents in the same pull request | `science-ledger` CI job: regenerated JSON equals committed JSON; 0 failed assertions |
| The ledger hash changes | Copy the new JSON into the Vitest fixture; re-run Vitest; re-sync to Lens | `core-vitest` CI job; fixture hash equals ledger hash |
| A cited source is corrected or retracted | Physics Solver Lead reviews the affected constants and opens a change as above | Two-reviewer rule ([AI_EVALS](AI_EVALS.md) Section 4.4) |

---

## 5. Runtime Data (in memory only)

| Data | Entity | Origin | Lifetime | Stored or sent? |
|---|---|---|---|---|
| Bench anchor | `E-01` | Stand-In button (MVP); world-query hit test (v1) | Session | No |
| Puck positions and strengths | `E-02` | Mouse or hand pinch, filtered by `M-03` | Session; no history kept | No |
| Instrument state, frequency, mode amplitudes, lock fraction, challenge stars | `E-03` | Control Deck and solvers | Session | No |
| Mesh pools | `E-04` | Solvers | Allocated once, overwritten each frame | No |
| LEAF test records | `E-05` | LEAF scenarios in Preview | Lens Studio log of the test run | Developer logs only; contain no personal data |
| ASR transcript | - | `AsrModule` `[S40]` | Matched against 5 phrases, then discarded | No |

**Ingestion, cleaning and labelling** in the usual sense do not apply, because no external dataset is ingested. Runtime inputs are "cleaned" by clamps: pucks stay inside the 40 × 30 cm field region and at least 4.0 cm apart (`F-02.1`), and frequencies are clamped to the active slider band (red-team case RT-13).

---

## 6. v1 Changes

| Change | Data implication |
|---|---|
| Optional LLM rewording through Snap's Remote Service Gateway | Sends only the state key, the canonical table row and the allowed numbers; never audio, images, transcripts or identifiers. Opt-in, off by default |
| Optional SnapML gesture classifier (FINE_TUNING) | Training data limited to consented, synthetic or self-recorded team data, kept off the public repository; runtime inference on device with no logging |
| World-query desk detection | Uses the platform hit-test result only; no camera frame is read by EigenField scripts |

Data-protection obligations under India's DPDP Act are tracked in [PRIVACY](../06-security-compliance/PRIVACY.md) `[S335]` `[S336]`.

---

## 7. Changelog

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-11-23 | Initial pipeline with a gesture-training corpus and an explanation knowledge base |
| v2.0 | 2026-11-24 | Rewritten as a constants pipeline: no user data; cited sources with links; ledger → fixtures → Lens lineage; refresh on change only; gesture data moved to the v1 plan |
