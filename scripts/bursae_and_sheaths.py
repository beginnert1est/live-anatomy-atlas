"""
Corrects the bursae that Z-Anatomy has in the wrong place, and adds the olecranon bursa, which it lacks.
Used by export_whole_body.py. All the other bursae, and the tendon sheaths, are the original shapes.

The rebuilt bursae are reconstructions: see KNOWN_MODEL_ISSUES.md. All sizes here are in centimetres; the
model itself is in metres. x is the subject's left, y points backwards and z points up.
"""

import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

from larynx_and_adenoid import _tree

OLECRANON = "Subcutaneous olecranon bursa"

# Clearer names than the ones in the source file
RENAMED = {
    "(Iliopectineal bursa)": "Iliopectineal bursa",
    "Subfacial prepatellar bursa": "Subfascial prepatellar bursa",
    "Tendon sheath - abd. pollicis longus - ext. pollicis brevis": "Tendon sheath of abductor pollicis longus and extensor pollicis brevis",
    "Tendon sheath of extensor digiti minimi manus": "Tendon sheath of extensor digiti minimi",
    "Tendon sheath of extensors carpi radialis": "Tendon sheath of extensor carpi radialis longus and brevis",
}

TRICEPS = ("Long head of triceps brachii.l", "Lateral head of triceps brachii.l", "Medial head of triceps brachii.l")
# Each lies on `base`: where, which way it faces, which way its height runs, and its width, height and thickness.
# It keeps clear of `under`, and `edge` leaves out surface further than that behind the middle.
REBUILT = {
    "Subtendinous bursa of teres major muscle": dict(
        at=(17.8, 2.1, 132.6), facing=(-0.89, -0.37, -0.25), up=(0, 0, 1), size=(1.0, 2.4, 0.25), base=("Humerus.l",)
    ),
    "Deep infrapatellar bursa": dict(
        at=(8.4, 1.0, 40.62), facing=(0, -1, 0.12), up=(0, 0, 1), size=(2.3, 0.85, 0.25), base=("Tibia.l",),
        under=("Patellar ligament.l",),
    ),
    "Subcutaneous trochanteric bursa": dict(
        at=(15.0, 1.5, 83.1), facing=(1, 0, 0.05), up=(0, 0, 1), size=(3.2, 3.6, 0.35),
        base=("Iliotibial tract.l", "Gluteus maximus muscle.l", "Femur.l"),
    ),
    "Subtendinous bursa of triceps brachii muscle": dict(
        at=(21.5, 5.2, 110.65), facing=(0, 0.55, 0.83), up=(0, -0.8, 0.55), size=(1.4, 1.0, 0.2), base=("Ulna.l",),
        under=TRICEPS,
    ),
    OLECRANON: dict(
        at=(21.5, 5.8, 108.6), facing=(0, 1, 0.05), up=(0, 0, 1), size=(1.5, 2.6, 0.35), base=("Ulna.l",), edge=0.15
    ),
}
RINGS, AROUND = 6, 24
LIFT = 0.03  # clear of the surface underneath
REACH = 3


def _distance(trees, origin, direction, reach):
    hits = [t.ray_cast(origin, direction, reach)[3] for t in trees]
    hits = [h for h in hits if h is not None]
    return min(hits) if hits else None


def _lens(name, tree, at, facing, up, size, base, under=(), edge=math.inf):
    """A flat closed pouch that follows the surface it lies on."""
    n = Vector(facing).normalized()
    v = (Vector(up) - n * n.dot(Vector(up))).normalized()
    u = v.cross(n)
    width, height, thickness = size
    base, under = [tree(b) for b in base], [tree(b) for b in under]
    flat = [(0.0, 0.0)] + [
        (r / RINGS * math.cos(2 * math.pi * a / AROUND), r / RINGS * math.sin(2 * math.pi * a / AROUND))
        for r in range(1, RINGS + 1)
        for a in range(AROUND)
    ]
    spots = [Vector(at) + u * (x * width / 2) + v * (y * height / 2) for x, y in flat]
    hits = [_distance(base, s + n * REACH, -n, 2 * REACH) for s in spots]
    level = np.array([np.nan if h is None else REACH - h for h in hits])
    good = np.nan_to_num(level, nan=-99) > np.nanmedian(level) - edge
    if good.mean() < 0.4:
        raise RuntimeError(f"{name} does not lie on the surface under it")
    # A smooth surface through the bone or tract, lifted until nine tenths of the pouch is clear of it
    p = np.array(flat)
    terms = np.c_[np.ones(len(p)), p, p**2, p[:, 0] * p[:, 1]]
    fit = terms @ np.linalg.lstsq(terms[good], level[good], rcond=None)[0]
    deep = fit + max(0, np.quantile((level - fit)[good], 0.9)) + LIFT
    if under:
        room = [_distance(under, s + n * float(d), n, 1) for s, d in zip(spots, deep)]
        room = [r for r in room[: 1 + 3 * AROUND] if r is not None]
        if room:
            thickness = min(thickness, max(0.1, float(np.median(room)) - LIFT))
    outer = deep + thickness * np.sqrt(np.clip(1 - (p**2).sum(1), 0, 1))

    points = [s + n * float(d) for s, d in zip(spots, deep)]
    rim = 1 + (RINGS - 1) * AROUND
    top = {}  # the two sheets share their rim, so the pouch is closed
    for i, s in enumerate(spots):
        if i < rim:
            top[i] = len(points)
            points.append(s + n * float(outer[i]))
        else:
            top[i] = i
    faces = []
    for a in range(AROUND):
        b = (a + 1) % AROUND
        sheet = [(0, 1 + a, 1 + b)]
        for r in range(RINGS - 1):
            q = 1 + r * AROUND
            sheet.append((q + a, q + AROUND + a, q + AROUND + b, q + b))
        faces += [f[::-1] for f in sheet] + [tuple(top[i] for i in f) for f in sheet]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([x / 100 for x in points], [], faces)
    mesh.shade_smooth()
    if sum((mesh.vertices[f[0]].co - points[0] / 100).dot(Vector(mesh.polygons[i].normal)) for i, f in enumerate(faces)) < 0:
        mesh.flip_normals()
    mesh.validate()
    return mesh


def _mirror(mesh):
    copy = mesh.copy()
    copy.transform(Matrix.Scale(-1, 4, Vector((1, 0, 0))))
    copy.flip_normals()
    return copy


def correct(depsgraph):
    """Fix the misplaced shapes in the scene. Returns the left and right olecranon bursa, which are new."""
    trees = {}

    def tree(name):
        if name not in trees:
            trees[name] = _tree(name, depsgraph)
        return trees[name]

    new = []
    for name, spec in REBUILT.items():
        left = _lens(name, tree, **spec)
        for side, mesh in ((".l", left), (".r", _mirror(left))):
            obj = bpy.data.objects.get(name + side)
            if obj:
                mesh.transform(obj.matrix_world.inverted())
                obj.modifiers.clear()
                obj.data = mesh
            else:
                obj = bpy.data.objects.new(name + side, mesh)
                bpy.context.scene.collection.objects.link(obj)
                new.append(obj)
            obj["keepDetail"] = True
    return new
