"""
Where the tendon starts on the muscles that Z-Anatomy does not mark. Used by corrected_shapes.py.

Each muscle has a function that gives the distance from the line, negative on the tendon side, for a point on the
surface and the direction the surface faces there. Points are on the left side in centimetres: x is the subject's left,
y points backwards and z points up. Sources, and which starting points are estimates, are in MODEL_CHANGES.md.
"""

from mathutils import Vector


def _interpolate(line, at):
    """The value at a point along a line of (position, value) pairs. It stays level beyond both ends."""
    if at <= line[0][0]:
        return line[0][1]
    for (a0, b0), (a1, b1) in zip(line, line[1:]):
        if at <= a1:
            return b0 + (b1 - b0) * (at - a0) / (a1 - a0)
    return line[-1][1]


def _beyond(point, towards_tendon, back=0):
    """Tendon on the far side of a flat cut, moved `back` away from the end of the tendon."""
    direction = Vector(towards_tendon).normalized()
    origin = Vector(point) - back * direction
    return lambda p, n: -(p - origin).dot(direction)


def _near_point(centre, reach):
    centre = Vector(centre)
    return lambda p, n: (p - centre).length - reach


def _near_line(points, reach):
    points = [Vector(p) for p in points]

    def distance(p, n):
        nearest = float("inf")
        for a, b in zip(points, points[1:]):
            along = max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared))
            nearest = min(nearest, (p - a - along * (b - a)).length)
        return nearest - reach

    return distance


def _both(*lines):
    return lambda p, n: max(line(p, n) for line in lines)


def _either(*lines):
    return lambda p, n: min(line(p, n) for line in lines)


# External oblique, as height and distance from the midline: down the midclavicular line, then out to the anterior
# superior iliac spine
EXTERNAL_OBLIQUE = ((94.7, 12.5), (99.7, 9.3), (104.7, 8.3))
# Internal oblique and transversus abdominis at the front: the outer edge of rectus abdominis
RECTUS_EDGE = (
    (86, 3.1), (89, 4.2), (92, 5.7), (95, 6.7), (98, 7.1), (101, 7.1), (104, 7.1), (107, 7.4), (110, 7.7), (113, 8.0),
    (116, 8.1), (124, 8.1),
)
# Transversus abdominis at the back: the edge of the muscle, as height and distance from the midline, and how far the
# flat tendon reaches from it. It ends 8 to 9 cm from the transverse processes of L2 to L4.
TRANSVERSUS_BACK_EDGE = (
    (97, 7.5), (99, 5.8), (105, 5.8), (107.5, 6.9), (110.4, 8.1), (114.5, 9.6), (117.4, 10), (119.8, 10.3), (126, 10.6),
)
TRANSVERSUS_BACK_REACH = ((97, 3.5), (102.2, 5.8), (105, 6.7), (108.4, 6.4), (113, 3.5), (117, -0.5))
# Top of the tendon on the back of the erector spinae, as distance from the midline and height: from T5 at the midline
# to the lower border of L3 at the outer edge
ERECTOR_SPINAE_TOP = ((0, 133.6), (1.2, 126), (2.5, 117), (4, 110), (6.8, 103.3))


def _past_rectus(margin):
    return lambda p, n: p.x - _interpolate(RECTUS_EDGE, p.z) - margin if p.y <= -1 else 9


def _transversus_back(p, n):
    edge = Vector((_interpolate(TRANSVERSUS_BACK_EDGE, p.z), 5.7, p.z))
    return max((p - edge).length - _interpolate(TRANSVERSUS_BACK_REACH, p.z), -p.y)


def _erector_spinae(p, n):
    """Only on the surface that faces backwards: the front of these muscles is fleshy."""
    return max(p.z - _interpolate(ERECTOR_SPINAE_TOP, p.x), (0.1 - n.y) * 3)


