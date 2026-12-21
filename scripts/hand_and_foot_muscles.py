"""
Adds the small muscles of the hand and foot that Z-Anatomy lacks. Used by export_whole_body.py.

- Z-Anatomy has one palmar interosseous in each hand, for the little finger. Those for the index and ring fingers are added.
- It has one lumbrical in each foot, for the second toe. Those for the third, fourth and little toes are added.

Each one joins the part that has the muscle Z-Anatomy does have, as all four dorsal interossei share one part.

They are reconstructions, fitted to the parts around them: see MODEL_CHANGES.md. The shapes, in
hand_and_foot_muscles.json, are for the left side in centimetres, and are mirrored for the right. The triangles from
tendonFrom on are tendon.
"""

import json
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hand_and_foot_muscles.json")


def _material(obj, tendon):
    """The index of the tendon material, or of the first one that is not tendon."""
    return next(i for i, s in enumerate(obj.material_slots) if s.material and (s.material.name == "Tendon") == tendon)


def _join(obj, shape, mirror):
    to_local = obj.matrix_world.inverted() @ Matrix.Diagonal((mirror, 1, 1, 1)) @ Matrix.Scale(0.01, 4)
    flat, corners = shape["vertices"], shape["triangles"]
    turn = -1 if to_local.determinant() < 0 else 1  # a mirror turns every triangle inside out
    muscle, tendon = _material(obj, False), _material(obj, True)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    vertices = [bm.verts.new(to_local @ Vector(flat[i : i + 3])) for i in range(0, len(flat), 3)]
    for i in range(0, len(corners), 3):
        face = bm.faces.new([vertices[c] for c in corners[i : i + 3]][::turn])
        face.material_index = tendon if i // 3 >= shape["tendonFrom"] else muscle
        face.smooth = True
    bm.to_mesh(obj.data)
    bm.free()


def add():
    """Join the muscles to their parts, on both sides. The parts already have meshes of their own (corrected_shapes.py)."""
    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    for shape in shapes.values():
        for side, mirror in ((".l", 1), (".r", -1)):
            _join(bpy.data.objects[shape["part"] + side], shape, mirror)
