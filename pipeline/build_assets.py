"""Turn source meshes into web-ready GLB files plus a manifest.

  python pipeline/build_assets.py
Output: public/models/<structure_id>.<lod>.glb and public/models/manifest.json

Safety rules built in:
  - Every structure gets the same translation and rotation. No structure is
    ever moved on its own, so spatial relationships stay as scanned.
  - A mirroring transform is refused, because it would turn a left ear into a
    right ear.
  - A simplified mesh is kept only if its sampled deviation is within the
    limit. Otherwise the build retries with more triangles, and finally keeps
    the original.
"""
from __future__ import annotations

import argparse
import io
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import fast_simplification
import numpy as np
import trimesh
from PIL import Image
from scipy.spatial import cKDTree

from common import (ROOT, load_mesh, load_structures, sha256,
                    surface_deviation, visual_kind)

# LOD name -> (share of triangles to keep, largest allowed sampled deviation, mm)
# The limits are project choices. The source segmentation voxels are 0.125 mm.
LODS = {"high": (1.0, 0.0), "medium": (0.5, 0.05), "low": (0.2, 0.12)}
TEXTURE_SIDE = {"high": 2048, "medium": 1024, "low": 512}   # pixels, never enlarged


def read_rotation(path: Path) -> tuple[np.ndarray, dict]:
    """Read the shared rotation. Refuse anything that is not a pure rotation."""
    config = json.loads(path.read_text(encoding="utf-8"))
    matrix = np.array(config["rotation"], dtype=float)
    if matrix.shape != (3, 3) or not np.allclose(matrix @ matrix.T, np.eye(3), atol=1e-6):
        raise SystemExit("orientation.json: rotation is not orthonormal")
    if not np.isclose(np.linalg.det(matrix), 1.0, atol=1e-6):
        raise SystemExit("orientation.json: this matrix mirrors the ear and would "
                         "swap left and right. Refused.")
    return matrix, config


def colours_to_linear(mesh: trimesh.Trimesh) -> None:
    """glTF reads COLOR_0 as linear light, while PLY colours are normally sRGB.

    Without this step the specimen colours look washed out in the browser.
    """
    rgba = np.asarray(mesh.visual.vertex_colors, dtype=np.float64) / 255.0
    rgb = rgba[:, :3]
    rgba[:, :3] = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    mesh.visual.vertex_colors = np.round(rgba * 255).astype(np.uint8)


def textured(mesh: trimesh.Trimesh, path: Path, side: int) -> None:
    """Put the published texture inside the GLB, as JPEG to keep it small."""
    image = Image.open(path).convert("RGB")
    image.thumbnail((side, side), Image.LANCZOS)
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=90)
    mesh.visual = trimesh.visual.TextureVisuals(
        uv=mesh.visual.uv,
        material=trimesh.visual.material.PBRMaterial(
            baseColorTexture=Image.open(buffer), metallicFactor=0.0, roughnessFactor=0.8))


def is_closed(mesh: trimesh.Trimesh) -> bool:
    joined = trimesh.Trimesh(mesh.vertices, mesh.faces, process=False)
    joined.merge_vertices(merge_tex=True, merge_norm=True)
    return bool(joined.is_watertight)


def simplify(mesh: trimesh.Trimesh, keep: float, limit: float):
    """Reduce triangles while staying inside the deviation limit."""
    if visual_kind(mesh) == "uv":
        # Decimation here would break the texture mapping.
        return mesh, {"max_mm": 0.0, "note": "UV mesh kept at full resolution"}
    while keep < 0.95:
        points, faces = fast_simplification.simplify(
            np.asarray(mesh.vertices, dtype=np.float32),
            np.asarray(mesh.faces, dtype=np.int32),
            target_reduction=1.0 - keep)
        small = trimesh.Trimesh(points, faces, process=False)
        if len(small.faces) > 0:
            deviation = surface_deviation(mesh, small)
            # A closed surface must stay closed, or the cutting planes would leak.
            if deviation["max_mm"] <= limit and is_closed(small) >= is_closed(mesh):
                if visual_kind(mesh) == "vertex_colour":
                    nearest = cKDTree(mesh.vertices).query(small.vertices)[1]
                    small.visual.vertex_colors = mesh.visual.vertex_colors[nearest]
                return small, deviation
        keep += 0.15
    return mesh, {"max_mm": 0.0, "note": "no reduction met the limit; original kept"}


