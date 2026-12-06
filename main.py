#!/usr/bin/env python3
"""Write the 6 December 2026 world-news image to the output folder.

Standard library only, no network, deterministic: the PNG rendered by
render.py travels in the repository as base64 text (entry.png.b64, one line)
because the GitHub push route carries UTF-8 text, not binary files. This
program restores the exact bytes as entry.png.
"""
import base64
import os
import sys
from pathlib import Path


def output_dir() -> Path:
    return Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))


def main() -> int:
    here = Path(__file__).resolve().parent
    data = base64.b64decode((here / "entry.png.b64").read_text().strip())
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise SystemExit("entry.png.b64 does not hold a PNG")
    if len(data) > 1024 * 1024:
        raise SystemExit("image exceeds the 1 MiB gate")
    out = output_dir()
    out.mkdir(parents=True, exist_ok=True)
    (out / "entry.png").write_bytes(data)
    print(f"wrote {out / 'entry.png'} ({len(data)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
