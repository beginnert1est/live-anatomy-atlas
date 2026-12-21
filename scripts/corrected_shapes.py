"""
Corrects parts that Z-Anatomy has in the wrong shape or place. Used by export_whole_body.py.

- The chewing muscles were thin sheets. They are thickened until they reach the bones, nerves and vessels around them.
- The maxillary sinus was a small hollow in thick bone. It now fills the bone behind walls of about 3 mm.
- The jaws had no sockets for the third molars, whose shapes are in measured_parts.json. The maxilla also ended before
  them, so it gains a tuberosity, and the palatine bone gives way to it. The mandible gains bone over the roots.
- The nasopharynx was a slot 7 mm wide. It now has its published width, with a recess on each side.
- The flexor retinaculum lay over the end of the radius. It is now a sheet between the carpal bones it attaches to.
- Palmaris longus ran under the flexor retinaculum. It now runs over it and ends there, where the palmar aponeurosis
  starts (see palm.py).
- Some muscles have a tendon that the source does not mark. Their faces are cut along a line, and the tendon side is marked
  (see tendon_lines.py).

They are reconstructions: see MODEL_CHANGES.md. The shapes, in corrected_shapes.json, are for the left side and are
mirrored for the right. Positions are in centimetres; the model itself is in metres. x is the subject's left, y points
backwards and z points up.
"""

import json
import os

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import numpy as np

from tendon_lines import SEPARATE_MUSCLES, TENDONS, UPPER_LIMB

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "corrected_shapes.json")
SINUS = "Maxillary sinus"
SOCKETS = "Third molar sockets"
NASOPHARYNX = "Nasopharynx"
SIDES = ((".l", 1), (".r", -1))

# Parts that Z-Anatomy has under the wrong name
RENAMED = {"Cricopharyngeal ligament": "Conus elasticus"}

# How much the exporter simplifies the muscles it reads: above how many faces, and to what share of them
UPPER_LIMB_LEFT = (500, 0.38)
BODY_REST = (700, 0.24)


def _shape_mesh(name, shape, to_local):
    """The shape as a mesh in the space that to_local leads to, from the left side in centimetres."""
    flat = shape["vertices"]
    vertices = [to_local @ (Vector(flat[i : i + 3]) / 100) for i in range(0, len(flat), 3)]
    flat = shape["triangles"]
    triangles = [flat[i : i + 3] for i in range(0, len(flat), 3)]
    if to_local.determinant() < 0:  # a mirror turns every triangle inside out
        triangles = [t[::-1] for t in triangles]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], triangles)
    return mesh


def _replace_mesh(obj, mesh):
    """Give the object a new mesh with the same materials, taking each face's from the nearest face of the old one."""
    old = obj.data
    nearest = BVHTree.FromPolygons([v.co for v in old.vertices], [p.vertices[:] for p in old.polygons])
    for slot in obj.material_slots:
        mesh.materials.append(slot.material)
    for face in mesh.polygons:
        index = nearest.find_nearest(face.center)[2]
        face.material_index = old.polygons[index].material_index
    obj.modifiers.clear()
    obj.data = mesh  # the old one is shared with the other side
    obj["keepDetail"] = True


def _distance_from_line(bm, to_left, distance):
    """The distance of every vertex from the line. The surface has to face outwards."""
    bm.normal_update()
    turn = to_left.to_3x3().inverted().transposed()
    outward = 1 if bm.calc_volume(signed=True) > 0 else -1
    return {v: distance(to_left @ v.co, (turn @ v.normal).normalized() * outward) for v in bm.verts}


def _distance_from_front(bm, to_left, reach):
    """For several separate muscles in one part: the distance from a cut across each, `reach` from its front end."""
    value = {}
    for start in bm.verts:
        if start in value:
            continue
        muscle, edge = {start}, [start]
        while edge:
            near = [e.other_vert(v) for v in edge for e in v.link_edges]
            edge = list({v for v in near if v not in muscle})
            muscle.update(edge)
        points = np.array([to_left @ v.co for v in muscle])
        forwards = np.linalg.svd(points - points.mean(0), full_matrices=False)[2][0]
        if forwards[1] > 0:
            forwards = -forwards
        along = points @ forwards
        value.update(zip(muscle, (along.max() - reach - along).tolist()))
    return value


