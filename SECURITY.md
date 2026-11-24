# Security Policy

## Supported Versions

| Version | Status | Notes |
|---|---|---|
| **1.1.x** | Supported | Current submission build (`Lens Studio 5.25+`, Web Digital Twin) |
| **1.0.x** | Security fixes only | Initial Lens Studio & `eigenfield-core` release |

## Privacy & Threat Boundary (`ADR-0005`)

EigenField CymaticForge Sandbox runs **100% on-device** with zero backend services:
- **No camera access:** The Lens never reads or processes camera frames.
- **No recording or tracking:** No video, audio, or user pose telemetry is recorded or transmitted.
- **No stored transcripts:** Optional `AsrModule` voice commands are parsed in-memory inside local function scope and never persisted or logged (`FrequencySliceController.ts`).
- **No secrets in repo:** Optional v1 gateway overrides in `.env.example` are blank and unused in the MVP.

## Reporting a Vulnerability

Please report security or privacy vulnerabilities privately via **GitHub Security Advisories** on `sruj08/eigenfield` rather than opening a public issue.

Include:
- Affected file path or subsystem (`Assets/Scripts/`, `libs/eigenfield-core/`, `apps/web-simulator/`)
- Reproduction steps and observed behavior
- Whether any camera frame, audio buffer, or transcript could leave the device

## Related Documents

- [Security Architecture](docs/06-security-compliance/SECURITY_ARCHITECTURE.md)
- [Threat Model](docs/06-security-compliance/THREAT_MODEL.md)
- [Privacy Specification](docs/06-security-compliance/PRIVACY.md)
- [ADR-0005: Zero-Backend Local Execution](docs/03-engineering/adr/ADR-0005-zero-backend-local-spatial-persistence.md)
