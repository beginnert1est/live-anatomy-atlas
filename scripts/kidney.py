"""
New kidneys, renal pelves and the vessels inside the kidneys. Used by export_whole_body.py.

The kidney models that came with Z-Anatomy may not be used commercially, so these parts are replaced:

- Kidney.l and Kidney.r are the kidneys of BodyParts3D (© The Database Center for Life Science, CC BY 4.0;
  FMA7205 and FMA7204), scaled and placed on the vertebrae, ribs, renal vessels and ureters of Z-Anatomy, turned to
  the textbook angles and nudged clear of psoas major and the other neighbours.
- The renal pelves and the intrarenal arteries and veins are drawn fresh from textbook descriptions: a funnel from
  the ureter into the renal sinus, three major and twelve minor calyces, and for the vessels segmental branches
  (one behind the pelvis), an interlobar vessel beside each minor calyx and short arcuate arches.

Nothing here comes from the non-commercial models. See MODEL_CHANGES.md and LICENSES/CREDITS.md.
The shapes are in kidney.json, in the format of abdomen.json. Runs after abdomen.correct.
"""

import json
import os

import bpy

import abdomen

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kidney.json")


def correct(body):
    """Swap each part for its new shape, in the same layer."""
    with open(SHAPES, encoding="utf-8") as f:
        stored = json.load(f)
    for name, shape in stored["shapes"].items():
        old = bpy.data.objects[name]
        layer = next(parts for parts in body.values() if old in parts)
        materials = list(old.data.materials)
        old.name = f"{name} (original)"  # frees the name
        layer[layer.index(old)] = abdomen._make(name, shape, stored["unit"], materials)
