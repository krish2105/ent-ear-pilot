"""Pipeline tests. Run: python -m pytest pipeline -q

The shapes below are plain geometric test objects. They are NOT anatomy and
must never be copied into public/models or shown in the app.
"""
import hashlib
import json
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import numpy as np
import pytest
import trimesh
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from common import load_structures, surface_deviation  # noqa: E402

CHAIN = ["facial_nerve", "chorda_tympani", "tympanic_membrane", "malleus", "incus", "stapes",
         "scala_vestibuli", "scala_tympani", "cochlear_nerve", "dura", "carotid_artery"]


def run(script, *args, env=None):
    return subprocess.run([sys.executable, str(HERE / script), *map(str, args)],
                          capture_output=True, text=True, env=env)


@pytest.fixture
def source(tmp_path):
    """Coloured test spheres standing in for the source files, 1 mm apart."""
    folder = tmp_path / "source"
    folder.mkdir()
    files = {s["id"]: s["source_file"] for s in load_structures() if s.get("source_file")}
    for index, (key, name) in enumerate(files.items()):
        place = CHAIN.index(key) if key in CHAIN else index + 10
        ball = trimesh.creation.icosphere(subdivisions=4, radius=0.5)
        ball.apply_translation([place * 1.0 + 40, 5, -7])
        colours = np.full((len(ball.vertices), 4), [200, 180, 150, 255], dtype=np.uint8)
        ball.visual.vertex_colors = colours
        ball.export(folder / name)
    return folder


def test_registry_is_consistent():
    items = load_structures()
    ids = [i["id"] for i in items]
    assert len(ids) == len(set(ids))
    for item in items:
        assert (item["status"] == "available") == bool(item.get("source_file"))
        if item["status"] == "inside_other_mesh":
            assert next(i for i in items if i["id"] == item["inside"])["status"] == "available"


def test_inspection_passes_on_shared_frame(source, tmp_path):
    result = run("inspect_meshes.py", "--source", source, "--reports", tmp_path / "r")
    assert result.returncode == 0, result.stdout + result.stderr


def test_inspection_flags_a_displaced_structure(source, tmp_path):
    name = next(s["source_file"] for s in load_structures() if s["id"] == "stapes")
    mesh = trimesh.load(source / name, process=False)
    mesh.apply_translation([0, 30, 0])
    mesh.export(source / name)
    result = run("inspect_meshes.py", "--source", source, "--reports", tmp_path / "r")
    assert result.returncode == 1


def test_build_keeps_relative_positions_and_limits(source, tmp_path):
    out = tmp_path / "models"
    result = run("build_assets.py", "--source", source, "--out", out)
    assert result.returncode == 0, result.stdout + result.stderr
    manifest = json.loads((out / "manifest.json").read_text())
    centres = {}
    for key in ("malleus", "incus"):
        scene = trimesh.load(out / f"{key}.high.glb", process=False)
        assert key in scene.graph.nodes_geometry
        centres[key] = scene.bounds.mean(axis=0)
        for lod, limit in (("medium", 0.05), ("low", 0.12)):
            info = manifest["structures"][key]["lods"][lod]
            assert info["sampled_deviation"]["max_mm"] <= limit
            assert info["triangles"] < manifest["structures"][key]["source_triangles"]
            small = trimesh.load(out / info["file"], process=False, force="mesh")
            assert small.visual.kind == "vertex"      # colour survived
            small.merge_vertices(merge_tex=True, merge_norm=True)
            assert small.is_watertight                # a closed surface stays closed
    # sRGB 200,180,150 must arrive as linear light, about 147,116,78.
    high = trimesh.load(out / "malleus.high.glb", process=False, force="mesh")
    assert np.allclose(high.visual.vertex_colors[0][:3], [147, 116, 78], atol=2)
    assert np.allclose(centres["incus"] - centres["malleus"], [1, 0, 0], atol=1e-4)


