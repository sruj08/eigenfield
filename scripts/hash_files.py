#!/usr/bin/env python3
"""Print SHA-256 hashes for files (and files inside directories) for the handoff ledger.

Usage: python -B scripts/hash_files.py <path> [<path> ...]
"""

from __future__ import annotations

import hashlib
import sys
from pathlib import Path

sys.dont_write_bytecode = True


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def main(argv: list[str]) -> int:
    if not argv:
        print(__doc__.strip())
        return 2
    missing = 0
    for raw in argv:
        p = Path(raw)
        if p.is_dir():
            for f in sorted(x for x in p.rglob("*") if x.is_file() and "node_modules" not in x.parts):
                print(f"{sha256(f)}  {f.as_posix()}")
        elif p.is_file():
            print(f"{sha256(p)}  {p.as_posix()}")
        else:
            print(f"MISSING  {raw}", file=sys.stderr)
            missing += 1
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
