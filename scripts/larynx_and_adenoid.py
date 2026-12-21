"""
Builds the vocal ligaments, the vocal folds and the pharyngeal tonsil (adenoid). Used by export_whole_body.py.

Z-Anatomy has none of these. It does have the thyroid and arytenoid cartilages the cords run between, the
muscle beside them, and the lining of the nasopharynx the adenoid sits on, so each part is fitted to those.

They are reconstructions: see KNOWN_MODEL_ISSUES.md. All sizes here are in centimetres; the model itself is
in metres. x is the subject's left, y points backwards and z points up.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

LIGAMENT = "Vocal ligament"
FOLD = "Vocal fold"
ADENOID = "Pharyngeal tonsil (adenoid)"

CORD_HEIGHT_FRONT = 147.5  # about halfway up the front of the thyroid cartilage
FRONT_X = 0.075  # so the two folds almost touch at the front
LIGAMENT_HALF = (0.04, 0.06)  # across, up and down

# The adenoid in the midline, as (y, z): where it meets the lining, and its free surface
ADENOID_WALL = ((-1.0, 156.3), (-1.02, 156.7), (-1.05, 157.05), (-1.2, 157.36), (-1.6, 157.54), (-2.1, 157.77), (-2.6, 158.0), (-3.0, 158.22))
ADENOID_FREE = ((-1.04, 156.28), (-1.27, 156.5), (-1.42, 156.78), (-1.56, 157.02), (-1.82, 157.17), (-2.2, 157.36), (-2.64, 157.66), (-3.04, 158.16))
ADENOID_HALF_WIDTH = 0.85


def _tree(name, depsgraph):
    obj = bpy.data.objects[name]
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    tree = BVHTree.FromPolygons(
        [obj.matrix_world @ v.co * 100 for v in mesh.vertices], [tuple(p.vertices) for p in mesh.polygons]
    )
    evaluated.to_mesh_clear()
    return tree


def _ease(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def _curve(points, t):
    """Smooth curve through the points, t from 0 to 1."""
    at = t * (len(points) - 1)
    i = min(int(at), len(points) - 2)
    f = at - i
    p0, p1, p2, p3 = (Vector(points[min(len(points) - 1, max(0, k))]) for k in (i - 1, i, i + 1, i + 2))
    return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f**2 + (3 * p1 - p0 - 3 * p2 + p3) * f**3)


def _loft(name, rings):
    """Closed solid through a list of rings with the same number of points."""
    n = len(rings[0])
    points = [p / 100 for ring in rings for p in ring]
    faces = [
        (r * n + k, r * n + (k + 1) % n, (r + 1) * n + (k + 1) % n, (r + 1) * n + k)
        for r in range(len(rings) - 1)
        for k in range(n)
    ]
    for r in (0, len(rings) - 1):
        points.append(sum(rings[r], Vector()) / n / 100)
        faces += [(r * n + k, r * n + (k + 1) % n, len(points) - 1) for k in range(n)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if any(not e.is_manifold for e in bm.edges):
        raise RuntimeError(f"The {name} mesh is not closed")
    for face in bm.faces:
        face.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def _cord_ends(depsgraph):
    """Free edge of the left cord: inside of the thyroid cartilage to the tip of the vocal process."""
    thyroid = _tree("Thyroid cartilage", depsgraph)
    hit = thyroid.ray_cast(Vector((0, -1.5, CORD_HEIGHT_FRONT)), Vector((0, -1, 0)))[0]
    arytenoid = bpy.data.objects["Arytenoid cartilage.l"]
    evaluated = arytenoid.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    tip = min((arytenoid.matrix_world @ v.co * 100 for v in mesh.vertices), key=lambda p: p.y)
    evaluated.to_mesh_clear()
    return Vector((FRONT_X, hit.y, CORD_HEIGHT_FRONT)), tip


def _ligament_mesh(front, tip):
    steps, around = 28, 14
    rings = []
    for i in range(steps + 1):
        t = i / steps
        # Run a little way into the cartilage at each end
        p = front.lerp(tip, -0.02 + 1.06 * t)
        # Fans out slightly where it attaches
        flare = 1 + 0.35 * (abs(2 * t - 1) ** 6)
        rings.append(
            [
                p + Vector((LIGAMENT_HALF[0] * flare * math.cos(a), 0, LIGAMENT_HALF[1] * flare * math.sin(a)))
                for a in (2 * math.pi * k / around for k in range(around))
            ]
        )
    return _loft(LIGAMENT, rings)


def _fold_mesh(front, tip, depsgraph):
    muscle = _tree("External part of thyro-arytenoid muscle.l", depsgraph)
    steps, half = 36, 10
    widths = []
    for i in range(steps + 1):
        p = front.lerp(tip, i / steps)
        hits = [muscle.ray_cast(Vector((0, p.y, z)), Vector((1, 0, 0)))[0] for z in (147.2, 147.4, 147.6)]
        hits = [h.x for h in hits if h]
        widths.append(sum(hits) / len(hits) if hits else None)
    first = next(i for i, w in enumerate(widths) if w is not None)
    last = max(i for i, w in enumerate(widths) if w is not None)
    for i in range(steps + 1):
        if i < first:
            widths[i] = 0.16 + (widths[first] - 0.16) * i / first
        elif i > last:
            widths[i] = widths[last]
    for _ in range(12):
        widths = [widths[0]] + [(a + 2 * b + c) / 4 for a, b, c in zip(widths, widths[1:], widths[2:])] + [widths[-1]]

    rings = []
    for i in range(steps + 1):
        # From just inside the thyroid cartilage to beside the arytenoid, so neither end shows
        t = -0.08 + 1.34 * i / steps
        p = front.lerp(tip, t)
        if t > 1:
            p.z = tip.z
        # Round the ligament, then into the vocal process
        edge = min(p.x, tip.x) - 0.07 + 0.15 * _ease((t - 0.97) / 0.12)
        at = min(1, max(0, t)) * steps
        a = min(int(at), steps - 1)
        side = widths[a] + (widths[a + 1] - widths[a]) * (at - a) + 0.03  # just into the muscle, so there is no gap
        below = 0.14 + 0.38 * _ease(t / 0.4)  # slopes down towards the cricoid
        above = 0.13
        top, bottom = Vector((side, p.y, p.z + above)), Vector((side, p.y, p.z - below))
        tip_point = Vector((edge, p.y, p.z))
        ring = []
        for k in range(half):
            f = k / half
            ctrl = Vector((edge, p.y, p.z + above))
            ring.append(top * (1 - f) ** 2 + ctrl * 2 * f * (1 - f) + tip_point * f * f)
        for k in range(half + 1):
            f = k / half
            ctrl = Vector((edge, p.y, p.z - 0.16))
            ring.append(tip_point * (1 - f) ** 2 + ctrl * 2 * f * (1 - f) + bottom * f * f)
        for k in range(1, 5):
            ring.append(bottom.lerp(top, k / 5))
        rings.append(ring)
    return _loft(FOLD, rings)


def _adenoid_mesh(depsgraph):
    lining = _tree("Nasopharynx", depsgraph)
    steps, deep = 44, 14
    widths = []
    for i in range(steps + 1):
        t = i / steps
        wall, free = _curve(ADENOID_WALL, t), _curve(ADENOID_FREE, t)
        row = []
        for k in range(deep + 1):
            y, z = wall.lerp(free, k / deep)
            hit = lining.ray_cast(Vector((0, y, z)), Vector((1, 0, 0)))[0]
            row.append(hit.x + 0.02 if hit else 0.05)  # touching the lining, not floating beside it
        widths.append(row)
    for _ in range(6):
        widths = [
            [
                (row[k] * 2 + row[max(0, k - 1)] + row[min(deep, k + 1)] + 2 * up[k] + 2 * down[k]) / 8
                for k in range(deep + 1)
            ]
            for up, row, down in zip([widths[0]] + widths[:-1], widths, widths[1:] + [widths[-1]])
        ]

    rings = []
    for i in range(steps + 1):
        t = i / steps
        wall, free = _curve(ADENOID_WALL, t), _curve(ADENOID_FREE, t)
        taper = max(0.04, math.sin(math.pi * t)) ** 0.6
        right = []
        for k in range(deep + 1):
            d = k / deep
            d = math.sin(d * math.pi / 2)  # more points near the free surface, where it curves
            row = widths[i]
            at = d * deep
            a = min(int(at), deep - 1)
            limit = row[a] + (row[a + 1] - row[a]) * (at - a)
            x = min(limit, ADENOID_HALF_WIDTH * taper) * math.sqrt(max(0, 1 - d**3.2))
            # Shallow lengthwise furrows
            groove = 0.09 * _ease(d) * (0.5 + 0.5 * math.cos(x / 0.11 * math.pi))
            y, z = wall.lerp(free, d * (1 - groove))
            right.append(Vector((x, y, z)))
        rings.append(right + [Vector((-p.x, p.y, p.z)) for p in right[-2::-1]])
    return _loft(ADENOID, rings)


def _mirror(mesh):
    copy = mesh.copy()
    copy.transform(Matrix.Scale(-1, 4, Vector((1, 0, 0))))
    copy.flip_normals()
    return copy


def _check_symmetry():
    flip = Matrix.Scale(-1, 4, Vector((1, 0, 0)))
    left, right = (bpy.data.objects[f"Arytenoid cartilage.{side}"] for side in "lr")
    for v in left.data.vertices:
        if ((flip @ left.matrix_world @ v.co) - (right.matrix_world @ v.co)).length > 1e-4:
            raise RuntimeError("The larynx is no longer symmetrical, so the right cord needs its own fit")


def _link(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    obj["keepDetail"] = True  # already light, so not worth simplifying for the web
    bpy.context.scene.collection.objects.link(obj)
    return obj


def build(depsgraph):
    """Return the new objects by layer, linked to the scene."""
    _check_symmetry()
    front, tip = _cord_ends(depsgraph)
    ligament, fold = _ligament_mesh(front, tip), _fold_mesh(front, tip, depsgraph)
    adenoid = _adenoid_mesh(depsgraph)
    print(f"Vocal ligament: {(tip - front).length * 10:.1f} mm long", flush=True)
    return {
        "ligaments": [_link(LIGAMENT + ".l", ligament), _link(LIGAMENT + ".r", _mirror(ligament))],
        "organs": [_link(FOLD + ".l", fold), _link(FOLD + ".r", _mirror(fold))],
        "lymphatics": [_link(ADENOID, adenoid)],
    }
