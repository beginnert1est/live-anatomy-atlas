"""
Tags every structure in src/data/generated/body-manifest.json with authoritative
anatomical regions (`regions: string[]`) derived from Z-Anatomy's
`Main divisions` collections plus word-boundary anatomical classification for generic Trunk parts.

Usage: python3 scripts/tag_regions.py path/to/z_anatomy_inventory.json

The inventory is a JSON list of Z-Anatomy objects, each with `name`, `collections`, `min` and `max`.
"""

import argparse
import json
import os
import re
from collections import Counter

from finish_regions import finish

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MANIFEST_PATH = os.path.join(REPO_ROOT, "src", "data", "generated", "body-manifest.json")

RIGHT_UL_EXTRAS = {
    "Teres major muscle.r",
    "Axillary artery.r",
    "Right subclavian artery",
    "Subscapular artery.r",
    "Circumflex scapular artery.r",
    "Suprascapular artery.r",
    "Lateral thoracic artery.r",
    "Thoracodorsal artery.r",
    "Right subclavian vein",
    "Subscapular vein.r",
    "Suprascapular vein.r",
    "Lateral thoracic vein.r",
    "Thoracodorsal vein.r",
    "Radial veins.r",
    "Anterior axillary nodes.r",
    "Posterior axillary nodes.r",
    "Lateral axillary nodes.r",
    "Central axillary nodes.r",
    "Apical axillary nodes.r",
    "Infraclavicular nodes.r",
    "Interpectoral nodes.r",
    "Brachial nodes.r",
    "Cubital nodes.r",
    "Supratrochlear nodes.r",
}

THORAX_RE = re.compile(
    r"\b(rib|ribs|sternum|costal|lung|lungs|bronch\w*|heart|atrium|ventricle|pericard\w*|"
    r"aortic arch|thoracic|thoracis|pulmonary|intercostal|pectoralis|trachea|oesophag\w*|"
    r"esophag\w*|thymus|azygos|superior vena cava|mammary|mediastin\w*)\b",
    re.I,
)

ABDOMEN_PELVIS_RE = re.compile(
    r"\b(lumbar|abdomen|abdominal oblique|rectus abdominis|transversus abdominis|"
    r"external abdominal|internal abdominal|pyramidalis|quadratus lumborum|psoas|iliacus|"
    r"colon|intestin\w*|jejun\w*|ileum|duoden\w*|stomach|gastric|liver|hepatic|"
    r"gallbladder|cystic|bile|pancrea\w*|spleen|splenic|coeliac|celiac|mesenteric|"
    r"kidney|renal|intrarenal|"
    r"iliac|pelvis|pelvic|bladder|ureter\w*|urethra|prostate|rectum|rectal|anal|"
    r"testis|testicular|epididymis|ductus deferens|penis|penile|inguinal|perineal|"
    r"inferior vena cava|portal vein|suprarenal|sacrum|sacral|coccyx|coccygeal|hip bone|pubic)\b",
    re.I,
)

SPINE_BACK_RE = re.compile(
    r"\b(atlas|axis|vertebra|sacrum|coccyx|spinal|spinous|interspinous|intertransverse|"
    r"ligamenta flava|longitudinal ligament|supraspinous|nuchal|intervertebral|cauda equina|"
    r"corticospinal|spinothalamic|spinocerebellar|fasciculus|reticulospinal|vestibulospinal|"
    r"rubrospinal|spinotectal|tectospinal|horn of spinal|central canal|nucleus proprius|"
    r"intermediolateral|intermediomedial|erector|iliocostalis|longissimus|spinalis|"
    r"semispinalis|multifidus|rotatores|splenius|suboccipital|obliquus.*capitis|"
    r"rectus posterior.*capitis|sympathetic trunk|ganglia of sympathetic)\b",
    re.I,
)

