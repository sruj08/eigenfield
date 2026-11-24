# ADR-0005: Zero Backend, Session-Only State and Privacy by Design
> Project: EigenField CymaticForge Sandbox · Owner: Chief Security & Privacy Architect · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../../00-overview/PROJECT_BRIEF.md) · [ARCHITECTURE](../ARCHITECTURE.md) · [DATA_MODEL](../DATA_MODEL.md) · [PRIVACY](../../06-security-compliance/PRIVACY.md) · [THREAT_MODEL](../../06-security-compliance/THREAT_MODEL.md)

## Status

- **State:** Accepted (amended by A1)
- **Date:** 2026-11-23 (accepted) · 2026-11-24 (Amendment A1)
- **Governs:** `F-01`..`F-08` · `US-01`..`US-06` · `E-01`..`E-05` · `API-01`..`API-05` · `M-01`..`M-04` · `R-01`..`R-05`

The file name keeps its original slug for link stability; there is no persistence in the MVP (see Decision Outcome).

## Context and Problem Statement

Two constraints apply:

1. The skill pack forbids recording, identifying or following people without consent `[S9]`.
2. Judges do not clone or configure the project; a Lens that waits on a server or a secret fails in Preview `[S11]` `[S321]`.

Where should computation and state live, and what data may the Lens touch?

## Decision Drivers

1. No camera frames, images of people, or microphone audio processed by project code or sent anywhere.
2. No network dependency for any MVP feature.
3. No personal data in any entity (`E-01`..`E-05`), so there is nothing to protect, retain or delete. India's DPDP Act 2023 and its Rules are commencing in phases `[S335]` `[S336]`; a Lens that processes no personal data keeps that compliance surface as small as possible by design.

## Considered Options

1. **All computation on the device, state in session memory only, no camera or audio capture by project code** (chosen).
2. Cloud physics and telemetry server required at start.
3. Streaming camera frames to a cloud vision model to find the desk.

## Decision Outcome

Chosen option 1.

- Physics (`M-01`, `M-02`), filtering (`M-03`) and explanations (`M-04`) run in `libs/eigenfield-core` on the device.
- `E-01`..`E-05` live in memory for one session and are discarded when the Lens closes. v1.0's local `StorageModule` presets and "seed codes" are dropped from the MVP; any v1 preset feature must also hold no personal data.
- The only outputs are light, sound, and `E-05` console lines during tests.

### Consequences

- Positive: nothing to breach and nothing to consent to beyond the platform's own microphone permission; works offline; no hosting cost.
- Negative: no cross-session progress or class analytics in the MVP; shared benches wait for v1 `SyncKit`.

### Verification

- Code review and a static check in Milestone 09: no network calls in `Assets/Scripts/`, no camera texture reads, no file writes.
- [PRIVACY](../../06-security-compliance/PRIVACY.md) data inventory lists every field as class None.

## Pros and Cons of the Options

### Option 1: Local, session-only, no capture (chosen)
- Good: offline reliability; no personal data; simple compliance story.
- Bad: no persistence or analytics.

### Option 2: Cloud server
- Good: central analytics.
- Bad: latency, hosting cost, secrets, and failure in an unconfigured Preview `[S11]`.

### Option 3: Cloud vision on camera frames
- Good: could detect the desk without a stand-in.
- Bad: records surroundings and possibly bystanders, against `[S9]`; does not work in Preview (`R-01`).

---

## Amendment A1 (2026-11-24)

- **ID:** `ADR-0005-A1`
- **Change 1: no camera frames and no microphone audio leave the device.** Project code never reads camera frames. Microphone audio is handled by the platform's `AsrModule` `[S40]`; project code receives text only.
- **Change 2: ASR text is not stored.** The transcript is lowercased, matched against the five command phrases ("Calibrate", "Sweep Mode", "Flip Polarity", "Reset Field", "Start Challenge"), and discarded in the same call. It is not logged, not kept in any entity, and not sent anywhere.
- **Change 3: v1 integrations are bounded.** `WorldQueryModule` (v1) returns a hit position only. The optional Remote Service Gateway explainer (v1) may receive only the state tuple (instrument, field mode, dominant mode, challenge, stars) and the table text; no audio, images, transcripts or identifiers.
- **Change 4: wording corrected.** v1.0 claimed the Lens was "100% compliant" with several laws. The accurate statement is that it processes no personal data, which is checked by the inventory and the static check above.
- **Reason:** the brief's ADR table (`ADR-0005` A1) and the skill pack's consent rule `[S9]`.
- **Effect on code and tests:** `FrequencySliceController` (Milestone 05) implements match-and-discard; Milestone 09 adds the static check for network calls, camera reads and transcript logging.
