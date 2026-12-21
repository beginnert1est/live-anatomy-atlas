"""
Separates the quadriceps tendon from the four quadriceps muscles. Used by export_whole_body.py, after
patellar_ligament.trim_quadriceps().

In Z-Anatomy the tendon is the lower end of each muscle mesh, so it disappears with the muscles. This cuts
those ends off and joins them into one tendon per knee. The shape is Z-Anatomy's own. The height of the cut
is ours: see KNOWN_MODEL_ISSUES.md. Heights are in centimetres; the model itself is in metres.
"""

import bmesh
import bpy

NAME = "Quadriceps tendon"
CENTRE = 9.35  # distance of the rectus femoris tendon from the midline
# Muscle -> (height of the cut, how far it drops towards the sides, per cm squared). The patella ends at 46.5.
CUTS = {
    "Rectus femoris muscle": (52.97, 0.08),
    "Vastus intermedius muscle": (50.5, 0),
    "Vastus lateralis muscle": (46.4, 0),
    "Vastus medialis muscle": (45.6, 0),
}


def _bend(bm, drop, direction):
    for v in bm.verts:
        v.co.z += direction * drop * (abs(v.co.x) * 100 - CENTRE) ** 2 / 100


def _keep(bm, height, drop, upper):
    """Cut a closed mesh at the given height, keep one part and close it again."""
    _bend(bm, drop, 1)
    bmesh.ops.bisect_plane(
        bm,
        geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
        plane_co=(0, 0, height / 100),
        plane_no=(0, 0, 1),
        clear_inner=upper,
        clear_outer=not upper,
    )
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    _bend(bm, drop, -1)
    if not bm.faces or any(e.is_boundary for e in bm.edges):
        raise RuntimeError("Cutting the quadriceps tendon left an open or empty mesh")


def separate_tendons():
    """Shorten the muscles and return the left and right tendon objects, linked to the scene."""
    result = []
    for side in (".l", ".r"):
        tendon = bmesh.new()
        for base, (height, drop) in CUTS.items():
            obj = bpy.data.objects[base + side]
            if obj.data.users > 1:
                obj.data = obj.data.copy()
            for upper in (False, True):
                bm = bmesh.new()
                bm.from_mesh(obj.data)
                bm.transform(obj.matrix_world)
                _keep(bm, height, drop, upper)
                if upper:
                    bm.transform(obj.matrix_world.inverted())
                    bm.to_mesh(obj.data)
                else:
                    part = bpy.data.meshes.new(NAME)
                    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
                    bm.to_mesh(part)
                    tendon.from_mesh(part)
                    bpy.data.meshes.remove(part)
                bm.free()
        for face in tendon.faces:
            face.smooth = True
            face.material_index = 0
        mesh = bpy.data.meshes.new(NAME + side)
        tendon.to_mesh(mesh)
        tendon.free()
        obj = bpy.data.objects.new(NAME + side, mesh)
        bpy.context.scene.collection.objects.link(obj)
        result.append(obj)
    return result
