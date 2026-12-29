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
from common import load_structures, source_path, surface_deviation  # noqa: E402

CHAIN = ["facial_nerve", "chorda_tympani", "tympanic_membrane", "malleus", "incus", "stapes",
         "scala_vestibuli", "scala_tympani", "cochlear_nerve", "dura", "carotid_artery"]
BESIDE = {"external_auditory_canal": (2, 1.0), "temporal_bone": (2, 9.5)}   # next to the eardrum
BONE_SIZE = 16.0           # a block, far larger than the rest, like the real one


def run(script, *args, env=None):
    return subprocess.run([sys.executable, str(HERE / script), *map(str, args)],
                          capture_output=True, text=True, env=env)


@pytest.fixture
def source(tmp_path):
    """Coloured test spheres standing in for the source files, 1 mm apart."""
    folder = tmp_path / "source"
    folder.mkdir()
    for item in load_structures():
        if not item.get("source_file"):
            continue
        place, aside = BESIDE.get(item["id"]) or (CHAIN.index(item["id"]), 0.0)
        big = item["id"] == "temporal_bone"
        ball = trimesh.creation.icosphere(subdivisions=4, radius=0.5)
        if big:
            ball = trimesh.creation.box([BONE_SIZE] * 3)
            for _ in range(5):
                ball = ball.subdivide()
        ball.apply_translation([place * 1.0 + 40, 5 + aside, -7])
        colours = np.full((len(ball.vertices), 4), [200, 180, 150, 255], dtype=np.uint8)
        ball.visual.vertex_colors = colours
        path = source_path(item, folder)
        path.parent.mkdir(exist_ok=True)
        ball.export(path)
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
    path = source_path(next(s for s in load_structures() if s["id"] == "stapes"), source)
    mesh = trimesh.load(path, process=False)
    mesh.apply_translation([0, 30, 0])
    mesh.export(path)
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
    # The bone is cut to a box around the others, and it is not moved either.
    bone = trimesh.load(out / "temporal_bone.high.glb", process=False, force="mesh")
    shift = np.array(manifest["shared_transform_row_major"])[:3, 3]
    box = np.array(manifest["structures"]["temporal_bone"]["cleaning"]["crop_box_source_mm"])
    assert np.all(bone.bounds[0] >= box[0] + shift - 0.05) and np.all(bone.bounds[1] <= box[1] + shift + 0.05)
    assert bone.extents[1] < BONE_SIZE / 2
    assert np.isclose(bone.bounds[0][1], 5 + 9.5 - BONE_SIZE / 2 + shift[1], atol=0.05)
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
    path = source_path(item, folder)
    split.export(path)
    Image.new("RGB", (2048, 2048), (200, 180, 90)).save(path.with_name(item["texture_file"]))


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


@pytest.mark.parametrize("ending", ["good", "corrupt", "dropped", "dropped often"])
def test_download_resumes_and_verifies(tmp_path, ending):
    """Uses a local stand-in for Zenodo; no internet needed.

    "dropped": the server cuts the connection halfway once, as Zenodo did on
    29 Dec 2026. The script must carry on from the partial file by itself.
    "dropped often": more cuts than ATTEMPTS, but each try brings new data, as
    can happen with the 14 GB file. Only tries without progress may count.
    """
    import os
    payload = b"x" * 1_000_000 + b"end"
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
                if len(starts) <= {"dropped": 1, "dropped often": 7}.get(ending, 0):
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body[:150_000 if ending == "dropped" else 100_000])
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
    env = {**os.environ, "RETRY_WAIT": "0", "ZENODO_API": f"http://127.0.0.1:{port}/api",
           "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1"}
    result = run("download_assets.py", "delta-colour", "--out", tmp_path, env=env)
    server.shutdown()
    target = folder / "Malleus.ply"
    if ending != "corrupt":
        assert result.returncode == 0, result.stdout + result.stderr
        assert target.read_bytes() == payload
        assert starts[0] == 1000
        assert len(starts) == {"dropped": 2, "dropped often": 8}.get(ending, 1)
    else:
        assert result.returncode != 0
        assert not target.exists()


