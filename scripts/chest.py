"""
Moves the parts of the chest that run through each other. Used by export_whole_body.py.

- In Z-Anatomy the left lung has no groove for the aortic arch or the left subclavian artery, and the hollow for the
  heart fits the bare heart and not the pericardium. The arch also cuts into the trachea.
- The descending aorta cuts through the back of the pericardium and the left atrium, and the back wall of the left
  atrium lies behind the oesophagus. The aorta moves back and to the left, with the arteries that leave it, and the
  back of the heart moves in front of the oesophagus.
- The liver bulges through the diaphragm into the heart. Both get a hollow under the heart.
- The pleura is a closed sheet that the airways and vessels cut through. Each side gets an opening at the root of the lung.
- The right lung and pleura run into the lower thoracic vertebrae, and move out of them.
- The top of psoas major gets a little slimmer, so that the diaphragm (diaphragm.py) can pass in front of it.
- The left lobe of the thymus ends inside the pulmonary trunk. Both lobes now lie in front of the pericardium.

Most parts keep all their faces. Each point moves by an offset read from a coarse grid, and parts that touch share one
grid, so they still fit together. The lobes of the thymus are new shapes.

They are reconstructions: see MODEL_CHANGES.md. The grids and shapes are in chest.json, in centimetres. Each grid has
its origin and spacing, and its offsets as 16-bit whole numbers in units of 0.01 cm, in x, y, z order, compressed. x is
the subject's left, y points backwards and z points up.
"""

import base64
import json
import os
import zlib

import bpy
import numpy as np
from mathutils import Matrix, Vector

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "chest.json")
AORTA = "Thoracic aorta"
# Centreline, and the thickness where the curve has it. The ends are where they were.
AORTA_COURSE = (
    (1.93, 3.33, 136.04, 22), (2.38, 3.70, 131.40, 21.1), (2.42, 3.20, 128.30, 20.5), (2.14, 2.22, 125.20, 19.8),
    (1.48, 1.42, 123.00, 19.4), (0.89, 1.01, 120.78, 19),
)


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


def _move_curve(obj, grid):
    """Move the points of a curve, with their handles, so that it stays smooth."""
    to_cm = Matrix.Scale(100, 4) @ obj.matrix_world
    to_local = to_cm.inverted()
    points = [p for spline in obj.data.splines for p in (spline.bezier_points or spline.points)]
    places = np.array([to_cm @ p.co.to_3d() for p in points])
    offsets = _offsets(grid, places)
    for point, offset in zip(points, offsets):
        shift = to_local.to_3x3() @ Vector(offset)
        if isinstance(point, bpy.types.BezierSplinePoint):
            left, right = point.handle_left + shift, point.handle_right + shift
            point.co += shift
            point.handle_left, point.handle_right = left, right
        else:
            point.co = (*(point.co.to_3d() + shift), point.co.w)
    return offsets.any()


def _moved_mesh(obj, grid, depsgraph):
    """The mesh with its points moved, or None if no point is on the grid."""
    # With its modifiers applied, because they would smooth the grooves away
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
    to_cm = Matrix.Scale(100, 4) @ obj.matrix_world
    mesh.transform(to_cm)
    points = np.empty(len(mesh.vertices) * 3, "f")
    mesh.vertices.foreach_get("co", points)
    points = points.reshape(-1, 3).astype(float)
    offsets = _offsets(grid, points)
    mesh.vertices.foreach_set("co", (points + offsets).ravel())
    mesh.transform(to_cm.inverted())
    return mesh if offsets.any() else None


def _reroute_aorta():
    obj = bpy.data.objects[AORTA]
    to_local = obj.matrix_world.inverted()
    (spline,) = obj.data.splines
    ends = [obj.matrix_world @ spline.bezier_points[i].co * 100 for i in (0, -1)]
    if any((end - Vector(p[:3])).length > 0.05 for end, p in zip(ends, (AORTA_COURSE[0], AORTA_COURSE[-1]))):
        raise RuntimeError("The new course of the aorta no longer meets the original")
    spline.bezier_points.add(len(AORTA_COURSE) - len(spline.bezier_points))
    for point, (x, y, z, radius) in zip(spline.bezier_points, AORTA_COURSE):
        point.handle_left_type = point.handle_right_type = "AUTO"
        point.co = to_local @ (Vector((x, y, z)) / 100)
        point.radius = radius


def _new_mesh(obj, shape):
    flat = [value / 100 for value in shape["vertices"]]
    corners = shape["triangles"]
    mesh = bpy.data.meshes.new(obj.name)
    points = [flat[i : i + 3] for i in range(0, len(flat), 3)]
    mesh.from_pydata(points, [], [corners[i : i + 3] for i in range(0, len(corners), 3)])
    mesh.transform(obj.matrix_world.inverted())
    if obj.matrix_world.determinant() < 0:
        mesh.flip_normals()
    mesh.shade_smooth()
    for material in obj.data.materials:
        mesh.materials.append(material)
    return mesh


def _open_pleura(openings):
    """Cut an opening in each side of the pleura. Each is an outline seen from the side (y, z), and a range of x."""
    obj = bpy.data.objects["Pleura"]
    to_local = obj.matrix_world.inverted() @ Matrix.Scale(0.01, 4)
    cutters = []
    for opening in openings:
        outline = opening["outline"]
        n = len(outline)
        middle = [sum(p[i] for p in outline) / n for i in (0, 1)]
        points = [(x, *p) for x in opening["x"] for p in outline] + [(x, *middle) for x in opening["x"]]
        faces = []
        for i in range(n):
            j = (i + 1) % n
            faces += [(i, j, j + n), (i, j + n, i + n), (2 * n, j, i), (2 * n + 1, i + n, j + n)]
        mesh = bpy.data.meshes.new("Pleura opening")
        mesh.from_pydata([to_local @ Vector(p) for p in points], [], faces)
        cutter = bpy.data.objects.new("Pleura opening", mesh)
        cutter.matrix_world = obj.matrix_world
        bpy.context.scene.collection.objects.link(cutter)
        cutters.append(cutter)
        cut = obj.modifiers.new("Opening", "BOOLEAN")
        cut.object, cut.operation, cut.solver = cutter, "DIFFERENCE", "MANIFOLD"
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    before = len(obj.data.polygons)
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
    if len(mesh.polygons) in (0, before):
        raise RuntimeError("The pleura could not be opened")
    obj.modifiers.clear()
    obj.data = mesh
    for cutter in cutters:
        bpy.data.objects.remove(cutter)


def correct():
    """Reshape the parts in place."""
    with open(SHAPES, encoding="utf-8") as f:
        stored = json.load(f)
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    meshes = {}
    curves = []
    for grid in stored["grids"].values():
        for name in grid["parts"]:
            obj = bpy.data.objects[name]
            if obj.type == "CURVE":
                curves.append((obj, grid))
                continue
            meshes[obj] = _moved_mesh(obj, grid, depsgraph)
            if not meshes[obj]:
                raise RuntimeError(f"{name} has moved away from its grid")
    for name, shape in stored["shapes"].items():
        obj = bpy.data.objects[name]
        meshes[obj] = _new_mesh(obj, shape)
        obj["keepDetail"] = True
    for obj, mesh in meshes.items():
        obj.modifiers.clear()
        obj.data = mesh
    # After the meshes, because moving a curve makes the evaluated copies above invalid
    for obj, grid in curves:
        if not _move_curve(obj, grid):
            raise RuntimeError(f"{obj.name} has moved away from its grid")
    _reroute_aorta()
    _open_pleura(stored["pleuraOpenings"])
