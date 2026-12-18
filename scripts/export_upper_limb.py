"""
Repeatable Blender export script for the Anatomy Atlas test slice
(left upper limb and shoulder: bones, muscles, arteries, veins, nerves).

Usage:
  blender --background --disable-autoexec assets-src/Z-Anatomy/Startup.blend \
    --python scripts/export_upper_limb.py

Source asset:
  Z-Anatomy.zip (commit 4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97, 16 Dec 2026)
  Licence: CC BY-SA 4.0 (pre-2027 release) + BodyParts3D attribution.
"""

import bpy
import json
import os
import sys
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_MODELS_DIR = os.path.join(REPO_ROOT, "public", "models", "upper-limb-left")
OUT_MANIFEST = os.path.join(REPO_ROOT, "src", "data", "generated", "upper-limb-manifest.json")

# Non-commercial reference models explicitly excluded per licence rules
NON_COMMERCIAL_BLOCKLIST_SUBSTRINGS = (
    "kidney",
    "inner ear",
    "cochlea",
    "vestibule",
    "semicircular",
    "labyrinth",
)

# Extra shoulder/axillary structures not tagged in Z-Anatomy's "Left upper limb" collection
EXTRA_SHOULDER_OBJECTS = {
    # Shoulder muscle
    "Teres major muscle.l",
    # Axillary / subclavian / scapular arterial continuity
    "Axillary artery.l",
    "Left subclavian artery",
    "Subscapular artery.l",
    "Circumflex scapular artery.l",
    "Suprascapular artery.l",
    "Lateral thoracic artery.l",
    "Thoracodorsal artery.l",
    # Matching veins
    "Left subclavian vein",
    "Subscapular vein.l",
    "Suprascapular vein.l",
    "Lateral thoracic vein.l",
    "Thoracodorsal vein.l",
}

# Materials inside 4: Muscular system that represent fascia/bursae/sheaths/ligaments
# rather than muscle bellies/tendons; excluded from the test-slice muscles layer so
# biceps brachii and deep arm muscles are unobstructed and directly clickable.
EXCLUDED_MUSCLE_SUBSTRINGS = (
    "fascia",
    "bursa",
    "sheath",
    "retinaculum",
    "septum",
    "aponeurosis",
    "ligament",
)

# Layer decimation ratios (preserve thin tubular nerves/vessels well, reduce heavy bone/muscle meshes)
LAYER_CONFIG = {
    "bones": {"target_ratio": 0.35, "min_faces": 400, "curve_res_u": 4, "curve_bevel_res": 2},
    "muscles": {"target_ratio": 0.35, "min_faces": 300, "curve_res_u": 4, "curve_bevel_res": 2},
    "arteries": {"target_ratio": 0.45, "min_faces": 200, "curve_res_u": 4, "curve_bevel_res": 2},
    "veins": {"target_ratio": 0.45, "min_faces": 200, "curve_res_u": 4, "curve_bevel_res": 2},
    "nerves": {"target_ratio": 0.55, "min_faces": 200, "curve_res_u": 4, "curve_bevel_res": 2},
}


def build_collection_map():
    obj_cols = {}

    def walk(col, path=""):
        cur = f"{path}/{col.name}" if path else col.name
        for o in col.objects:
            obj_cols.setdefault(o.name, []).append(cur)
        for c in col.children:
            walk(c, cur)

    walk(bpy.context.scene.collection)
    return obj_cols


def is_blocked(name: str) -> bool:
    low = name.lower()
    return any(tok in low for tok in NON_COMMERCIAL_BLOCKLIST_SUBSTRINGS)


def is_label_or_landmark(name: str) -> bool:
    return name.endswith((".j", ".g", ".t", ".s", ".i"))


def get_system_collection(cols):
    for c in cols:
        parts = c.split("/")
        if len(parts) > 1 and parts[1][0].isdigit():
            return parts[1]
    return ""


def classify_layer(obj, cols):
    name = obj.name
    low = name.lower()
    sys_col = get_system_collection(cols)

    if sys_col.startswith("1: Skeletal"):
        return "bones"
    if sys_col.startswith("4: Muscular"):
        if any(tok in low for tok in EXCLUDED_MUSCLE_SUBSTRINGS):
            return None
        return "muscles"
    if sys_col.startswith("5: Cardiovascular"):
        mats = [m.name.lower() for m in getattr(obj.data, "materials", []) if m]
        if "artery" in low or "arteries" in low or "arch" in low and "venous" not in low or "anastomosis" in low or any("artery" in m for m in mats):
            if "vein" in low or "venous" in low or any("vein" in m for m in mats):
                return "veins"
            return "arteries"
        if "vein" in low or "venous" in low or any("vein" in m for m in mats):
            return "veins"
        return "arteries"
    if sys_col.startswith("7: Nervous"):
        return "nerves"
    return None


