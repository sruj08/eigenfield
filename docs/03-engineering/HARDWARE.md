# Hardware: Target Devices and the Optional Physical Validation Rig
> Project: EigenField CymaticForge Sandbox · Owner: Computational Physics & Procedural Shader Lead (ROLE-B) · Status: Approved v2.0 · Last updated: 2026-11-24
> Related: [PROJECT_BRIEF](../00-overview/PROJECT_BRIEF.md) · [PERFORMANCE](PERFORMANCE.md) · [FRONTEND](FRONTEND.md) · [Science Ledger](../../.planning/SCIENCE_CONSTANTS.json) · [COMPLIANCE](../06-security-compliance/COMPLIANCE.md) · PROCUREMENT

## 1. Summary

| Item | MVP (hackathon) | v1 (production) |
|---|---|---|
| Hardware needed to build and judge | A laptop that runs Lens Studio. Judges watch a Preview video `[S321]`; nobody needs SPECS `[S11]` | SPECS glasses for classroom use |
| Hardware we build or sell | None | None (the Lens runs on Snap's device) |
| Physical validation rig | Optional, not needed for submission | Optional instructor kit to compare the model with a real plate (Section 4) |
| Firmware | None | None |
| BIS certification | Not needed (Section 5) | Only if a rig kit were ever sold |

## 2. Target devices

### 2.1 Published facts

| Device | Fact | Source |
|---|---|---|
| SPECS (consumer, 2026) | 51° diagonal field of view | `[S324]` `[S343]` |
| SPECS (consumer, 2026) | 7 ms motion-to-photon latency; 132 g | `[S324]` |
| SPECS (consumer, 2026) | Native refresh rate and resolution: **not published by Snap** | `[S343]` |
| Spectacles 5 (2024 developer kit) | 46° diagonal field of view (figure carried from v1.0 of this bible; no v2.0 source re-checked it) | carried from v1.0 |
| Any SPECS Lens | Should hold 45 FPS, about 22 ms per frame | `[S323]` |
| Hand input | IK selects the closest interactable within a ~1.5 cm fingertip tolerance | `[S28]` |

We do not quote a refresh rate, display brightness, battery life or thermal limit, because Snap has not published them. Performance work targets the documented 45 FPS Lens requirement ([PERFORMANCE](PERFORMANCE.md)).

### 2.2 The field-of-view envelope (explained once)

Snap's design rules say the view is "about 37° tall by 32° wide" `[S10]`. The usable-area table in the same document gives heights and widths at four distances that imply a window wider than it is tall. The ledger converts that table to angles:

| Distance | Implied tall | Implied wide |
|---|---|---|
| 35 cm | 21.04° | 37.85° |
| 55 cm | 23.62° | 38.12° |
| 110 cm | 27.09° | 38.58° |
| 160 cm | 26.38° | 38.58° |

The two readings disagree on which axis is larger. EigenField designs to their intersection: **32° wide × 26° tall** (ledger `fov.design_envelope`). Out-of-view cues fire at ±16° horizontal and ±13° vertical. The envelope's diagonal is about 40.4° (derived: 2·atan√(tan²16° + tan²13°)), smaller than both the 46° developer-kit and 51° consumer figures. It sits inside both readings of the developer-kit window by construction; for consumer SPECS it is very likely conservative, but Snap has not published that device's aspect ratio, so the envelope remains the design target.

### 2.3 What fits

| Region | Size | Angular extent at the bench (101.24 cm, pitch −20.22°) | Fits envelope with 2° margin |
|---|---|---|---|
| Field region | 40 × 30 cm | 25.85° × 5.98° | Yes |
| Chladni plate | 24 × 24 cm | 15.19° × 4.75° | Yes |
| Stand-in desk | 80 × 60 cm | 57.38° × 12.66° | No, by design: it is the surface, not the content |

The widest 4:3 region that fits is 45.5 cm. The bench centre is beyond seated arm reach (~70 cm), so on device pucks are moved with far-field ray pinch while the hand rests low; in Preview the mouse drives IK's `MouseInteractor` (correction C13).

### 2.4 Display and input consequences

- **Additive optics:** `#000000` renders transparent; every palette colour has a channel ≥ 128 so it stays visible over a bright desk (`R-02`).
- **Lit area is the comfort and power lever.** Dark pixels emit nothing on an additive display, so EigenField lights thin ribbons, nodal lines and grains rather than filled panels, and keeps content ≤ 40% of the view (`F-07`). We make no battery-saving percentage claim.
- **Audio:** stems play with `Audio.PlaybackMode.LowLatency`, set in `OnStartEvent` `[S28]`.
- **Shoulder load:** with the hand resting low the model estimate is 10.1% MVC versus 36.9% MVC for an arm raised to eye level (male reference; female 8.8% vs 32.5%), from de Leva segment data and the Consumed Endurance torque model `[S325]` `[S328]`. These are model estimates, not measurements; the "unbounded endurance below 15% MVC" assumption is contested `[S326]`.

## 3. Development hardware

| Item | Minimum | Notes |
|---|---|---|
| Laptop | Windows 11 or macOS that runs Lens Studio 5.25+ (5.23.2 fallback) | See [ENVIRONMENT_SETUP](ENVIRONMENT_SETUP.md). Preview frame rate on a laptop says nothing about device frame rate |
| Microphone | Optional | Voice may not work in Preview; every command has a button `[S11]` |
| SPECS glasses | Not required | Needed only for the v1 on-device performance pass |

---

## 4. Optional physical validation rig

### 4.1 Purpose

The Chladni Plate instrument models the 240 mm × 240 mm × 1 mm aluminium plate of Tuan et al. (2015) using their measured dispersion, f = C k² with C = 0.222 m²/s `[S329]`. A rig built to the same specification lets an instructor (persona P2) or the team check that the patterns and frequencies on screen behave like a real plate. The ledger warns that a real driven plate shows frequency shifts and mode mixing, so **expect differences above 10%**; the rig tests the model's honesty labels, not a claim of exact agreement.

### 4.2 Setup (block diagram)

```mermaid
flowchart LR
    FG["Function generator<br/>(or laptop tone generator)"] --> AMP["Audio power amplifier"]
    AMP --> EX["Mechanical exciter<br/>(vibration generator)"]
    EX -->|"bolt through plate centre"| PL["Aluminium plate<br/>240 × 240 × 1 mm"]
    SAND["0.3 mm silica sand"] --> PL
    PL --> CAM["Phone camera on tripod<br/>(top view)"]
    LAP["Laptop: Lens Studio Preview<br/>Chladni Plate at the same frequency"] -.side-by-side comparison.- CAM
```

1. Bolt the plate at its centre to the exciter shaft, as in Tuan et al. `[S329]`. Put the exciter and plate in a tray to catch sand.
2. Sprinkle a thin, even layer of 0.3 mm silica sand. Heavy grains collect on nodal lines; very fine powder would collect at antinodes because of air currents `[S330]`, which is why the rig uses sand and the model is a heavy-grain model.
3. Sweep the generator from 100 Hz to 2,000 Hz slowly. At each frequency where a stable pattern forms, record the generator frequency, photograph the plate, and count nodal lines in each direction.
4. Set the Lens to the nearest model mode and photograph it from the same angle.
5. Fill in the comparison table below.

### 4.3 What to compare

| Model mode | Model frequency (ledger) | Rig frequency | Nodal-line topology matches? | Difference |
|---|---|---|---|---|
| (1,2) | 190.2 Hz | measured | yes / no | % |
| (1,3) | 380.4 Hz | measured | yes / no | % |
| (2,3) | 494.5 Hz | measured | yes / no | % |
| (1,4) | 646.7 Hz | measured | yes / no | % |
| (1,5) | 989.0 Hz | measured | yes / no | % |

Compare topology and the trend of frequency with n² + m² rather than exact hertz. One known model limitation: the displayed modes use the antisymmetric combination W = cos(nπu)cos(mπv) − cos(mπu)cos(nπv), which is exactly zero at the plate centre (u = v = 0.5) for every n ≠ m. A centre-driven plate therefore couples to these patterns only through imperfections; the rig may show the symmetric partner (the "+" combination) or a mixed pattern near the same frequency. In the ideal model both combinations share the same frequency, so the frequency comparison stays meaningful even when the pattern differs.

### 4.4 Bill of materials (₹ estimates)

All prices below are **planning estimates, not quotes**, for parts bought retail in India in late 2026 (Owner: ROLE-B; refresh only if the rig is actually built). Sourcing and purchase rules are in PROCUREMENT.

| Part | Specification | Low estimate (₹) | High estimate (₹) | Notes |
|---|---|---|---|---|
| Aluminium plate | 240 × 240 × 1 mm, deburred, centre hole for the exciter bolt | 400 | 800 | Matches `[S329]` |
| Mechanical exciter | Speaker-based exciter with bolt coupler (low) or educational vibration generator (high) | 1,500 | 15,000 | Must reach 2,000 Hz |
| Signal source | Laptop tone-generator app (low) or bench function generator (high) | 0 | 12,000 | Frequency readout to 0.1 Hz preferred |
| Audio amplifier | Class-D board with matching DC supply | 1,200 | 2,500 | Use a certified supply (Section 5) |
| Sand | 0.3 mm washed silica sand, 1 kg | 150 | 400 | Washed sand limits fine dust |
| Fixings and tray | Bolt, nuts, washers, rubber feet, plastic tray | 200 | 500 | |
| Camera mount | Phone tripod with top-down arm | 500 | 1,000 | |
| Hearing protection | Ear muffs | 300 | 800 | A ringing plate in this band is loud |
| **Total** | | **4,250** | **33,000** | |

### 4.5 Safety

- Wear hearing protection during sweeps; keep sessions short.
- Use washed sand, keep it in the tray, and clean up with a damp cloth rather than dry sweeping, to avoid fine silica dust.
- Keep the amplifier volume low when changing frequency; resonances jump in amplitude.

## 5. Firmware and BIS

- **Firmware:** none. The rig has no microcontroller, and the Lens runs on Snap's device.
- **BIS:** no BIS certification is needed for the MVP. The project ships software only, and the optional rig is assembled from off-the-shelf parts for in-house checks. If a rig kit were ever sold, its power supply and amplifier would need a compliance review against BIS requirements before sale; that path, if chosen, gets an owner and date in [COMPLIANCE](../06-security-compliance/COMPLIANCE.md).
