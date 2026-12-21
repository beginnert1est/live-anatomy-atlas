"""List the whole-body parts that can be seen from outside, so they can load before the deep ones.

    blender --background --python scripts/find_outer_parts.py
    python3 scripts/split_outer.py

Looks at the exported models from 11 directions, every 3 mm, and writes the names of the parts it sees to
scripts/outer_parts.json. Run it again after changing which parts are exported or their shape.
"""

import glob
import json
import math
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STEP = 0.003
MIN_HITS = 3
# The app shows these only while they are selected, so they do not hide what is behind them
HIDDEN = ("Pericardium", "Thenar fascia", "Hypothenar fascia")
VIEWS = [(turn, 0) for turn in range(0, 360, 45)] + [(0, 40), (180, 40), (0, -40)]

bpy.ops.wm.read_factory_settings(use_empty=True)
points, triangles, owner, parts = [], [], [], []
offset = 0
for path in sorted(glob.glob(os.path.join(REPO, "public", "models", "*", "*.glb"))):
    if os.path.basename(path) == "attachments.glb":
        continue
    known = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    for obj in sorted(set(bpy.data.objects) - known, key=lambda o: o.name):
        if obj.type != "MESH" or obj["originalName"].startswith(HIDDEN):
            continue
        mesh = obj.data
        mesh.calc_loop_triangles()
        co = np.empty(len(mesh.vertices) * 3, "f")
        mesh.vertices.foreach_get("co", co)
        world = np.array(obj.matrix_world)
        points.append(co.reshape(-1, 3) @ world[:3, :3].T + world[:3, 3])
        tris = np.empty(len(mesh.loop_triangles) * 3, "i")
        mesh.loop_triangles.foreach_get("vertices", tris)
        triangles.append(tris.reshape(-1, 3) + offset)
        owner += [len(parts)] * (len(tris) // 3)
        parts.append((obj["originalName"], obj["tier"]))
        offset += len(mesh.vertices)

points = np.concatenate(points)
tree = BVHTree.FromPolygons(points.tolist(), np.concatenate(triangles).tolist(), all_triangles=True)
centre = (points.max(0) + points.min(0)) / 2
hits = [0] * len(parts)
for turn, tilt in VIEWS:
    a, e = math.radians(turn), math.radians(tilt)
    towards = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    right = Vector((math.cos(a), math.sin(a), 0))
    up = towards.cross(right)
    x = (points - centre) @ np.array(right)
    y = (points - centre) @ np.array(up)
    start = Vector(centre.tolist()) + towards * 3
    for i in np.arange(x.min(), x.max(), STEP):
        for j in np.arange(y.min(), y.max(), STEP):
            face = tree.ray_cast(start + right * float(i) + up * float(j), -towards)[2]
            if face is not None:
                hits[owner[face]] += 1

outer = sorted(name for (name, tier), n in zip(parts, hits) if tier == "body-rest" and n >= MIN_HITS)
with open(os.path.join(REPO, "scripts", "outer_parts.json"), "w", encoding="utf-8") as f:
    json.dump(outer, f, ensure_ascii=False, indent=0)
    f.write("\n")
print(f"Outer parts: {len(outer)} of {sum(tier == 'body-rest' for _, tier in parts)}", flush=True)
