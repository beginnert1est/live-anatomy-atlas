"""
Adds the recurrent laryngeal nerves, the thoracic duct and the cystic and hepatic ducts, which Z-Anatomy lacks, and
corrects the two parts they join. Used by export_whole_body.py.

- The vagus nerves run through the aortic arch on the left and behind the subclavian artery on the right, so the
  recurrent nerves could not hook round either. Both are rerouted between the larynx and the root of the lung.
- The "Bile duct" ran on into the gallbladder. Its upper end is now the cystic duct.

They are reconstructions: see KNOWN_MODEL_ISSUES.md. The courses were drawn from published descriptions and then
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
    (2.73, 1.22, 136.15), (2.34, 1.60, 135.92), (1.60, 2.11, 135.66),
)
VAGUS_RIGHT = (
    (-2.52, -0.41, 147.76), (-2.79, -0.71, 146.93), (-2.94, -0.74, 146.32), (-2.88, -0.68, 145.59),
    (-2.62, -0.76, 144.43), (-2.47, -1.00, 142.94), (-2.36, -1.22, 141.57), (-2.29, -1.15, 141.07),
    (-2.09, -0.63, 139.74), (-2.00, -0.36, 138.77), (-1.84, -0.26, 137.92),
)
RECURRENT_LEFT = (
    (3.26, 0.24, 137.01), (2.96, 0.14, 136.69), (2.63, 0.09, 136.44), (2.25, 0.12, 136.33), (1.91, 0.25, 136.38),
    (1.57, 0.54, 136.63), (1.23, 0.98, 137.16), (0.96, 1.38, 137.82), (0.86, 1.49, 138.20), (0.87, 1.47, 138.54),
    (1.03, 1.36, 139.12), (1.09, 1.25, 139.70), (1.05, 0.82, 141.46), (1.02, 0.40, 143.14), (1.03, 0.04, 144.82),
    (1.06, -0.02, 145.68), (1.00, 0.10, 146.90),
)
RECURRENT_RIGHT = (
    (-2.32, -1.19, 141.19), (-2.20, -0.72, 141.03), (-2.08, -0.27, 141.18), (-1.88, 0.18, 141.68),
    (-1.62, 0.45, 142.32), (-1.47, 0.49, 142.73), (-1.29, 0.41, 143.29), (-1.14, 0.22, 144.02),
    (-1.08, 0.02, 144.93), (-1.06, -0.05, 145.55), (-1.02, -0.04, 146.30), (-1.02, -0.02, 146.59),
    (-1.00, 0.10, 146.90),
)
THORACIC = (
    (-0.35, -1.80, 109.30), (-0.31, -1.48, 110.90), (-0.35, -1.20, 112.44), (-0.34, -0.84, 114.04),
    (-0.22, -0.46, 115.28), (-0.09, -0.08, 116.60), (-0.25, 0.30, 117.78), (-0.38, 0.65, 118.72),
    (-0.43, 1.05, 120.11), (-0.47, 1.51, 121.70), (-0.47, 1.84, 123.54), (-0.43, 2.28, 125.49),
    (-0.43, 2.55, 127.31), (-0.54, 2.69, 128.06), (-0.72, 3.13, 129.38), (-0.67, 3.22, 130.93),
    (-0.40, 3.09, 131.98), (-0.07, 3.07, 133.56), (0.47, 3.19, 134.88), (0.64, 3.10, 135.42), (0.74, 2.96, 135.97),
    (0.71, 2.70, 137.10), (0.79, 2.52, 137.68), (1.03, 2.12, 138.67), (1.31, 1.72, 139.60), (1.49, 1.25, 140.87),
    (1.70, 0.79, 142.11), (2.11, 0.41, 143.15), (2.36, 0.20, 143.56), (2.57, 0.01, 143.72), (2.80, -0.22, 143.70),
    (3.09, -0.55, 143.43), (3.28, -0.87, 143.01), (3.32, -1.08, 142.65), (3.21, -1.34, 142.14),
    (2.95, -1.60, 141.50),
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
    below = [p for p in points if p[0].z < course[-1][2] - 0.2 and (side == ".r" or p[0].y > course[-1][1])]
    if not above or not below:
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
    new = {branch_index: moved, trunk_index: above + [(p, 1) for p in course] + below}
    for index in sorted(new, reverse=True):
        _replace_spline(obj, obj.data.splines[index], new[index])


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
    _fill(data.splines.new("BEZIER"), [(p, 1) for p in course], obj.matrix_world)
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
