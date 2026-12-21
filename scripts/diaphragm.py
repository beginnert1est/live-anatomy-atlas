"""
Reshapes the back of the diaphragm around the vessels that pass it. Used by export_whole_body.py.

In Z-Anatomy the aorta and the azygos vein run through the muscle, and the inferior vena cava lies partly inside the
right crus. The muscle now arches in front of the aorta, the azygos vein and the thoracic duct, and has a hollow for the
vena cava. The vessels stay where they were. Lower down it ran through the top of psoas major, and now passes in front.

It is a reconstruction: see MODEL_CHANGES.md. The shape, in diaphragm.json, is the diaphragm as chest.py leaves it, with
these changes. Its points are whole numbers in units of 0.001 cm, compressed. The triangles from tendonFrom on are tendon.
"""

import base64
import json
import os
import zlib

import bpy
import numpy as np
from mathutils import Matrix

SHAPE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "diaphragm.json")


def _unpack(text):
    return np.frombuffer(zlib.decompress(base64.b64decode(text)), "<i4").reshape(-1, 3)


def correct():
    """Replace the mesh of the diaphragm, after chest.py has lowered it under the heart."""
    with open(SHAPE, encoding="utf-8") as f:
        shape = json.load(f)
    obj = bpy.data.objects["Diaphragm"]
    materials = list(obj.data.materials)
    tendon = next(i for i, m in enumerate(materials) if m.name == "Tendon")
    muscle = next(i for i, m in enumerate(materials) if m.name != "Tendon")
    mesh = bpy.data.meshes.new(obj.name)
    mesh.from_pydata((_unpack(shape["vertices"]) * shape["unit"]).tolist(), [], _unpack(shape["triangles"]).tolist())
    mesh.transform(obj.matrix_world.inverted() @ Matrix.Scale(0.01, 4))
    if obj.matrix_world.determinant() < 0:
        mesh.flip_normals()
    for material in materials:
        mesh.materials.append(material)
    for i, face in enumerate(mesh.polygons):
        face.material_index = tendon if i >= shape["tendonFrom"] else muscle
    mesh.shade_smooth()
    obj.modifiers.clear()
    obj.data = mesh
    obj["keepDetail"] = True
