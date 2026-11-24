#!/usr/bin/env python3
"""EigenField lifecycle (R-03) and UI separation audit for Lens TypeScript.

Usage: python -B scripts/audit_lifecycle.py [paths...]
Default path: Assets/Scripts (the synced pure core in Assets/Scripts/core is skipped).
Rules per file:
  L1  no '.add(' inside onAwake() outside a createEvent("OnStartEvent").bind(...) call
  L2  no startTranscribing( or PlaybackMode.LowLatency inside onAwake() outside OnStartEvent
  H3  files whose name does not end in UI.ts must not import UIKit.lspkg or use Component.Text
Prints 'VIOLATION <rule> <file>: <detail>' lines and a final 'LIFECYCLE_AUDIT files=<n> violations=<k>'.
Exit code 0 only when k == 0.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True

ONAWAKE = re.compile(r"\bonAwake\s*\(\s*\)\s*(?::\s*void\s*)?\{")
ONSTART_BIND = re.compile(r"createEvent\s*\(\s*[\"']OnStartEvent[\"']\s*\)\s*\.bind\s*\(")
UIKIT_IMPORT = re.compile(r"from\s+[\"']UIKit\.lspkg")
STRING_LITERAL = re.compile(r"\"(?:\\.|[^\"\\\n])*\"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`", re.DOTALL)


def strip_comments(src: str) -> str:
    src = re.sub(r"/\*.*?\*/", " ", src, flags=re.DOTALL)
    return re.sub(r"(?m)//[^\n]*", " ", src)


def blank_strings(src: str) -> str:
    return STRING_LITERAL.sub(lambda m: m.group(0)[0] + " " * (len(m.group(0)) - 2) + m.group(0)[-1], src)


def matching(src: str, start: int, open_ch: str, close_ch: str) -> int:
    depth = 0
    for i in range(start, len(src)):
        if src[i] == open_ch:
            depth += 1
        elif src[i] == close_ch:
            depth -= 1
            if depth == 0:
                return i
    return len(src) - 1


def remove_onstart_binds(body: str) -> str:
    while True:
        m = ONSTART_BIND.search(body)
        if not m:
            return body
        end = matching(body, m.end() - 1, "(", ")")
        body = body[: m.start()] + " " + body[end + 1 :]


def audit_file(path: Path) -> list[tuple[str, str]]:
    raw = strip_comments(path.read_text(encoding="utf-8"))
    code = blank_strings(raw)
    found: list[tuple[str, str]] = []
    for m in ONAWAKE.finditer(code):
        start = m.end() - 1
        body = code[start + 1 : matching(code, start, "{", "}")]
        rest = remove_onstart_binds(body)
        if re.search(r"\.\s*add\s*\(", rest):
            found.append(("L1", "'.add(' inside onAwake() outside OnStartEvent"))
        if re.search(r"\bstartTranscribing\s*\(|PlaybackMode\.LowLatency", rest):
            found.append(("L2", "ASR start or LowLatency audio inside onAwake() outside OnStartEvent"))
    if not path.name.endswith("UI.ts"):
        if UIKIT_IMPORT.search(raw):
            found.append(("H3", "UIKit.lspkg import outside a *UI.ts module"))
        if "Component.Text" in raw:
            found.append(("H3", "Component.Text outside a *UI.ts module"))
    return found


def collect(targets: list[Path]) -> list[Path]:
    files: list[Path] = []
    for t in targets:
        if t.is_dir():
            for p in sorted(t.rglob("*.ts")):
                if "core" in p.relative_to(t).parts or p.name.endswith(".d.ts"):
                    continue
                files.append(p)
        elif t.is_file() and t.suffix == ".ts":
            files.append(t)
    return files


def main(argv: list[str]) -> int:
    targets = [Path(a) for a in argv] or [Path("Assets/Scripts")]
    files = collect(targets)
    violations = 0
    for f in files:
        for rule, detail in audit_file(f):
            violations += 1
            print(f"VIOLATION {rule} {f.as_posix()}: {detail}")
    print(f"LIFECYCLE_AUDIT files={len(files)} violations={violations}")
    return 0 if violations == 0 and files else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
