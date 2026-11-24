#!/usr/bin/env python3
"""Copy the pure-TypeScript physics core into the Lens Studio project.

Source : <repo>/libs/eigenfield-core/src/*.ts
Target : <repo>/Assets/Scripts/core/<same name>.ts

Each copied file gets one header line:
    // Synced from libs/eigenfield-core - do not edit directly
Nothing else is rewritten. Before writing anything the script verifies that no source file contains a
Node-only or test-only import (fs, path, process, Buffer, require, node:*, vitest, ...); if one does,
nothing is copied and the exit code is 1. Stale synced files (carrying the header but no longer in the
source folder) are removed from the target.

Run:  python -B scripts/sync_core_to_lens.py --lens-root <PROJECT_ROOT> [--dry-run]
      python -B scripts/sync_core_to_lens.py            (uses current repo when Assets/ is present)

Exit codes: 0 ok · 1 forbidden import found · 2 missing source or Lens project folder.
"""

from __future__ import annotations

import argparse
import hashlib
import os
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True

HEADER = "// Synced from libs/eigenfield-core - do not edit directly"
REPO = Path(__file__).resolve().parents[1]
DEFAULT_SRC = REPO / "libs" / "eigenfield-core" / "src"
SIBLING_LENS_ROOT = REPO

NODE_MODULES = (
    "fs", "fs/promises", "path", "os", "child_process", "crypto", "url", "util", "stream", "events",
    "http", "https", "net", "zlib", "worker_threads", "module", "process", "buffer", "assert", "vm",
    "vitest", "vite",
)
FORBIDDEN_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("node: scheme import", re.compile(r"""(?:from\s+|import\s*\(\s*|require\s*\(\s*)["']node:""")),
    ("Node built-in or test-tool module import", re.compile(
        r"""(?:from\s+|import\s+|import\s*\(\s*|require\s*\(\s*)["'](?:%s)["']""" % "|".join(re.escape(m) for m in NODE_MODULES))),
    ("require() call", re.compile(r"\brequire\s*\(")),
    ("process global", re.compile(r"\bprocess\s*\.")),
    ("Buffer global", re.compile(r"\bBuffer\s*\.")),
    ("__dirname / __filename", re.compile(r"\b__(?:dirname|filename)\b")),
    ("import.meta", re.compile(r"\bimport\.meta\b")),
    ("package import (core must only import ./relative files)", re.compile(r"""\bfrom\s+["'](?![./])""")),
]


def strip_comments(text: str) -> str:
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.DOTALL)
    return re.sub(r"//[^\n]*", "", text)


def scan(path: Path, text: str) -> list[str]:
    code = strip_comments(text)
    problems = []
    for label, pat in FORBIDDEN_PATTERNS:
        for m in pat.finditer(code):
            line_no = code.count("\n", 0, m.start()) + 1
            problems.append(f"{path.name}:{line_no}: {label}")
    return problems


def resolve_lens_root(arg: str | None) -> Path:
    if arg:
        return Path(arg).expanduser().resolve()
    env = os.environ.get("EIGENFIELD_LENS_ROOT")
    if env:
        return Path(env).expanduser().resolve()
    if (REPO / "Assets").is_dir():
        return REPO
    return SIBLING_LENS_ROOT.resolve()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def main() -> int:
    ap = argparse.ArgumentParser(description="Sync libs/eigenfield-core/src into Assets/Scripts/core/")
    ap.add_argument("--lens-root", help="Lens Studio project folder (contains Assets/)")
    ap.add_argument("--src", help="override the core source folder (default: libs/eigenfield-core/src)")
    ap.add_argument("--dry-run", action="store_true", help="report what would change; write nothing")
    args = ap.parse_args()

    src_dir = Path(args.src).resolve() if args.src else DEFAULT_SRC
    if not src_dir.is_dir():
        print(f"ERROR: core source folder not found: {src_dir}", file=sys.stderr)
        return 2
    sources = sorted(p for p in src_dir.glob("*.ts") if p.is_file())
    if not sources:
        print(f"ERROR: no .ts files in {src_dir}", file=sys.stderr)
        return 2

    lens_root = resolve_lens_root(args.lens_root)
    target_dir = lens_root / "Assets" / "Scripts" / "core"
    if not (lens_root / "Assets").is_dir():
        if not args.dry_run:
            print(f"ERROR: {lens_root} is not a Lens Studio project (no Assets/ folder); pass --lens-root", file=sys.stderr)
            return 2
        print(f"WARN: {lens_root} has no Assets/ folder yet (dry run continues)")

    texts: dict[str, str] = {}
    problems: list[str] = []
    for p in sources:
        raw = p.read_bytes()
        if b"\x00" in raw:
            problems.append(f"{p.name}: contains a null byte")
            continue
        text = raw.decode("utf-8")
        problems.extend(scan(p, text))
        body = text[len(HEADER):].lstrip("\r\n") if text.startswith(HEADER) else text
        texts[p.name] = HEADER + "\n" + body
    if problems:
        print("ERROR: Node-only or package imports found; nothing was copied:", file=sys.stderr)
        for line in problems:
            print(f"  {line}", file=sys.stderr)
        return 1

    mode = "DRY RUN" if args.dry_run else "SYNC"
    print(f"{mode}: {len(texts)} files  {src_dir}  ->  {target_dir}")
    if not args.dry_run:
        target_dir.mkdir(parents=True, exist_ok=True)

    written = unchanged = 0
    for name, text in texts.items():
        dest = target_dir / name
        old = dest.read_text(encoding="utf-8") if dest.is_file() else None
        state = "unchanged" if old == text else ("update" if old is not None else "create")
        if state == "unchanged":
            unchanged += 1
        else:
            written += 1
            if not args.dry_run:
                with open(dest, "w", encoding="utf-8", newline="") as fh:
                    fh.write(text)
        print(f"  {sha256_text(text)}  {name}  [{state}]")

    removed = 0
    if target_dir.is_dir():
        for stale in sorted(target_dir.glob("*.ts")):
            if stale.name in texts:
                continue
            first = stale.read_text(encoding="utf-8").split("\n", 1)[0].strip()
            if first in (HEADER, "// Synced from packages/eigenfield-core \u2014 do not edit here"):
                removed += 1
                print(f"  remove stale synced file {stale.name}")
                if not args.dry_run:
                    stale.unlink()
            else:
                print(f"  keep {stale.name} (not a synced file)")

    verb = "would write" if args.dry_run else "wrote"
    print(f"OK: {verb} {written}, unchanged {unchanged}, stale removed {removed}; 0 Node-only imports")
    return 0


if __name__ == "__main__":
    sys.exit(main())
