"""
Moves the vessels of the palm and the median nerve at the wrist to where they belong, and adds the coverings of the
palm. Used by export_whole_body.py.

- In Z-Anatomy the superficial palmar arch, its veins and the end of the ulnar artery run through the carpal tunnel and
  behind the flexor tendons. They now cross in front of the flexor retinaculum, the tendons and the nerves. The vessels
  that join them are redrawn up to where they meet their old course.
- In Z-Anatomy the median nerve stays between the two layers of flexor tendons all the way through the carpal tunnel. It
  now comes forward about 4 cm above the flexor retinaculum and lies between the retinaculum and the tendons. Its palmar
  branch and its link to the ulnar nerve are redrawn to match.
- The palmar branch of the ulnar nerve ran through two muscles and the ulnar bursa. It now follows the ulnar artery.
- The palmar aponeurosis is a fan of fibres with a forked slip to each finger. It starts where palmaris longus ends in
  corrected_shapes.json. Z-Anatomy's own one is a glove over the whole hand.
- The thenar and hypothenar fasciae are the thin outer parts of the aponeurosis.
- The common flexor tendon sheath (ulnar bursa) is built round the tendons, with grooves for the nerves and vessels that
  touch it. Z-Anatomy's own one lies in front of the nerves.

They are reconstructions: see MODEL_CHANGES.md. The shapes, in palm.json, are for the left side and are mirrored for
the right. Positions are in centimetres.
"""

import json
import os

import bpy

import measured_parts

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "palm.json")
# Not taken from the layers to export: Z-Anatomy has no such part, or its own one is left out already
NEW = {"Palmar aponeurosis", "Thenar fascia", "Hypothenar fascia", "Common flexor tendon sheath"}


def correct(left_upper_limb, body):
    """Swap the vessels and nerves for the corrected ones, and add the new parts."""
    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    for name, shape in shapes.items():
        for layers, side, mirror in ((left_upper_limb, ".l", False), (body, ".r", True)):
            layer = layers[shape["layer"]]
            if name not in NEW:
                layer.remove(bpy.data.objects[name + side])
            old = bpy.data.objects.get(name + side)
            if old:
                old.name = f"{name} (original){side}"  # frees the name
            layer.append(measured_parts.make(name + side, shape, mirror))
