"""
New inner ears, ossicles and eardrums. Used by export_whole_body.py.

The inner ear models that came with Z-Anatomy may not be used commercially, so these parts are replaced:

- Cochlea, Vestibule (with the semicircular canals), Malleus, Incus, Stapes and Tympanic membrane come from the
  OpenEar data set, specimen ZETA (Sieber et al. 2019, Scientific Data 6:180297, CC BY 4.0). The specimen is a right
  ear: it is mirrored for the left, scaled by 6% and placed on the facial and vestibulocochlear nerves and the
  temporal bone of Z-Anatomy. Its labyrinth is split into the cochlea and the vestibule around the axis of the
  cochlea.
- The cochlear and vestibular nerves are drawn fresh, from the inner ear to the end of the vestibulocochlear nerve.
- The top of each temporal bone is raised over the superior semicircular canal (the arcuate eminence), which would
  otherwise break through it.

Nothing here comes from the non-commercial models. See MODEL_CHANGES.md and LICENSES/CREDITS.md.
The shapes are in ear.json, in the format of abdomen.json. Runs after abdomen.correct.
"""

import json
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import abdomen

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ear.json")
UP = Vector((0, 0, 1))


def _raise_eminence(obj, points, sigma):
    """Raise the upper surface of a temporal bone over the canal points, by each point's height in a Gaussian."""
    obj.data = obj.data.copy()  # never change a mesh that another part shares
    to_world = obj.matrix_world
    world = np.array([to_world @ v.co for v in obj.data.vertices])
    bvh = BVHTree.FromPolygons(world.tolist(), [p.vertices[:] for p in obj.data.polygons])
    top = np.array([bvh.ray_cast(Vector(p) + UP * 1e-5, UP)[0] is None for p in world])
    rise = np.zeros(len(world))
    for x, y, _, height in points:
        weight = np.exp(-((world[:, 0] - x) ** 2 + (world[:, 1] - y) ** 2) / (2 * sigma**2))
        rise = np.maximum(rise, height * weight)
    rise[~top] = 0
    to_local = to_world.inverted()
    for vertex, point, dz in zip(obj.data.vertices, world, rise):
        if dz > 0:
            vertex.co = to_local @ Vector((point[0], point[1], point[2] + dz))


def correct(body):
    """Swap each part for its new shape, in the same layer, and raise the arcuate eminences."""
    with open(SHAPES, encoding="utf-8") as f:
        stored = json.load(f)
    for name, shape in stored["shapes"].items():
        old = bpy.data.objects[name]
        layer = next(parts for parts in body.values() if old in parts)
        materials = list(old.data.materials)
        old.name = f"{name} (original)"  # frees the name
        layer[layer.index(old)] = abdomen._make(name, shape, stored["unit"], materials)
    eminence = stored["eminence"]
    left = eminence["points"]
    _raise_eminence(bpy.data.objects["Temporal bone.l"], left, eminence["sigma"])
    _raise_eminence(bpy.data.objects["Temporal bone.r"], [[-x, y, z, h] for x, y, z, h in left], eminence["sigma"])
