"""
Makes room in the lungs, pleura and trachea for the parts that press on them. Used by export_whole_body.py.

- In Z-Anatomy the left lung has no groove for the aortic arch or the left subclavian artery, and the hollow for the
  heart fits the bare heart and not the pericardium. The arch also cuts into the trachea.
- The shapes keep all their faces. Each point moves by an offset read from a coarse grid, and the lobes and the pleura
  share one grid, so they still fit together.

They are reconstructions: see MODEL_CHANGES.md. The grids are in chest.json. Each has its origin and spacing in
centimetres, and its offsets as 16-bit whole numbers in units of 0.01 cm, in x, y, z order, compressed. x is the
subject's left, y points backwards and z points up.
"""

import base64
import json
import os
import zlib

import bpy
import numpy as np
from mathutils import Matrix

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "chest.json")


def _offsets(grid, points):
    """The offset at each point, interpolated between the eight corners of its cell. Zero outside the grid."""
    shape = np.array(grid["shape"])
    raw = np.frombuffer(zlib.decompress(base64.b64decode(grid["offsets"])), "<i2")
    field = raw.reshape(*shape, 3) * grid["unit"]
    position = (points - np.array(grid["origin"])) / grid["spacing"]
    inside = ((position >= 0) & (position < shape - 1)).all(axis=1)
    cell = position[inside].astype(int)
    share = position[inside] - cell
    result = np.zeros_like(points)
    for corner in np.ndindex(2, 2, 2):
        weight = np.where(corner, share, 1 - share).prod(axis=1)
        result[inside] += weight[:, None] * field[tuple((cell + corner).T)]
    return result


def correct():
    """Reshape the parts in place."""
    with open(SHAPES, encoding="utf-8") as f:
        grids = json.load(f)
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    meshes = {}
    for grid in grids.values():
        for name in grid["parts"]:
            obj = bpy.data.objects[name]
            # With its modifiers applied, because they would smooth the grooves away
            mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
            to_cm = Matrix.Scale(100, 4) @ obj.matrix_world
            mesh.transform(to_cm)
            points = np.empty(len(mesh.vertices) * 3, "f")
            mesh.vertices.foreach_get("co", points)
            points = points.reshape(-1, 3).astype(float)
            offsets = _offsets(grid, points)
            if not offsets.any():
                raise RuntimeError(f"{name} has moved away from its grid")
            mesh.vertices.foreach_set("co", (points + offsets).ravel())
            mesh.transform(to_cm.inverted())
            meshes[obj] = mesh
    for obj, mesh in meshes.items():
        obj.modifiers.clear()
        obj.data = mesh
