"""Crop and resize the openly licensed clinical photographs for the app.

Reads data/photos.json and assets/source/photos/, writes public/photos/.
Only cropping and resizing: colours and content are never changed.
"""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SIDE = 1000


def round_view(image: Image.Image) -> tuple[int, int, int, int]:
    """Box around the round view of the otoscope, found from its black surround."""
    small = np.asarray(image.convert("L").resize((400, round(400 * image.height / image.width))))
    lit = small > 40
    columns, rows = np.where(lit.mean(0) > 0.06)[0], np.where(lit.mean(1) > 0.06)[0]
    k = image.width / 400
    x0, x1, y0, y1 = columns[0] * k, (columns[-1] + 1) * k, rows[0] * k, (rows[-1] + 1) * k
    side, cx, cy = min(x1 - x0, y1 - y0) * 0.985, (x0 + x1) / 2, (y0 + y1) / 2
    return round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2)


def main() -> None:
    out = ROOT / "public" / "photos"
    out.mkdir(parents=True, exist_ok=True)
    for photo in json.loads((ROOT / "data" / "photos.json").read_text())["photos"]:
        source = ROOT / "assets" / "source" / "photos" / photo["source_file"]
        if hashlib.sha256(source.read_bytes()).hexdigest() != photo["source_sha256"]:
            raise SystemExit(f"{source.name} is not the file that was checked")
        image = Image.open(source).convert("RGB")
        box = round_view(image) if photo["shape"] == "round" else tuple(
            round(v * s) for v, s in zip(photo["crop"], (image.width, image.height) * 2))
        image = image.crop(box)
        image.thumbnail((SIDE, SIDE), Image.LANCZOS)
        image.save(out / photo["file"], quality=86, optimize=True)
        print(photo["file"], image.size, (out / photo["file"]).stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
