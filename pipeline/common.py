"""Shared helpers for the ear asset pipeline.

Scene convention used everywhere in this project:
  1 scene unit = 1 millimetre. This is written into the manifest and must
  not be changed silently, because the measurement tool depends on it.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parent.parent
STRUCTURES_FILE = ROOT / "data" / "structures.json"


def load_structures(path: Path = STRUCTURES_FILE) -> list[dict]:
    """Return the structure registry (one dict per anatomical structure)."""
    return json.loads(path.read_text(encoding="utf-8"))["structures"]


def source_path(item: dict, base: Path) -> Path | None:
    """Where the published file of a structure sits: base/<source_set>/<file>."""
    name = item.get("source_file")
    return base / item.get("source_set", "delta-colour") / name if name else None


def load_mesh(path: Path) -> trimesh.Trimesh:
    """Load a mesh without merging or reordering vertices.

    process=False keeps the source geometry exactly as published.
    """
    mesh = trimesh.load(path, process=False, force="mesh")
    if not isinstance(mesh, trimesh.Trimesh) or len(mesh.faces) == 0:
        raise ValueError(f"{path.name}: no triangles found")
    if not np.isfinite(mesh.vertices).all():
        raise ValueError(f"{path.name}: contains NaN or infinite vertices")
    return mesh


def visual_kind(mesh: trimesh.Trimesh) -> str:
    """Return 'uv', 'vertex_colour' or 'none'."""
    if mesh.visual.kind == "texture" and getattr(mesh.visual, "uv", None) is not None:
        return "uv"
    if mesh.visual.kind == "vertex":
        return "vertex_colour"
    return "none"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def surface_deviation(a: trimesh.Trimesh, b: trimesh.Trimesh,
                      samples: int = 20000, seed: int = 7) -> dict:
    """Two-way surface distance in mm, estimated from sampled points.

    Points are sampled on each surface and measured to the closest point of
    the other surface. The result is an estimate, not an exact Hausdorff
    distance, so report it as "sampled".
    """
    def one_way(source: trimesh.Trimesh, target: trimesh.Trimesh) -> np.ndarray:
        points, _ = trimesh.sample.sample_surface(source, samples, seed=seed)
        distances = []
        query = trimesh.proximity.ProximityQuery(target)
        for start in range(0, len(points), 5000):      # chunks keep memory low
            _, dist, _ = query.on_surface(points[start:start + 5000])
            distances.append(dist)
        return np.concatenate(distances)

    both = np.concatenate([one_way(a, b), one_way(b, a)])
    return {
        "samples_each_way": samples,
        "mean_mm": round(float(both.mean()), 5),
        "p95_mm": round(float(np.percentile(both, 95)), 5),
        "max_mm": round(float(both.max()), 5),
    }
