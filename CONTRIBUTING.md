# Contributing

Thank you for contributing to **EigenField CymaticForge Sandbox**. Read [PROJECT_BRIEF](docs/00-overview/PROJECT_BRIEF.md) before modifying specifications or solver logic. When prose and [`.planning/SCIENCE_CONSTANTS.json`](.planning/SCIENCE_CONSTANTS.json) disagree on a numerical constant, the generated JSON ledger is authoritative.

## Local Setup

Prerequisites:
- **Lens Studio 5.25+** (Target: `SPECS 27`, Interactive Preview; `5.23.2` fallback supported)
- **Python 3.11+** with `numpy >= 1.24`
- **Node.js 22+**

Copy `.env.example` to `.env` only if you need local overrides. Never commit `.env` or credentials. The MVP runs completely offline with no API keys.

## Verification Gates

Run all local checks with Python bytecode disabled (`-B`) so `__pycache__` is never created:

```powershell
# 1. Recompute and assert all physical constants (0 failed assertions)
python -B scripts/verify_science.py

# 2. Verify OnStartEvent lifecycle rules and spatial audio invariants
python -B scripts/audit_lifecycle.py
python -B tools/check_f06_static.py

# 3. Run pure TypeScript core unit tests and typecheck (80/80)
cd libs/eigenfield-core
npm install --no-audit --no-fund
npx vitest run
npx tsc --noEmit

# 4. Run web digital twin build, unit tests, and Playwright smoke test
cd ../../apps/web-simulator
npm ci
npm run gate
```

If you modify anything under `libs/eigenfield-core/src/`, sync the changes into Lens Studio before committing:

```powershell
python -B scripts/sync_core_to_lens.py
```

## Branch Naming & Conventional Commits

Use short-lived feature/fix branches (`feat/<slug>`, `fix/<slug>`, `docs/<slug>`) off `master`.

Follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) with an imperative subject line under 72 characters:

```text
<type>(<scope>): <imperative summary>

- Concise explanation of why the change was needed
- Verification results (verify_science, Vitest, LEAF, Playwright)
```

Allowed types: `feat`, `fix`, `perf`, `test`, `docs`, `refactor`, `ci`, `chore`.

## Review Checklist

- **Lifecycle (`R-03`):** Every `.add(...)` listener, `AsrModule` start, and `Audio.PlaybackMode.LowLatency` assignment runs inside `OnStartEvent`, never directly in `onAwake()`.
- **Science Ledger:** Physical constants match `.planning/SCIENCE_CONSTANTS.json` after `python -B scripts/verify_science.py`.
- **Preview Honesty:** Keep `Calibrate Tabletop (Stand-In)` and 1:1 Control Deck button twins for all 5 voice commands intact.
- **Additive Waveguide Ergonomics:** Content stays within `<= 40%` of the `32° x 26°` envelope; `#000000` is reserved for transparent waveguide background.
- **Privacy (`ADR-0005`):** Never access camera frames, record audio/video, or store user transcripts.
