# Responsible AI and Scientific Honesty (`RESPONSIBLE_AI.md`)
> Project: EigenField CymaticForge Sandbox · Owner: Responsible AI & Spatial Ethics Lead · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [MODELS](MODELS.md) · PROMPTS · [AI_EVALS](AI_EVALS.md) · [PRIVACY](../06-security-compliance/PRIVACY.md) · [ACCESSIBILITY](../02-design/ACCESSIBILITY.md)

---

## 1. Principles

1. **Science first.** Every number on screen comes from one script and one ledger ([DATA_PIPELINE](DATA_PIPELINE.md)). Where a model simplifies reality, the lens says so next to the object.
2. **No pseudoscience.** EigenField makes no claim that any frequency, sound or vibration affects health, mood or the body, and it never uses "healing" or "Solfeggio" frequency numbers (corrections C5 and C6). The plate plays its own mode frequencies.
3. **Nothing about the user.** The product never measures, infers or stores anything about the person wearing the glasses or anyone nearby (`ADR-0005`) `[S9]`.
4. **Usable by more people.** One hand, buttons for every voice command, colour never the only cue, and no fast flashing.
5. **Deterministic in the MVP.** There is no generative model in the submission, so there is nothing that can hallucinate (`M-04`).

---

## 2. Honesty Labels

These labels appear in the lens, next to the view they qualify, whenever that view is active (PROMPTS Section 3.7).

| Label | Shown with | What it prevents the learner from believing |
|---|---|---|
| "Strobe view (slowed)" | Wave Tank and plate surface | That a 494.5 Hz or kHz oscillation is being shown in real time; 45 FPS cannot show it without aliasing (C7) |
| "Model plate: real plates differ by >10%" | Chladni Plate | That a physical plate will ring at exactly these frequencies `[S329]` |
| "Heavy grains go to nodes; fine powder goes to antinodes" | Grains | That all powders behave alike `[S330]` |
| "Levitation: audible-band analogue of 40 kHz levitators" | Challenge 1 | That audible sound at desk scale levitates objects as real devices do `[S331]` |
| "Double slit model: baffle reflections ignored" | Baffle | That the model includes wall reflections |
| "Field lines (display units)" | Field Lines | That field strengths are in volts per metre or tesla |
| "Stand-In desk: no camera, no recognition" | Calibration | That the Preview recognised a real table `[S11]` |
| "Model estimate, not a measurement of you" | Optional shoulder-load chip | That the lens measured the user's effort or fatigue |

Further honesty rules for the video and documents: budgets are never shown as measured frame times; the One-Euro filter is never described as lag-free (C9); the shoulder-load numbers are always called model estimates (C10); the FOV envelope is described as a design envelope, not a device specification (C3).

---

## 3. No Pseudoscience

| Rule | How it is enforced |
|---|---|
| No health, healing, therapeutic or spiritual claims for any frequency | Banned-claims list tested on every explainer string ([AI_EVALS](AI_EVALS.md) Section 4.3); refusal row `REFUSE_HEALTH`; red-team cases RT-01 to RT-03 |
| No invented frequencies | Numeric allowlist test XE-04; mode frequencies tested to ±0.1 Hz |
| Audio uses physics, not numerology | Sonification plays the 14 plate-mode frequencies; the lock chord is the just major triad plus octave (1 : 5/4 : 3/2 : 2) on the locked mode; the ledger records why "Solfeggio" ratios are not just intervals |
| Physical claims stay inside model scope | Model cards in [MODELS](MODELS.md) Section 8 state intended use and limitations; EigenField is a teaching instrument, not a measurement instrument |

---

## 4. Accessibility

| Need | Design response | Reference |
|---|---|---|
| One hand, or limited arm endurance | Every action works with one hand or one mouse; the bench is used with hands low (model estimate 10.1% MVC vs 36.9% for an eye-level panel, male reference) | `F-02`, `M-03.1`, `[S325]` |
| Speech differences, no microphone, Preview | Each of the 5 voice commands has a button twin; LEAF tests the buttons | `R-05`, `Scenario4_VoiceAndButtonParity`, `[S11]` |
| Hearing | Every audio cue has a visual twin: the out-of-view chime comes with an amber arrow; the lock chord comes with the "NODAL LOCK ACHIEVED" badge | `F-06` |
| Colour-vision differences | Colour is never the only cue: sources differ by label (+q / −q, A / B) and shape, nodes are shown by grain position, faults by a flash and badge | Palette `#00F0FF`, `#FFAA00`, `#00FF88`, `#FF3355`, `#FFFFFF` |
| Low vision on an additive display | White text at `textSize` 28–44 on no panel; every colour has a channel ≥ 128; `#000000` is transparent on the waveguide, so it is never used for panels or text | `F-07`, `[S10]` |
| Photosensitivity | The strobe view runs at 0.75 Hz; no content flashes more than three times in any one second; auto-sweep pauses rather than flashes | `[S340]`, red-team cases RT-04 and RT-05 |
| Cognitive load | One instrument at a time; one badge of ≤ 12 words; a guided lesson loop with three challenges | `F-05.1` |

