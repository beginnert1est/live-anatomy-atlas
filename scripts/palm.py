"""
Moves the vessels of the palm to where they belong, and adds the two coverings of its tendons. Used by export_whole_body.py.

- In Z-Anatomy the superficial palmar arch, its veins and the end of the ulnar artery run through the carpal tunnel and
  behind the flexor tendons. They now cross in front of the flexor retinaculum, the tendons and the nerves. The vessels
  that join them are redrawn up to where they meet their old course.
- The palmar aponeurosis is the fan at the end of Z-Anatomy's palmaris longus, as a part of its own. The rest of that
  muscle is in corrected_shapes.json. Z-Anatomy's own "Palmar aponeurosis" is a glove over the whole hand.
- The common flexor tendon sheath (ulnar bursa) is built round the tendons. Z-Anatomy's own one lies in front of the nerves.

They are reconstructions: see MODEL_CHANGES.md. The shapes, in palm.json, are for the left side and are mirrored for
the right. Positions are in centimetres.
"""

import json
import os

import bpy

import measured_parts

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "palm.json")
NEW = {"Palmar aponeurosis", "Common flexor tendon sheath"}


def correct(left_upper_limb, body):
    """Swap the vessels for the corrected ones, and add the two new parts."""
    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    for name, shape in shapes.items():
        for layers, side, mirror in ((left_upper_limb, ".l", False), (body, ".r", True)):
            layer = layers[shape["layer"]]
            old = bpy.data.objects[name + side]
            if name not in NEW:
                layer.remove(old)
            old.name = f"{name} (original){side}"  # frees the name
            layer.append(measured_parts.make(name + side, shape, mirror))
