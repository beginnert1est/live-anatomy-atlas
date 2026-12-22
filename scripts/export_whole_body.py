"""
Repeatable whole-body + left-upper-limb Blender export script for Live Anatomy Atlas.

Exports two progressive tiers:
  1. public/models/upper-limb-left/*.glb  — loads immediately on startup (8 layers + muscle attachments)
  2. public/models/body-rest/*.glb        — streams progressively right after startup (all 8 layers)

And produces:
  - src/data/generated/body-manifest.json (complete inventory for runtime loading + build-time validation)

Usage:
  blender --background --disable-autoexec assets-src/Z-Anatomy/Startup.blend \
    --python scripts/export_whole_body.py

  Add `-- --only ligaments,muscles` to re-export just those whole-body layers and leave every other
  model file, and the region tags in the manifest, as they are.

Source asset:
  Z-Anatomy.zip (commit 4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97, 16 Dec 2026)
  SHA-256: e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736
  Licence: CC BY-SA 4.0 (pre-2027) + BodyParts3D attribution.
"""

import bpy
import json
import os
import re
import sys
import time
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import abdomen
import ankle
import bursae_and_sheaths
import chest
import corrected_shapes
import danger_structures
import diaphragm
import ear
import finish_regions
import hand_and_foot_muscles
import hepatic_arteries
import kidney
import larynx_and_adenoid
import measured_parts
import missing_organs
import palm
import patellar_ligament
import quadriceps_tendon
import limbs
import split_outer
import stomach
import mediastinum
import thorax
import thigh

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_LUL_DIR = os.path.join(REPO_ROOT, "public", "models", "upper-limb-left")
OUT_BODY_DIR = os.path.join(REPO_ROOT, "public", "models", "body-rest")
OUT_MANIFEST = os.path.join(REPO_ROOT, "src", "data", "generated", "body-manifest.json")

# The kidneys come from BodyParts3D (CC BY 4.0) and the renal pelves and intrarenal vessels are drawn fresh: see
# kidney.py. The inner ears, ossicles and eardrums come from OpenEar (CC BY 4.0): see ear.py.
BLOCKLIST_EXACT_BASES: set[str] = set()
BLOCKLIST_SUBSTRINGS: tuple[str, ...] = ()

# Extra shoulder/axillary structures included in Tier 1 (upper-limb-left)
EXTRA_LUL_OBJECTS = {
    "Teres major muscle.l",
    "Axillary artery.l",
    "Left subclavian artery",
    "Subscapular artery.l",
    "Circumflex scapular artery.l",
    "Suprascapular artery.l",
    "Lateral thoracic artery.l",
    "Thoracodorsal artery.l",
    "Left subclavian vein",
    "Subscapular vein.l",
    "Suprascapular vein.l",
    "Lateral thoracic vein.l",
    "Thoracodorsal vein.l",
    # Axillary & upper-limb lymph node groups
    "Anterior axillary nodes.l",
    "Posterior axillary nodes.l",
    "Lateral axillary nodes.l",
    "Central axillary nodes.l",
    "Apical axillary nodes.l",
    "Infraclavicular nodes.l",
    "Interpectoral nodes.l",
    "Brachial nodes.l",
    "Cubital nodes.l",
    "Supratrochlear nodes.l",
}

EXCLUDED_MUSCLE_COVERINGS = (
    "fascia",
    "bursa",
    "sheath",
    "retinaculum",
    "septum",
    "aponeurosis",
)

# Named landmarks that the coverings rule above would drop along with the fascial sheets.
# They are filed under muscles in the source, but belong with the ligaments here.
# Still left out because the source shape is wrong: "Palmar aponeurosis" is a glove over the whole
# hand (palm.py makes another), and the two fibular retinacula do not reach the bones they should (ankle.py makes others).
KEPT_COVERINGS = {
    "Flexor retinaculum of wrist",
    "Extensor retinaculum of wrist",
    "Flexor retinaculum of ankle",
    "Superior extensor retinaculum of ankle",
    "Inferior extensor retinaculum of ankle",
    "Medial patellar retinaculum",
    "Lateral patellar retinaculum",
    "Inguinal ligament",
    "Plantar aponeurosis",
}