def strip_side_suffix(name: str) -> str:
    if name.endswith(".l") or name.endswith(".r"):
        return name[:-2]
    return name


def get_side(name: str) -> str:
    if name.endswith(".l"):
        return "left"
    if name.endswith(".r"):
        return "right"
    if name.lower().startswith("left "):
        return "left"
    if name.lower().startswith("right "):
        return "right"
    return "midline"


def ensure_all_visible(obj):
    obj.hide_viewport = False
    obj.hide_render = False
    obj.hide_set(False)


def convert_and_simplify(src_obj, layer: str):
    cfg = LAYER_CONFIG[layer]
    orig_name = src_obj.name

    # Duplicate object and its data so we never mutate originals across passes
    dup = src_obj.copy()
    dup.data = src_obj.data.copy()
    dup.animation_data_clear()
    bpy.context.scene.collection.objects.link(dup)

    # Bake world transform and clear parent so exported meshes stay in exact anatomical position
    world_mat = src_obj.matrix_world.copy()
    dup.parent = None
    dup.matrix_world = world_mat
    ensure_all_visible(dup)

    # Lower curve resolution before conversion to keep triangle count web-friendly
    if dup.type == "CURVE":
        dup.data.resolution_u = min(dup.data.resolution_u, cfg["curve_res_u"])
        dup.data.bevel_resolution = min(dup.data.bevel_resolution, cfg["curve_bevel_res"])
        # Ensure thin curves still have visible thickness if bevel_depth is tiny
        if dup.data.bevel_depth == 0 and dup.data.bevel_object is None:
            dup.data.bevel_depth = 0.0012

    bpy.ops.object.select_all(action="DESELECT")
    dup.select_set(True)
    bpy.context.view_layer.objects.active = dup

    # Convert curves (and apply modifiers) into a clean mesh
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.view_layer.objects.active

    # Apply remaining modifiers if any
    for mod in list(mesh_obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            mesh_obj.modifiers.remove(mod)

    # Decimate heavy meshes cleanly
    poly_count = len(mesh_obj.data.polygons)
    if poly_count > cfg["min_faces"] and cfg["target_ratio"] < 0.99:
        dec = mesh_obj.modifiers.new(name="WebDecimate", type="DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = cfg["target_ratio"]
        dec.use_collapse_triangulate = True
        try:
            bpy.ops.object.modifier_apply(modifier=dec.name)
        except Exception:
            mesh_obj.modifiers.remove(dec)

    # Apply scale/rotation cleanly? Keep matrix_world, glTF exporter handles transforms cleanly.
    # Strip heavy Blender-only materials into clean lightweight principled placeholders
    # (our Three.js viewer drives Surgical Atlas PBR + highlight/x-ray shaders by layer)
    mesh_obj.data.materials.clear()

    # Store authoritative original name & metadata in custom properties -> glTF extras -> Three.js userData
    mesh_obj["originalName"] = orig_name
    mesh_obj["baseName"] = strip_side_suffix(orig_name)
    mesh_obj["side"] = get_side(orig_name)
    mesh_obj["layer"] = layer
    mesh_obj["sourceType"] = src_obj.type

    # Compute world-space bounding box and triangle count
    mesh_obj.data.calc_loop_triangles()
    tri_count = len(mesh_obj.data.loop_triangles)
    bb_world = [mesh_obj.matrix_world @ Vector(c) for c in mesh_obj.bound_box]
    xs = [v.x for v in bb_world]
    ys = [v.y for v in bb_world]
    zs = [v.z for v in bb_world]

    info = {
        "originalName": orig_name,
        "baseName": strip_side_suffix(orig_name),
        "side": get_side(orig_name),
        "layer": layer,
        "sourceType": src_obj.type,
        "triangles": tri_count,
        "bboxMin": [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)],
        "bboxMax": [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)],
    }
    return mesh_obj, info


