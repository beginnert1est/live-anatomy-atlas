"""
Redraws the hepatic artery beside the bile ducts, and adds its missing branches. Used by export_whole_body.py.

In Z-Anatomy the hepatic artery runs about 2 cm in front of the bile ducts and to their right, over the gallbladder, and
has no left branch. Its gastroduodenal branch runs in front of the duodenum. Here:

- The proper hepatic artery goes up on the left of the common hepatic duct, in front of the portal vein.
- The right hepatic artery passes behind that duct, and meets the old course inside the liver.
- The left hepatic artery and the cystic artery are new.
- The gastroduodenal artery goes down between the pancreas and the end of the stomach.

They are reconstructions: see MODEL_CHANGES.md. The shapes are in hepatic_arteries.json. Positions are in centimetres.
"""

import json
import os

import bpy

import measured_parts

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hepatic_arteries.json")
NEW = {"Right hepatic artery", "Left hepatic artery", "Cystic artery"}


def correct(body):
    """Swap three arteries for the redrawn ones, and add three new ones."""
    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    for name, shape in shapes.items():
        if name not in NEW:
            old = bpy.data.objects[name]
            body["arteries"].remove(old)
            old.name = f"{name} (original)"  # frees the name
        body["arteries"].append(measured_parts.make(name, shape, False))
