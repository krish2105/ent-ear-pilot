"""Download approved open datasets from Zenodo, with resume and MD5 checks.

Examples
  python pipeline/download_assets.py delta-colour            # 17.4 MB, start here
  python pipeline/download_assets.py openear-delta --list    # show size only
  python pipeline/download_assets.py openear-delta --approve-large   # 14 GB

Files over 500 MB are refused unless --approve-large is given. The project
owner must say yes first; see CLAUDE.md.
"""
from __future__ import annotations

import argparse
import hashlib
import os
import shutil
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
API = os.environ.get("ZENODO_API", "https://zenodo.org/api/records")
LARGE = 500 * 1024 * 1024
WORKERS = 4                 # small, to stay polite to Zenodo
ATTEMPTS = 5
TIMEOUT = (10, 20)          # seconds to connect, seconds without any data

DATASETS = {
    # record id, files to take (None = all), checksums read from the public page
    "delta-colour": {"record": "4362584", "only": None, "expected": {}},
    "openear-delta": {
        "record": "1473724",
        "only": ["DELTA.zip"],
        "expected": {"DELTA.zip": "40d10195f9c6022fd5ce8594d295fcc0"},
    },
}


def md5(path: Path) -> str:
    digest = hashlib.md5()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def list_files(name: str) -> list[dict]:
    """Read file names, sizes and checksums from the Zenodo record."""
    spec = DATASETS[name]
    reply = requests.get(f"{API}/{spec['record']}", timeout=60)
    reply.raise_for_status()
    files = []
    for item in reply.json()["files"]:
        key = Path(item["key"]).name            # never trust a path from the net
        if spec["only"] and key not in spec["only"]:
            continue
        checksum = item["checksum"].removeprefix("md5:")
        expected = spec["expected"].get(key)
        if expected and expected != checksum:
            raise SystemExit(f"{key}: record checksum changed since this pack was "
                             "written. Stop and review the record's version notes.")
        files.append({"name": key, "size": item["size"], "md5": checksum,
                      "url": item["links"]["self"]})
    if not files:
        raise SystemExit(f"{name}: no matching files in the record")
    return files


def stream(item: dict, partial: Path) -> None:
    """Append what is still missing to the partial file."""
    done = partial.stat().st_size if partial.exists() else 0
    if done >= item["size"]:
        return
    headers = {"Range": f"bytes={done}-"} if done else {}
    with requests.get(item["url"], headers=headers, stream=True, timeout=TIMEOUT) as reply:
        reply.raise_for_status()
        mode = "ab" if reply.status_code == 206 else "wb"   # server may ignore Range
        with partial.open(mode) as handle:
            for block in reply.iter_content(1 << 16):
                handle.write(block)


def fetch(item: dict, folder: Path) -> None:
    """Download one file. Resumes after a stall or a drop, then verifies its MD5."""
    target = folder / item["name"]
    if target.exists() and md5(target) == item["md5"]:
        print(f"  ok (already here)  {item['name']}")
        return
    partial = target.with_name(target.name + ".part")
    for attempt in range(1, ATTEMPTS + 1):
        try:
            stream(item, partial)
            break
        except requests.RequestException as error:
            if attempt == ATTEMPTS:
                raise SystemExit(f"{item['name']}: gave up after {ATTEMPTS} tries "
                                 f"({type(error).__name__}). Run again to resume.")
            print(f"  retry {attempt}            {item['name']} ({type(error).__name__})")
            time.sleep(attempt)
    if md5(partial) != item["md5"]:
        partial.unlink()
        raise SystemExit(f"{item['name']}: checksum mismatch, file removed. Run again.")
    partial.replace(target)
    print(f"  downloaded         {item['name']}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("dataset", choices=sorted(DATASETS))
    parser.add_argument("--list", action="store_true", help="show files and stop")
    parser.add_argument("--approve-large", action="store_true",
                        help="owner has approved a download over 500 MB")
    parser.add_argument("--out", type=Path, default=ROOT / "assets" / "source")
    args = parser.parse_args()

    files = list_files(args.dataset)
    total = sum(f["size"] for f in files)
    for item in files:
        print(f"  {item['size'] / 1e6:10.1f} MB  {item['name']}")
    print(f"  {total / 1e6:10.1f} MB  total")
    if args.list:
        return 0
    if total > LARGE and not args.approve_large:
        print("Refused: over 500 MB. Get the owner's approval, then add --approve-large.")
        return 2

    folder = args.out / args.dataset
    folder.mkdir(parents=True, exist_ok=True)
    free = shutil.disk_usage(folder).free
    if free < total * 2.5:                      # archive + extracted copy
        print(f"Refused: needs about {total * 2.5 / 1e9:.1f} GB free, has {free / 1e9:.1f} GB.")
        return 2
    with ThreadPoolExecutor(WORKERS) as pool:
        jobs = [pool.submit(fetch, item, folder) for item in files]
    failed = [str(job.exception()) for job in jobs if job.exception()]
    if failed:
        print("\n".join(failed), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
