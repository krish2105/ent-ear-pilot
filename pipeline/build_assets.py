"""Turn source meshes into web-ready GLB files plus a manifest.

  python pipeline/build_assets.py
Output: public/models/<structure_id>.<lod>.glb and public/models/manifest.json

Safety rules built in:
  - Every structure gets the same translation and rotation. No structure is
    ever moved on its own, so spatial relationships stay as scanned.
  - A mirroring transform is refused, because it would turn a left ear into a
    right ear.
  - The bone is cropped with a plain box, because the whole block has 3.3
    million triangles. The box is the only thing we add: its six flat sides are
    cut faces, not anatomy.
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
import manifold3d
import numpy as np
import trimesh
from PIL import Image
from scipy.spatial import cKDTree

from common import (ROOT, load_mesh, load_structures, sha256, source_path,
                    surface_deviation, visual_kind)

# LOD name -> (share of triangles to keep, largest allowed sampled deviation, mm)
# The limits are project choices. The source segmentation voxels are 0.125 mm.
LODS = {"high": (1.0, 0.0), "medium": (0.5, 0.05), "low": (0.2, 0.12)}
# Cropped bone: LOD name -> simplification tolerance, mm. Checked in solid_deviation.
SOLID_LODS = {"high": 0.04, "medium": 0.1, "low": 0.15}
SPECK = 0.02                # mm3, a loose part below this is segmentation dust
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


def unbalanced(faces: np.ndarray, count: int) -> np.ndarray:
    """Mark triangle sides that are not met by a neighbour running the other way."""
    sides = np.stack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]], axis=1).astype(np.int64)
    there = (sides[..., 0] * count + sides[..., 1]).ravel()
    back = (sides[..., 1] * count + sides[..., 0]).ravel()
    keys, index = np.unique(np.concatenate([there, back]), return_inverse=True)
    ways = np.bincount(index[:len(there)], minlength=len(keys))
    return (ways[index[:len(there)]] != ways[index[len(there):]]).reshape(-1, 3)


def turn_flipped(mesh: trimesh.Trimesh) -> tuple[np.ndarray, dict]:
    """Make all triangles face outwards without moving or adding any surface.

    The published bone has a few small patches that face inwards, and some
    triangles stored twice. Two copies of a triangle cancel out.
    """
    faces = np.asarray(mesh.faces)
    _, index, copies = np.unique(np.sort(faces, axis=1), axis=0,
                                 return_inverse=True, return_counts=True)
    faces = faces[copies[index.ravel()] == 1].copy()
    dropped, turned = len(mesh.faces) - len(faces), 0
    for _ in range(10):
        wrong = unbalanced(faces, len(mesh.vertices))
        if not wrong.any():
            break
        # Patches are groups of triangles joined by correct sides.
        sides = np.sort(np.stack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]], axis=1), axis=2)
        keys = (sides[..., 0].astype(np.int64) * len(mesh.vertices) + sides[..., 1])
        owner = np.repeat(np.arange(len(faces)), 3)[~wrong.ravel()]
        good = keys.ravel()[~wrong.ravel()]
        order = np.argsort(good, kind="stable")
        same = good[order][1:] == good[order][:-1]
        pairs = np.column_stack([owner[order][:-1][same], owner[order][1:][same]])
        patch = trimesh.graph.connected_component_labels(pairs, node_count=len(faces))
        size = np.bincount(patch)
        small = [p for p in np.unique(patch[wrong.any(axis=1)]) if size[p] < 0.01 * len(faces)]
        flip = np.isin(patch, small)
        faces[flip] = faces[flip][:, ::-1]
        turned += int(flip.sum())
    return faces, {"duplicate_triangles_dropped": dropped, "triangles_turned": turned}


def rejoin_knots(points: np.ndarray, faces: np.ndarray, widest: float = 0.3):
    """Rejoin the last tangled spots with the points around them. No new points.

    Only for spots far smaller than anything a student can see. Refuses more.
    """
    note = {"knots_rejoined": 0, "widest_knot_mm": 0.0}
    for _ in range(5):
        wrong = unbalanced(faces, len(points)).any(axis=1)
        if not wrong.any():
            break
        around = np.isin(faces, np.unique(faces[wrong])).any(axis=1) if note["knots_rejoined"] else wrong
        faces = faces[~around]
        sides = np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]).astype(np.int64)
        there, back = sides[:, 0] * len(points) + sides[:, 1], sides[:, 1] * len(points) + sides[:, 0]
        onward: dict[int, list[int]] = {}
        for start, end in sides[~np.isin(back, there)].tolist():
            onward.setdefault(end, []).append(start)
        while onward:
            trail = [next(iter(onward))]
            while True:                                 # follow the rim of the hole
                following = onward.get(trail[-1])
                if not following:
                    raise SystemExit("The bone mesh has a hole that cannot be followed.")
                step = following.pop()
                if not following:
                    del onward[trail[-1]]
                if step in trail:                       # a full loop: close it
                    loop = trail[trail.index(step):]
                    trail = trail[:trail.index(step) + 1]
                    width = float(np.ptp(points[loop], axis=0).max())
                    if width > widest:
                        raise SystemExit(f"A faulty spot is {width:.2f} mm wide. Too large to rejoin.")
                    fan = [[loop[0], a, b] for a, b in zip(loop[1:], loop[2:])]
                    faces = np.vstack([faces, np.array(fan, dtype=faces.dtype).reshape(-1, 3)])
                    note["knots_rejoined"] += 1
                    note["widest_knot_mm"] = max(note["widest_knot_mm"], round(width, 3))
                    if len(trail) == 1:
                        break
                else:
                    trail.append(step)
    return faces, note


def crop_solid(mesh: trimesh.Trimesh, box: np.ndarray):
    """Cut a box out of a solid. The cut faces are closed, as in a sawn block."""
    faces, note = turn_flipped(mesh)
    faces, knots = rejoin_knots(np.asarray(mesh.vertices), faces)
    note.update(knots)
    solid = manifold3d.Manifold(manifold3d.Mesh(np.asarray(mesh.vertices, dtype=np.float32),
                                                faces.astype(np.uint32)))
    if solid.status() != manifold3d.Error.NoError:
        raise SystemExit(f"The bone mesh is not a clean solid: {solid.status()}")
    cube = manifold3d.Manifold.cube((box[1] - box[0]).tolist()).translate(box[0].tolist())
    return solid ^ cube, {**note, "crop_box_source_mm": box.round(3).tolist()}


def from_solid(solid) -> trimesh.Trimesh:
    data = solid.to_mesh()
    return trimesh.Trimesh(data.vert_properties[:, :3], data.tri_verts, process=False)


def solid_deviation(source: trimesh.Trimesh, small: trimesh.Trimesh, tolerance: float) -> dict:
    """Compare a simplified solid with its source, in both directions.

    Nothing may appear where the source has no surface. The other way round,
    films without thickness and the smallest air cells may close.
    """
    def distance(start, end):
        points = trimesh.sample.sample_surface(start, 20_000, seed=1)[0]
        return np.abs(trimesh.proximity.closest_point(end, points)[1])

    added, lost = distance(small, source), distance(source, small)
    result = {"samples_each_way": 20_000,
              "mean_mm": round(float(np.concatenate([added, lost]).mean()), 5),
              "added_surface_max_mm": round(float(added.max()), 5),
              "lost_surface_max_mm": round(float(lost.max()), 5),
              "lost_surface_over_0.2_mm_percent": round(float((lost > 0.2).mean() * 100), 4),
              "volume_change_percent": round(float(small.volume / source.volume - 1) * 100, 4)}
    if (added.max() > tolerance or (lost > 0.2).mean() > 0.001 or not small.is_watertight
            or abs(result["volume_change_percent"]) > 0.1):
        raise SystemExit(f"Simplified bone is outside the limits: {result}")
    return result


def crisp_cut(mesh: trimesh.Trimesh, box: np.ndarray) -> trimesh.Trimesh:
    """Give the flat cut faces their own points, so the shading has a hard edge."""
    corners = mesh.vertices[mesh.faces]
    flat = np.zeros(len(mesh.faces), dtype=int)
    for axis in range(3):
        for side in range(2):
            # Simplification may shift a cut face a little, so allow 0.05 mm.
            on = (np.all(np.abs(corners[:, :, axis] - box[side][axis]) < 0.05, axis=1)
                  & (np.abs(mesh.face_normals[:, axis]) > 0.99))
            flat[on] = 1 + axis * 2 + side
    parts = [mesh.submesh([np.flatnonzero(flat == k)], append=True, repair=False)
             for k in np.unique(flat)]
    return trimesh.util.concatenate(parts)


def without_specks(mesh: trimesh.Trimesh) -> tuple[trimesh.Trimesh, dict]:
    """Drop loose dust left by the segmentation. Real parts are far larger."""
    joined = trimesh.Trimesh(mesh.vertices, mesh.faces, process=False)
    joined.merge_vertices()
    parts = joined.split(only_watertight=False)
    kept = [p for p in parts if abs(p.volume) >= SPECK]
    note = {"specks_dropped": len(parts) - len(kept),
            "specks_volume_mm3": round(float(sum(abs(p.volume) for p in parts) -
                                             sum(abs(p.volume) for p in kept)), 4)}
    return (trimesh.util.concatenate(kept) if len(kept) > 1 else kept[0]), note


def build_one(item: dict, base: Path, out: Path, transform: np.ndarray,
              box: np.ndarray) -> dict:
    """Write all detail levels of one structure and return its manifest entry."""
    key, path = item["id"], source_path(item, base)
    mesh = load_mesh(path)
    texture = path.with_name(item["texture_file"]) if item.get("texture_file") else None
    entry = {"label": item["label"], "source_file": path.name,
             "source_sha256": sha256(path), "source_triangles": len(mesh.faces),
             "lods": {}}
    solid = None
    if item.get("drop_specks"):
        mesh, entry["cleaning"] = without_specks(mesh)
    if item.get("crop_margin_mm") is not None:
        solid, entry["cleaning"] = crop_solid(mesh, box)
        mesh = from_solid(solid)
    for lod, (keep, limit) in LODS.items():
        if solid is not None:
            small = from_solid(solid.simplify(SOLID_LODS[lod]))
            deviation = solid_deviation(mesh, small, SOLID_LODS[lod])
            small = crisp_cut(small, box)
        elif lod == "high":
            small, deviation = mesh, {"max_mm": 0.0}
        else:
            small, deviation = simplify(mesh, keep, limit)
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
    parser.add_argument("--source", type=Path, default=ROOT / "assets" / "source")
    parser.add_argument("--out", type=Path, default=ROOT / "public" / "models")
    parser.add_argument("--orientation", type=Path, default=ROOT / "pipeline" / "orientation.json")
    args = parser.parse_args()

    rotation, orientation = read_rotation(args.orientation)
    meshes = {}
    for item in load_structures():
        path = source_path(item, args.source)
        if path and path.exists():
            meshes[item["id"]] = (item, load_mesh(path))
    if not meshes:
        print(f"No source meshes in {args.source}. Run download_assets.py first.")
        return 1

    # One shared centre for the whole ear, from the colour set. Adding bone or
    # canal later must not shift the models that are already reviewed.
    colour_set = [m for item, m in meshes.values() if "source_set" not in item] or \
                 [m for _, m in meshes.values()]
    lows = np.min([m.bounds[0] for m in colour_set], axis=0)
    highs = np.max([m.bounds[1] for m in colour_set], axis=0)
    centre = (lows + highs) / 2.0
    transform = np.eye(4)
    transform[:3, :3] = rotation
    transform[:3, 3] = -rotation @ centre

    # The bone is cut around everything except itself and the large dura block.
    margin = max((item.get("crop_margin_mm") or 0.0 for item, _ in meshes.values()))
    inner = [m for key, (item, m) in meshes.items()
             if key != "dura" and item.get("crop_margin_mm") is None] or colour_set
    box = np.array([np.min([m.bounds[0] for m in inner], axis=0) - margin,
                    np.max([m.bounds[1] for m in inner], axis=0) + margin])

    args.out.mkdir(parents=True, exist_ok=True)
    manifest = {
        "scene_unit": "millimetre",
        "vertex_colour_encoding": "linear (converted from assumed sRGB source)",
        "unit_status": "millimetre: DELTA.zip stores the CT with a 0.1252 spacing, and the paper gives 125 micrometre voxels",
        "shared_transform_row_major": transform.round(9).tolist(),
        "orientation_verified": bool(orientation["verified"]),
        "laterality": orientation["laterality"],
        "structures": {},
    }
    # Structures do not depend on each other, so build them side by side.
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as pool:
        jobs = {key: pool.submit(build_one, item, args.source, args.out, transform, box)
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