def main():
    os.makedirs(OUT_MODELS_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_MANIFEST), exist_ok=True)

    obj_cols = build_collection_map()

    # Unhide all collections so object selection & conversion works reliably
    def unhide_layer_col(lc):
        lc.exclude = False
        lc.hide_viewport = False
        for c in lc.children:
            unhide_layer_col(c)

    unhide_layer_col(bpy.context.view_layer.layer_collection)

    # Gather target objects per layer
    by_layer = {k: [] for k in LAYER_CONFIG.keys()}
    skipped = []
    keep_objs = set()

    for obj in list(bpy.data.objects):
        if obj.type not in ("MESH", "CURVE"):
            continue
        name = obj.name
        if is_blocked(name) or is_label_or_landmark(name):
            continue

        cols = obj_cols.get(name, [])
        in_lul = any("Left upper limb" in c for c in cols)
        if not in_lul and name not in EXTRA_SHOULDER_OBJECTS:
            continue

        layer = classify_layer(obj, cols)
        if layer is None:
            skipped.append(name)
            continue

        by_layer[layer].append(obj)
        keep_objs.add(obj)
        # Preserve any parent chain or curve bevel/taper objects referenced by this object
        p = obj.parent
        while p is not None:
            keep_objs.add(p)
            p = p.parent
        if obj.type == "CURVE" and obj.data:
            if getattr(obj.data, "bevel_object", None):
                keep_objs.add(obj.data.bevel_object)
            if getattr(obj.data, "taper_object", None):
                keep_objs.add(obj.data.taper_object)

    # Bake world transforms on target objects, then delete all unrelated objects
    # so depsgraph evaluation during convert/decimate only touches ~180 objects instead of 7,184.
    world_mats = {obj: obj.matrix_world.copy() for layer_list in by_layer.values() for obj in layer_list}
    for obj, wmat in world_mats.items():
        obj.parent = None
        obj.matrix_world = wmat

    # Recompute keep set (only target objects + curve profile objects)
    final_keep = set(world_mats.keys())
    for obj in world_mats.keys():
        if obj.type == "CURVE" and obj.data:
            if getattr(obj.data, "bevel_object", None):
                final_keep.add(obj.data.bevel_object)
            if getattr(obj.data, "taper_object", None):
                final_keep.add(obj.data.taper_object)

    to_delete = [o for o in list(bpy.data.objects) if o not in final_keep]
    print(f"Pruning {len(to_delete)} non-target objects (keeping {len(final_keep)})...", flush=True)
    bpy.data.batch_remove(to_delete)
    print("Pruned cleanly.", flush=True)

    manifest = {
        "source": {
            "name": "Z-Anatomy",
            "file": "Z-Anatomy.zip",
            "commit": "4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97",
            "sha256": "e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736",
            "licence": "CC BY-SA 4.0",
            "blenderVersion": bpy.app.version_string,
        },
        "region": "upper-limb-left",
        "layers": {},
        "structures": [],
        "skippedNonMuscle": sorted(skipped),
    }

    total_tris = 0
    total_bytes = 0

    for layer, src_objs in by_layer.items():
        exported_objs = []
        layer_tris = 0
        print(f"\n=== Exporting layer: {layer} ({len(src_objs)} objects) ===")

        for src in sorted(src_objs, key=lambda o: o.name):
            mesh_obj, info = convert_and_simplify(src, layer)
            if info["triangles"] == 0:
                print(f"  WARN: 0 triangles after conversion, skipping: {src.name}")
                bpy.data.objects.remove(mesh_obj, do_unlink=True)
                continue
            exported_objs.append(mesh_obj)
            manifest["structures"].append(info)
            layer_tris += info["triangles"]

        # Select only this layer's converted meshes for export
        bpy.ops.object.select_all(action="DESELECT")
        for eo in exported_objs:
            eo.select_set(True)
        if exported_objs:
            bpy.context.view_layer.objects.active = exported_objs[0]

        out_glb = os.path.join(OUT_MODELS_DIR, f"{layer}.glb")
        bpy.ops.export_scene.gltf(
            filepath=out_glb,
            export_format="GLB",
            use_selection=True,
            export_extras=True,
            export_apply=True,
            export_yup=True,
            export_normals=True,
            export_materials="NONE",
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,
            export_draco_normal_quantization=10,
        )

        size_bytes = os.path.getsize(out_glb)
        total_bytes += size_bytes
        total_tris += layer_tris

        manifest["layers"][layer] = {
            "file": f"/models/upper-limb-left/{layer}.glb",
            "count": len(exported_objs),
            "triangles": layer_tris,
            "bytes": size_bytes,
        }
        print(f"  -> {out_glb}: {len(exported_objs)} meshes, {layer_tris:,} tris, {size_bytes/1024:.1f} KB")

        # Cleanup temporary duplicated meshes
        for eo in exported_objs:
            data = eo.data
            bpy.data.objects.remove(eo, do_unlink=True)
            if data and data.users == 0:
                bpy.data.meshes.remove(data)

    manifest["totals"] = {
        "structures": len(manifest["structures"]),
        "triangles": total_tris,
        "bytes": total_bytes,
    }

    with open(OUT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"\nDONE: {len(manifest['structures'])} structures, {total_tris:,} tris, {total_bytes/1024/1024:.2f} MB total")
    print(f"Manifest written to {OUT_MANIFEST}")


if __name__ == "__main__":
    main()