def textured_ball(folder):
    """Overwrite the facial nerve stand-in with a closed UV-mapped test sphere."""
    item = next(s for s in load_structures() if s["id"] == "facial_nerve")
    ball = trimesh.creation.uv_sphere(radius=0.5, count=[16, 16])
    ball.apply_translation([40, 5, -7])
    # Give every triangle its own vertices, as UV seams do in the real OBJ files.
    points, faces = ball.triangles.reshape(-1, 3), np.arange(len(ball.faces) * 3).reshape(-1, 3)
    split = trimesh.Trimesh(points, faces, process=False)
    split.visual = trimesh.visual.TextureVisuals(uv=np.random.default_rng(1).random((len(points), 2)))
    split.export(folder / item["source_file"])
    Image.new("RGB", (2048, 2048), (200, 180, 90)).save(folder / item["texture_file"])


def test_inspection_sees_through_uv_seams(source, tmp_path):
    textured_ball(source)
    run("inspect_meshes.py", "--source", source, "--reports", tmp_path / "r")
    found = json.loads((tmp_path / "r" / "inspection.json").read_text())["meshes"]["facial_nerve"]
    assert (found["watertight"], found["loose_parts"], found["through_holes"]) == (True, 1, 0)


def test_build_embeds_the_texture(source, tmp_path):
    textured_ball(source)
    result = run("build_assets.py", "--source", source, "--out", tmp_path / "m")
    assert result.returncode == 0, result.stdout + result.stderr
    for lod, side in (("high", 2048), ("medium", 1024), ("low", 512)):
        mesh = trimesh.load(tmp_path / "m" / f"facial_nerve.{lod}.glb", process=False, force="mesh")
        image = mesh.visual.material.baseColorTexture
        assert image.size == (side, side)
        assert np.allclose(image.getpixel((9, 9)), (200, 180, 90), atol=3)
        assert mesh.visual.material.metallicFactor == 0


def test_mirror_transform_is_refused(source, tmp_path):
    bad = tmp_path / "orientation.json"
    bad.write_text(json.dumps({"rotation": [[-1, 0, 0], [0, 1, 0], [0, 0, 1]],
                               "verified": False, "laterality": "unknown"}))
    result = run("build_assets.py", "--source", source, "--out", tmp_path / "m",
                 "--orientation", bad)
    assert result.returncode != 0
    assert "mirrors" in result.stderr


def test_deviation_measures_a_known_offset():
    a = trimesh.creation.icosphere(subdivisions=4, radius=1.0)
    b = trimesh.creation.icosphere(subdivisions=4, radius=1.1)
    assert surface_deviation(a, b, samples=2000)["mean_mm"] == pytest.approx(0.1, abs=0.005)


@pytest.mark.parametrize("ending", ["good", "corrupt", "dropped"])
def test_download_resumes_and_verifies(tmp_path, ending):
    """Uses a local stand-in for Zenodo; no internet needed.

    "dropped": the server cuts the connection halfway once, as Zenodo did on
    29 Dec 2026. The script must carry on from the partial file by itself.
    """
    import os
    payload = b"x" * 300_000 + b"end"
    listed = hashlib.md5(b"other" if ending == "corrupt" else payload).hexdigest()
    starts = []

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path == "/api/4362584":
                body = json.dumps({"files": [{
                    "key": "Malleus.ply", "size": len(payload), "checksum": f"md5:{listed}",
                    "links": {"self": f"http://127.0.0.1:{port}/file"}}]}).encode()
                self.send_response(200)
            else:
                start = int(self.headers.get("Range", "bytes=0-")[6:-1])
                starts.append(start)
                body = payload[start:]
                self.send_response(206 if start else 200)
                if ending == "dropped" and len(starts) == 1:
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body[:150_000])
                    self.close_connection = True
                    return
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_port
    threading.Thread(target=server.serve_forever, daemon=True).start()
    folder = tmp_path / "delta-colour"
    folder.mkdir()
    (folder / "Malleus.ply.part").write_bytes(payload[:1000])   # interrupted download
    env = {**os.environ, "ZENODO_API": f"http://127.0.0.1:{port}/api",
           "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1"}
    result = run("download_assets.py", "delta-colour", "--out", tmp_path, env=env)
    server.shutdown()
    target = folder / "Malleus.ply"
    if ending != "corrupt":
        assert result.returncode == 0, result.stdout + result.stderr
        assert target.read_bytes() == payload
        assert starts[0] == 1000
        assert len(starts) == (2 if ending == "dropped" else 1)
    else:
        assert result.returncode != 0
        assert not target.exists()
