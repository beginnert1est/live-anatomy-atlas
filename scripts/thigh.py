"""
Moves vessels and nerves of the thigh and knee out of the muscles they run through. Used by export_whole_body.py.

In Z-Anatomy the posterior femoral cutaneous nerve runs inside gluteus maximus, the sciatic nerve inside biceps
femoris, the deep femoral vein inside vastus medialis, the perforating vessels across the front of the femur, and the
genicular vessels through the medial head of gastrocnemius. Here they follow their usual courses, and the muscles
around them give way a little. Where a muscle ran into the femur or tibia, the hidden part is trimmed to the bone.

Two of the three pieces of the superior medial genicular artery branch from the femoral artery in the adductor canal
and run inside vastus medialis. That is the course of the descending genicular artery, so they become a part of that
name.

They are reconstructions: see MODEL_CHANGES.md. The shapes are in thigh.json, for the left side, in centimetres, stored
like those of abdomen.json. The right side is their mirror image.
"""

import json
import os

import bpy
from mathutils import Matrix

import abdomen

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "thigh.json")
NEW = {"Descending genicular artery"}


def correct(body):
    """Swap parts on both sides for their new shapes, and add the new artery. Runs after abdomen.py."""
    with open(SHAPES, encoding="utf-8") as f:
        stored = json.load(f)
    for base, shape in stored["shapes"].items():
        for side in ("l", "r"):
            name = f"{base}.{side}"
            layer = body[shape["layer"]]
            materials = []
            if base not in NEW:
                old = bpy.data.objects[name]
                materials = list(old.data.materials)
                layer.remove(old)
                old.name = f"{name} (original)"  # frees the name
            obj = abdomen._make(name, shape, stored["unit"], materials)
            if side == "r":
                # The mirror keeps the order of each triangle's corners, as the right side of the original does
                obj.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
            layer.append(obj)
