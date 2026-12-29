"""Download approved open datasets from Zenodo, with resume and MD5 checks.

Examples
  python pipeline/download_assets.py delta-colour            # 17.4 MB, start here
  python pipeline/download_assets.py delta-models            # about 50 MB out of DELTA.zip
  python pipeline/download_assets.py openear-delta --list    # show size only
  python pipeline/download_assets.py openear-delta --approve-large   # 14 GB

Files over 500 MB are refused unless --approve-large is given. The project
owner must say yes first; see CLAUDE.md.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import os
import shutil
import sys
import time
import zipfile
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
API = os.environ.get("ZENODO_API", "https://zenodo.org/api/records")
LARGE = 500 * 1024 * 1024
WORKERS = 4                 # small, to stay polite to Zenodo
ATTEMPTS = 5                # tries in a row without any new data
RETRY_WAIT = float(os.environ.get("RETRY_WAIT", "2"))   # seconds, grows per try
TIMEOUT = (10, 20)          # seconds to connect, seconds without any data

DATASETS = {
    # record id, files to take (None = all), checksums read from the public page
    "delta-colour": {"record": "4362584", "only": None, "expected": {}},
    # Only the useful folders of DELTA.zip. The rest is raw slice photographs.
    "delta-models": {
        "record": "1473724",
        "only": ["DELTA.zip"],
        "expected": {"DELTA.zip": "40d10195f9c6022fd5ce8594d295fcc0"},
        "members": ("07_3D_Models/", "06_Segmentation/",
                    "05_Registred_Slicer_Volumes/Transformations/"),
    },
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
    failures = 0
    while True:
        before = partial.stat().st_size if partial.exists() else 0
        try:
            stream(item, partial)
            break
        except requests.RequestException as error:
            now = partial.stat().st_size if partial.exists() else 0
            failures = 0 if now > before else failures + 1
            if failures == ATTEMPTS:
                raise SystemExit(f"{item['name']}: gave up after {ATTEMPTS} tries without "
                                 f"progress ({type(error).__name__}). Run again to resume.")
            print(f"  resuming at {now / 1e6:.0f} MB  {item['name']} ({type(error).__name__})",
                  flush=True)
            time.sleep(RETRY_WAIT * (failures + 1))
    if md5(partial) != item["md5"]:
        partial.unlink()
        raise SystemExit(f"{item['name']}: checksum mismatch, file removed. Run again.")
    partial.replace(target)
    print(f"  downloaded         {item['name']}")


BLOCK = 1 << 20             # bytes per request when reading parts of a remote zip


class RemoteFile(io.RawIOBase):
    """Read a file on the server in blocks, so a zip can be opened in place.

    Blocks are kept in `parts` on disk, so an interrupted run carries on.
    """

    def __init__(self, url: str, size: int, parts: Path):
        self.url, self.size, self.parts, self.place = url, size, parts, 0

    def readable(self) -> bool:
        return True

    def seekable(self) -> bool:
        return True

    def tell(self) -> int:
        return self.place

    def seek(self, offset: int, whence: int = io.SEEK_SET) -> int:
        self.place = offset + {io.SEEK_SET: 0, io.SEEK_CUR: self.place, io.SEEK_END: self.size}[whence]
        return self.place

    def block(self, number: int) -> bytes:
        first = number * BLOCK
        last = min(self.size, first + BLOCK) - 1
        kept = self.parts / f"{number}.block"
        if kept.exists():
            return kept.read_bytes()
        for attempt in range(1, ATTEMPTS + 1):
            try:
                with requests.get(self.url, timeout=TIMEOUT,
                                  headers={"Range": f"bytes={first}-{last}"}, stream=True) as reply:
                    reply.raise_for_status()
                    if reply.status_code != 206:
                        raise SystemExit("The server does not support reading parts of a file.")
                    data = reply.content
                if len(data) != last - first + 1:
                    raise requests.ConnectionError("short reply")
                break
            except requests.RequestException:
                if attempt == ATTEMPTS:
                    raise
                time.sleep(RETRY_WAIT * attempt)
        new = kept.with_suffix(".new")
        new.write_bytes(data)
        new.replace(kept)               # a half-written block is never mistaken for a full one
        return data

    def readinto(self, buffer) -> int:
        if self.place >= self.size:
            return 0
        number, offset = divmod(self.place, BLOCK)
        data = self.block(number)[offset:offset + len(buffer)]
        buffer[:len(data)] = data
        self.place += len(data)
        return len(data)


def fetch_members(item: dict, prefixes: tuple, folder: Path) -> None:
    """Copy chosen members out of a remote zip.

    The published MD5 covers the whole archive, so it cannot be checked here.
    zipfile checks each member against the CRC-32 stored in the archive.
    """
    parts = folder / ".parts"
    parts.mkdir(exist_ok=True)
    remote = RemoteFile(item["url"], item["size"], parts)
    with zipfile.ZipFile(io.BufferedReader(remote, BLOCK)) as archive:
        wanted = [e for e in archive.infolist() if e.filename.startswith(prefixes) and not e.is_dir()]
        print(f"  {sum(e.compress_size for e in wanted) / 1e6:10.1f} MB  in {len(wanted)} chosen files")
        missing = []
        for entry in wanted:
            target = folder / Path(entry.filename).name     # never trust a path from the net
            if target.exists() and zlib_crc(target) == entry.CRC:
                print(f"  ok (already here)  {target.name}")
            else:
                missing.append((entry, target))
        # The header before the data has a name and an extra field of unknown length.
        blocks = sorted({n for e, _ in missing
                         for n in range(e.header_offset // BLOCK,
                                        min(item["size"] - 1, e.header_offset + e.compress_size + 1000)
                                        // BLOCK + 1)})
        with ThreadPoolExecutor(WORKERS) as pool:
            for done, _ in enumerate(pool.map(remote.block, blocks), 1):
                if done % 10 == 0:
                    print(f"  {done} of {len(blocks)} MB", flush=True)
        for entry, target in missing:
            try:
                data = archive.read(entry)
            except zipfile.BadZipFile:
                shutil.rmtree(parts)                        # do not keep damaged blocks
                raise SystemExit(f"{entry.filename}: checksum does not match. Run again.")
            target.write_bytes(data)
            print(f"  downloaded         {target.name}")
    shutil.rmtree(parts)


def zlib_crc(path: Path) -> int:
    return zlib.crc32(path.read_bytes())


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
    members = DATASETS[args.dataset].get("members")
    if members:
        folder = args.out / args.dataset
        folder.mkdir(parents=True, exist_ok=True)
        fetch_members(files[0], members, folder)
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