def test_parts_of_a_remote_zip_are_fetched_and_checked(tmp_path):
    """Only the listed members are read, by byte range. Damage must be noticed."""
    import io
    import os
    import zipfile
    def build(padding):
        store = io.BytesIO()
        with zipfile.ZipFile(store, "w", zipfile.ZIP_STORED) as archive:
            archive.writestr("03_Raw/slice.tif", b"r" * padding)
            archive.writestr("07_3D_Models/12_Bone.ply", b"bone" * 1000)
            archive.writestr("07_3D_Models/../../evil.ply", b"evil")
            return store, archive.fp.tell()

    # The file list of the real DELTA.zip crosses a 1 MB block. So must this one.
    _, start = build(3_000_000)
    store, start = build(3_000_000 + 4 * 2**20 - start - 60)
    assert start < 4 * 2**20 < start + 100
    data = bytearray(store.getvalue())
    served = []

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path == "/api/1473724":
                body = json.dumps({"files": [{
                    "key": "DELTA.zip", "size": len(data),
                    "checksum": "md5:40d10195f9c6022fd5ce8594d295fcc0",
                    "links": {"self": f"http://127.0.0.1:{port}/file"}}]}).encode()
                self.send_response(200)
            else:
                first, last = self.headers["Range"][6:].split("-")
                body = bytes(data[int(first):int(last) + 1])
                served.append(len(body))
                self.send_response(206)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_port
    threading.Thread(target=server.serve_forever, daemon=True).start()
    env = {**os.environ, "ZENODO_API": f"http://127.0.0.1:{port}/api", "RETRY_WAIT": "0",
           "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1"}
    good = run("download_assets.py", "delta-models", "--out", tmp_path / "a", env=env)
    assert good.returncode == 0, good.stdout + good.stderr
    folder = tmp_path / "a" / "delta-models"
    assert (folder / "12_Bone.ply").read_bytes() == b"bone" * 1000
    assert sorted(f.name for f in folder.iterdir()) == ["12_Bone.ply", "evil.ply"]
    assert sum(served) < 2_500_000                      # the raw slices were not read
    data[data.index(b"bonebone") + 5] ^= 1              # one damaged byte
    bad = run("download_assets.py", "delta-models", "--out", tmp_path / "b", env=env)
    server.shutdown()
    assert bad.returncode != 0
    assert not (tmp_path / "b" / "delta-models" / "12_Bone.ply").exists()


def test_bone_is_cropped_without_moving_its_surface(tmp_path):
    """Flipped patches and double triangles are put right, and the cut is closed."""
    from build_assets import crisp_cut, crop_solid, from_solid, is_closed
    ball = trimesh.creation.icosphere(subdivisions=4, radius=5.0)
    faces = ball.faces.copy()
    near = np.linalg.norm(ball.triangles_center - ball.triangles_center[7], axis=1).argsort()[:9]
    faces[near] = faces[near][:, ::-1]                              # a patch facing inwards
    broken = trimesh.Trimesh(ball.vertices, faces, process=False)
    box = np.array([[-9.0, -9.0, -9.0], [1.0, 9.0, 9.0]])
    solid, note = crop_solid(broken, box)
    cut = from_solid(solid)
    assert note["triangles_turned"] == 9
    assert cut.is_watertight and cut.volume > 0
    assert np.isclose(cut.bounds[1][0], 1.0, atol=1e-4)             # cut here
    inside = cut.vertices[cut.vertices[:, 0] < 0.99]
    assert surface_deviation(ball, trimesh.Trimesh(ball.vertices, ball.faces))["max_mm"] < 1e-6
    assert np.abs(trimesh.proximity.closest_point(ball, inside)[1]).max() < 1e-4   # not moved
    crisp = crisp_cut(cut, box)
    assert len(crisp.vertices) > len(cut.vertices) and is_closed(crisp)


def test_only_dust_is_dropped():
    from build_assets import without_specks
    body = trimesh.creation.icosphere(subdivisions=3, radius=3.0)
    part = trimesh.creation.icosphere(subdivisions=2, radius=0.5).apply_translation([8, 0, 0])
    dust = trimesh.creation.icosphere(subdivisions=1, radius=0.05).apply_translation([0, 8, 0])
    clean, note = without_specks(trimesh.util.concatenate([body, part, dust]))
    assert note["specks_dropped"] == 1 and clean.body_count == 2


def test_simplified_bone_that_lost_or_gained_surface_is_refused():
    from build_assets import solid_deviation
    ball = trimesh.creation.icosphere(subdivisions=4, radius=5.0)
    assert solid_deviation(ball, ball.copy(), 0.1)["added_surface_max_mm"] < 1e-6
    bump = trimesh.creation.icosphere(subdivisions=3, radius=0.4).apply_translation([6, 0, 0])
    more = trimesh.util.concatenate([ball, bump])
    for source, small in ((ball, more), (more, ball)):
        with pytest.raises(SystemExit):
            solid_deviation(source, small, 0.1)