TENDONS = {
    # Trunk
    "External abdominal oblique muscle": lambda p, n: p.x - _interpolate(EXTERNAL_OBLIQUE, p.z),
    "Internal abdominal oblique muscle": _past_rectus(0.3),
    "Transversus abdominis muscle": _either(_past_rectus(0.6), _transversus_back),
    "Longissimus thoracis muscle": _erector_spinae,
    "Iliocostalis lumborum muscle": _erector_spinae,
    "Spinalis thoracis muscle": _erector_spinae,
    # Shoulder and neck
    "Supraspinatus muscle": _near_point((19.0, 1.8, 139.6), 3.7),
    "Subscapularis muscle": _near_point((16.3, 0.7, 137.9), 2.6),
    "Teres minor muscle": _near_point((19.4, 2.9, 137.8), 3.4),
    "Teres major muscle": _near_line([(17.6, 1.7, 134.0), (18.4, 1.8, 131.7)], 2.0),
    "Pectoralis minor muscle": _beyond((11.65, -1.4, 136.65), (0.8, 1.3, 2.1)),
    "Subclavius muscle": _beyond((4.5, -4.25, 139.2), (-1, -0.35, -0.25)),
    "Omohyoid muscle": _both(
        _beyond((3.1, -1.25, 144.9), (0.7, 0.25, -0.6)), _beyond((4.95, -0.55, 143.4), (-0.8, -0.35, 0.45))
    ),
    "Scalenus anterior muscle": _beyond((4.75, -0.55, 142.3), (0.35, -0.1, -0.92)),
    # Eye
    "Medial rectus muscle": _beyond((2.0, -6.95, 159.05), (0.3, -1, 0), 0.14),
    "Lateral rectus muscle": _beyond((4.3, -6.35, 159.25), (0, -1, -0.2), 0.16),
    "Superior rectus muscle": _beyond((3.1, -6.9, 160.2), (0.2, -1, -0.25), 0.17),
    "Inferior rectus muscle": _beyond((2.9, -6.8, 157.9), (0.3, -1, 0.1), 0.27),
    # From 1 cm before the pulley, and all of the part beyond it
    "Superior oblique muscle": _either(
        _beyond((1.6, -6.55, 160.5), (0, -1, 0.1)), _beyond((1.95, -5, 160), (1, 0, 0))
    ),
    "Levator palpebrae superioris": _beyond((3.0, -6.9, 160.7), (0.2, -1, -0.25), 0.5),
    # Hip and thigh
    "Gluteus minimus muscle": _near_point((14.3, 1.6, 84.9), 4.0),
    # The upper three quarters of the outer edge: the lowest quarter is fleshy up to its end
    "Gluteus maximus muscle": _near_line(
        [
            (12.5, 3.4, 77.8), (13, 3.9, 79.5), (13.5, 4, 82), (14.2, 4, 85.5), (14.6, 3.8, 87.8), (14.2, 4, 89),
            (13.4, 4.8, 90.5),
        ],
        2.3,
    ),
    "Piriformis muscle": _beyond((11.55, 2.75, 86.2), (1, -0.4, -0.25)),
    "Obturator externus": _beyond((8.0, 2.1, 83.2), (1, 0.12, 0.1)),
    "Adductor brevis": _near_line(
        [(8.9, 0.4, 66.5), (9.2, 0.7, 69), (9.3, 0.6, 71), (9.6, 0, 73.4), (9.8, 0.1, 75.3)], 1.0
    ),
    # Foot and hand
    "Abductor digiti minimi of foot": _beyond((12.1, -1.3, 1.9), (0.45, -0.89, 0)),
    "Flexor digiti minimi of foot": _beyond((13.0, -4.5, 1.2), (0.4, -0.9, 0)),
    "Lateral head of flexor hallucis brevis": _beyond((7.6, -7.0, 1.3), (0.16, -0.95, -0.1)),
    "Medial head of flexor hallucis brevis": _beyond((6.7, -7.3, 1.4), (0.05, -0.95, -0.2)),
    "Oblique head of adductor hallucis": _beyond((8.3, -5.7, 1.8), (-0.24, -0.92, -0.2)),
    "Transverse head of adductor hallucis": _beyond((8.5, -6.9, 1.6), (-0.92, -0.39, 0)),
    "Lumbrical muscles of foot": _beyond((8.6, -7.0, 1.2), (0.12, -0.97, 0)),
    "Palmar interossei muscles": _beyond((24.45, -4.2, 78.9), (0, -0.41, -0.91)),
}

# Parts made of several separate muscles: how much of the front end of each one is tendon
SEPARATE_MUSCLES = {
    "Dorsal interossei muscles of foot": 1.7,
    "Plantar interossei muscles": 2.0,
}

# The muscles here that the exporter puts with the left upper limb, which it simplifies less
UPPER_LIMB = {
    "Supraspinatus muscle", "Subscapularis muscle", "Teres minor muscle", "Teres major muscle", "Palmar interossei muscles",
}