BRAIN_EXCLUDE_NERVES_RE = re.compile(
    r"\b(eyeball|cornea|iris|lens|retina|sclera|vitreous|ciliary|zonular|lacrimal|"
    r"nasolacrimal|auditory tube|dorsal scapular|long thoracic|brachial plexus|"
    r"sympathetic|buccal|inferior alveolar|lingual nerve|mental nerve|mylohyoid|chorda tympani)\b",
    re.I,
)

BRAIN_ARTERY_RE = re.compile(
    r"\b(internal carotid|vertebral artery|basilar artery|cerebral|cerebellar|"
    r"communicating artery|middle meningeal|ophthalmic artery|callosomarginal|"
    r"pericallosal|striate|frontobasal|orbitofrontal|prefrontal|insular branches|"
    r"central sulcus|precentral sulcus|postcentral arterial|parietal branches|"
    r"parieto-occipital|angular gyrus|temporal branch|temporo-occipital|"
    r"medial occipital|lateral occipital|pontine branches|anterior spinal)\b",
    re.I,
)

PELVIS_PERINEUM_RE = re.compile(
    r"\b(hip bone|sacrum|sacral|coccyx|coccygeal|pubic|pubo|pelvis|pelvic|"
    r"levator ani|iliococcygeus|coccygeus|anal|perineal|pudendal|internal iliac|"
    r"obturator artery|obturator nodes|bladder|vesical|prostate|seminal|rectum|rectal|"
    r"pararectal|urethra|ureter|testis|epididymis|ductus deferens|ejaculatory|"
    r"penis|corpus cavernosum|corpus spongiosum|glans penis|gluteal|iliolumbar|"
    r"common iliac|external iliac)\b",
    re.I,
)


