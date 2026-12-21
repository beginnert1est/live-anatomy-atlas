"""
Adds the retinacula and toe sheaths that Z-Anatomy lacks, and corrects the parts they meet. Used by export_whole_body.py.

- The superior and inferior fibular retinacula are drawn to published measurements. Z-Anatomy's own ones do not reach the
  bones they should.
- Z-Anatomy's "Superior fibular retinaculum" is really the Y-shaped inferior extensor retinaculum. It takes the place of
  the plain band of that name, with its outer end trimmed to where the inferior fibular retinaculum continues from it.
- The tendon sheaths of the toes are built round the flexor tendons.
- The sural nerve and the small saphenous vein are moved outwards behind the ankle, to pass over the new bands.

They are reconstructions: see MODEL_CHANGES.md. The shapes, in ankle.json, are for the left side and are mirrored for
the right. Positions are in centimetres.
"""

import json
import os

import bpy

import measured_parts

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ankle.json")
NEW = {"Superior fibular retinaculum", "Inferior fibular retinaculum", "Tendon sheaths of toes"}


def correct(body):
    """Swap the corrected parts for the originals, and add the new ones."""
    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    for name, shape in shapes.items():
        layer = body[shape["layer"]]
        for side, mirror in ((".l", False), (".r", True)):
            old = bpy.data.objects.get(name + side)
            if name not in NEW:
                layer.remove(old)
            if old:
                old.name = f"{name} (original){side}"  # frees the name
            layer.append(measured_parts.make(name + side, shape, mirror))
