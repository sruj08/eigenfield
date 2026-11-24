# Privacy
> Project: EigenField CymaticForge Sandbox · Owner: Product & Video Lead (privacy owner) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · PRIVACY_DPDP · [DATA_MODEL](../03-engineering/DATA_MODEL.md) · [THREAT_MODEL](THREAT_MODEL.md) · [COMPLIANCE](COMPLIANCE.md) · [ADR-0005](../03-engineering/adr/ADR-0005-zero-backend-local-spatial-persistence.md)

## 1. Position

The hackathon MVP **stores no personal data, sends nothing off the device, uses no camera frames, and records nothing** (`ADR-0005`, amendment A1). This follows the hackathon's rule that a Lens must not record, identify, or follow people without their consent, and that demo videos show the learner's own space `[S9]` `[S11]`. The physics lab does not need any of that data, so the simplest compliant design is also the best one for the product.

Personal data appears only in two places, both outside the Lens's own code:

1. **Speech** while the platform's `AsrModule` turns a voice command into text (optional; buttons do the same).
2. **Publication**: commit author identity in the repo and any person visible or audible in the video.

The v1 production design for schools adds a small, defined set of personal data (Section 3.2). India's DPDP Act and Rules apply to v1 on the dates in PRIVACY_DPDP.

## 2. What the Lens never does

| Never | How it is enforced |
|---|---|
| Read camera frames or run vision models on them | No camera-texture module in the scene; CI privacy gate greps scripts for camera-texture names |
| Record video, audio, or screenshots | No recording module; no file writes |
| Identify, track or follow people (faces, bodies, voices) | No person-related logic exists; IK hand input gives the Lens an interactor position, which the script uses only to move a puck |
| Send anything over the network | No network module in the MVP; `API-01`..`API-05` are in-process TypeScript calls (brief Section 6.4) |
| Store anything between sessions | No persistent storage in the MVP; all state is session memory and is lost when the Lens closes |

## 3. Personal data inventory

### 3.1 MVP (hackathon)

