#!/usr/bin/env python3
"""EigenField CymaticForge - Science Ledger generator and verifier.

Computes every physical, geometric, biomechanical and timing constant referenced
by the solver and design docs, asserts the invariants the system depends on,
and writes the results to .planning/SCIENCE_CONSTANTS.json.

Run:  python -B scripts/verify_science.py            (exit 0 = every assertion holds)
      python -B scripts/verify_science.py --quiet    (JSON only, no table)

Dependencies: Python >= 3.10, NumPy >= 1.24. Fully deterministic (seeded RNG).
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True

import numpy as np  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".planning" / "SCIENCE_CONSTANTS.json"

FAILURES: list[str] = []


def check(cond: bool, label: str) -> bool:
    if not cond:
        FAILURES.append(label)
    return cond


# ---------------------------------------------------------------------------
# 1. Display geometry: FOV envelope and layout fit
# ---------------------------------------------------------------------------
# Snap's design rules [S10] state "about 37 deg tall by 32 deg wide", but the
# usable-area table in the same document (height x width at distance) implies a
# wider-than-tall window. We design to the intersection of both readings.
USABLE_TABLE_CM = {35: (13, 24), 55: (23, 38), 110: (53, 77), 160: (75, 112)}


def full_angle_deg(size_cm: float, dist_cm: float) -> float:
    return math.degrees(2.0 * math.atan(size_cm / (2.0 * dist_cm)))


def fov_section() -> dict:
    implied = {
        str(d): {
            "tall_deg": round(full_angle_deg(h, d), 2),
            "wide_deg": round(full_angle_deg(w, d), 2),
        }
        for d, (h, w) in USABLE_TABLE_CM.items()
    }
    min_tall_from_table = min(v["tall_deg"] for k, v in implied.items() if int(k) >= 55)
    envelope = {
        "horizontal_deg": 32.0,  # min(32 stated wide, ~38 implied wide)
        "vertical_deg": 26.0,  # min(37 stated tall, ~23.6-27 implied tall) rounded with 55-160 cm rows
        "rule": "design envelope = intersection of the stated (37 tall x 32 wide) and table-implied (~26 tall x ~38 wide) windows",
    }
    check(envelope["vertical_deg"] <= 37.0 and envelope["horizontal_deg"] <= 32.0, "FOV envelope inside stated window")
    check(abs(min_tall_from_table - 23.6) < 1.0, "table-implied vertical angle recomputed")
    return {"usable_table_implied_angles": implied, "design_envelope": envelope}


ANCHOR = np.array([0.0, -35.0, -95.0])  # bench centre, world cm, camera at origin


def camera_basis(target: np.ndarray):
    f = target / np.linalg.norm(target)
    r = np.cross(f, np.array([0.0, 1.0, 0.0]))
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return f, r, u


def angular_extent(points: np.ndarray, target: np.ndarray = ANCHOR) -> tuple[float, float]:
    f, r, u = camera_basis(target)
    h = np.degrees(np.arctan2(points @ r, points @ f))
    v = np.degrees(np.arctan2(points @ u, points @ f))
    return float(h.max() - h.min()), float(v.max() - v.min())


def rect_on_bench(width: float, depth: float, centre: np.ndarray = ANCHOR, n: int = 41) -> np.ndarray:
    xs = np.linspace(-width / 2, width / 2, n)
    zs = np.linspace(-depth / 2, depth / 2, n)
    edge = [(x, zs[0]) for x in xs] + [(x, zs[-1]) for x in xs] + [(xs[0], z) for z in zs] + [(xs[-1], z) for z in zs]
    return np.array([[centre[0] + x, centre[1], centre[2] + z] for x, z in edge])


def layout_section(envelope: dict) -> dict:
    H, V = envelope["horizontal_deg"], envelope["vertical_deg"]
    margin = 2.0
    out = {}
    items = {
        "virtual_desk_80x60": (80.0, 60.0, False),
        "active_field_region_40x30": (40.0, 30.0, True),
        "chladni_plate_24x24": (24.0, 24.0, True),
    }
    for name, (w, d, must_fit) in items.items():
        h_ext, v_ext = angular_extent(rect_on_bench(w, d))
        fits = h_ext <= H - margin and v_ext <= V - margin
        out[name] = {"width_cm": w, "depth_cm": d, "h_extent_deg": round(h_ext, 2), "v_extent_deg": round(v_ext, 2), "fits_envelope_with_2deg_margin": fits}
        if must_fit:
            check(fits, f"{name} fits the FOV envelope")
    check(not out["virtual_desk_80x60"]["fits_envelope_with_2deg_margin"], "80x60 desk is correctly reported as larger than the view")
    # widest active region (4:3) that fits
    best = 0.0
    for w in np.arange(20.0, 70.0, 0.5):
        h_ext, v_ext = angular_extent(rect_on_bench(w, w * 0.75))
        if h_ext <= H - margin and v_ext <= V - margin:
            best = float(w)
    out["max_4x3_region_width_cm"] = best
    check(best >= 40.0, "40 cm field region is within the maximum fitting width")
    gaze = ANCHOR / np.linalg.norm(ANCHOR)
    out["gaze_pitch_deg"] = round(math.degrees(math.asin(gaze[1])), 2)
    out["viewing_distance_cm"] = round(float(np.linalg.norm(ANCHOR)), 2)
    deck = np.array([0.0, -28.0, -78.0])
    f, r, u = camera_basis(ANCHOR)
    out["calibrate_button_offset_from_gaze_deg"] = {
        "h": round(math.degrees(math.atan2(deck @ r, deck @ f)), 2),
        "v": round(math.degrees(math.atan2(deck @ u, deck @ f)), 2),
    }
    check(abs(out["calibrate_button_offset_from_gaze_deg"]["v"]) < V / 2, "pre-calibration Calibrate button inside vertical envelope")
    # Control deck lies on the desk in front of the field, tilted 20 deg toward the viewer.
    # Local frame = bench frame (origin at ANCHOR, +z toward the viewer). Its far (top) edge must
    # stay under every sightline from the eye to the field region's near edge (local z = +15).
    eye_local = -ANCHOR  # (0, 35, 95)
    deck_near_z, deck_depth, deck_tilt = 30.0, 7.0, math.radians(20.0)
    top_z = deck_near_z - deck_depth * math.cos(deck_tilt)
    top_y = deck_depth * math.sin(deck_tilt)
    t = (eye_local[2] - top_z) / (eye_local[2] - 15.0)
    sightline_y = eye_local[1] * (1.0 - t)
    deck_centre_local = np.array([0.0, top_y / 2, deck_near_z - deck_depth * math.cos(deck_tilt) / 2])
    deck_centre_world = ANCHOR + deck_centre_local
    out["control_deck"] = {
        "local_centre_cm": [round(float(c), 2) for c in deck_centre_local],
        "world_centre_cm": [round(float(c), 2) for c in deck_centre_world],
        "size_cm": [36.0, deck_depth],
        "tilt_toward_viewer_deg": 20.0,
        "top_edge_height_cm": round(top_y, 2),
        "sightline_height_at_top_edge_cm": round(float(sightline_y), 2),
        "occludes_field": bool(top_y >= sightline_y),
        "distance_from_eye_cm": round(float(np.linalg.norm(deck_centre_world)), 1),
    }
    check(not out["control_deck"]["occludes_field"], "control deck never occludes the field region")
    gaze_pitch = math.degrees(math.asin(gaze[1]))
    deck_pitch = math.degrees(math.atan2(deck_centre_world[1], -deck_centre_world[2]))
    out["control_deck"]["angle_below_gaze_deg"] = round(gaze_pitch - deck_pitch, 2)
    check(abs(gaze_pitch - deck_pitch) < V / 2, "control deck visible while looking at the field")
    out["out_of_fov_thresholds_deg"] = {"h": H / 2, "v": V / 2}
    out["reach_note"] = "bench centre is ~101 cm from the eyes, beyond seated arm reach (~70 cm); pucks are manipulated with far-field ray pinch on device and mouse in Preview"
    return out


# ---------------------------------------------------------------------------
# 2. Chladni plate (Tuan et al. 2015 plate, Kirchhoff-Love dispersion f = C k^2)
# ---------------------------------------------------------------------------
PLATE_A_M = 0.240  # 240 mm square aluminium plate, 1 mm thick [Tuan 2015]
C_EMPIRICAL = 0.222  # m^2/s, fitted by Tuan et al. for d = 1 mm
E_AL, NU_AL, RHO_AL, D_AL = 69e9, 0.33, 2700.0, 1e-3
Q_FACTOR = 60.0
SLIDER_HZ = (100.0, 2000.0)


def c_theory() -> float:
    return math.sqrt(E_AL * D_AL**2 / (12.0 * RHO_AL * (1.0 - NU_AL**2))) / (2.0 * math.pi)


def f_mode(n: int, m: int, c: float = C_EMPIRICAL) -> float:
    return c * math.pi**2 * (n * n + m * m) / PLATE_A_M**2


def chladni_W(n: int, m: int, u, v):
    return np.cos(n * np.pi * u) * np.cos(m * np.pi * v) - np.cos(m * np.pi * u) * np.cos(n * np.pi * v)


def lorentz(f: float, f0: float, q: float = Q_FACTOR) -> float:
    r = f / f0
    return (1.0 / math.sqrt((1.0 - r * r) ** 2 + (r / q) ** 2)) / q


def chladni_section() -> dict:
    ct = c_theory()
    check(abs(ct - 0.246) < 0.002, "theoretical C reproduces Tuan's 0.246")
    modes = []
    for n in range(1, 7):
        for m in range(n + 1, 7):
            modes.append({"n": n, "m": m, "s": n * n + m * m, "f_hz": round(f_mode(n, m), 1), "f_theory_hz": round(f_mode(n, m, ct), 1)})
    modes.sort(key=lambda d: d["f_hz"])
    in_range = [md for md in modes if SLIDER_HZ[0] <= md["f_hz"] <= SLIDER_HZ[1]]
    check(len(modes) == 15 and len(in_range) == 14, "14 of 15 (n<m) modes inside 100-2000 Hz")
    hero = next(md for md in modes if (md["n"], md["m"]) == (2, 3))
    check(abs(hero["f_hz"] - 494.5) < 0.2, "(2,3) model frequency is 494.5 Hz")
    octave = next(md for md in modes if (md["n"], md["m"]) == (1, 5))
    check(abs(octave["f_hz"] - 2 * hero["f_hz"]) < 0.2, "(1,5) is exactly the octave of (2,3)")
    # resolvability of neighbouring modes at Q
    gaps = []
    for a, b in zip(in_range, in_range[1:]):
        bw = b["f_hz"] / Q_FACTOR
        gaps.append({"pair": f"({a['n']},{a['m']})-({b['n']},{b['m']})", "gap_hz": round(b["f_hz"] - a["f_hz"], 1), "half_power_bw_hz": round(bw, 1), "resolved": (b["f_hz"] - a["f_hz"]) > bw})
    check(all(g["resolved"] for g in gaps), "every neighbouring mode pair is resolved at Q=60")
    # identity checks
    uu, vv = np.meshgrid(np.linspace(0, 1, 101), np.linspace(0, 1, 101))
    check(float(np.abs(chladni_W(3, 3, uu, vv)).max()) < 1e-12, "W(n,n) vanishes identically, so n != m is required")
    check(float(np.abs(chladni_W(2, 3, uu, vv) + chladni_W(3, 2, uu, vv)).max()) < 1e-12, "W(n,m) = -W(m,n): same nodal set")
    check(float(np.abs(chladni_W(2, 3, uu, vv) + chladni_W(2, 3, vv, uu)).max()) < 1e-12, "W antisymmetric under u<->v, so the diagonal u=v is always nodal")
    # mesh resolution: 32x32 vertices over 24 cm
    spacing_cm = 24.0 / 31.0
    worst = max(in_range, key=lambda d: max(d["n"], d["m"]))
    half_wave_cm = 24.0 / max(worst["n"], worst["m"])
    samples_per_wavelength = 2 * half_wave_cm / spacing_cm
    check(samples_per_wavelength >= 8, "32x32 plate grid samples every in-range mode at >= 8 points per wavelength")
    return {
        "plate": {"side_cm": 24.0, "thickness_mm": 1.0, "material": "aluminium (E=69 GPa, nu=0.33, rho=2700 kg/m^3)", "source": "Tuan et al. 2015 [S329]"},
        "dispersion": {"law": "f = C k^2, k^2 = pi^2 (n^2+m^2)/a^2 (free-edge cosine basis)", "C_empirical_m2_per_s": C_EMPIRICAL, "C_theory_m2_per_s": round(ct, 4), "f_per_unit_s_hz": round(f_mode(1, 0), 3)},
        "Q": Q_FACTOR,
        "response": "A(f) = sum over modes of L(f; f_nm, Q) W_nm, L normalised to 1 at resonance",
        "modes_in_order": modes,
        "modes_in_slider_range": len(in_range),
        "hero_mode": hero,
        "octave_identity": "1^2+5^2 = 2(2^2+3^2) so f(1,5) = 2 f(2,3)",
        "neighbour_resolution": gaps,
        "grid": {"vertices": 32 * 32, "spacing_cm": round(spacing_cm, 3), "min_samples_per_wavelength": round(samples_per_wavelength, 1)},
        "model_caveat": "Ideal cosine-basis eigenfrequencies. Real driven plates show resonant-frequency shifts and mode mixing (Tuan 2015); expect >10% deviation from a physical plate.",
    }


# ---------------------------------------------------------------------------
# 3. Langevin nodal clustering (particles settle on |W| -> 0)
# ---------------------------------------------------------------------------
LANGEVIN = {"particles": 600, "dt_s": 1.0 / 60.0, "eta": 0.02, "sigma": 0.010, "delta": 0.10, "seconds": 6.0, "seed": 20261124}


def langevin_lock_fraction(n: int, m: int, amp: float, cfg: dict = LANGEVIN) -> float:
    rng = np.random.default_rng(cfg["seed"])
    p = rng.random((cfg["particles"], 2))
    steps = int(round(cfg["seconds"] / cfg["dt_s"]))
    dt, eta, sig = cfg["dt_s"], cfg["eta"], cfg["sigma"]
    for _ in range(steps):
        u, v = p[:, 0], p[:, 1]
        W = chladni_W(n, m, u, v)
        dWu = -n * np.pi * np.sin(n * np.pi * u) * np.cos(m * np.pi * v) + m * np.pi * np.sin(m * np.pi * u) * np.cos(n * np.pi * v)
        dWv = -m * np.pi * np.cos(n * np.pi * u) * np.sin(m * np.pi * v) + n * np.pi * np.cos(m * np.pi * u) * np.sin(n * np.pi * v)
        grad = np.stack([2 * W * dWu, 2 * W * dWv], axis=1) * amp * amp
        p = p - eta * grad * dt + sig * math.sqrt(dt) * rng.standard_normal(p.shape)
        p = np.abs(p)  # reflect at 0
        p = 1.0 - np.abs(1.0 - p)  # reflect at 1
    W = chladni_W(n, m, p[:, 0], p[:, 1])
    return float(np.mean(np.abs(W) < cfg["delta"]))


def langevin_section(hero_f: float) -> dict:
    uu, vv = np.meshgrid(np.linspace(0, 1, 801), np.linspace(0, 1, 801))
    baseline = float(np.mean(np.abs(chladni_W(2, 3, uu, vv)) < LANGEVIN["delta"]))
    on = langevin_lock_fraction(2, 3, 1.0)
    off_f = hero_f * 0.87
    off_amp = lorentz(off_f, hero_f)
    off = langevin_lock_fraction(2, 3, off_amp)
    check(on >= 0.92, f"on-resonance lock fraction {on:.3f} >= 0.92")
    check(off <= 0.40, f"off-resonance lock fraction {off:.3f} <= 0.40")
    check(baseline <= 0.25, "uniform baseline fraction is low, so a lock is a real signal")
    return {
        "params": LANGEVIN,
        "equation": "x_{t+dt} = x_t - eta * A(f)^2 * grad(W^2) * dt + sigma * sqrt(dt) * xi,  xi ~ N(0, I), reflecting walls",
        "lock_metric": "fraction of particles with |W(u,v)| < delta",
        "uniform_baseline_fraction": round(baseline, 3),
        "on_resonance_fraction_after_6s": round(on, 3),
        "off_resonance_test_hz": round(off_f, 1),
        "off_resonance_amplitude": round(off_amp, 4),
        "off_resonance_fraction_after_6s": round(off, 3),
        "physics_note": "Heavy grains (sand, 0.3 mm silica) collect on nodal lines; very fine powders (lycopodium) collect at antinodes because of air currents (Faraday 1831). We model heavy grains.",
    }


# ---------------------------------------------------------------------------
# 4. Acoustic wave tank in air (true scale) + challenges
# ---------------------------------------------------------------------------
C_AIR = 343.0  # m/s at 20 C
EPS_CM = 2.5  # Plummer softening


def lam_cm(f: float) -> float:
    return C_AIR / f * 100.0


def complex_field(src_xz: np.ndarray, phases: np.ndarray, pts: np.ndarray, k: float, height_cm: float = 0.0) -> np.ndarray:
    total = np.zeros(len(pts), dtype=complex)
    for (sx, sz), ph in zip(src_xz, phases):
        r = np.sqrt((pts[:, 0] - sx) ** 2 + (pts[:, 1] - sz) ** 2 + height_cm**2)
        total += np.exp(1j * (k * r + ph)) / np.sqrt(r * r + EPS_CM**2)
    return total


def tank_section() -> dict:
    tank_range = (1000.0, 8000.0)
    lam_min = lam_cm(tank_range[1])
    spacing = 40.0 / 63.0
    check(lam_min / spacing >= 6.0, "64x48 tank grid gives >= 6 samples per wavelength at 8 kHz")
    out = {
        "medium": "air, c = 343 m/s (20 C), true scale",
        "tank_slider_hz": tank_range,
        "plate_slider_hz": SLIDER_HZ,
        "wavelengths_cm": {str(int(f)): round(lam_cm(f), 2) for f in (100, 494.5, 1000, 1715, 3430, 8000)},
        "grid": {"vertices": 64 * 48, "region_cm": [40, 30], "spacing_cm": round(spacing, 3), "samples_per_wavelength_at_8khz": round(lam_min / spacing, 2)},
        "low_frequency_lesson": "below 1 kHz the air wavelength (>= 34.3 cm) is about as long as the 40 cm tank, so the tank band starts at 1 kHz; the plate band (100-2,000 Hz) shows why: at its hero mode the air wavelength is 69.4 cm",
    }

    # Challenge 1: levitation node at target (0, +3 cm above bench, 0); f = 1715 Hz
    f1 = 1715.0
    k1 = 2 * math.pi / lam_cm(f1)
    tgt = np.array([[0.0, 0.0]])

    def ratio(p1, p2, ph2):
        tot = complex_field(np.array([p1, p2]), np.array([0.0, ph2]), tgt, k1, 3.0)[0]
        a1 = abs(complex_field(np.array([p1]), np.array([0.0]), tgt, k1, 3.0)[0])
        a2 = abs(complex_field(np.array([p2]), np.array([0.0]), tgt, k1, 3.0)[0])
        return abs(tot) / (0.5 * (a1 + a2))

    sym_anti = ratio((-12.0, 0.0), (12.0, 0.0), math.pi)
    check(sym_anti < 1e-9, "symmetric antiphase pair gives an exact node")
    tol = 0.0
    for d in np.arange(0.0, 3.0, 0.01):
        if ratio((-12.0, 0.0), (12.0 + d, 0.0), math.pi) <= 0.25:
            tol = float(d)
        else:
            break
    check(tol >= 0.4, f"3-star placement tolerance {tol:.2f} cm >= 0.4 cm")
    sym_in = ratio((-12.0, 0.0), (12.0, 0.0), 0.0)
    check(sym_in > 1.9, "symmetric in-phase pair gives an antinode, not a node")
    out["challenge_1_levitation"] = {
        "frequency_hz": f1,
        "wavelength_cm": round(lam_cm(f1), 2),
        "target_world_cm": [0, -32, -95],
        "metric": "R = |p_total(target)| / mean(|p_1|, |p_2|)",
        "stars": {"1": "R <= 0.50", "2": "R <= 0.25", "3": "R <= 0.10 held for 1.0 s"},
        "symmetric_antiphase_R": round(sym_anti, 6),
        "symmetric_inphase_R": round(sym_in, 3),
        "two_star_lateral_tolerance_cm": round(tol, 2),
        "physics_note": "Small dense particles in a standing wave are pushed toward pressure nodes (Gor'kov potential). Real levitators use 40 kHz ultrasound (lambda = 8.6 mm); this is an audible-band analogue, labelled as such in the UI.",
    }

    # Challenge 2: double slit; f = 3430 Hz, lambda = 10 cm; slits at x = +/-6 cm on z = 0
    f2 = 3430.0
    lam2 = lam_cm(f2)
    k2 = 2 * math.pi / lam2
    slits = np.array([[-6.0, 0.0], [6.0, 0.0]])
    R, theta_t = 12.0, math.radians(20.0)
    collector = np.array([R * math.sin(theta_t), -R * math.cos(theta_t)])
    arc_t = np.radians(np.linspace(-60, 60, 241))
    arc = np.stack([R * np.sin(arc_t), -R * np.cos(arc_t)], axis=1)

    def score(src):
        rin = np.sqrt(((slits - src) ** 2).sum(axis=1))
        amp = 1.0 / np.sqrt(rin**2 + EPS_CM**2)
        ph = k2 * rin
        def field(pts):
            tot = np.zeros(len(pts), dtype=complex)
            for (sx, sz), a, p in zip(slits, amp, ph):
                r = np.sqrt((pts[:, 0] - sx) ** 2 + (pts[:, 1] - sz) ** 2)
                tot += a * np.exp(1j * (k2 * r + p)) / np.sqrt(r * r + EPS_CM**2)
            return np.abs(tot) ** 2
        return float(field(collector[None, :])[0] / field(arc).max())

    default_score = score(np.array([0.0, 10.0]))
    sols = [float(x) for x in np.arange(-19.0, 19.01, 0.25) if score(np.array([x, 10.0])) >= 0.8]
    check(default_score < 0.6, "default (centred) source does not already win Challenge 2")
    check(len(sols) > 0, "Challenge 2 has at least one winning source position on z = +10 cm")
    out["challenge_2_double_slit"] = {
        "frequency_hz": f2,
        "wavelength_cm": round(lam2, 2),
        "slit_centres_local_cm": slits.tolist(),
        "slit_separation_cm": 12.0,
        "collector_angle_deg": 20.0,
        "collector_radius_cm": R,
        "three_star_positions_count": sum(1 for x in np.arange(-19.0, 19.01, 0.25) if score(np.array([x, 10.0])) >= 0.95),
        "slit_width_cm": 3.0,
        "collector_local_cm": [round(collector[0], 2), round(collector[1], 2)],
        "metric": "S = I(collector) / max I on the R = 12 cm arc, theta in [-60, 60] deg",
        "stars": {"1": "S >= 0.60", "2": "S >= 0.80", "3": "S >= 0.95"},
        "default_source_score": round(default_score, 3),
        "winning_source_x_cm_on_z_plus10": [round(min(sols), 2), round(max(sols), 2)] if sols else [],
        "winning_positions_count": len(sols),
        "model": "Huygens-Fresnel: each slit is a secondary point source with the amplitude and phase of the incident wave; baffle reflections ignored (documented simplification)",
    }

    # Challenge 3 summary is produced by the Langevin section.
    return out


# ---------------------------------------------------------------------------
# 5. Field lines: curl/div identities and RK4 accuracy
# ---------------------------------------------------------------------------
def coulomb_E(p, charges):
    E = np.zeros(3)
    for q, c in charges:
        d = p - c
        E += q * d / (d @ d + EPS_CM**2) ** 1.5
    return E


def wire_B(p, currents):
    B = np.zeros(2)
    for i, c in currents:
        d = p - c
        B += i * np.array([-d[1], d[0]]) / (d @ d + EPS_CM**2)
    return B


def fields_section() -> dict:
    charges = [(1.0, np.array([-6.0, 0.0, 0.0])), (-1.0, np.array([6.0, 0.0, 0.0]))]
    h = 1e-3
    p = np.array([1.3, 0.7, -2.1])
    J = np.zeros((3, 3))
    for j in range(3):
        e = np.zeros(3)
        e[j] = h
        J[:, j] = (coulomb_E(p + e, charges) - coulomb_E(p - e, charges)) / (2 * h)
    curl = np.array([J[2, 1] - J[1, 2], J[0, 2] - J[2, 0], J[1, 0] - J[0, 1]])
    div_num = float(np.trace(J))
    div_an = sum(3 * q * EPS_CM**2 / (((p - c) @ (p - c)) + EPS_CM**2) ** 2.5 for q, c in charges)
    check(float(np.abs(curl).max()) < 1e-6, "softened Coulomb field is curl-free")
    check(abs(div_num - div_an) < 1e-5, "divergence matches 3 q eps^2/(r^2+eps^2)^(5/2)")

    # RK4 vs Euler on a wire field line (exact solution: circle)
    cur = [(1.0, np.array([0.0, 0.0]))]
    def step_rk4(x, hh):
        f = lambda y: wire_B(y, cur) / np.linalg.norm(wire_B(y, cur))
        k1 = f(x); k2 = f(x + hh / 2 * k1); k3 = f(x + hh / 2 * k2); k4 = f(x + hh * k3)
        return x + hh / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    def step_euler(x, hh):
        b = wire_B(x, cur)
        return x + hh * b / np.linalg.norm(b)
    xr = np.array([6.0, 0.0]); xe = xr.copy()
    for _ in range(24):
        xr = step_rk4(xr, 1.0); xe = step_euler(xe, 1.0)
    err_rk4 = abs(np.linalg.norm(xr) - 6.0) / 6.0
    err_eu = abs(np.linalg.norm(xe) - 6.0) / 6.0
    check(err_rk4 < 1e-3, "RK4 keeps a 6 cm field-line circle within 0.1% after 24 x 1 cm steps")
    check(err_eu > 50 * err_rk4, "RK4 is >50x more accurate than Euler at the same step")
    return {
        "softening_eps_cm": EPS_CM,
        "E_model": "E(r) = sum q_k (r - r_k) / (|r - r_k|^2 + eps^2)^(3/2)  (display units, k_e = 1)",
        "B_model": "B(r) = sum I_k z_hat x (r - r_k) / (|r - r_k|^2 + eps^2)  (line currents normal to the bench, 2D)",
        "identities": {
            "curl_E": "0 everywhere (E = -grad phi, phi = sum q/sqrt(r^2+eps^2))",
            "div_E": "3 q eps^2 / (r^2+eps^2)^(5/2) (Plummer core; ~0 beyond 2 eps)",
            "div_B": "0 everywhere",
            "curl_B_z": "2 I eps^2 / (r^2+eps^2)^2 (only inside the softened wire core)",
        },
        "numeric_check": {"max_abs_curl_E": float(np.abs(curl).max()), "div_numeric": div_num, "div_analytic": div_an},
        "streamlines": {"max_lines": 32, "rk4_steps": 24, "step_cm": 1.0, "ribbon_vertices": 32 * 24 * 2, "relative_radius_error_rk4": err_rk4, "relative_radius_error_euler": err_eu},
        "paddlewheel_lesson": "In E-field mode the paddlewheel never spins (irrotational); in B-field mode it spins only inside a wire core.",
    }


# ---------------------------------------------------------------------------
# 6. Biomechanics: shoulder torque, %MVC and Rohmert endurance
# ---------------------------------------------------------------------------
DE_LEVA = {
    "male": {"body_kg": 73.0, "ua": (0.0271, 0.5772, 0.2817), "fa": (0.0162, 0.4574, 0.2689), "hand": (0.0061, 0.7900, 0.0862), "fmax_elbow_n": 101.6},
    "female": {"body_kg": 61.9, "ua": (0.0255, 0.5754, 0.2751), "fa": (0.0138, 0.4559, 0.2643), "hand": (0.0056, 0.7474, 0.0780), "fmax_elbow_n": 87.2},
}
G = 9.81


def shoulder_torque(sex: str, shoulder_flex_deg: float, elbow_flex_deg: float) -> float:
    s = DE_LEVA[sex]
    m = s["body_kg"]
    a = math.radians(shoulder_flex_deg)
    b = math.radians(shoulder_flex_deg + elbow_flex_deg)
    mu, cu, lu = s["ua"]; mf, cf, lf = s["fa"]; mh, ch, lh = s["hand"]
    x_ua = cu * lu * math.sin(a)
    x_el = lu * math.sin(a)
    x_fa = x_el + cf * lf * math.sin(b)
    x_ha = x_el + (lf + ch * lh) * math.sin(b)
    return G * m * (mu * x_ua + mf * x_fa + mh * x_ha)


def rohmert_et(pct: float) -> float | None:
    if pct <= 15.0:
        return None
    return 1236.5 / (pct - 15.0) ** 0.618 - 72.5


def biomech_section() -> dict:
    check(abs(rohmert_et(18.0) - 555.0) < 2.0, "Rohmert ET reproduces the published 18% -> 555 s example")
    postures = {
        "tabletop_low_pinch": (0.0, 90.0, "upper arm vertical, elbow 90 deg, forearm horizontal toward the desk"),
        "tabletop_reach_30deg": (30.0, 60.0, "shoulder 30 deg flexion, forearm horizontal"),
        "midair_eye_level_panel": (90.0, 0.0, "shoulder 90 deg flexion, elbow straight (touching a panel at eye height)"),
    }
    res = {}
    for sex in ("male", "female"):
        tmax = DE_LEVA[sex]["fmax_elbow_n"] * DE_LEVA[sex]["ua"][2]
        res[sex] = {"T_max_Nm": round(tmax, 2)}
        for name, (sh, el, desc) in postures.items():
            t = shoulder_torque(sex, sh, el)
            pct = 100.0 * t / tmax
            et = rohmert_et(pct)
            res[sex][name] = {"description": desc, "torque_Nm": round(t, 2), "pct_mvc": round(pct, 1), "endurance_s": None if et is None else round(et, 0)}
    check(res["male"]["tabletop_low_pinch"]["pct_mvc"] < 15.0, "tabletop low pinch stays below the 15% MVC Rohmert threshold (male reference)")
    check(res["male"]["midair_eye_level_panel"]["pct_mvc"] > 30.0, "eye-level mid-air panel exceeds 30% MVC (male reference)")
    return {
        "model": "static shoulder torque = g * sum(m_i * horizontal CoM distance), de Leva (1996) segment parameters; T_max = F_max(elbow) * upper-arm length (Tan et al. via Hincapie-Ramos 2014)",
        "endurance": "ET(s) = 1236.5 / (%MVC - 15)^0.618 - 72.5 for %MVC > 15; unbounded below 15% (Rohmert, as used in Consumed Endurance)",
        "results": res,
        "caveat": "Model estimate for a 50th-percentile adult, not a measurement. The <15% 'unbounded endurance' assumption is contested (VRST 2023 NICE re-examination [S326]); we report %MVC as the primary number.",
    }


# ---------------------------------------------------------------------------
# 7. One-Euro filter, frame budget, aliasing, audio
# ---------------------------------------------------------------------------
ONE_EURO = {"min_cutoff_hz": 1.2, "beta_per_cm": 0.08, "d_cutoff_hz": 1.0, "units": "position cm, speed cm/s"}


def one_euro_section() -> dict:
    rows = []
    for v in (0.5, 2.0, 10.0, 30.0, 60.0, 100.0):
        fc = ONE_EURO["min_cutoff_hz"] + ONE_EURO["beta_per_cm"] * v
        tau = 1.0 / (2 * math.pi * fc)
        rows.append({"speed_cm_s": v, "cutoff_hz": round(fc, 2), "tau_ms": round(tau * 1000, 1), "steady_lag_cm": round(v * tau, 2)})
    jitter_gain = 1.0 / math.sqrt(1.0 + (10.0 / ONE_EURO["min_cutoff_hz"]) ** 2)
    check(rows[-2]["steady_lag_cm"] < 2.0, "lag at 60 cm/s under 2 cm")
    check(jitter_gain < 0.15, "10 Hz tremor attenuated by more than 16 dB at rest")
    return {"params": ONE_EURO, "alpha": "alpha = 1 / (1 + tau/Te), tau = 1/(2 pi fc), fc = min_cutoff + beta*|dx/dt|", "lag_table": rows, "rest_gain_at_10hz": round(jitter_gain, 3), "note": "A low-pass filter always adds lag; One-Euro trades it against jitter by speed. 'Zero lag' is not a valid claim."}


def budget_section() -> dict:
    fps = 45.0
    frame_ms = 1000.0 / fps
    budgets = {"input_and_filter": 0.15, "field_lines_rk4": 1.0, "wave_tank_mesh": 1.5, "chladni_plate_and_particles": 1.2, "audio_and_fov_guard": 0.2, "ui_and_challenge_logic": 0.3}
    active_worst = budgets["input_and_filter"] + max(budgets["field_lines_rk4"], budgets["wave_tank_mesh"], budgets["chladni_plate_and_particles"]) + budgets["audio_and_fov_guard"] + budgets["ui_and_challenge_logic"]
    check(active_worst <= 4.0, "worst single-instrument script budget <= 4.0 ms")
    nyquist = fps / 2
    return {
        "device_target_fps": fps,
        "frame_ms": round(frame_ms, 2),
        "source": "Lens Studio docs: a SPECS Lens should hold 45 FPS (~22 ms per frame) [S323]",
        "script_budget_ms": budgets,
        "worst_active_instrument_ms": round(active_worst, 2),
        "rule": "only one instrument (FIELD LINES, WAVE TANK or CHLADNI PLATE) simulates at a time; budgets are targets to be measured on device, not measured results",
        "display_nyquist_hz": nyquist,
        "strobe": {"display_oscillation_hz": 0.75, "why": "a 494.5 Hz oscillation sampled at 45 FPS aliases; the UI shows a stroboscopic slow-motion view and labels it"},
    }


def audio_section(modes: list[dict]) -> dict:
    sr = 48000
    stems = []
    for md in modes:
        if not (SLIDER_HZ[0] <= md["f_hz"] <= SLIDER_HZ[1]):
            continue
        f = md["f_hz"]
        cycles = round(f * 2.0)
        stems.append({"mode": f"({md['n']},{md['m']})", "f_hz": f, "loop_cycles": cycles, "loop_seconds": round(cycles / f, 5), "file": f"Assets/Audio/plate_mode_{md['n']}_{md['m']}.wav"})
    hero = 494.5
    chord = [round(hero * r, 1) for r in (1.0, 5 / 4, 3 / 2, 2.0)]
    check(abs(528 / 432 - 11 / 9) < 1e-9, "528/432 = 11/9 (not a just-intonation consonance)")
    return {
        "format": {"sample_rate_hz": sr, "bit_depth": 16, "channels": 1, "peak_dbfs": -3.0},
        "plate_mode_stems": stems,
        "lock_chord_hz": chord,
        "lock_chord_ratios": "1 : 5/4 : 3/2 : 2 (just major triad + octave) on the locked mode frequency",
        "rejected": "Popular 'healing frequency' (Solfeggio-style) sets have no physical basis, and the ratio between their two best-known tones is 11/9, which is not a just interval. The sonification plays the plate's own mode frequencies.",
    }


# ---------------------------------------------------------------------------
def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    fov = fov_section()
    layout = layout_section(fov["design_envelope"])
    chladni = chladni_section()
    langevin = langevin_section(chladni["hero_mode"]["f_hz"])
    tank = tank_section()
    fields = fields_section()
    biomech = biomech_section()
    one_euro = one_euro_section()
    budget = budget_section()
    audio = audio_section(chladni["modes_in_order"])

    ledger = {
        "schema": "eigenfield.science-constants/v2",
        "generated_by": "scripts/verify_science.py",
        "coordinate_system": "Lens Studio world, 1 unit = 1 cm, right-handed, camera looks down -Z; bench centre (0, -35, -95)",
        "fov": fov,
        "layout": layout,
        "chladni": chladni,
        "challenge_3_chladni_lock": {"mode": "(2,3)", "frequency_hz": chladni["hero_mode"]["f_hz"], "stars": {"1": "lock >= 0.70", "2": "lock >= 0.85", "3": "lock >= 0.92 within 6 s of resonance"}, **langevin},
        "wave_tank": tank,
        "fields": fields,
        "biomechanics": biomech,
        "one_euro": one_euro,
        "frame_budget": budget,
        "audio": audio,
        "assertions_failed": FAILURES,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(ledger, indent=2, default=float) + "\n", encoding="utf-8")

    if not args.quiet:
        print("EigenField science ledger")
        print(f"  FOV design envelope        : {fov['design_envelope']['horizontal_deg']} deg wide x {fov['design_envelope']['vertical_deg']} deg tall")
        print(f"  Field region 40x30 extent  : {layout['active_field_region_40x30']['h_extent_deg']} x {layout['active_field_region_40x30']['v_extent_deg']} deg")
        print(f"  Hero mode (2,3)            : {chladni['hero_mode']['f_hz']} Hz (theory C: {chladni['hero_mode']['f_theory_hz']} Hz)")
        print(f"  Modes in 100-2000 Hz       : {chladni['modes_in_slider_range']}")
        print(f"  Lock on / off resonance    : {langevin['on_resonance_fraction_after_6s']} / {langevin['off_resonance_fraction_after_6s']} (baseline {langevin['uniform_baseline_fraction']})")
        print(f"  Levitation 2-star tolerance: {tank['challenge_1_levitation']['two_star_lateral_tolerance_cm']} cm")
        print(f"  Double-slit winning x      : {tank['challenge_2_double_slit']['winning_source_x_cm_on_z_plus10']}")
        m = biomech["results"]["male"]
        print(f"  Shoulder %MVC (male)       : tabletop {m['tabletop_low_pinch']['pct_mvc']}%  mid-air {m['midair_eye_level_panel']['pct_mvc']}% (ET {m['midair_eye_level_panel']['endurance_s']} s)")
        print(f"  Frame                      : {budget['device_target_fps']} FPS = {budget['frame_ms']} ms; worst instrument {budget['worst_active_instrument_ms']} ms")
        print(f"  Wrote {OUT.relative_to(ROOT)}")
        print(f"  Assertions failed: {len(FAILURES)}")
        for f in FAILURES:
            print(f"    FAIL: {f}")
    return 0 if not FAILURES else 1


if __name__ == "__main__":
    sys.exit(main())
