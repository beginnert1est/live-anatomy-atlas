"""
Adds the recurrent laryngeal nerves, the thoracic duct and the cystic and hepatic ducts, which Z-Anatomy lacks, and
corrects the two parts they join. Used by export_whole_body.py.

- The vagus nerves run through the aortic arch on the left and behind the subclavian artery on the right, so the
  recurrent nerves could not hook round either. Below the root of the lung both ran into the fifth thoracic vertebra.
  Both are rerouted from the larynx to the stomach, on the oesophagus in the chest: the left in front, the right behind.
  Their branches in the abdomen, which ran inside the stomach and pancreas, are new.
- The "Bile duct" ran on into the gallbladder. Its upper end is now the cystic duct.

They are reconstructions: see MODEL_CHANGES.md. The courses were drawn from published descriptions and then
pushed clear of the parts around them. Points are centrelines in centimetres; the model itself is in metres. x is the
subject's left, y points backwards and z points up.
"""

import bpy
from mathutils import Vector

RECURRENT = "Recurrent laryngeal nerve"
THORACIC_DUCT = "Thoracic duct"
VAGUS = "Vagus nerve (X)"
BILE_DUCT = "Bile duct"

VAGUS_LEFT = (
    (2.52, -0.36, 147.75), (2.78, -0.56, 146.02), (2.74, -0.66, 145.45), (2.50, -0.86, 144.14),
    (2.40, -0.86, 142.77), (2.40, -0.71, 141.56), (2.45, -0.41, 140.12), (3.11, -0.16, 138.52),
    (3.24, -0.05, 137.96), (3.29, 0.09, 137.40), (3.26, 0.25, 137.02), (3.16, 0.47, 136.69), (3.02, 0.77, 136.43),
    (2.73, 1.22, 136.15), (2.34, 1.60, 135.92), (1.94, 1.98, 135.69), (1.65, 2.20, 135.62), (1.42, 2.30, 135.50),
    (1.20, 2.37, 135.10), (0.92, 2.36, 134.17), (0.64, 2.32, 133.00), (0.49, 2.26, 132.02), (0.50, 2.22, 131.20),
    (0.87, 2.14, 129.99), (0.92, 2.05, 129.39), (0.81, 1.89, 128.93), (0.36, 1.50, 127.93), (0.23, 1.27, 127.35),
    (0.19, 0.44, 125.18), (0.21, -0.30, 123.58), (0.34, -0.76, 122.50), (0.62, -1.23, 121.48), (0.96, -1.66, 120.72),
)
VAGUS_RIGHT = (
    (-2.52, -0.41, 147.76), (-2.79, -0.71, 146.93), (-2.94, -0.74, 146.32), (-2.88, -0.68, 145.59),
    (-2.62, -0.76, 144.43), (-2.47, -1.00, 142.94), (-2.36, -1.22, 141.57), (-2.29, -1.15, 141.07),
    (-2.09, -0.63, 139.74), (-2.00, -0.36, 138.77), (-1.84, -0.26, 137.92),
    (-1.38, 0.52, 137.46), (-1.30, 1.44, 137.12), (-1.28, 2.08, 136.60), (-1.42, 2.46, 135.70), (-1.38, 2.55, 135.00),
    (-1.10, 2.64, 134.32), (-0.92, 2.82, 133.16), (-0.89, 2.84, 132.04), (-0.88, 2.70, 130.15), (-0.81, 2.42, 128.53),
    (-0.66, 2.34, 127.58), (-0.25, 2.31, 127.00), (0.05, 2.15, 126.40), (0.20, 1.90, 125.81), (0.31, 1.40, 124.65),
    (0.49, 0.98, 123.95), (0.81, 0.50, 123.41), (0.93, 0.18, 123.10), (1.10, -0.05, 122.68), (1.20, -0.29, 122.30),
    (1.34, -0.65, 121.70), (1.54, -0.94, 121.06), (1.66, -1.02, 120.75), (1.78, -1.01, 120.47), (1.93, -0.93, 120.21),
    (2.20, -0.70, 119.80),
)
# The branches in the abdomen, each with its thickness at the start and end. The right nerve follows the back of the
# stomach and sends one towards the coeliac trunk. The left follows the front and sends one towards the liver.
VAGUS_ABDOMEN = {
    ".l": (
        (0.92, 0.69, (
            (0.96, -1.66, 120.72), (0.99, -2.05, 120.40), (0.98, -2.36, 120.08), (0.95, -2.51, 119.84),
            (0.96, -2.62, 119.40), (1.04, -2.64, 119.12), (1.36, -2.73, 118.47), (1.75, -2.94, 117.97),
            (2.03, -3.16, 117.57), (2.27, -3.44, 117.14), (2.39, -3.67, 116.85), (2.53, -4.20, 116.29),
            (2.51, -4.77, 115.78), (2.30, -5.38, 115.34), (1.86, -6.06, 114.98), (1.28, -6.72, 114.76),
        )),
        (0.68, 0.51, (
            (1.75, -2.94, 117.97), (1.87, -3.06, 117.98), (2.08, -3.60, 117.76), (2.27, -4.21, 117.60),
            (2.47, -5.44, 117.24), (2.50, -6.00, 117.01),
        )),
        (0.68, 0.51, (
            (2.33, -3.56, 117.00), (2.50, -3.69, 117.01), (2.57, -3.98, 116.90), (2.60, -4.63, 116.63),
            (2.51, -5.46, 116.25), (2.34, -6.00, 115.98), (2.15, -6.50, 115.71),
        )),
        (0.68, 0.51, (
            (1.10, -2.64, 119.00), (0.96, -2.42, 118.58), (0.85, -2.35, 118.30), (0.73, -2.36, 118.00),
            (0.59, -2.50, 117.71), (0.31, -2.97, 117.28), (0.05, -3.43, 116.99), (-0.26, -3.93, 116.71),
            (-0.50, -4.30, 116.40),
        )),
    ),
    ".r": (
        (0.84, 0.63, (
            (2.20, -0.70, 119.80), (2.40, -0.46, 119.23), (2.47, -0.38, 118.84), (2.53, -0.37, 118.41),
            (2.63, -0.47, 117.83), (2.86, -0.68, 116.97), (3.08, -0.92, 116.28), (3.24, -1.20, 115.77),
            (3.36, -1.62, 115.23),
        )),
        (0.68, 0.51, (
            (2.56, -0.39, 118.26), (3.13, 0.19, 117.52), (3.60, 0.53, 116.86), (4.06, 0.68, 116.19),
            (4.46, 0.64, 115.72),
        )),
        (0.72, 0.54, (
            (2.20, -0.70, 119.80), (2.56, -0.25, 119.60), (3.01, 0.43, 119.29), (3.58, 1.03, 118.89),
            (4.09, 1.38, 118.52), (4.45, 1.53, 118.24), (4.81, 1.61, 117.96), (5.32, 1.65, 117.53),
        )),
        (0.72, 0.54, (
            (1.88, -0.96, 120.30), (2.18, -0.94, 120.24), (2.40, -0.64, 120.26), (2.75, -0.18, 120.31),
            (3.11, 0.27, 120.37), (3.52, 0.66, 120.44), (4.02, 0.95, 120.51), (4.77, 1.16, 120.53),
            (5.44, 1.18, 120.45), (6.05, 1.14, 120.30),
        )),
        (0.84, 0.63, (
            (1.83, -0.99, 120.39), (1.74, -1.06, 119.38), (1.74, -1.16, 118.85), (1.75, -1.29, 118.17),
            (1.73, -1.43, 117.60), (1.67, -1.72, 116.90), (1.58, -2.17, 116.12), (1.46, -2.45, 115.54),
            (1.40, -2.69, 115.10),
        )),
    ),
}
# Both end where they divide, about 1.5 cm below the cricothyroid joint. The branches are in measured_parts.json.
RECURRENT_LEFT = (
    (3.26, 0.24, 137.01), (2.95, 0.16, 136.72), (2.62, 0.13, 136.51), (2.27, 0.17, 136.41), (1.95, 0.28, 136.44),
    (1.77, 0.40, 136.53), (1.60, 0.54, 136.66), (1.04, 1.12, 137.36), (0.84, 1.35, 137.82), (0.73, 1.44, 138.07),
    (0.73, 1.46, 138.23), (0.91, 1.42, 138.75), (1.03, 1.34, 139.24), (1.07, 1.26, 139.63), (1.02, 0.43, 143.02),
    (1.03, 0.04, 144.82),
)
RECURRENT_RIGHT = (
    (-2.32, -1.19, 141.19), (-2.20, -0.72, 141.03), (-2.08, -0.27, 141.18), (-1.88, 0.18, 141.68),
    (-1.62, 0.45, 142.32), (-1.47, 0.49, 142.73), (-1.29, 0.41, 143.29), (-1.14, 0.22, 144.02),
    (-1.09, 0.05, 144.79),
)
# A fourth number is the thickness, where it is not 1. The duct widens before it ends.
THORACIC = (
    (-0.35, -1.80, 109.30), (-0.31, -1.48, 110.90), (-0.35, -1.20, 112.44), (-0.34, -0.84, 114.04),
    (-0.22, -0.46, 115.28), (-0.09, -0.08, 116.60), (-0.25, 0.30, 117.78), (-0.38, 0.65, 118.72),
    (-0.43, 1.05, 120.11), (-0.47, 1.51, 121.70), (-0.47, 1.84, 123.54), (-0.43, 2.28, 125.49),
    (-0.43, 2.55, 127.31), (-0.54, 2.69, 128.06), (-0.72, 3.13, 129.38), (-0.67, 3.22, 130.93),
    (-0.40, 3.09, 131.98), (-0.07, 3.07, 133.56), (0.47, 3.19, 134.88), (0.64, 3.10, 135.42), (0.74, 2.96, 135.97),
    (0.71, 2.70, 137.10), (0.79, 2.52, 137.68), (1.03, 2.12, 138.67), (1.31, 1.72, 139.60), (1.49, 1.25, 140.87),
    (1.70, 0.79, 142.11), (2.03, 0.48, 142.96, 1.21), (2.31, 0.24, 143.42, 1.35), (2.44, 0.12, 143.55, 1.4),
    (2.59, -0.02, 143.63, 1.46), (2.81, -0.25, 143.61, 1.46), (2.95, -0.40, 143.52, 1.46), (3.12, -0.62, 143.31, 1.46),
    (3.23, -0.82, 143.05, 1.46), (3.28, -1.01, 142.76, 1.46), (3.24, -1.59, 141.89, 1.46), (2.97, -1.60, 141.64, 1.46),
    (2.92, -1.66, 141.55, 1.46),
)