def classify_regions(entry, inv_item):
    name = entry["originalName"]
    low = name.lower()
    regions = set()

    if entry.get("tier") == "upper-limb-left":
        regions.add("upper-limb")
    if name in RIGHT_UL_EXTRAS:
        regions.add("right-upper-limb")

    cols = inv_item["collections"] if inv_item else []
    main_divs = [c.split("Main divisions/")[1] for c in cols if "Main divisions/" in c]

    # Explicit non-trunk Z-Anatomy divisions are authoritative and should NOT be polluted by trunk keywords
    explicit_limb_or_head = False
    for md in main_divs:
        if md in ("Head", "Neck"):
            regions.add("head-neck")
            explicit_limb_or_head = True
        elif md in ("Left upper limb", "Left hand"):
            regions.add("upper-limb")
            explicit_limb_or_head = True
        elif md in ("Right upper limb", "Right hand"):
            regions.add("right-upper-limb")
            explicit_limb_or_head = True
        elif md in ("Left lower limb", "Right lower limb", "Left foot", "Right foot"):
            regions.add("lower-limbs")
            explicit_limb_or_head = True
        elif md == "Trunk/Thorax":
            regions.add("thorax")
        elif md in ("Trunk/Abdomen", "Trunk/Pelvis"):
            regions.add("abdomen-pelvis")

    if inv_item:
        xmin, xmax = inv_item["min"][0], inv_item["max"][0]
        zmin, zmax = inv_item["min"][2], inv_item["max"][2]
        xmid = 0.5 * (xmin + xmax)
        zmid = 0.5 * (zmin + zmax)
        valid_bounds = zmin >= -0.05 and zmax <= 1.85 and (zmax - zmin) < 1.2

        # Spatial catch for any untagged hanging upper-limb structures (e.g. Radial veins.r)
        if not regions and valid_bounds and zmid >= 0.65:
            if xmid > 0.21:
                regions.add("upper-limb")
                explicit_limb_or_head = True
            elif xmid < -0.21:
                regions.add("right-upper-limb")
                explicit_limb_or_head = True

        # Hip bones & sacrum belong in both abdomen-pelvis and lower-limbs
        if any(w in low for w in ("hip bone", "sacrum", "coccyx", "pubic symphysis")):
            regions.add("abdomen-pelvis")
            regions.add("lower-limbs")

        # Inguinal ligament is the lower edge of the abdominal wall and the top of the femoral triangle
        if "inguinal ligament" in low:
            regions.add("lower-limbs")

        # Diaphragm bridges thorax and abdomen
        if "diaphragm" in low and not explicit_limb_or_head:
            regions.add("thorax")
            regions.add("abdomen-pelvis")

        # Key anatomical cross-region structures so Thorax and Abdomen-Pelvis nerve/vessel views are complete
        if "vagus nerve" in low or "sympathetic trunk" in low or "ganglia of sympathetic trunk" in low:
            regions.add("thorax")
        if "genitofemoral nerve" in low:
            regions.add("abdomen-pelvis")
        if "gastroduodenal artery" in low:
            regions.discard("thorax")
            regions.add("abdomen-pelvis")

        # Apply trunk keyword rules ONLY to trunk / untagged objects (never override limbs/head)
        if not explicit_limb_or_head:
            if "pectoralis" in low:
                regions.add("thorax")
                regions.discard("abdomen-pelvis")
            else:
                if THORAX_RE.search(low):
                    regions.add("thorax")
                if ABDOMEN_PELVIS_RE.search(low):
                    regions.add("abdomen-pelvis")

        # Fallback by Z-height for any remaining generic Trunk or untagged object
        if not regions and valid_bounds:
            if zmid >= 1.43:
                regions.add("head-neck")
            elif zmid >= 1.13:
                regions.add("thorax")
            elif zmid >= 0.72:
                regions.add("abdomen-pelvis")
            else:
                regions.add("lower-limbs")
        elif not regions:
            if any(w in low for w in ("ciliary", "eye", "optic", "cranial", "cerebr", "skull")):
                regions.add("head-neck")
            else:
                regions.add("thorax")

        # Side sanity guard: Z-Anatomy's `Main divisions/Right hand` erroneously links all 27 `.l` left hand bones.
        # Prevent any left-sided mesh (xmid > 0.05 or `.l` suffix or left tier) from entering `right-upper-limb`,
        # and vice-versa for right-sided meshes in `upper-limb`.
        if "right-upper-limb" in regions and (
            entry.get("tier") == "upper-limb-left"
            or low.endswith(".l")
            or (valid_bounds and xmid > 0.05)
        ):
            regions.discard("right-upper-limb")
            if not regions:
                regions.add("upper-limb")

        if "upper-limb" in regions and (
            low.endswith(".r") or (valid_bounds and xmid < -0.05)
        ):
            regions.discard("upper-limb")
            if not regions:
                regions.add("right-upper-limb")

        # --- Dedicated high-yield surgical sub-regions ---
        layer = entry.get("layer")

        # 1. Back & Spine: vertebral column, spinal ligaments, deep back muscles, spinal cord & cauda equina
        if (
            "Trunk/Back" in main_divs
            or SPINE_BACK_RE.search(low)
        ) and not (
            "upper-limb" in regions
            or "right-upper-limb" in regions
            or "lower-limbs" in regions
            and "sacrum" not in low
            and "coccyx" not in low
        ):
            if layer in ("bones", "ligaments", "muscles", "nerves") and (
                not valid_bounds or abs(xmid) <= 0.19
            ):
                regions.add("back-spine")

        # 2. Brain & Cranial Cavity: brain, brainstem, cerebellum, ventricles, Circle of Willis, dural sinuses, pituitary/pineal
        if "head-neck" in regions:
            if layer == "nerves" and not BRAIN_EXCLUDE_NERVES_RE.search(low):
                if valid_bounds and zmin >= 1.40 and zmax >= 1.48:
                    regions.add("brain")
            elif layer == "arteries" and BRAIN_ARTERY_RE.search(low):
                if valid_bounds and zmin >= 1.40:
                    regions.add("brain")
            elif layer == "veins" and ("sinus" in low or "basilar venous plexus" in low):
                regions.add("brain")
            elif layer == "organs" and any(w in low for w in ("hypophysis", "pineal")):
                regions.add("brain")

        # 3. Pelvis & Perineum: pelvic ring, pelvic floor, pudendal nerve, iliac vessels, pelvic/urogenital viscera
        if "abdomen-pelvis" in regions:
            if (
                "Trunk/Pelvis" in main_divs
                or PELVIS_PERINEUM_RE.search(low)
                or (valid_bounds and zmax <= 0.99)
            ) and not any(
                w in low
                for w in (
                    "liver",
                    "stomach",
                    "spleen",
                    "pancreas",
                    "gallbladder",
                    "duodenum",
                    "jejunum",
                    "kidney",
                    "renal",
                    "diaphragm",
                    "coeliac",
                    "suprarenal",
                    "ascending colon",
                    "transverse colon",
                    "descending colon",
                    "rectus abdominis",
                    "external abdominal",
                    "internal abdominal",
                    "transversus abdominis",
                    "quadratus lumborum",
                )
            ):
                regions.add("pelvis-perineum")

        # 4. Left Hand: wrist & hand bones, ligaments, intrinsic muscles, palmar/digital vessels & nerves
        if "upper-limb" in regions and valid_bounds and zmin < 0.87 and zmax < 0.94:
            regions.add("left-hand")

        # 5. Left Foot: ankle & foot bones, ligaments, intrinsic muscles, dorsalis pedis / plantar vessels & nerves
        if (
            "lower-limbs" in regions
            and valid_bounds
            and xmin > -0.02
            and xmax > 0.01
            and zmax <= 0.22
            and zmin >= -0.05
            # Wraps the shin bones, which this view leaves out
            and "superior extensor retinaculum" not in low
        ):
            regions.add("left-foot")

    return sorted(regions)