# Every bursa and tendon sheath is kept too, also with the ligaments. "Bursae of head.j" and the like are labels.
BURSA_OR_SHEATH = re.compile(r"\b(bursae?|sheaths?)\b", re.I)
# Except this one: it would hide the nerves and arteries of the palm. palm.py makes another.
LEFT_OUT_SHEATHS = {"Common flexor tendon sheath"}

# Lower limb parts the Z-Anatomy inventory read by tag_regions.py lacks, or lists under another name
UNLISTED_LOWER_LIMB = {
    patellar_ligament.NAME,
    quadriceps_tendon.NAME,
}

# A muscle, despite the "fascia" in its name
KEPT_MUSCLES = {"Tensor fasciae latae"}

LEFT_UPPER_LIMB_BONE_PARENTS = {
    "Clavicle.l",
    "Scapula.l",
    "Humerus.l",
    "Radius.l",
    "Ulna.l",
}

ALL_LAYERS = [
    "bones",
    "ligaments",
    "muscles",
    "arteries",
    "veins",
    "nerves",
    "lymphatics",
    "organs",
]


def strip_side_suffix(name: str) -> str:
    if name.endswith(".l") or name.endswith(".r"):
        return name[:-2]
    return name


def get_side(name: str) -> str:
    if name.endswith(".l") or name.lower().startswith("left "):
        return "left"
    if name.endswith(".r") or name.lower().startswith("right "):
        return "right"
    return "midline"


def is_blocked(name: str) -> bool:
    low = name.lower()
    base = strip_side_suffix(low)
    if base in BLOCKLIST_EXACT_BASES:
        return True
    return any(tok in low for tok in BLOCKLIST_SUBSTRINGS)


def is_label_or_landmark(name: str) -> bool:
    return name.endswith((".j", ".g", ".t", ".s", ".i"))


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


def get_system_collection(cols):
    for c in cols:
        parts = c.split("/")
        if len(parts) > 1 and parts[1][0].isdigit():
            return parts[1]
    return ""


def is_left_upper_limb_bone(bone_name: str | None) -> bool:
    if not bone_name:
        return False
    if bone_name in LEFT_UPPER_LIMB_BONE_PARENTS:
        return True
    if bone_name.endswith(".l"):
        low = bone_name.lower()
        return any(
            w in low
            for w in (
                "metacarpal",
                "hand",
                "scaphoid",
                "lunate",
                "triquetrum",
                "pisiform",
                "trapezium",
                "trapezoid",
                "capitate",
                "hamate",
            )
        )
    return False


def parse_attachment_suffix(name: str):
    """Returns (muscle_base_name, 'origin'|'insertion', 'left'|'right') or None."""
    m = re.match(r"^(.*)\.(o|e)(\d*)(l|r)$", name)
    if not m:
        return None
    base, kind_ch, _num, side_ch = m.groups()
    return base, ("origin" if kind_ch == "o" else "insertion"), ("left" if side_ch == "l" else "right")


def classify_layer(obj, cols):
    name = obj.name
    low = name.lower()
    sys_col = get_system_collection(cols)

    if sys_col.startswith("1: Skeletal"):
        return "bones"
    if sys_col.startswith("3: Joints"):
        return "ligaments"
    if sys_col.startswith("4: Muscular"):
        base = strip_side_suffix(name)
        if base in LEFT_OUT_SHEATHS:
            return None
        if base in KEPT_COVERINGS or BURSA_OR_SHEATH.search(base):
            return "ligaments"
        if base in KEPT_MUSCLES:
            return "muscles"
        if any(tok in low for tok in EXCLUDED_MUSCLE_COVERINGS) or "ligament" in low:
            return None
        return "muscles"
    if sys_col.startswith("5: Cardiovascular"):
        mats = [m.name.lower() for m in getattr(obj.data, "materials", []) if m]
        if "vein" in low or "venous" in low or "vena cava" in low or "sinus" in low and "aort" not in low or any("vein" in m for m in mats):
            return "veins"
        if "heart" in low or "ventricle" in low or "atrium" in low or "pericard" in low or "valve" in low or "myocard" in low:
            return "organs"
        return "arteries"
    if sys_col.startswith("6: Lymphoid"):
        return "lymphatics"
    if sys_col.startswith("7: Nervous"):
        return "nerves"
    if sys_col.startswith("8: Visceral"):
        return "organs"
    return None