# Position and thickness, on the left
BRANCH = ((3.1, -0.6, 146.7, 1), (3.1, -0.25, 146.3, 1), (2.95, 0.0, 145.85, 0.8), (2.85, 0.05, 145.5, 0.4))

JUNCTION = (-1.5, -3.91, 114.3)  # where the cystic duct meets the common hepatic duct
CONFLUENCE = (-1.25, -4.3, 117.2)  # of the right and left hepatic ducts, in the porta hepatis
BILE_DUCT_WIDENING = 2  # to 4 mm, from 2 mm

# Name: diameter in mm, layer, centreline
NEW = {
    RECURRENT + ".l": (0.9, "nerves", RECURRENT_LEFT),
    RECURRENT + ".r": (0.9, "nerves", RECURRENT_RIGHT),
    THORACIC_DUCT: (2.6, "lymphatics", THORACIC),
    "Common hepatic duct": (4, "organs", (JUNCTION, (-1.31, -4.04, 115.46), CONFLUENCE)),
    "Right hepatic duct": (3, "organs", (CONFLUENCE, (-1.79, -4.33, 117.47), (-2.7, -4.3, 117.7))),
    "Left hepatic duct": (3, "organs", (CONFLUENCE, (-0.73, -4.4, 117.42), (-0.3, -4.45, 117.51), (1.0, -4.4, 117.6))),
    "Cystic duct": (
        2.6,
        "organs",
        ((-3.05, -3.92, 115.74), (-2.54, -3.92, 115.87), (-2.2, -3.91, 115.74), (-1.8, -3.91, 115.17), JUNCTION),
    ),
}