def main():
    parser = argparse.ArgumentParser(description="Tag body-manifest.json structures with anatomical regions.")
    parser.add_argument("inventory", help="path to the Z-Anatomy object inventory JSON")
    args = parser.parse_args()

    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    with open(args.inventory, "r", encoding="utf-8") as f:
        inv = json.load(f)

    inv_by_name = {o["name"]: o for o in inv}
    counts = Counter()

    for entry in manifest["structures"]:
        regs = classify_regions(entry, inv_by_name.get(entry["originalName"]))
        entry["regions"] = regs
        for r in regs:
            counts[r] += 1

    finish(manifest)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, separators=(",", ":"))

    print("Re-tagged all structures cleanly:")
    for k, v in sorted(counts.items()):
        print(f"  {k:20s}: {v} structures")

    # Verify zero stray lateral or cross-side items remain
    strays = []
    cross_side = []
    for s in manifest["structures"]:
        o = inv_by_name.get(s["originalName"])
        if not o:
            continue
        xmid = 0.5 * (o["min"][0] + o["max"][0])
        zmid = 0.5 * (o["min"][2] + o["max"][2])
        if "abdomen-pelvis" in s["regions"] and (abs(xmid) > 0.21 or zmid > 1.32):
            strays.append((s["originalName"], round(xmid, 3), round(zmid, 3)))
        if "right-upper-limb" in s["regions"] and xmid > 0.05:
            cross_side.append(("right-upper-limb", s["originalName"], round(xmid, 3)))
        if "upper-limb" in s["regions"] and xmid < -0.05:
            cross_side.append(("upper-limb", s["originalName"], round(xmid, 3)))
    print(f"\nRemaining abdomen-pelvis outliers (|x|>0.21 or z>1.32): {len(strays)}")
    for st in strays:
        print(" ", st)
    print(f"Remaining upper-limb cross-side outliers: {len(cross_side)}")
    for cs in cross_side:
        print(" ", cs)


if __name__ == "__main__":
    main()
