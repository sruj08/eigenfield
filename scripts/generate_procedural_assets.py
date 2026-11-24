#!/usr/bin/env python3
"""Generate the deterministic procedural audio and texture assets for EigenField CymaticForge.

Reads .planning/SCIENCE_CONSTANTS.json and writes, under --out (default ./Assets):

  Audio/plate_mode_<n>_<m>.wav        14 click-free loops, one per in-range plate mode
  Audio/lock_chord.wav                1 : 5/4 : 3/2 : 2 on the hero mode, 1.6 s, exponential decay
  Audio/pinch_click.wav               8 ms click
  Audio/fov_chime.wav                 880 Hz then 1320 Hz, 250 ms
  Audio/star_chime_1.wav .. _3.wav    1, 2 or 3 ascending notes on the (1,5) octave of the hero mode
  Textures/additive_palette_lut.png   256 x 1 RGBA ramp, Electric Cyan -> Crisp White -> Solar Amber
  Textures/fresnel_rim_lut.png        256 x 1 grayscale, value = (1 - cos theta)^3, index = cos theta
  asset_manifest.json                 SHA-256 of every file above

Usage:
  python -B scripts/generate_procedural_assets.py [--out DIR] [--constants FILE]
  python -B scripts/generate_procedural_assets.py --check [--out DIR] [--constants FILE]

The output is byte-identical between runs on the same Python/NumPy/zlib build: there are no
timestamps and no random numbers. Only NumPy and the standard library are used (no SciPy, no PIL).
The script refuses to finish if any .glb file exists under the output folder: every 3D object in
the lens is generated at runtime by MeshBuilder.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import os
import struct
import sys
import wave
import zlib
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

sys.dont_write_bytecode = True

GENERATOR_VERSION = "1.0.0"
MANIFEST_NAME = "asset_manifest.json"
MANIFEST_SCHEMA = "eigenfield.asset-manifest/v1"

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent
DEFAULT_CONSTANTS = REPO_ROOT / ".planning" / "SCIENCE_CONSTANTS.json"
DEFAULT_LENS_ROOT = REPO_ROOT

# Sound design choices (not physical constants).
HARMONIC_2_DB = -18.0
HARMONIC_3_DB = -24.0
LOCK_CHORD_RATIOS = (1.0, 5.0 / 4.0, 3.0 / 2.0, 2.0)
LOCK_CHORD_SECONDS = 1.6
LOCK_CHORD_DECAY_TAU_S = 0.35
PINCH_CLICK_SECONDS = 0.008
PINCH_CLICK_HZ = 2000.0
FOV_CHIME_TONES_HZ = (880.0, 1320.0)
FOV_CHIME_SECONDS = 0.25
STAR_NOTE_RATIOS = (1.0, 5.0 / 4.0, 3.0 / 2.0)
STAR_NOTE_SPACING_S = 0.12
STAR_NOTE_SECONDS = 0.36

# Palette from PROJECT_BRIEF Section 10 (additive waveguide: every colour keeps a channel >= 128).
ELECTRIC_CYAN = (0x00, 0xF0, 0xFF)
CRISP_WHITE = (0xFF, 0xFF, 0xFF)
SOLAR_AMBER = (0xFF, 0xAA, 0x00)
LUT_WIDTH = 256

FILTER_NONE = bytes([0])


class AssetError(RuntimeError):
    """Raised when the ledger, the output folder or a generated asset violates a contract."""


@dataclass
class Asset:
    path: str
    data: bytes
    meta: dict = field(default_factory=dict)


# ----------------------------------------------------------------------------- helpers


def db_to_linear(db: float) -> float:
    return 10.0 ** (db / 20.0)


def round_half_up(value: float) -> int:
    return int(math.floor(value + 0.5))


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def raised_cosine_edges(n: int, attack: int, release: int) -> np.ndarray:
    env = np.ones(n, dtype=np.float64)
    if attack > 0:
        k = np.arange(attack, dtype=np.float64)
        env[:attack] *= 0.5 - 0.5 * np.cos(np.pi * k / attack)
    if release > 0:
        k = np.arange(release, dtype=np.float64)
        env[n - release:] *= 0.5 + 0.5 * np.cos(np.pi * (k + 1) / release)
    return env


def quantize_pcm16(signal: np.ndarray, peak_dbfs: float) -> tuple[bytes, int]:
    peak = float(np.max(np.abs(signal)))
    if peak <= 0.0:
        raise AssetError("cannot normalise a silent signal")
    target = db_to_linear(peak_dbfs) * 32767.0
    pcm = np.rint(signal * (target / peak)).astype("<i2")
    return pcm.tobytes(), int(np.max(np.abs(pcm.astype(np.int32))))


def wav_bytes(pcm_le16: bytes, sample_rate: int) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_le16)
    return buf.getvalue()


def png_chunk(kind: bytes, payload: bytes) -> bytes:
    crc = zlib.crc32(kind + payload) & 0xFFFFFFFF
    return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", crc)


def png_bytes(width: int, height: int, color_type: int, rows: list[bytes]) -> bytes:
    header = struct.pack(">IIBBBBB", width, height, 8, color_type, 0, 0, 0)
    raw = b"".join(FILTER_NONE + row for row in rows)
    return (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", header)
        + png_chunk(b"IDAT", zlib.compress(raw, 9))
        + png_chunk(b"IEND", b"")
    )


# ----------------------------------------------------------------------------- ledger


def load_constants(path: Path) -> tuple[dict, str]:
    if not path.is_file():
        raise AssetError(f"science ledger not found: {path} (run python -B scripts/verify_science.py)")
    ledger = json.loads(path.read_text(encoding="utf-8"))
    if ledger.get("assertions_failed"):
        raise AssetError(f"science ledger reports failed assertions: {ledger['assertions_failed']}")
    canonical = json.dumps(ledger, sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    return ledger, sha256_bytes(canonical.encode("utf-8"))


def audio_contract(ledger: dict) -> tuple[int, float, list[dict], float, float, list[float]]:
    audio = ledger["audio"]
    fmt = audio["format"]
    if fmt["bit_depth"] != 16 or fmt["channels"] != 1:
        raise AssetError(f"ledger audio format must be 16-bit mono, got {fmt}")
    sample_rate = int(fmt["sample_rate_hz"])
    peak_dbfs = float(fmt["peak_dbfs"])
    stems = audio["plate_mode_stems"]
    expected = int(ledger["chladni"]["modes_in_slider_range"])
    if len(stems) != expected:
        raise AssetError(f"ledger lists {len(stems)} plate-mode stems, expected {expected}")
    lo, hi = ledger["wave_tank"]["plate_slider_hz"]
    plate_modes = {f"({m['n']},{m['m']})": float(m["f_hz"]) for m in ledger["chladni"]["modes_in_order"]}
    for stem in stems:
        f_hz = float(stem["f_hz"])
        cycles = int(stem["loop_cycles"])
        if not lo <= f_hz <= hi:
            raise AssetError(f"stem {stem['mode']} at {f_hz} Hz is outside the plate slider range")
        if abs(plate_modes.get(stem["mode"], -1.0) - f_hz) > 0.01:
            raise AssetError(f"stem {stem['mode']} at {f_hz} Hz is not a plate mode in chladni.modes_in_order")
        if abs(cycles / f_hz - float(stem["loop_seconds"])) > 5e-4:
            raise AssetError(f"stem {stem['mode']}: loop_cycles / f_hz disagrees with loop_seconds")
    hero_hz = float(ledger["chladni"]["hero_mode"]["f_hz"])
    octave = [m for m in ledger["chladni"]["modes_in_order"] if (m["n"], m["m"]) == (1, 5)]
    if not octave:
        raise AssetError("ledger has no (1,5) mode for the star chimes")
    octave_hz = float(octave[0]["f_hz"])
    chord = [float(x) for x in audio["lock_chord_hz"]]
    return sample_rate, peak_dbfs, stems, hero_hz, octave_hz, chord


# ----------------------------------------------------------------------------- audio


def plate_mode_loop(stem: dict, sample_rate: int, peak_dbfs: float) -> Asset:
    n_str, m_str = stem["mode"].strip("()").split(",")
    f_hz = float(stem["f_hz"])
    cycles = int(stem["loop_cycles"])
    frames = round_half_up(cycles * sample_rate / f_hz)
    f_loop = cycles * sample_rate / frames
    if abs(f_loop - f_hz) > 0.01:
        raise AssetError(f"stem {stem['mode']}: integer-cycle loop moves pitch by {f_loop - f_hz:.4f} Hz")
    i = np.arange(frames, dtype=np.int64)
    signal = np.zeros(frames, dtype=np.float64)
    for harmonic, gain_db in ((1, 0.0), (2, HARMONIC_2_DB), (3, HARMONIC_3_DB)):
        phase_index = (harmonic * cycles * i) % frames
        signal += db_to_linear(gain_db) * np.sin(2.0 * np.pi * phase_index / frames)
    pcm, peak = quantize_pcm16(signal, peak_dbfs)
    path = f"Audio/plate_mode_{n_str.strip()}_{m_str.strip()}.wav"
    if path != stem["file"].removeprefix("Assets/"):
        raise AssetError(f"ledger file name {stem['file']} does not match generated {path}")
    return Asset(path, wav_bytes(pcm, sample_rate), {
        "kind": "plate_mode_loop", "mode": stem["mode"], "f_hz": f_hz, "f_loop_hz": round(f_loop, 6),
        "loop_cycles": cycles, "frames": frames, "peak_pcm": peak,
        "partials_hz": [round(f_loop * h, 4) for h in (1, 2, 3)],
    })


def decaying_tone(freqs: list[float], seconds: float, tau_s: float, sample_rate: int,
                  attack_s: float, release_s: float, h2_db: float | None = None) -> np.ndarray:
    n = round_half_up(seconds * sample_rate)
    t = np.arange(n, dtype=np.float64) / sample_rate
    signal = np.zeros(n, dtype=np.float64)
    for f in freqs:
        signal += np.sin(2.0 * np.pi * f * t)
        if h2_db is not None:
            signal += db_to_linear(h2_db) * np.sin(2.0 * np.pi * 2.0 * f * t)
    env = np.exp(-t / tau_s) * raised_cosine_edges(
        n, round_half_up(attack_s * sample_rate), round_half_up(release_s * sample_rate))
    return signal * env


def lock_chord(hero_hz: float, ledger_chord: list[float], sample_rate: int, peak_dbfs: float) -> Asset:
    freqs = [hero_hz * r for r in LOCK_CHORD_RATIOS]
    for got, want in zip(freqs, ledger_chord):
        if abs(got - want) > 0.06:
            raise AssetError(f"lock chord {got:.3f} Hz disagrees with ledger {want} Hz")
    signal = decaying_tone(freqs, LOCK_CHORD_SECONDS, LOCK_CHORD_DECAY_TAU_S, sample_rate, 0.005, 0.020)
    pcm, peak = quantize_pcm16(signal, peak_dbfs)
    return Asset("Audio/lock_chord.wav", wav_bytes(pcm, sample_rate), {
        "kind": "one_shot", "partials_hz": [round(f, 4) for f in freqs], "seconds": LOCK_CHORD_SECONDS,
        "decay_tau_s": LOCK_CHORD_DECAY_TAU_S, "frames": len(pcm) // 2, "peak_pcm": peak,
    })


def pinch_click(sample_rate: int, peak_dbfs: float) -> Asset:
    signal = decaying_tone([PINCH_CLICK_HZ], PINCH_CLICK_SECONDS, 0.0015, sample_rate, 0.0005, 0.001)
    pcm, peak = quantize_pcm16(signal, peak_dbfs)
    return Asset("Audio/pinch_click.wav", wav_bytes(pcm, sample_rate), {
        "kind": "one_shot", "partials_hz": [PINCH_CLICK_HZ], "seconds": PINCH_CLICK_SECONDS,
        "frames": len(pcm) // 2, "peak_pcm": peak,
    })


def fov_chime(sample_rate: int, peak_dbfs: float) -> Asset:
    half = FOV_CHIME_SECONDS / len(FOV_CHIME_TONES_HZ)
    parts = [decaying_tone([f], half, 0.08, sample_rate, 0.005, 0.005, HARMONIC_2_DB) for f in FOV_CHIME_TONES_HZ]
    pcm, peak = quantize_pcm16(np.concatenate(parts), peak_dbfs)
    return Asset("Audio/fov_chime.wav", wav_bytes(pcm, sample_rate), {
        "kind": "one_shot", "partials_hz": list(FOV_CHIME_TONES_HZ), "seconds": FOV_CHIME_SECONDS,
        "frames": len(pcm) // 2, "peak_pcm": peak,
    })


def star_chime(stars: int, octave_hz: float, sample_rate: int, peak_dbfs: float) -> Asset:
    notes = [octave_hz * r for r in STAR_NOTE_RATIOS[:stars]]
    total = STAR_NOTE_SPACING_S * (stars - 1) + STAR_NOTE_SECONDS
    signal = np.zeros(round_half_up(total * sample_rate), dtype=np.float64)
    for k, f in enumerate(notes):
        note = decaying_tone([f], STAR_NOTE_SECONDS, 0.12, sample_rate, 0.003, 0.010, HARMONIC_2_DB)
        start = round_half_up(k * STAR_NOTE_SPACING_S * sample_rate)
        signal[start:start + len(note)] += note
    pcm, peak = quantize_pcm16(signal, peak_dbfs)
    return Asset(f"Audio/star_chime_{stars}.wav", wav_bytes(pcm, sample_rate), {
        "kind": "one_shot", "partials_hz": [round(f, 4) for f in notes], "seconds": round(total, 4),
        "frames": len(pcm) // 2, "peak_pcm": peak,
    })


# ----------------------------------------------------------------------------- textures


def additive_palette_lut() -> Asset:
    rows = bytearray()
    half = LUT_WIDTH // 2
    for i in range(LUT_WIDTH):
        if i < half:
            a, b, t = ELECTRIC_CYAN, CRISP_WHITE, i / (half - 1)
        else:
            a, b, t = CRISP_WHITE, SOLAR_AMBER, (i - half) / (half - 1)
        rgb = [round_half_up(a[c] + (b[c] - a[c]) * t) for c in range(3)]
        if max(rgb) < 128:
            raise AssetError(f"palette LUT texel {i} has no channel >= 128: {rgb}")
        rows.extend(rgb + [255])
    return Asset("Textures/additive_palette_lut.png", png_bytes(LUT_WIDTH, 1, 6, [bytes(rows)]), {
        "kind": "lut_rgba", "width": LUT_WIDTH, "height": 1,
        "stops": ["#00F0FF", "#FFFFFF", "#FFAA00"],
    })


def fresnel_rim_lut() -> Asset:
    row = bytes(round_half_up(255.0 * (1.0 - i / (LUT_WIDTH - 1)) ** 3) for i in range(LUT_WIDTH))
    return Asset("Textures/fresnel_rim_lut.png", png_bytes(LUT_WIDTH, 1, 0, [row]), {
        "kind": "lut_gray", "width": LUT_WIDTH, "height": 1,
        "formula": "value = 255 * (1 - cos_theta)^3, cos_theta = index / 255",
    })


# ----------------------------------------------------------------------------- build / verify


def build_assets(ledger: dict) -> list[Asset]:
    sample_rate, peak_dbfs, stems, hero_hz, octave_hz, chord = audio_contract(ledger)
    assets = [plate_mode_loop(s, sample_rate, peak_dbfs) for s in stems]
    assets.append(lock_chord(hero_hz, chord, sample_rate, peak_dbfs))
    assets.append(pinch_click(sample_rate, peak_dbfs))
    assets.append(fov_chime(sample_rate, peak_dbfs))
    assets.extend(star_chime(k, octave_hz, sample_rate, peak_dbfs) for k in (1, 2, 3))
    assets.append(additive_palette_lut())
    assets.append(fresnel_rim_lut())
    for asset in assets:
        if asset.path.endswith(".wav"):
            verify_wav(asset, sample_rate, peak_dbfs)
    return assets


def verify_wav(asset: Asset, sample_rate: int, peak_dbfs: float) -> None:
    with wave.open(io.BytesIO(asset.data), "rb") as wf:
        if (wf.getnchannels(), wf.getsampwidth(), wf.getframerate()) != (1, 2, sample_rate):
            raise AssetError(f"{asset.path} is not 16-bit mono at {sample_rate} Hz")
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype="<i2").astype(np.int32)
    ceiling = round_half_up(db_to_linear(peak_dbfs) * 32767.0)
    if int(np.max(np.abs(pcm))) > ceiling:
        raise AssetError(f"{asset.path} peaks above {peak_dbfs} dBFS")


def manifest_bytes(assets: list[Asset], constants_sha: str) -> bytes:
    doc = {
        "schema": MANIFEST_SCHEMA,
        "generator": "scripts/generate_procedural_assets.py",
        "generator_version": GENERATOR_VERSION,
        "constants_canonical_sha256": constants_sha,
        "file_count": len(assets),
        "files": [
            {"path": a.path, "sha256": sha256_bytes(a.data), "bytes": len(a.data), **a.meta}
            for a in sorted(assets, key=lambda x: x.path)
        ],
    }
    return (json.dumps(doc, indent=2, sort_keys=True, ensure_ascii=True) + "\n").encode("utf-8")


def find_glb(out_dir: Path) -> list[Path]:
    if not out_dir.exists():
        return []
    return sorted(p for p in out_dir.rglob("*") if p.is_file() and p.suffix.lower() == ".glb")


def resolve_out(arg: str | None) -> Path:
    if arg:
        return Path(arg).resolve()
    if any(REPO_ROOT.glob("*.esproj")):
        return REPO_ROOT / "Assets"
    lens_root = Path(os.environ.get("EIGENFIELD_LENS_ROOT", str(DEFAULT_LENS_ROOT)))
    if not any(lens_root.glob("*.esproj")):
        raise AssetError(f"no .esproj in {lens_root}; pass --out to target an Assets folder")
    return lens_root / "Assets"


def write_assets(out_dir: Path, assets: list[Asset], manifest: bytes) -> None:
    for asset in assets:
        target = out_dir / asset.path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(asset.data)
    (out_dir / MANIFEST_NAME).write_bytes(manifest)


def check_assets(out_dir: Path, assets: list[Asset], manifest: bytes) -> list[str]:
    problems: list[str] = []
    manifest_path = out_dir / MANIFEST_NAME
    if not manifest_path.is_file():
        return [f"missing {manifest_path}"]
    on_disk = json.loads(manifest_path.read_text(encoding="utf-8"))
    for entry in on_disk.get("files", []):
        target = out_dir / entry["path"]
        if not target.is_file():
            problems.append(f"missing file {entry['path']}")
        elif sha256_bytes(target.read_bytes()) != entry["sha256"]:
            problems.append(f"hash mismatch on disk: {entry['path']}")
    if manifest_path.read_bytes() != manifest:
        expected = {f["path"]: f["sha256"] for f in json.loads(manifest)["files"]}
        recorded = {f["path"]: f["sha256"] for f in on_disk.get("files", [])}
        for path in sorted(set(expected) | set(recorded)):
            if expected.get(path) != recorded.get(path):
                problems.append(f"manifest differs from a fresh generation: {path}")
        if not problems:
            problems.append("manifest metadata differs from a fresh generation (ledger or generator changed)")
    return problems


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", help="output folder (default: ./Assets)")
    parser.add_argument("--constants", default=str(DEFAULT_CONSTANTS), help="path to SCIENCE_CONSTANTS.json")
    parser.add_argument("--check", action="store_true", help="verify files and manifest instead of writing")
    args = parser.parse_args(argv)

    try:
        out_dir = resolve_out(args.out)
        ledger, constants_sha = load_constants(Path(args.constants).resolve())
        assets = build_assets(ledger)
        manifest = manifest_bytes(assets, constants_sha)

        glb = find_glb(out_dir)
        if glb:
            raise AssetError(f"{len(glb)} .glb file(s) under {out_dir}; meshes must be MeshBuilder-generated: "
                             + ", ".join(str(p) for p in glb[:5]))

        if args.check:
            problems = check_assets(out_dir, assets, manifest)
            if problems:
                for p in problems:
                    print(f"FAIL  {p}")
                print(f"CHECK FAILED: {len(problems)} problem(s) in {out_dir}")
                return 1
            print(f"CHECK OK: {len(assets)} files match {MANIFEST_NAME}; 0 .glb files; "
                  f"manifest sha256 {sha256_bytes(manifest)}")
            return 0

        write_assets(out_dir, assets, manifest)
        for asset in sorted(assets, key=lambda x: x.path):
            print(f"{sha256_bytes(asset.data)}  {asset.path}  ({len(asset.data)} bytes)")
        print(f"WROTE {len(assets)} files + {MANIFEST_NAME} to {out_dir}; 0 .glb files; "
              f"manifest sha256 {sha256_bytes(manifest)}")
        return 0
    except AssetError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
