"""Inspect source meshes before using them. Changes nothing.

  python pipeline/inspect_meshes.py
Writes assets/reports/inspection.json and inspection.md.

It answers three questions:
  1. What is really in each file (size, colour, holes, loose parts)?
  2. Do neighbouring structures sit close together, so the files share one
     coordinate frame?
  3. Which registry structures have no file?
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.spatial import cKDTree

from common import ROOT, load_mesh, load_structures, sha256, source_path, visual_kind

# Structures that touch or nearly touch in a real ear. A large gap here means
# the files do not share a frame, or a file is mislabelled.
NEIGHBOURS = [
    ("facial_nerve", "chorda_tympani"),
    ("chorda_tympani", "tympanic_membrane"),
    ("tympanic_membrane", "malleus"),
    ("malleus", "incus"),
    ("incus", "stapes"),
    ("stapes", "scala_vestibuli"),
    ("scala_vestibuli", "scala_tympani"),
    ("scala_tympani", "cochlear_nerve"),
    ("cochlear_nerve", "dura"),
    ("dura", "carotid_artery"),
    ("tympanic_membrane", "external_auditory_canal"),
    ("external_auditory_canal", "temporal_bone"),
]
GAP_WARNING_MM = 1.5   # screening value chosen for this project, not a clinical figure


def describe(path: Path) -> tuple[dict, np.ndarray]:
    mesh = load_mesh(path)
    low, high = mesh.bounds
    # UV seams split vertices, which looks like holes and loose parts. Judge the
    # shape on a copy joined by position only.
    joined = trimesh.Trimesh(mesh.vertices, mesh.faces, process=False)
    joined.merge_vertices(merge_tex=True, merge_norm=True)
    watertight, parts = bool(joined.is_watertight), int(joined.body_count)
    return {
        "file": path.name,
        "sha256": sha256(path),
        "vertices": len(mesh.vertices),
        "triangles": len(mesh.faces),
        "size_mm": [round(float(v), 3) for v in high - low],
        "min_mm": [round(float(v), 3) for v in low],
        "max_mm": [round(float(v), 3) for v in high],
        "surface_colour": visual_kind(mesh),
        "watertight": watertight,
        "loose_parts": parts,
        # Holes that go right through, like the arch of the stapes (genus).
        "through_holes": (2 * parts - int(joined.euler_number)) // 2 if watertight else None,
    }, np.asarray(mesh.vertices)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--source", type=Path, default=ROOT / "assets" / "source")
    parser.add_argument("--reports", type=Path, default=ROOT / "assets" / "reports")
    args = parser.parse_args()

    results, points, missing = {}, {}, []
    for item in load_structures():
        path = source_path(item, args.source)
        if path and path.exists():
            results[item["id"]], points[item["id"]] = describe(path)
        elif item["status"] == "available":
            missing.append(item["id"])

    gaps = []
    for a, b in NEIGHBOURS:
        if a in points and b in points:
            gap = float(cKDTree(points[a]).query(points[b])[0].min())
            gaps.append({"pair": [a, b], "nearest_vertex_gap_mm": round(gap, 3),
                         "ok": gap <= GAP_WARNING_MM})

    args.reports.mkdir(parents=True, exist_ok=True)
    (args.reports / "inspection.json").write_text(
        json.dumps({"meshes": results, "neighbour_gaps": gaps,
                    "missing_files": missing}, indent=2), encoding="utf-8")

    lines = ["# Mesh inspection", "",
             "| Structure | File | Triangles | Size (mm) | Colour | Watertight | Loose parts | Through holes |",
             "|---|---|---|---|---|---|---|---|"]
    for key, r in results.items():
        size = " x ".join(f"{v:.1f}" for v in r["size_mm"])
        lines.append(f"| {key} | {r['file']} | {r['triangles']} | {size} | "
                     f"{r['surface_colour']} | {r['watertight']} | {r['loose_parts']} | "
                     f"{r['through_holes']} |")
    lines += ["", "## Neighbour gaps", "", "| Pair | Gap (mm) | OK |", "|---|---|---|"]
    lines += [f"| {g['pair'][0]} / {g['pair'][1]} | {g['nearest_vertex_gap_mm']} | {g['ok']} |"
              for g in gaps]
    lines += ["", f"Missing files: {', '.join(missing) if missing else 'none'}", ""]
    (args.reports / "inspection.md").write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))

    return 1 if missing or not all(g["ok"] for g in gaps) else 0


if __name__ == "__main__":
    sys.exit(main())
