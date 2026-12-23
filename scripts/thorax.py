"""
Moves vessels of the chest out of the bones and organs they run through. Used by export_whole_body.py.

In Z-Anatomy the lower ends of the internal thoracic vessels run inside the sternum, the azygos vein runs through the
right main bronchus, and the phrenic and intercostal vessels run inside the lungs. Here the vessels run behind the
sternum and over the bronchus, and the lungs give way where vessels on the chest wall and diaphragm press into them.
The lower edge of pectoralis major gives way to rectus abdominis.

They are reconstructions: see MODEL_CHANGES.md. The shapes are in thorax.json, in centimetres, stored like those of
abdomen.json. Parts marked mirror are stored for the left side, and the right side is their mirror image.
"""

import json
import os

import bpy
from mathutils import Matrix
from mathutils.bvhtree import BVHTree

import abdomen

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "thorax.json")


def _points_inwards(mesh, samples=200):
    """Whether most faces point into the part. A ray from just outside a face crosses the surface an even number of
    times; from just inside, an odd number."""
    tree = BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices for p in mesh.polygons])
    step = max(1, len(mesh.polygons) // samples)
    inwards = 0
    faces = list(mesh.polygons)[::step]
    for face in faces:
        start, crossings = face.center + face.normal * 1e-5, 0
        while crossings < 100:
            hit = tree.ray_cast(start, face.normal)[0]
            if hit is None:
                break
            crossings += 1
            start = hit + face.normal * 1e-6
        inwards += crossings % 2
    return inwards * 2 > len(faces)


def correct(body, shapes=SHAPES):
    """Swap parts for their new shapes. Runs after limbs.py; stomach.py uses it too."""
    with open(shapes, encoding="utf-8") as f:
        stored = json.load(f)
    for base, shape in stored["shapes"].items():
        for side in ("l", "r") if shape["mirror"] else (None,):
            name = f"{base}.{side}" if side else base
            layer = body[shape["layer"]]
            old = bpy.data.objects[name]
            materials = list(old.data.materials)
            layer.remove(old)
            old.name = f"{name} (original)"  # frees the name
            obj = abdomen._make(name, shape, stored["unit"], materials)
            if side == "r":
                # The mirror keeps the order of each triangle's corners, as the right side of the original does
                obj.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
            # The viewer draws only the front of each face, so a part that faces inwards shows its inside. Z-Anatomy draws
            # each left part as the right one seen through a mirror, which turns its faces round; these have no mirror.
            if shape["mirror"] and _points_inwards(obj.data):
                obj.data.flip_normals()
            layer.append(obj)
