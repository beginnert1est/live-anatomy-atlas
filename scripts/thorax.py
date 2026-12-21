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

import abdomen

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "thorax.json")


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
            layer.append(obj)