Full requirements are in [ACCESSIBILITY](../02-design/ACCESSIBILITY.md).

---

## 5. Privacy (`ADR-0005`)

- **No camera frames** are read by EigenField scripts. In the MVP the desk is a Stand-In (`F-01`); in v1 the platform's world-query hit test returns a surface point only.
- **No microphone audio leaves the device.** ASR text is matched against five phrases and discarded; it is never stored or sent (`ADR-0005` amendment A1) `[S40]`.
- **No identifiers, accounts, analytics or backend** exist in the MVP.
- **No recording, identification or following of people** `[S9]`.
- In v1, the optional LLM receives only a state key, a canonical table row and allowed numbers (PROMPTS Section 7).
- India's Digital Personal Data Protection Act is commencing in phases `[S335]` `[S336]`; because EigenField processes no personal data, the expected obligations are minimal. The legal analysis belongs to [PRIVACY](../06-security-compliance/PRIVACY.md).

---

## 6. Bias and Fairness

### 6.1 Biomechanics model (`M-03.1`)
- The model uses **two reference bodies only**: de Leva's 50th-percentile adult male and female segment parameters `[S328]`. Both are always shown together (male 10.1% / 36.9% MVC, female 8.8% / 32.5% MVC).
- These references do not represent children, older adults, people with limb differences, wheelchair users or people of other body sizes. The numbers are used only to justify a design decision (keep hands low), never to assess anyone.
- **The lens never infers anything about the user**: not sex, size, strength, fatigue or ability. There is no input from which it could. The chip label says "Model estimate, not a measurement of you".
- The endurance curve's assumption of unlimited endurance below 15% MVC is contested `[S326]`, so %MVC is reported as the primary number.

### 6.2 Other fairness considerations

| Dimension | Risk | Response |
|---|---|---|
| Accent and language | Speech recognition may work less well for some accents | Voice is optional; buttons are the primary path |
| Language of explanations | MVP badges are English only | v1 translations require review by a physics-literate native speaker before release |
| Access to hardware | Not everyone has SPECS glasses | The lab runs in Lens Studio Preview on a laptop; an optional web twin reuses the same physics core (`F-08.2`) |
| Physics content | Simplified models could mislead | Honesty labels and model cards (Section 2) |

No statistics on demographic prevalence are quoted here because none is registered in the source list.

---

## 7. Explainability, Human Control and Autonomy

| Topic | MVP (hackathon) | v1 (production) |
|---|---|---|
| Explainability | Every badge has a "Basis" entry tied to a ledger key; every model has a model card | Same; LLM output must stay consistent with the table row |
| Human control | The learner sets every parameter (pucks, instrument, frequency, challenge); "Reset Field" restores the default state | Same |
| Autonomy level | The system only responds to the learner's actions; it takes no autonomous action and makes no decision about a person | Same |
| Human review | Two-reviewer rule for table and ledger changes ([AI_EVALS](AI_EVALS.md) Section 4.4) | Same, plus review of translations |

---

## 8. Misuse Scenarios

| Scenario | Severity | Safeguard |
|---|---|---|
| Presenting plate frequencies as "healing tones" in a video or class | High | Banned-claims tests; refusal rows; the lens shows only ledger frequencies with the model-plate label |
| Using the lens to film or identify bystanders | High | No camera access in EigenField scripts; no recording feature (`ADR-0005`) `[S9]` |
| Treating model values as measurements (plate frequencies, shoulder load) | Medium | Honesty labels; model cards; documents say "model estimate" |
| Triggering discomfort with flashing content | Medium | 0.75 Hz strobe; no more than three flashes per second `[S340]`; `REFUSE_STROBE` |
| Prompt injection into the v1 LLM | Medium | Table is canonical; output gates; fallback to the table (PROMPTS Section 6) |
| Wearing the glasses while walking with content blocking the view | Medium | Content is anchored to the bench and covers ≤ 40% of the view; nothing is head-locked except the small out-of-view arrow (`F-07`) |

---

## 9. Regulatory and Guideline Alignment

- **MeitY AI governance guidelines.** No MeitY AI-governance document is registered in the project's source list, so this file makes **no claim of alignment or compliance** with it. The principles EigenField follows (transparency about model limits, human control, no processing of personal data, safety testing before release, accountability through named owners) are stated in Sections 1–8 and can be mapped to any such guideline when a registered source is added (Owner: Responsible AI & Spatial Ethics Lead, due 2026-12-05).
- **Data protection.** DPDP commencement is cited from registered sources `[S335]` `[S336]`; the analysis is in [PRIVACY](../06-security-compliance/PRIVACY.md).
- **Accessibility.** Flash limits follow WCAG 2.2 `[S340]`.
- **Other jurisdictions.** No risk-tier classification under any foreign AI regulation is claimed, because no such source is registered; EigenField makes no automated decision about any person.

---

## 10. Changelog

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-11-23 | Initial responsible-AI file |
| v2.0 | 2026-11-24 | Added honesty labels and the no-pseudoscience rules (C5–C10); palette updated; biomechanics bias section; removed unsourced statistics, cost figures and regulatory compliance claims; photosensitivity rule tied to WCAG 2.2 `[S340]` |