| Data | Source | Personal? | Purpose | Legal basis | Retention | Who sees it |
|---|---|---|---|---|---|---|
| `E-01` `WorkbenchAnchorState` (anchor origin, desk and field size, calibration mode) | Stand-In button | No | Place the bench | Not personal data | Session memory only | Nobody outside the device |
| `E-02` `MultipoleEmitterNode` (puck position, strength, phase) | Mouse or IK interactor, filtered by One-Euro (`M-03`) | No | Move the sources | Not personal data | Session memory only | Nobody |
| `E-03` `EigenFieldGridState` (instrument, frequency, mode, stars) | Control Deck | No | Run the instruments and challenges | Not personal data | Session memory only | Nobody |
| `E-04` `StreamlineMeshBuffer` | Generated geometry | No | Render | Not personal data | Overwritten every frame | Nobody |
| `E-05` `LeafScenarioTelemetryRecord` | LEAF test run | No | Verify the build (`F-08`) | Not personal data | Lens Studio log on the developer laptop | Team |
| Voice transcript | `AsrModule` | Possibly (a person's words) | Map to one of 5 commands | Wearer's action of speaking a command, with a visible button alternative | **Discarded immediately** after matching; never logged or stored by our code | Nobody (our code). The platform's own ASR processing is governed by Snap's terms; whether recognition runs on the device or on Snap's service is confirmed in Milestone 05 (Verify: CLAD `specs-asr` skill `[S40]`) and the notice wording below is adjusted if needed |
| Commit author name and email | Git | Yes | Repository history | Team members' own choice | Life of the repo | Public. Use GitHub no-reply emails |
| Faces or voices in the video | Recording | Yes, if present | Presentation | Consent of team members who appear | Life of the video | Public. Default video has narration only and shows no people |

### 3.2 v1 (school deployment, optional class sync)

| Data | Purpose | Legal basis (DPDP) | Retention | Who sees it |
|---|---|---|---|---|
| Teacher name, school email (from school identity provider) | Sign-in, class ownership | Consent at sign-up, or the school's lawful basis where the school is the data fiduciary | While the teacher account is active, then erased within 30 days | The teacher, school admin |
| Class code, class name | Join a class | Teacher's consent | Until the class is deleted | Teacher, students in the class |
| Student pseudonymous id (random, no name) and optional display nickname | Show class results without names | Verifiable parental consent for under-18s (DPDP s.9), collected by the school | End of the academic term plus 30 days | Teacher; the student sees only their own row |
| Challenge results (challenge id, stars, time) | Learning feedback | As above | As above | Teacher, the student |
| Parental consent record (who consented, when, method, for which student id) | Proof of consent | Legal obligation | As long as the student data exists, plus the period the school's policy or law requires | School admin |
| Service logs (time, endpoint, status, pseudonymous id) | Security and debugging | Legitimate use for security, and log retention required by the DPDP Rules and, if applicable, CERT-In | As required by law (PRIVACY_DPDP §5); no longer | Engineering on-call |
| Explainer request (enum + number tuple) | Generate the badge text | Not personal data | Not stored | LLM provider via Remote Service Gateway (no identifier attached) |

Not collected in v1 either: camera images, audio recordings, location, contacts, precise age (only an under-18 flag held by the school), any advertising identifier.

## 4. Notice text

### 4.1 In-lens notice (MVP)

Shown as one line of white text (`#FFFFFF`, ≥ 28 pt) under the "Calibrate Tabletop (Stand-In)" button and repeated in the Control Deck help:

> **Privacy:** This lab uses no camera images and saves nothing. Voice is optional; every voice command has a button.

### 4.2 Full notice (README and Devpost description, MVP)

> EigenField CymaticForge runs entirely in the Lens. It does not read camera images, record video or audio, identify people, or send data over the internet. Your puck positions, frequency and stars exist only while the Lens is open. If you use a voice command, the Lens receives the recognised text, matches it to one of five commands, and discards it; speech recognition itself is provided by the Snap platform under Snap's terms. Every voice command has an on-screen button, so you never need to speak.

### 4.3 v1 notice (shown to teachers and, through the school, to parents)

Plain language, itemised as the DPDP Rules require for notices (what, why, how to withdraw, how to complain), and available in English and the school's language of instruction:

> **What we collect:** a random student id, an optional nickname, and challenge results (which challenge, how many stars, how long). Teachers: name and school email.
> **Why:** to show a teacher how the class is doing on each physics challenge.
> **What we never collect:** camera images, audio recordings, location, real names of students.
> **How long:** until the end of the term plus 30 days, then erased.
> **Your choices:** a parent can withdraw consent at any time from the school's consent page or by writing to the grievance contact; withdrawal stops processing and erases the student's results. You can also ask to see, correct or erase the data, and you can complain to the Data Protection Board of India.
> **Contact:** the grievance officer named on the school's EigenField page.

## 5. Children's data

| Scope | Approach |
|---|---|
| MVP | No personal data is processed, so no age check is needed. The Lens has no ads, no profiling, no tracking, and no social features |
| v1 schools | Students under 18 are children under the DPDP Act. Processing needs verifiable consent of a parent or lawful guardian (s.9(1)); no tracking, behavioural monitoring or targeted advertising directed at children (s.9(3)); no processing likely to harm a child's well-being (s.9(2)). Default model: the **school is the data fiduciary** and collects parental consent; EigenField is its **data processor** under a written contract. The DPDP Rules list conditional exemptions for educational institutions; v1 does not rely on them without legal review. Details and dates: PRIVACY_DPDP §4 |
| v1 outside India | US schools: COPPA and FERPA review before launch. EU schools: GDPR Article 8 and a data processing agreement. Only if v1 goes to those markets ([COMPLIANCE](COMPLIANCE.md)) |

## 6. Data principal rights (v1)

The MVP holds no personal data, so there is nothing to access, correct or erase; closing the Lens clears all state. For v1:

| Right (DPDP Act) | How it works in v1 | Target response |
|---|---|---|
| Information about processing (s.11) | Teacher dashboard and parent request form show what is held for a student id | 7 days |
| Correction, completion, updating, erasure (s.12) | Teacher can edit a nickname; school admin can erase a student or a whole class | Erasure executed within 7 days, backups expire within 30 days |
| Withdraw consent (s.6(4)), as easy as giving it | Same consent page used to give consent; one action | Processing stops immediately on receipt |
| Grievance redressal (s.13) | Grievance contact published on the school page; acknowledgement on receipt | Resolve within 7 days; never later than the period set by the DPDP Rules (PRIVACY_DPDP §5) |
| Nominate (s.14) | Parent may nominate another adult in the consent form | Recorded with the consent |

## 7. DPIA summary

| Item | MVP | v1 |
|---|---|---|
| Is a DPIA legally required? | No: no personal data is processed by our code | Not required by law unless EigenField is notified as a Significant Data Fiduciary (unlikely at this scale), but **done anyway** because the users are children |
| Processing described | Simulation state in session memory; transcript matched and discarded | Pseudonymous class results, teacher accounts, consent records, logs |
| Necessity and proportionality | Every field in `E-01`..`E-05` is needed to draw the lab; nothing else is read | No names for students; results only; term-length retention |
| Main risks to people | Bystander speech triggering a command (no data kept); personal info appearing in the video | Re-identification of a student from nickname plus class; breach of class results; over-retention; consent not verifiable |
| Measures | No camera, no network, no storage; pre-upload video review | Random ids; nickname rules (no full names, filtered); encryption; role checks; scheduled erasure; consent record per student; breach runbook |
| Residual risk | Low | Low after measures; reviewed before each school pilot |
| Sign-off | Product & Video Lead, 2026-11-24 | Before the first pilot, by the privacy owner and the school |

## 8. Cross-border transfer

The MVP transfers nothing. In v1, class-sync data for Indian schools is hosted in an Indian cloud region by default, because school contracts often ask for it. The DPDP Act allows transfers outside India except to countries the government restricts by notification (s.16); the list is checked at deployment time. Explainer requests carry no personal data, so the provider's location does not change the privacy analysis.

## 9. Privacy by design checklist

| Principle | Design choice |
|---|---|
| Collect only what is needed | The lab needs positions and frequencies; it reads nothing else |
| Process locally | All physics in `libs/eigenfield-core` inside the Lens; no network in the MVP |
| No silent sensors | No camera frames; voice is optional and always has a button twin (`R-05`) |
| Short retention | Session memory only (MVP); term plus 30 days (v1) |
| Pseudonymise | v1 student ids are random; nicknames are optional |
| Transparency | One-line in-lens notice; full notice in README and Devpost description |
| Safe defaults | v1 explainer LLM and class sync are off by default |
| Verifiable | CI privacy gate; Milestone 09 audit; this document reviewed before any v1 capability ships |