def _mark_tendon(obj, mirror, measure, line, threshold, ratio):
    """Simplify the muscle as the exporter would, then cut it along the line and mark the tendon side."""
    if len(obj.data.polygons) > threshold:
        simplify = obj.modifiers.new("Simplify", "DECIMATE")
        simplify.ratio = ratio
        simplify.use_collapse_triangulate = True
        bpy.context.view_layer.update()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
        obj.modifiers.remove(simplify)
    else:
        mesh = obj.data.copy()
    tendon = next(i for i, slot in enumerate(obj.material_slots) if slot.material and slot.material.name == "Tendon")
    to_left = Matrix.Scale(100, 4) @ Matrix.Diagonal((mirror, 1, 1, 1)) @ obj.matrix_world

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    value = measure(bm, to_left, line)
    crossing = [e for e in bm.edges if value[e.verts[0]] * value[e.verts[1]] < 0]
    share = {e: value[e.verts[0]] / (value[e.verts[0]] - value[e.verts[1]]) for e in crossing}
    on_line = set()
    for edge in crossing:
        on_line.add(bmesh.utils.edge_split(edge, edge.verts[0], share[edge])[1])
    for face in list(bm.faces):
        ends = [v for v in face.verts if v in on_line]
        if len(ends) == 2:
            bmesh.utils.face_split(face, *ends)
    count = 0
    for face in bm.faces:
        if sum(value.get(v, 0) for v in face.verts) < 0:
            face.material_index = tendon
            count += 1
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    if not count:
        raise RuntimeError(f"No tendon marked on {obj.name}")
    obj.data = mesh
    obj["keepDetail"] = True


def _carve(obj, steps, simplify):
    """Add solids to a bone, or cut them out of it. Steps are (UNION or DIFFERENCE, shape, 1 or -1 to mirror it)."""
    obj.data.validate()  # the original mandible has duplicate faces
    if simplify:
        # First, as the exporter would, so that it does not spoil the thin walls
        modifier = obj.modifiers.new("Simplify", "DECIMATE")
        modifier.ratio = BODY_REST[1]
        modifier.use_collapse_triangulate = True
    solids = []
    for operation, shape, mirror in steps:
        solid = bpy.data.objects.new("Solid", _shape_mesh("Solid", shape, Matrix.Diagonal((mirror, 1, 1, 1))))
        bpy.context.scene.collection.objects.link(solid)
        solids.append(solid)
        modifier = obj.modifiers.new("Carve", "BOOLEAN")
        modifier.operation = operation
        modifier.solver = "EXACT"
        modifier.object = solid
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
    obj.modifiers.clear()
    obj.data = mesh
    obj["keepDetail"] = True
    for solid in solids:
        bpy.data.objects.remove(solid)


def _drop_chips(obj):
    """Keep only the largest piece of a bone, without the splinters that a cut leaves."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    left, pieces = set(bm.verts), []
    while left:
        piece, edge = set(), [left.pop()]
        while edge:
            v = edge.pop()
            piece.add(v)
            for e in v.link_edges:
                other = e.other_vert(v)
                if other in left:
                    left.remove(other)
                    edge.append(other)
        pieces.append(piece)
    pieces.sort(key=len)
    bmesh.ops.delete(bm, geom=[v for piece in pieces[:-1] for v in piece], context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()


def _carve_jaws(sinus, sockets):
    upper, lower, palatine = sockets["Maxilla"], sockets["Mandible"], sockets["Palatine bone"]
    for side, mirror in SIDES:
        steps = [("DIFFERENCE", sinus, mirror), ("UNION", upper["add"], mirror), ("DIFFERENCE", upper["cut"], mirror)]
        _carve(bpy.data.objects["Maxilla" + side], steps, simplify=True)
        bone = bpy.data.objects["Palatine bone" + side]
        steps = [("DIFFERENCE", palatine["cut"], mirror), ("DIFFERENCE", upper["cut"], mirror)]
        _carve(bone, steps, simplify=len(bone.data.polygons) > BODY_REST[0])
        _drop_chips(bone)
    steps = [
        (operation, lower[part], mirror)
        for _, mirror in SIDES
        for operation, part in (("UNION", "add"), ("DIFFERENCE", "cut"))
    ]
    _carve(bpy.data.objects["Mandible"], steps, simplify=True)


def correct():
    """Correct the parts in place, on both sides."""
    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    _carve_jaws(shapes.pop(SINUS), shapes.pop(SOCKETS))
    lining = bpy.data.objects[NASOPHARYNX]
    _replace_mesh(lining, _shape_mesh(NASOPHARYNX, shapes.pop(NASOPHARYNX), lining.matrix_world.inverted()))
    for side, mirror in SIDES:
        for name, shape in shapes.items():
            obj = bpy.data.objects[name + side]
            to_local = obj.matrix_world.inverted() @ Matrix.Diagonal((mirror, 1, 1, 1))
            _replace_mesh(obj, _shape_mesh(name + side, shape, to_local))
        for measure, lines in ((_distance_from_line, TENDONS), (_distance_from_front, SEPARATE_MUSCLES)):
            for name, line in lines.items():
                simplify = UPPER_LIMB_LEFT if side == ".l" and name in UPPER_LIMB else BODY_REST
                _mark_tendon(bpy.data.objects[name + side], mirror, measure, line, *simplify)
