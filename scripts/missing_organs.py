"""
Adds organs that Z-Anatomy lacks, and gives each part of the bowel its own name. Used by export_whole_body.py.

- The "Sigmoid colon" was the rectum and anal canal, the "Descending colon" ran on through the real sigmoid colon, the
  "Ascending colon" included the caecum, and the "Jejunum" was the whole small bowel below the duodenum. Each is cut
  into its named parts. The outside of the bowel does not change.
- The pericardium, the anterior leaflets of the mitral and tricuspid valves, and one papillary muscle, were missing.

The heart parts are reconstructions: see KNOWN_MODEL_ISSUES.md. Their shapes are in missing_organs.json. Positions are
in centimetres; the model itself is in metres. z points up.
"""

import json
import os

import bmesh
import bpy

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "missing_organs.json")

# Source part: the height of the cut, the part below it, the part above it and how much to simplify them.
# The colon is cut in a groove between two haustra. The anal canal is the lowest 3 cm.
CUTS = {
    "Ascending colon": (97.2, "Caecum", "Ascending colon", 0.24),
    "Descending colon": (101.9, "Sigmoid colon", "Descending colon", 0.24),
    "Sigmoid colon": (83.3, "Anal canal", "Rectum", 0.5),
}
# The small bowel is one curve that starts at the caecum. The ileum is about three fifths of its length.
SMALL_BOWEL = "Jejunum"
ILEUM = "Ileum"
ILEUM_ENDS_AT = 57
SMALL_BOWEL_SIMPLIFY = 0.06


def _add(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    obj["keepDetail"] = True
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _evaluated(obj):
    """The object as a mesh in world space, with duplicate points merged."""
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bpy.data.meshes.remove(mesh)
    bm.transform(obj.matrix_world)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00002)
    return bm


def _finish(name, bm, ratio):
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _add(name, mesh)
    simplify = obj.modifiers.new("Simplify", "DECIMATE")
    simplify.ratio = ratio
    simplify.use_collapse_triangulate = True
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
    obj.modifiers.clear()
    obj.data = mesh
    return obj


def _half(bm, height, below):
    """One side of a level cut, with the cut wall closed."""
    half = bm.copy()
    cut = bmesh.ops.bisect_plane(
        half,
        geom=half.verts[:] + half.edges[:] + half.faces[:],
        plane_co=(0, 0, height / 100),
        plane_no=(0, 0, 1),
        clear_outer=below,
        clear_inner=not below,
    )["geom_cut"]
    bmesh.ops.bridge_loops(half, edges=[e for e in cut if isinstance(e, bmesh.types.BMEdge)])
    return half


def _small_bowel(source, name, first, last):
    """The stretch of the small bowel between two points of its curve."""
    old = source.data.splines[0]
    piece = source.copy()
    piece.data = source.data.copy()
    bpy.context.scene.collection.objects.link(piece)
    piece.data.splines.clear()
    new = piece.data.splines.new("BEZIER")
    new.bezier_points.add(last - first)
    for target, point in zip(new.bezier_points, old.bezier_points[first : last + 1]):
        target.co = point.co
        target.handle_left_type = target.handle_right_type = "FREE"
        target.handle_left = point.handle_left
        target.handle_right = point.handle_right
        target.radius = point.radius
        target.tilt = point.tilt
    for setting in ("resolution_u", "use_smooth", "tilt_interpolation", "radius_interpolation"):
        setattr(new, setting, getattr(old, setting))
    bm = _evaluated(piece)
    bpy.data.objects.remove(piece)
    return _finish(name, bm, SMALL_BOWEL_SIMPLIFY)


def divide_bowel(organs):
    """Take the organs to export and return them with each part of the bowel under its own name."""
    sources = {name: bpy.data.objects[name] for name in (*CUTS, SMALL_BOWEL)}
    kept = [obj for obj in organs if obj not in sources.values()]
    if len(kept) != len(organs) - len(sources):
        raise RuntimeError("A part of the bowel is missing from the organs")
    for name, obj in sources.items():
        obj.name = f"{name} (undivided)"

    new = []
    for name, (height, below, above, ratio) in CUTS.items():
        bm = _evaluated(sources[name])
        new.append(_finish(below, _half(bm, height, below=True), ratio))
        new.append(_finish(above, _half(bm, height, below=False), ratio))
        bm.free()
    source = sources[SMALL_BOWEL]
    end = len(source.data.splines[0].bezier_points) - 1
    new.append(_small_bowel(source, ILEUM, 0, ILEUM_ENDS_AT))
    new.append(_small_bowel(source, SMALL_BOWEL, ILEUM_ENDS_AT, end))
    return kept + new


def build():
    """Return the new parts of the heart, linked to the scene."""
    with open(SHAPES, encoding="utf-8") as f:
        shapes = json.load(f)
    objects = []
    for name, shape in shapes.items():
        flat = [value / 100 for value in shape["vertices"]]
        corners = shape["triangles"]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(
            [flat[i : i + 3] for i in range(0, len(flat), 3)],
            [],
            [corners[i : i + 3] for i in range(0, len(corners), 3)],
        )
        objects.append(_add(name, mesh))
    return objects