def _fill(spline, points, to_local):
    """Smooth curve through the points, each a position in centimetres and a radius."""
    spline.bezier_points.add(len(points) - len(spline.bezier_points))
    for target, (position, radius) in zip(spline.bezier_points, points):
        target.handle_left_type = target.handle_right_type = "AUTO"
        target.co = to_local @ (Vector(position) / 100)
        target.radius = radius


def _replace_spline(obj, old, points):
    _fill(obj.data.splines.new("BEZIER"), points, obj.matrix_world.inverted())
    obj.data.splines.remove(old)


def _points(obj, spline):
    return [(obj.matrix_world @ p.co * 100, p.radius) for p in spline.bezier_points]


def _reroute_vagus(side, course):
    obj = bpy.data.objects[VAGUS + side]
    trunk = max(obj.data.splines, key=lambda s: _points(obj, s)[0][0].z - _points(obj, s)[-1][0].z)
    points = _points(obj, trunk)
    above = [p for p in points if p[0].z > course[0][2] + 0.5]
    if not above:
        raise RuntimeError(f"The course of {VAGUS + side} no longer meets the original")
    # The small branch that leaves the nerve at the level of the cricoid moves with it, round the outside of the carotid
    sign = 1 if side == ".l" else -1
    root = next(p[0] for p in points if abs(p[0].z - 147.08) < 0.02)
    branch = next(s for s in obj.data.splines if s != trunk and (_points(obj, s)[0][0] - root).length < 0.05)
    onto = min(course, key=lambda p: abs(p[2] - 147.1))
    moved = [(onto, 1)] + [((sign * x, y, z), r) for x, y, z, r in BRANCH]
    # Adding or removing a spline invalidates the others, so go by position in the list
    branch_index = list(obj.data.splines).index(branch)
    trunk_index = list(obj.data.splines).index(trunk)
    new = {branch_index: moved, trunk_index: above + [(p, 1) for p in course]}
    for index in sorted(new, reverse=True):
        _replace_spline(obj, obj.data.splines[index], new[index])
    # The original branches in the abdomen all belong to the right nerve, and run inside the stomach and pancreas
    for index in reversed([i for i, s in enumerate(obj.data.splines) if _points(obj, s)[0][0].z < 122]):
        obj.data.splines.remove(obj.data.splines[index])
    for start, end, line in VAGUS_ABDOMEN[side]:
        step = (end - start) / (len(line) - 1)
        points = [(p, start + step * i) for i, p in enumerate(line)]
        _fill(obj.data.splines.new("BEZIER"), points, obj.matrix_world.inverted())
    obj.data.use_fill_caps = True