def mark_tendons(src_obj, mesh_data):
    """Note which faces the source paints as tendon, in the only channel that survives compression: U is 1 on
    tendon and 0 on muscle. Returns the number of tendon faces."""
    for uv in list(mesh_data.uv_layers):
        mesh_data.uv_layers.remove(uv)
    tendon_slots = {
        i for i, slot in enumerate(src_obj.material_slots) if slot.material and "tendon" in slot.material.name.lower()
    }
    faces = [p for p in mesh_data.polygons if p.material_index in tendon_slots]
    if faces:
        uv = mesh_data.uv_layers.new(name="tendon")
        for loop in uv.data:
            loop.uv = (0.0, 0.0)
        for face in faces:
            for i in face.loop_indices:
                uv.data[i].uv = (1.0, 0.0)
    return len(faces)


def bake_mesh_from_evaluated(src_obj, depsgraph, decimate_threshold: int, decimate_ratio: float, tendons=False):
    """Fast data-API conversion (handles CURVE + modifiers without heavy operator scene updates)."""
    eval_obj = src_obj.evaluated_get(depsgraph)
    try:
        mesh_data = bpy.data.meshes.new_from_object(
            eval_obj, preserve_all_data_layers=False, depsgraph=depsgraph
        )
    except Exception:
        return None, 0

    if not mesh_data or len(mesh_data.polygons) == 0:
        if mesh_data:
            bpy.data.meshes.remove(mesh_data)
        return None, 0

    if tendons:
        mark_tendons(src_obj, mesh_data)
    mesh_data.materials.clear()
    new_obj = bpy.data.objects.new(name=f"exp_{src_obj.name}", object_data=mesh_data)
    new_obj.matrix_world = src_obj.matrix_world.copy()
    bpy.context.scene.collection.objects.link(new_obj)

    # Decimate only heavy meshes to keep export ultra-fast while hitting ~10-15 MB web budget
    if len(mesh_data.polygons) > decimate_threshold and decimate_ratio < 0.99 and not src_obj.get("keepDetail"):
        dec = new_obj.modifiers.new(name="WebDecimate", type="DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = decimate_ratio
        dec.use_collapse_triangulate = True
        bpy.context.view_layer.update()
        dg2 = bpy.context.evaluated_depsgraph_get()
        eval2 = new_obj.evaluated_get(dg2)
        dec_mesh = bpy.data.meshes.new_from_object(eval2, preserve_all_data_layers=False, depsgraph=dg2)
        old_mesh = new_obj.data
        new_obj.modifiers.clear()
        new_obj.data = dec_mesh
        if old_mesh.users == 0:
            bpy.data.meshes.remove(old_mesh)
        mesh_data = dec_mesh

    mesh_data.calc_loop_triangles()
    tri_count = len(mesh_data.loop_triangles)
    return new_obj, tri_count


def export_group_to_glb(objs, out_path: str, pos_quant: int):
    bpy.ops.object.select_all(action="DESELECT")
    for eo in objs:
        eo.select_set(True)
    if objs:
        bpy.context.view_layer.objects.active = objs[0]

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_extras=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_materials="NONE",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=pos_quant,
        export_draco_normal_quantization=9,
    )
    return os.path.getsize(out_path)


def cleanup_temp_objs(objs):
    meshes = [o.data for o in objs if o.data]
    bpy.data.batch_remove(objs)
    orphan_meshes = [m for m in meshes if m and m.users == 0]
    if orphan_meshes:
        bpy.data.batch_remove(orphan_meshes)


