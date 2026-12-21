"""
Moves parts of the abdomen that run into each other. Used by export_whole_body.py.

In Z-Anatomy the bowel, testicular vessels, ureters and iliac vessels run up to 16 mm into psoas major, the nerves of
the lumbar plexus run through the kidneys, and the vessels and lymph nodes along the lower edge of the stomach lie
inside the stomach and the liver. Here each of them has a new place next to its neighbours.

The right gastro-omental artery is split off from the anterior inferior pancreaticoduodenal artery, which contains it
in Z-Anatomy.

They are reconstructions: see MODEL_CHANGES.md. The shapes are in abdomen.json, in centimetres. Vertices and triangles
are stored as differences from the one before. The kidneys and the vessels inside them have a separate licence, so for
those the file holds only how far to move each point, on a grid like those of chest.py.
"""

import base64
import json
import os
import zlib

import bpy
import numpy as np

import chest

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "abdomen.json")
NEW = {"Right gastro-omental artery"}


def _unpack(text, width):
    steps = np.frombuffer(zlib.decompress(base64.b64decode(text)), "<i4").reshape(-1, width)
    return np.cumsum(steps, axis=0)


def _make(name, shape, unit, materials):
    """A part from its stored shape, linked to the scene."""
    points = _unpack(shape["vertices"], 3) * unit / 100
    triangles = _unpack(shape["triangles"], 1).reshape(-1, 3)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(), [], triangles.tolist())
    if "tendonFrom" in shape:
        for material in materials:
            mesh.materials.append(material)
        tendon = next(i for i, m in enumerate(materials) if "tendon" in m.name.lower())
        muscle = next(i for i, m in enumerate(materials) if "tendon" not in m.name.lower())
        for i, face in enumerate(mesh.polygons):
            face.material_index = tendon if i >= shape["tendonFrom"] else muscle
    # Real edges have two sets of vertices already, so they stay sharp
    mesh.shade_smooth()
    obj = bpy.data.objects.new(name, mesh)
    obj["keepDetail"] = True
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _move_kidney(grid):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    objects = [bpy.data.objects[name] for name in grid["parts"]]
    meshes = {obj: chest._moved_mesh(obj, grid, depsgraph) for obj in objects if obj.type == "MESH"}
    for obj, mesh in meshes.items():
        if not mesh:
            raise RuntimeError(f"{obj.name} has moved away from its grid")
        obj.modifiers.clear()
        obj.data = mesh
    for obj in objects:
        if obj.type == "CURVE" and not chest._move_curve(obj, grid):
            raise RuntimeError(f"{obj.name} has moved away from its grid")


def correct(body):
    """Swap parts for their new shapes, add the new artery, and move the kidneys. Runs after the other corrections."""
    with open(SHAPES, encoding="utf-8") as f:
        stored = json.load(f)
    for grid in stored["grids"].values():
        _move_kidney(grid)
    for name, shape in stored["shapes"].items():
        layer = body[shape["layer"]]
        materials = []
        if name not in NEW:
            old = bpy.data.objects[name]
            materials = list(old.data.materials)
            layer.remove(old)
            old.name = f"{name} (original)"  # frees the name
        layer.append(_make(name, shape, stored["unit"], materials))
