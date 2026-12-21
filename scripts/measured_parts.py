"""
Adds parts that Z-Anatomy lacks, drawn to published measurements. Used by export_whole_body.py.

- The annular and cruciate pulleys of the fingers and the four pulleys of the thumb. They replace the "Cruciform part
  of fibrous sheath", which has only nine cruciate pulleys, two of them at the knuckle, where there are none.
- The third molars, the vestibular (false) vocal folds and their ligaments, the cricopharyngeal ligament, the right
  lymphatic duct and the three trunks that form it, and the two branches of each recurrent laryngeal nerve.

They are reconstructions, fitted to the parts around them: see MODEL_CHANGES.md. Their shapes are in
measured_parts.json. Positions are in centimetres; the model itself is in metres. Parts on both sides are stored once,
for the left (x > 0).
"""

import json
import math
import os

import bpy

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "measured_parts.json")
REPLACED = "Cruciform part of fibrous sheath of digit of hand"
SHARP_EDGE = math.radians(50)
LEFT_HAND = "pulley"  # the only parts here that belong to the left upper limb, which is a separate file


def make(name, shape, mirror):
    """A part from its shape on the left side, in centimetres, linked to the scene."""
    flat = [value / 100 for value in shape["vertices"]]
    corners = shape["triangles"]
    points = [flat[i : i + 3] for i in range(0, len(flat), 3)]
    faces = [corners[i : i + 3] for i in range(0, len(corners), 3)]
    if mirror:
        points = [(-x, y, z) for x, y, z in points]
        faces = [face[::-1] for face in faces]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    # Smooth except at real edges. Flat shading would also store every corner three times.
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=SHARP_EDGE)
    obj = bpy.data.objects.new(name, mesh)
    obj["keepDetail"] = True
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add(left_upper_limb, body):
    """Put the new parts in the layers to export, and take out the part they replace."""
    for layers, side in ((left_upper_limb, ".l"), (body, ".r")):
        layers["ligaments"].remove(bpy.data.objects[REPLACED + side])

    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    for name, shape in shapes.items():
        copies = [(name + ".l", False), (name + ".r", True)] if shape["sides"] == "both" else [(name, False)]
        for full_name, mirror in copies:
            tier = left_upper_limb if LEFT_HAND in name and not mirror else body
            tier[shape["layer"]].append(make(full_name, shape, mirror))