def build_one(item: dict, folder: Path, out: Path, transform: np.ndarray) -> dict:
    """Write all detail levels of one structure and return its manifest entry."""
    key, path = item["id"], folder / item["source_file"]
    mesh = load_mesh(path)
    texture = folder / item["texture_file"] if item.get("texture_file") else None
    entry = {"label": item["label"], "source_file": path.name,
             "source_sha256": sha256(path), "source_triangles": len(mesh.faces),
             "lods": {}}
    for lod, (keep, limit) in LODS.items():
        small, deviation = (mesh, {"max_mm": 0.0}) if lod == "high" else simplify(mesh, keep, limit)
        placed = small.copy()
        placed.apply_transform(transform)
        if visual_kind(placed) == "vertex_colour":
            colours_to_linear(placed)
        elif visual_kind(placed) == "uv" and texture and texture.exists():
            textured(placed, texture, TEXTURE_SIDE[lod])
        scene = trimesh.Scene()
        scene.add_geometry(placed, node_name=key, geom_name=key)
        target = out / f"{key}.{lod}.glb"
        target.write_bytes(scene.export(file_type="glb", include_normals=True))
        entry["lods"][lod] = {"file": target.name, "triangles": len(placed.faces),
                              "bytes": target.stat().st_size,
                              "sampled_deviation": deviation}
    return entry


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--source", type=Path, default=ROOT / "assets" / "source" / "delta-colour")
    parser.add_argument("--out", type=Path, default=ROOT / "public" / "models")
    parser.add_argument("--orientation", type=Path, default=ROOT / "pipeline" / "orientation.json")
    args = parser.parse_args()

    rotation, orientation = read_rotation(args.orientation)
    meshes = {}
    for item in load_structures():
        name = item.get("source_file")
        if name and (args.source / name).exists():
            meshes[item["id"]] = (item, load_mesh(args.source / name))
    if not meshes:
        print(f"No source meshes in {args.source}. Run download_assets.py first.")
        return 1

    # One shared centre for the whole ear.
    lows = np.min([m.bounds[0] for _, m in meshes.values()], axis=0)
    highs = np.max([m.bounds[1] for _, m in meshes.values()], axis=0)
    centre = (lows + highs) / 2.0
    transform = np.eye(4)
    transform[:3, :3] = rotation
    transform[:3, 3] = -rotation @ centre

    args.out.mkdir(parents=True, exist_ok=True)
    manifest = {
        "scene_unit": "millimetre",
        "vertex_colour_encoding": "linear (converted from assumed sRGB source)",
        "unit_status": "assumed until checked against the source documentation",
        "shared_transform_row_major": transform.round(9).tolist(),
        "orientation_verified": bool(orientation["verified"]),
        "laterality": orientation["laterality"],
        "structures": {},
    }
    # Structures do not depend on each other, so build them side by side.
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as pool:
        jobs = {key: pool.submit(build_one, item, args.source, args.out, transform)
                for key, (item, _) in meshes.items()}
        for key, job in jobs.items():
            entry = manifest["structures"][key] = job.result()
            counts = " / ".join(str(v["triangles"]) for v in entry["lods"].values())
            print(f"  {key:22s} {counts} triangles")

    (args.out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Wrote {args.out / 'manifest.json'}")
    if not orientation["verified"]:
        print("NOTE: orientation and left/right side are NOT verified yet. "
              "The app must say so until pipeline/orientation.json is reviewed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
