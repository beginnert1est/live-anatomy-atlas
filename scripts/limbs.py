"""
Moves vessels and nerves of the arm, forearm and leg out of the muscles and bones they run through. Used by
export_whole_body.py.

In Z-Anatomy the medial antebrachial cutaneous nerve, median nerve and brachial veins run inside biceps, the ulnar
artery and veins inside flexor digitorum profundus, the anterior tibial vessels and deep fibular nerve inside tibialis
anterior, and the circumflex humeral vessels and the calcaneal branches of the fibular artery inside bone. Here they
follow their usual courses, and the muscles around them give way a little.

They are reconstructions: see MODEL_CHANGES.md. The shapes are in limbs.json, for the left side, in centimetres,
stored like those of abdomen.json. The right side is their mirror image. The left arm is exported in more detail than
the right, so the right arm's changed parts take the left's detail.
"""

import json
import os

import bpy
from mathutils import Matrix

import abdomen

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "limbs.json")


def correct(left_arm, body):
    """Swap parts on both sides for their new shapes, in whichever tier holds each. Runs after thigh.py."""
    with open(SHAPES, encoding="utf-8") as f:
        stored = json.load(f)
    for base, shape in stored["shapes"].items():
        for side in ("l", "r"):
            name = f"{base}.{side}"
            old = bpy.data.objects[name]
            tier = left_arm if old in left_arm[shape["layer"]] else body
            layer = tier[shape["layer"]]
            materials = list(old.data.materials)
            layer.remove(old)
            old.name = f"{name} (original)"  # frees the name
            obj = abdomen._make(name, shape, stored["unit"], materials)
            if side == "r":
                # The mirror keeps the order of each triangle's corners, as the right side of the original does
                obj.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
            layer.append(obj)