def _correct_bile_duct():
    obj = bpy.data.objects[BILE_DUCT]
    spline = obj.data.splines[0]
    points = _points(obj, spline)
    if len(points) != 8 or points[2][0].z > JUNCTION[2]:
        raise RuntimeError("The original bile duct has changed")
    obj.data.use_fill_caps = True
    _replace_spline(obj, spline, [(p, BILE_DUCT_WIDENING) for p in [JUNCTION] + [q[0] for q in points[2:]]])


def _tube(name, diameter, course):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = diameter / 2000
    data.bevel_resolution = 2
    data.resolution_u = 3
    data.use_fill_caps = True
    obj = bpy.data.objects.new(name, data)
    _fill(data.splines.new("BEZIER"), [(p[:3], p[3] if len(p) > 3 else 1) for p in course], obj.matrix_world)
    obj["keepDetail"] = True  # already light, so not worth simplifying for the web
    bpy.context.scene.collection.objects.link(obj)
    return obj


def build():
    """Correct the vagus nerves and the bile duct, and return the new objects by layer, linked to the scene."""
    _reroute_vagus(".l", VAGUS_LEFT)
    _reroute_vagus(".r", VAGUS_RIGHT)
    _correct_bile_duct()
    layers = {}
    for name, (diameter, layer, course) in NEW.items():
        layers.setdefault(layer, []).append(_tube(name, diameter, course))
    return layers
