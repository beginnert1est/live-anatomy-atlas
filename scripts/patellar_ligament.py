"""
Builds the patellar ligament and trims the quadriceps to match. Used by export_whole_body.py.

Z-Anatomy has no separate patellar ligament: all four quadriceps meshes run on past the patella to the
tibia, so the ligament disappears with the muscles. This replaces those ends with one strap per knee,
laid between Z-Anatomy's own attachment patches on the patella and the tibial tuberosity.

It is a reconstruction. Width and thickness are close to published MRI averages: see KNOWN_MODEL_ISSUES.md. All sizes here are in centimetres; the model itself is in metres.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

NAME = "Patellar ligament"
QUADRICEPS = (
    "Rectus femoris muscle",
    "Vastus intermedius muscle",
    "Vastus lateralis muscle",
    "Vastus medialis muscle",
)

THICKNESS = 0.41
BOTTOM = 37.2  # lowest point of the tibial patch
ATTACHES_BELOW = 39.8  # free of the tibia above this height
QUADRICEPS_CUT = 44.4  # behind the patella, so the cut ends are hidden
# (height, value) along the left ligament
CENTRE = ((37.2, 7.95), (38.5, 8.12), (39.8, 8.2), (42.8, 8.6))
HALF_WIDTH = ((37.2, 0.5), (38.5, 0.86), (39.8, 1.06), (41.3, 1.2), (42.8, 1.34))
ACROSS, ALONG = 18, 40


def _at(points, z):
    if z <= points[0][0]:
        return points[0][1]
    for (z0, v0), (z1, v1) in zip(points, points[1:]):
        if z <= z1:
            t = (z - z0) / (z1 - z0)
            return v0 + (v1 - v0) * t * t * (3 - 2 * t)
    return points[-1][1]


def _surface(name, depsgraph):
    obj = bpy.data.objects[name]
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    tree = BVHTree.FromPolygons(
        [obj.matrix_world @ v.co * 100 for v in mesh.vertices], [tuple(p.vertices) for p in mesh.polygons]
    )
    evaluated.to_mesh_clear()

    def front(x, z):
        hit = tree.ray_cast(Vector((x, -10, z)), Vector((0, 1, 0)))[0]
        return hit.y if hit else None

    return front


def _patella_edge(patella):
    """Smooth curve through the lower border of the patella: across (-1 to 1) -> height."""
    us = [i / 10 for i in range(-10, 11)]
    zs = []
    for u in us:
        x = _at(CENTRE, 42.8) + u * _at(HALF_WIDTH, 42.8)
        zs.append(next(z / 100 for z in range(4200, 4500) if patella(x, z / 100) is not None))
    # Least-squares parabola. The samples are symmetrical, so the odd term separates out.
    n, s2, s4 = len(us), sum(u**2 for u in us), sum(u**4 for u in us)
    b = sum(u * z for u, z in zip(us, zs)) / s2
    sz, sz2 = sum(zs), sum(u * u * z for u, z in zip(us, zs))
    c = (n * sz2 - s2 * sz) / (n * s4 - s2 * s2)
    a = (sz - c * s2) / n
    return lambda u: a + b * u + c * u * u


def _left_mesh(depsgraph):
    tibia, patella, fat = (
        _surface(n, depsgraph) for n in ("Tibia.l", "Patella.l", "Infrapatellar fat pad.l")
    )
    edge = _patella_edge(patella)
    xs, zs, back, thick = [], [], [], []
    for i in range(ACROSS + 1):
        u = -1 + 2 * i / ACROSS
        round_off = math.sqrt(max(0, 1 - u * u))
        top = edge(u) + 0.12 + 0.38 * round_off
        bottom = BOTTOM + 0.55 * (1 - round_off)
        z_col = [bottom + (top - bottom) * j / ALONG for j in range(ALONG + 1)]
        x_col = [_at(CENTRE, z) + u * _at(HALF_WIDTH, z) for z in z_col]
        y_col = []
        for x, z in zip(x_col, z_col):
            y = None
            if z <= ATTACHES_BELOW:
                y = tibia(x, z)
            elif z >= edge(u) + 0.1:
                # Stay in front where the rounded edge of the bone falls away
                on_bone = patella(x, z)
                y = -0.42 if on_bone is None else min(on_bone, -0.42)
            y_col.append(None if y is None else y + 0.04)
        known = [j for j, y in enumerate(y_col) if y is not None]
        for j, y in enumerate(y_col):
            if y is None:
                below = max(k for k in known if k < j)
                above = min(k for k in known if k > j)
                y_col[j] = y_col[below] + (y_col[above] - y_col[below]) * (j - below) / (above - below)
        xs.append(x_col)
        zs.append(z_col)
        back.append(y_col)
        thick.append(
            [
                THICKNESS
                * math.sqrt(max(0, 1 - u**4))
                * math.sqrt(min(1, j / ALONG / 0.1))
                * min(1, (1 - j / ALONG) / 0.16) ** 0.7
                for j in range(ALONG + 1)
            ]
        )

    cells = [(i, j) for i in range(ACROSS + 1) for j in range(ALONG + 1)]

    # Deep surface: smooth, seated on the tibia below and clear of bone and fat above
    for _ in range(25):
        new = [col[:] for col in back]
        for i, j in cells:
            if 0 < j < ALONG:
                near = [back[i][j - 1], back[i][j + 1]]
                near += [back[k][j] for k in (i - 1, i + 1) if 0 <= k <= ACROSS]
                new[i][j] = 0.5 * back[i][j] + 0.5 * sum(near) / len(near)
        back = new
        for i, j in cells:
            x, z = xs[i][j], zs[i][j]
            bone, pad = tibia(x, z), fat(x, z)
            if bone is not None and z <= ATTACHES_BELOW:
                back[i][j] = min(max(back[i][j], bone - 0.02), bone + 0.04)
            elif bone is not None:
                back[i][j] = min(back[i][j], bone - 0.03)
            if pad is not None:
                back[i][j] = min(back[i][j], pad - 0.03)

    # Outer surface: one even sheet, kept near the target thickness
    front = [[back[i][j] - thick[i][j] for j in range(ALONG + 1)] for i in range(ACROSS + 1)]
    for _ in range(140):
        new = [col[:] for col in front]
        for i in range(1, ACROSS):
            for j in range(1, ALONG):
                y = 0.35 * (front[i][j - 1] + front[i][j + 1]) + 0.15 * (front[i - 1][j] + front[i + 1][j])
                new[i][j] = min(back[i][j] - 0.9 * thick[i][j], max(back[i][j] - 1.25 * thick[i][j], y))
        front = new

    points = [Vector((xs[i][j], back[i][j], zs[i][j])) / 100 for i, j in cells]
    points += [Vector((xs[i][j], front[i][j], zs[i][j])) / 100 for i, j in cells]
    row, other = ALONG + 1, len(cells)
    faces = []
    for i in range(ACROSS):
        for j in range(ALONG):
            quad = (i * row + j, (i + 1) * row + j, (i + 1) * row + j + 1, i * row + j + 1)
            faces += [quad[::-1], tuple(k + other for k in quad)]

    mesh = bpy.data.meshes.new(NAME)
    mesh.from_pydata(points, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if any(not e.is_manifold for e in bm.edges):
        raise RuntimeError("The patellar ligament mesh is not closed")
    for face in bm.faces:
        face.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def _mirror(mesh):
    copy = mesh.copy()
    copy.transform(Matrix.Scale(-1, 4, Vector((1, 0, 0))))
    copy.flip_normals()
    return copy


def build_ligaments(depsgraph):
    """Return the left and right ligament objects, linked to the scene."""
    left_bone = bpy.data.objects["Patella.l"].matrix_world
    right_bone = bpy.data.objects["Patella.r"].matrix_world
    flip = Matrix.Scale(-1, 4, Vector((1, 0, 0)))
    for v in bpy.data.objects["Patella.l"].data.vertices:
        if ((flip @ left_bone @ v.co) - (right_bone @ v.co)).length > 1e-4:
            raise RuntimeError("The knees are no longer mirror images, so the right ligament needs its own fit")
    left = _left_mesh(depsgraph)
    result = []
    for side, mesh in ((".l", left), (".r", _mirror(left))):
        obj = bpy.data.objects.new(NAME + side, mesh)
        bpy.context.scene.collection.objects.link(obj)
        result.append(obj)
    return result


def trim_quadriceps():
    """Cut the quadriceps off behind the patella, where the ligament takes over."""
    for base in QUADRICEPS:
        for side in (".l", ".r"):
            obj = bpy.data.objects[base + side]
            if obj.data.users > 1:
                obj.data = obj.data.copy()
            to_local = obj.matrix_world.inverted()
            origin = to_local @ Vector((0, 0, QUADRICEPS_CUT / 100))
            normal = (obj.matrix_world.to_3x3().transposed() @ Vector((0, 0, 1))).normalized()
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bmesh.ops.bisect_plane(
                bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=origin, plane_no=normal, clear_inner=True
            )
            cut = [e for e in bm.edges if e.is_boundary and all(abs((v.co - origin).dot(normal)) < 1e-5 for v in e.verts)]
            bmesh.ops.holes_fill(bm, edges=cut, sides=0)
            bm.to_mesh(obj.data)
            bm.free()
