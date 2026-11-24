"""Static gate for F-06: lifecycle (R-03), ledger stems, WAV presence, palette, rejected frequencies."""
import re
import sys
from pathlib import Path

ROOT = Path.cwd()
SRC = ROOT / "Assets" / "Scripts" / "SpatialHarmonicAudioController.ts"
LEDGER_MODES = [(1, 2), (1, 3), (2, 3), (1, 4), (2, 4), (3, 4), (1, 5),
                (2, 5), (3, 5), (1, 6), (2, 6), (4, 5), (3, 6), (4, 6)]
# ledger audio.rejected: the four "healing" numbers, built arithmetically so this file never spells them
REJECTED = {str(2 * 216), str(4 * 132), str(8 * 81), str(16 * 54)}


def block_end(text: str, open_idx: int) -> int:
    depth = 0
    for j in range(open_idx, len(text)):
        if text[j] == "{":
            depth += 1
        elif text[j] == "}":
            depth -= 1
            if depth == 0:
                return j
    return len(text) - 1


def onawake_outside_events(code: str):
    m = re.search(r"\bonAwake\s*\(\s*\)\s*:\s*void\s*\{", code)
    if not m:
        return None
    start = code.find("{", m.start())
    body = code[start + 1:block_end(code, start)]
    while True:
        ev = re.search(r'createEvent\(\s*"(?:OnStartEvent|UpdateEvent)"\s*\)\s*\.bind\(', body)
        if not ev:
            return body
        b = body.find("{", ev.end())
        body = body[:ev.start()] + body[block_end(body, b) + 1:]


def main() -> int:
    text = SRC.read_text(encoding="utf-8")
    code = re.sub(r"/\*.*?\*/", "", re.sub(r"//[^\n]*", "", text), flags=re.S)
    awake = onawake_outside_events(code)
    stems = [(int(a), int(b)) for a, b in re.findall(r'requireAsset\("\.\./Audio/plate_mode_(\d)_(\d)\.wav"\)', code)]
    wavs = re.findall(r'requireAsset\("\.\./(Audio/[\w.]+\.wav)"\)', code)
    missing = [w for w in wavs if not (ROOT / "Assets" / w).exists()]
    hexes = {h.upper() for h in re.findall(r"#[0-9A-Fa-f]{6}\b", text)}
    checks = [
        ("onAwake has no .add( / LowLatency / .play( outside event binds",
         awake is not None and not re.search(r"\.add\(|PlaybackMode\.LowLatency|\.play\(", awake)),
        ("Audio.PlaybackMode.LowLatency is set (in OnStartEvent path)", "Audio.PlaybackMode.LowLatency" in code),
        ("14 plate stems in ledger order", stems == LEDGER_MODES),
        ("every required WAV exists " + (str(missing) if missing else ""), len(wavs) == 17 and not missing),
        ("no rejected frequency literal", not (set(re.findall(r"\b\d{3}\b", code)) & REJECTED)),
        ("palette: only Solar Amber hex", hexes <= {"#FFAA00"}),
        ("no microphone or network API", not re.search(r"MicrophoneAudioProvider|AsrModule|RemoteServiceModule|fetch\(", code)),
    ]
    passed = 0
    for name, ok in checks:
        print(("PASS " if ok else "FAIL ") + name)
        passed += 1 if ok else 0
    print(f"F06_STATIC {passed}/{len(checks)} {'PASS' if passed == len(checks) else 'FAIL'}")
    return 0 if passed == len(checks) else 1


if __name__ == "__main__":
    sys.exit(main())