def parse_only_layers():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if not args:
        return None
    if len(args) != 2 or args[0] != "--only":
        raise SystemExit("Usage: -- --only layer,layer")
    layers = args[1].split(",")
    unknown = [layer for layer in layers if layer not in ALL_LAYERS]
    if unknown:
        raise SystemExit(f"Unknown layers: {', '.join(unknown)}")
    return layers


def merge_into_manifest(new, only):
    """Fold the re-exported layers of both tiers into the manifest on disk, keeping its region tags."""
    with open(OUT_MANIFEST, encoding="utf-8") as f:
        old = json.load(f)
    if old["source"]["blenderVersion"] != new["source"]["blenderVersion"]:
        print("WARNING: this Blender version differs from the one behind the other layers", flush=True)
    known = {s["originalName"]: s for s in old["structures"]}
    regions = {name: s["regions"] for name, s in known.items() if "regions" in s}
    fresh = {}
    for s in new["structures"]:
        fresh.setdefault((s["tier"], s["layer"]), []).append(s)
    merged = []
    for s in old["structures"]:
        if s["layer"] not in only:
            merged.append(s)
        elif (s["tier"], s["layer"]) in fresh:
            merged += fresh.pop((s["tier"], s["layer"]))
    for s in merged:
        if s["originalName"] in regions:
            s["regions"] = regions[s["originalName"]]
    old["structures"] = merged
    for name, tier in old["tiers"].items():
        tier["layers"].update(new["tiers"][name]["layers"])
        for key in ("count", "triangles", "bytes"):
            tier["totals"][key] = sum(entry[key] for entry in tier["layers"].values())
    tiers = old["tiers"].values()
    old["totals"]["structures"] = sum(t["totals"]["count"] for t in tiers)
    old["totals"]["triangles"] = sum(t["totals"]["triangles"] for t in tiers)
    old["totals"]["bytes"] = sum(t["totals"]["bytes"] for t in tiers) + old["attachments"]["bytes"]
    finish_regions.finish(old)
    split_outer.split(old)
    with open(OUT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(old, f, separators=(",", ":"))


def main():
    t0 = time.time()
    only = parse_only_layers()
    os.makedirs(OUT_LUL_DIR, exist_ok=True)
    os.makedirs(OUT_BODY_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_MANIFEST), exist_ok=True)

    for old, new in (bursae_and_sheaths.RENAMED | corrected_shapes.RENAMED).items():
        for side in (".l", ".r"):
            bpy.data.objects[old + side].name = new + side

    obj_cols = build_collection_map()

    # Unhide all collections so evaluated meshes & curves generate geometry
    def unhide_lc(lc):
        lc.exclude = False
        lc.hide_viewport = False
        for c in lc.children:
            unhide_lc(c)

    unhide_lc(bpy.context.view_layer.layer_collection)

    lul_by_layer = {k: [] for k in ALL_LAYERS}
    body_by_layer = {k: [] for k in ALL_LAYERS}
    lul_attachments = []
    misparented_attachments = []
    blocked_names = []
    skipped_coverings = []

    for obj in list(bpy.data.objects):
        if obj.type not in ("MESH", "CURVE"):
            continue
        name = obj.name
        if is_label_or_landmark(name):
            continue
        if is_blocked(name):
            blocked_names.append(name)
            continue

        cols = obj_cols.get(name, [])
        sys_col = get_system_collection(cols)

        # Handle 2: Muscular insertions -> export left upper-limb bone attachments
        if sys_col.startswith("2: Muscular insertions"):
            parsed = parse_attachment_suffix(name)
            if not parsed:
                continue
            muscle_base, att_kind, att_side = parsed
            parent_name = obj.parent.name if obj.parent else None
            bb = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
            min_x = min(v.x for v in bb)
            max_x = max(v.x for v in bb)

            if att_side == "left" and (parent_name and parent_name.endswith(".r") or max_x < 0):
                misparented_attachments.append(
                    {"name": name, "parent": parent_name, "xRange": [round(min_x, 3), round(max_x, 3)]}
                )
                continue

            if att_side == "left" and is_left_upper_limb_bone(parent_name) and min_x > -0.02:
                lul_attachments.append((obj, muscle_base, att_kind, parent_name))
            continue

        # Skip 9: Regions (skin shells) & reference planes
        if sys_col.startswith("9: Regions") or not sys_col:
            continue

        layer = classify_layer(obj, cols)
        if layer is None:
            skipped_coverings.append(name)
            continue

        in_lul = any("Left upper limb" in c for c in cols) or name in EXTRA_LUL_OBJECTS
        if in_lul:
            lul_by_layer[layer].append(obj)
        else:
            body_by_layer[layer].append(obj)

    bpy.context.view_layer.update()
    corrected_shapes.correct()
    body_by_layer["ligaments"] += patellar_ligament.build_ligaments(bpy.context.evaluated_depsgraph_get())
    patellar_ligament.trim_quadriceps()
    body_by_layer["ligaments"] += quadriceps_tendon.separate_tendons()
    for layer, objs in larynx_and_adenoid.build(bpy.context.evaluated_depsgraph_get()).items():
        body_by_layer[layer] += objs
    for layer, objs in danger_structures.build().items():
        body_by_layer[layer] += objs
    body_by_layer["organs"] = missing_organs.divide_bowel(body_by_layer["organs"]) + missing_organs.build()
    for obj in bursae_and_sheaths.correct(bpy.context.evaluated_depsgraph_get()):
        (lul_by_layer if obj.name.endswith(".l") else body_by_layer)["ligaments"].append(obj)
    measured_parts.add(lul_by_layer, body_by_layer)
    palm.correct(lul_by_layer, body_by_layer)
    hepatic_arteries.correct(body_by_layer)
    ankle.correct(body_by_layer)
    chest.correct()
    diaphragm.correct()
    hand_and_foot_muscles.add()
    abdomen.correct(body_by_layer)
    kidney.correct(body_by_layer)
    ear.correct(body_by_layer)
    thigh.correct(body_by_layer)
    limbs.correct(lul_by_layer, body_by_layer)
    thorax.correct(body_by_layer)
    stomach.correct(body_by_layer)
    mediastinum.correct(body_by_layer)

    if only:
        lul_by_layer = {k: (v if k in only else []) for k, v in lul_by_layer.items()}
        lul_attachments = []
        body_by_layer = {k: (v if k in only else []) for k, v in body_by_layer.items()}
        # Baking re-evaluates the scene for every mesh, so take out what is not being exported.
        # Parents and modifier targets are still evaluated, because the kept objects refer to them.
        wanted = {o for tier in (lul_by_layer, body_by_layer) for v in tier.values() for o in v}
        for obj in list(bpy.context.scene.objects):
            if obj not in wanted:
                for col in obj.users_collection:
                    col.objects.unlink(obj)

    # Lower curve tessellation globally before evaluating depsgraph so vessels & nerves stay lean
    all_target_objs = (
        [o for arr in lul_by_layer.values() for o in arr]
        + [o for arr in body_by_layer.values() for o in arr]
        + [item[0] for item in lul_attachments]
    )

    for obj in all_target_objs:
        obj.hide_viewport = False
        obj.hide_render = False
        if obj.type == "CURVE" and obj.data:
            obj.data.resolution_u = min(obj.data.resolution_u, 3)
            obj.data.bevel_resolution = min(obj.data.bevel_resolution, 2)
            if obj.data.bevel_depth == 0 and obj.data.bevel_object is None:
                obj.data.bevel_depth = 0.0012

    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    print(f"Prepared {len(all_target_objs)} target objects in {time.time() - t0:.1f}s", flush=True)

    manifest = {
        "source": {
            "name": "Z-Anatomy",
            "file": "Z-Anatomy.zip",
            "commit": "4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97",
            "sha256": "e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736",
            "licence": "CC BY-SA 4.0 (kidneys: BodyParts3D, CC BY 4.0; inner ears, ossicles and eardrums: OpenEar, CC BY 4.0)",
            "blenderVersion": bpy.app.version_string,
        },
        "excludedNonCommercial": sorted(blocked_names),
        "misparentedAttachments": misparented_attachments,
        "tiers": {
            "upper-limb-left": {"layers": {}, "totals": {"count": 0, "triangles": 0, "bytes": 0}},
            "body-rest": {"layers": {}, "totals": {"count": 0, "triangles": 0, "bytes": 0}},
        },
        "attachments": {"file": "", "count": 0, "triangles": 0, "bytes": 0, "items": []},
        "structures": [],
    }

    # --- Tier 1: Left Upper Limb (higher fidelity, loads immediately) ---
    for layer in ALL_LAYERS:
        src_list = sorted(lul_by_layer[layer], key=lambda o: o.name)
        if not src_list:
            continue
        exported = []
        layer_tris = 0
        for src in src_list:
            eo, tris = bake_mesh_from_evaluated(src, depsgraph, decimate_threshold=500, decimate_ratio=0.38, tendons=layer == "muscles")
            if not eo or tris == 0:
                continue
            eo["originalName"] = src.name
            eo["baseName"] = strip_side_suffix(src.name)
            eo["side"] = get_side(src.name)
            eo["layer"] = layer
            eo["tier"] = "upper-limb-left"
            exported.append(eo)
            layer_tris += tris
            manifest["structures"].append(
                {
                    "originalName": src.name,
                    "baseName": strip_side_suffix(src.name),
                    "side": get_side(src.name),
                    "layer": layer,
                    "tier": "upper-limb-left",
                }
            )

        out_glb = os.path.join(OUT_LUL_DIR, f"{layer}.glb")
        size_b = export_group_to_glb(exported, out_glb, pos_quant=14)
        cleanup_temp_objs(exported)

        manifest["tiers"]["upper-limb-left"]["layers"][layer] = {
            "file": f"/models/upper-limb-left/{layer}.glb",
            "count": len(exported),
            "triangles": layer_tris,
            "bytes": size_b,
        }
        manifest["tiers"]["upper-limb-left"]["totals"]["count"] += len(exported)
        manifest["tiers"]["upper-limb-left"]["totals"]["triangles"] += layer_tris
        manifest["tiers"]["upper-limb-left"]["totals"]["bytes"] += size_b
        print(f"[upper-limb-left/{layer}] {len(exported)} meshes, {layer_tris:,} tris, {size_b/1024:.1f} KB", flush=True)

    # --- Tier 1b: Left Upper Limb Muscle Attachment Sites (.ol / .el) ---
    att_bytes = 0
    att_exported = []
    att_tris = 0
    for src, muscle_base, att_kind, bone_parent in sorted(lul_attachments, key=lambda x: x[0].name):
        eo, tris = bake_mesh_from_evaluated(src, depsgraph, decimate_threshold=300, decimate_ratio=0.5)
        if not eo or tris == 0:
            continue
        eo["originalName"] = src.name
        eo["muscleBase"] = muscle_base
        eo["attachmentKind"] = att_kind
        eo["boneParent"] = bone_parent
        eo["tier"] = "upper-limb-left"
        att_exported.append(eo)
        att_tris += tris
        manifest["attachments"]["items"].append(
            {
                "originalName": src.name,
                "muscleBase": muscle_base,
                "kind": att_kind,
                "boneParent": bone_parent,
            }
        )

    att_glb = os.path.join(OUT_LUL_DIR, "attachments.glb")
    if not only:
        att_bytes = export_group_to_glb(att_exported, att_glb, pos_quant=14)
        cleanup_temp_objs(att_exported)
    manifest["attachments"]["file"] = "/models/upper-limb-left/attachments.glb"
    manifest["attachments"]["count"] = len(att_exported)
    manifest["attachments"]["triangles"] = att_tris
    manifest["attachments"]["bytes"] = att_bytes
    print(f"[upper-limb-left/attachments] {len(att_exported)} patches, {att_tris:,} tris, {att_bytes/1024:.1f} KB", flush=True)

    # --- Tier 2: Whole Body Rest (streams progressively after upper limb) ---
    for layer in ALL_LAYERS:
        src_list = sorted(body_by_layer[layer], key=lambda o: o.name)
        if not src_list:
            continue
        exported = []
        layer_tris = 0
        # Stronger decimation on heavy body-rest meshes to keep full body nimble on mobile
        dec_thresh = 700 if layer in ("bones", "muscles", "organs") else 500
        dec_ratio = 0.24 if layer in ("bones", "muscles", "organs") else 0.35

        for src in src_list:
            eo, tris = bake_mesh_from_evaluated(src, depsgraph, decimate_threshold=dec_thresh, decimate_ratio=dec_ratio, tendons=layer == "muscles")
            if not eo or tris == 0:
                continue
            eo["originalName"] = src.name
            eo["baseName"] = strip_side_suffix(src.name)
            eo["side"] = get_side(src.name)
            eo["layer"] = layer
            eo["tier"] = "body-rest"
            exported.append(eo)
            layer_tris += tris
            manifest["structures"].append(
                {
                    "originalName": src.name,
                    "baseName": strip_side_suffix(src.name),
                    "side": get_side(src.name),
                    "layer": layer,
                    "tier": "body-rest",
                }
            )
            if strip_side_suffix(src.name) in UNLISTED_LOWER_LIMB:
                manifest["structures"][-1]["regions"] = ["lower-limbs"]

        out_glb = os.path.join(OUT_BODY_DIR, f"{layer}.glb")
        size_b = export_group_to_glb(exported, out_glb, pos_quant=12)
        cleanup_temp_objs(exported)

        manifest["tiers"]["body-rest"]["layers"][layer] = {
            "file": f"/models/body-rest/{layer}.glb",
            "count": len(exported),
            "triangles": layer_tris,
            "bytes": size_b,
        }
        manifest["tiers"]["body-rest"]["totals"]["count"] += len(exported)
        manifest["tiers"]["body-rest"]["totals"]["triangles"] += layer_tris
        manifest["tiers"]["body-rest"]["totals"]["bytes"] += size_b
        print(f"[body-rest/{layer}] {len(exported)} meshes, {layer_tris:,} tris, {size_b/1024:.1f} KB", flush=True)

    if only:
        merge_into_manifest(manifest, only)
        print(f"DONE in {time.time() - t0:.1f}s: re-exported {', '.join(only)}", flush=True)
        return

    total_count = (
        manifest["tiers"]["upper-limb-left"]["totals"]["count"]
        + manifest["tiers"]["body-rest"]["totals"]["count"]
    )
    total_tris = (
        manifest["tiers"]["upper-limb-left"]["totals"]["triangles"]
        + manifest["tiers"]["body-rest"]["totals"]["triangles"]
    )
    total_bytes = (
        manifest["tiers"]["upper-limb-left"]["totals"]["bytes"]
        + manifest["tiers"]["body-rest"]["totals"]["bytes"]
        + att_bytes
    )
    manifest["totals"] = {
        "structures": total_count,
        "attachments": len(att_exported),
        "triangles": total_tris,
        "bytes": total_bytes,
    }

    split_outer.split(manifest)
    with open(OUT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, separators=(",", ":"))

    print(
        f"\nDONE in {time.time() - t0:.1f}s: {total_count} structures + {len(att_exported)} attachments, "
        f"{total_tris:,} tris, {total_bytes/1024/1024:.2f} MB total",
        flush=True,
    )
    print(f"Excluded {len(blocked_names)} non-commercial inner-ear/kidney objects.", flush=True)
    print(f"Flagged {len(misparented_attachments)} misparented left attachments.", flush=True)


if __name__ == "__main__":
    main()
