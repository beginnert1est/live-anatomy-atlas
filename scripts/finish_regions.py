"""Finish the side and region details in body-manifest.json.

Run by the other tagging scripts and by the whole-body export. It can also be
run alone, and running it twice changes nothing:

    python3 scripts/finish_regions.py

- A few parts were exported without a .l/.r suffix although their twin has one.
  They get the opposite side to their twin.
- Hand, knee and foot are tagged on the left only, so each right-hand twin gets
  the matching right-side tag.
- Parts that mostly lie outside the hand or knee are marked, so that search and
  the quiz do not treat the femur or a thigh muscle as a knee part.
"""

import json
import re
from pathlib import Path

MANIFEST_PATH = Path(__file__).resolve().parents[1] / "src/data/generated/body-manifest.json"

SIDED_REGIONS = {"left-hand": "right-hand", "left-knee": "right-knee", "left-foot": "right-foot"}

# Parts built for this atlas, which the Z-Anatomy inventory read by tag_regions.py does not list
BUILT_REGIONS = {
    "Vocal ligament": ["head-neck"],
    "Vocal fold": ["head-neck"],
    "Pharyngeal tonsil (adenoid)": ["head-neck"],
    "Recurrent laryngeal nerve": ["head-neck", "thorax"],
    "Thoracic duct": ["abdomen-pelvis", "head-neck", "thorax"],
    "Common hepatic duct": ["abdomen-pelvis"],
    "Right hepatic duct": ["abdomen-pelvis"],
    "Left hepatic duct": ["abdomen-pelvis"],
    "Cystic duct": ["abdomen-pelvis"],
    "Right hepatic artery": ["abdomen-pelvis"],
    "Left hepatic artery": ["abdomen-pelvis"],
    "Cystic artery": ["abdomen-pelvis"],
    "Right gastro-omental artery": ["abdomen-pelvis"],
    "Right gastro-omental nodes": ["abdomen-pelvis"],  # moved, not built
    "Left gastro-omental vein": ["abdomen-pelvis"],  # moved, not built
    "Caecum": ["abdomen-pelvis"],
    "Descending genicular artery": ["lower-limbs"],
    "Ileum": ["abdomen-pelvis"],
    "Rectum": ["abdomen-pelvis", "pelvis-perineum"],
    "Anal canal": ["abdomen-pelvis", "pelvis-perineum"],
    "Pericardium": ["thorax"],
    "Anterior leaflet of left atrioventricular valve": ["thorax"],
    "Superior papillary muscle of left ventricle": ["thorax"],
    "Anterior leaflet of right atrioventricular valve": ["thorax"],
    "Right lymphatic duct": ["head-neck"],
    "Right jugular trunk": ["head-neck"],
    "Right subclavian trunk": ["head-neck", "thorax"],
    "Right bronchomediastinal trunk": ["head-neck", "thorax"],
    "Vestibular fold": ["head-neck"],
    "Vestibular ligament": ["head-neck"],
    "Cricopharyngeal ligament": ["head-neck"],
    "Upper third molar tooth": ["head-neck"],
    "Lower third molar tooth": ["head-neck"],
    "Anterior branch of recurrent laryngeal nerve": ["head-neck"],
    "Posterior branch of recurrent laryngeal nerve": ["head-neck"],
    "Conus elasticus": ["head-neck"],  # renamed, not built
}

# Bursae, tendon sheaths, pulleys and the fibular retinacula, which that inventory does not list either.
# "arm" and "leg" are the limb alone.
BURSAE_AND_SHEATHS = {
    "arm": (
        "Bicipitoradial bursa",
        "Coracobrachial bursa",
        "Intertubercular tendon sheath",
        "Subacromial bursa",
        "Subcutaneous acromial bursa",
        "Subcutaneous olecranon bursa",
        "Subdeltoid bursa",
        "Subtendinous bursa of infraspinatus muscle",
        "Subtendinous bursa of teres major muscle",
        "Subtendinous bursa of trapezius muscle",
        "Subtendinous bursa of triceps brachii muscle",
    ),
    "hand": (
        "A1 pulley of fingers of hand",
        "A2 pulley of fingers of hand",
        "A3 pulley of fingers of hand",
        "A4 pulley of fingers of hand",
        "A5 pulley of fingers of hand",
        "C1 pulley of fingers of hand",
        "C2 pulley of fingers of hand",
        "C3 pulley of fingers of hand",
        "A1 pulley of thumb",
        "Variable annular pulley of thumb",
        "Oblique pulley of thumb",
        "A2 pulley of thumb",
        "Common flexor tendon sheath",
        "Palmar aponeurosis",
        "Thenar fascia",
        "Hypothenar fascia",
        "Synovial sheaths of digits of hand",
        "Tendon sheath of abductor pollicis longus and extensor pollicis brevis",
        "Tendon sheath of extensor carpi radialis longus and brevis",
        "Tendon sheath of extensor carpi ulnaris",
        "Tendon sheath of extensor digiti minimi",
        "Tendon sheath of extensor digitorum and extensor indicis",
        "Tendon sheath of extensor pollicis longus",
        "Tendon sheath of flexor carpi radialis",
        "Tendon sheath of flexor pollicis longus",
    ),
    "leg": (
        "Bursa of piriformis muscle",
        "Iliopectineal bursa",
        "Intermuscular gluteal bursae",
        "Sciatic bursa of gluteus maximus muscle",
        "Sciatic bursa of obturator internus",
        "Subcutaneous trochanteric bursa",
        "Subtendinous bursa of iliacus muscle",
        "Subtendinous bursa of obturator internus",
        "Superior bursa of biceps femoris muscle",
        "Trochanteric bursa of gluteus maximus muscle",
        "Trochanteric bursa of gluteus medius muscle",
        "Trochanteric bursa of gluteus minimus muscle",
    ),
    "knee": (
        "Anserine bursa",
        "Deep infrapatellar bursa",
        "Inferior subtendinous bursa of biceps femoris muscle",
        "Lateral subtendinous bursa of gastrocnemius muscle",
        "Medial subtendinous bursa of gastrocnemius muscle",
        "Semimembranosus bursa",
        "Subcutaneous bursa of tuberosity of tibia",
        "Subcutaneous infrapatellar bursa",
        "Subcutaneous prepatellar bursa",
        "Subfascial prepatellar bursa",
        "Subtendinous bursa of sartorius muscle",
        "Subtendinous prepatellar bursa",
        "Suprapatellar bursa",
    ),
    "foot": (
        "Common tendon sheath of fibularis muscles",
        "Inferior fibular retinaculum",
        "Plantar tendon sheath of fibularis longus muscle",
        "Subcutaneous bursa of lateral malleolus",
        "Subcutaneous bursa of medial malleolus",
        "Subcutaneous calcaneal bursa",
        "Subtendinous bursa of tibialis anterior",
        "Subtendinous calcaneal bursa",
        "Superior fibular retinaculum",
        "Tendon sheath of extensor digitorum longus",
        "Tendon sheath of extensor hallucis longus",
        "Tendon sheath of flexor digitorum longus",
        "Tendon sheath of flexor hallucis longus",
        "Tendon sheath of tibialis anterior",
        "Tendon sheath of tibialis posterior muscle",
        "Tendon sheaths of toes",
    ),
}
BURSA_OR_SHEATH = re.compile(r"\b(bursae?|sheaths?)\b", re.I)

# A forearm muscle whose tendon ends in the hand, and two nerves that run into the palm from further up.
# tag_regions.py finds the muscle by its size, but the nerves are too long for that.
HAND_PASSES_THROUGH = {"Extensor indicis", "Median nerve", "Palmar branch of ulnar nerve"}

# Each of these is over 25 cm tall. Every other knee part is under 20 cm.
KNEE_PASSES_THROUGH = {
    "Femur",
    "Tibia",
    "Fibula",
    "Rectus femoris muscle",
    "Vastus medialis muscle",
    "Vastus lateralis muscle",
    "Vastus intermedius muscle",
    "Long head of biceps femoris",
    "Short head of biceps femoris",
    "Semitendinosus muscle",
    "Semimembranosus muscle",
    "Sartorius muscle",
    "Gracilis muscle",
    "Medial head of gastrocnemius",
    "Lateral head of gastrocnemius",
    "Iliotibial tract",
    "Tibial nerve",
}


def finish(manifest):
    """Update the manifest in place and return how many parts changed."""
    structures = manifest["structures"]
    before = [json.dumps(s, sort_keys=True) for s in structures]
    names = {s["originalName"] for s in structures}
    bases = {s["baseName"] for s in structures}
    places = {name: place for place, listed in BURSAE_AND_SHEATHS.items() for name in listed}
    unknown = (HAND_PASSES_THROUGH | KNEE_PASSES_THROUGH | places.keys()) - bases
    if unknown:
        raise SystemExit(f"Not in the model: {', '.join(sorted(unknown))}")
    unplaced = {name for name in bases if BURSA_OR_SHEATH.search(name)} - places.keys()
    if unplaced:
        raise SystemExit(f"Not in BURSAE_AND_SHEATHS: {', '.join(sorted(unplaced))}")

    for s in structures:
        if s["side"] == "midline":
            if s["baseName"] + ".l" in names:
                s["side"] = "right"
            elif s["baseName"] + ".r" in names:
                s["side"] = "left"

    for s in structures:
        if s["baseName"] in BUILT_REGIONS:
            s["regions"] = BUILT_REGIONS[s["baseName"]]
        elif s["baseName"] in places:
            place = places[s["baseName"]]
            if place in ("arm", "hand"):
                limb = "right-upper-limb" if s["side"] == "right" else "upper-limb"
            else:
                limb = "lower-limbs"
            # The right hand, knee and foot are copied from the left below
            joint = [f"left-{place}"] if place not in ("arm", "leg") and s["side"] == "left" else []
            s["regions"] = sorted([limb, *joint])

    for s in structures:
        if s["side"] == "left" and s["baseName"] in HAND_PASSES_THROUGH:
            s["regions"] = sorted({*s["regions"], "left-hand"})

    for left, right in SIDED_REGIONS.items():
        bases = {s["baseName"] for s in structures if left in s.get("regions", [])}
        for s in structures:
            regions = set(s.get("regions", [])) - {right}
            if s["side"] == "right" and s["baseName"] in bases:
                regions.add(right)
            if "regions" in s or regions:
                s["regions"] = sorted(regions)

    for s in structures:
        s.pop("passesThrough", None)
        for bases, suffix in ((HAND_PASSES_THROUGH, "-hand"), (KNEE_PASSES_THROUGH, "-knee")):
            if s["baseName"] in bases:
                s["passesThrough"] = [r for r in s.get("regions", []) if r.endswith(suffix)]

    return sum(json.dumps(s, sort_keys=True) != old for s, old in zip(structures, before))


def main():
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    changed = finish(manifest)
    MANIFEST_PATH.write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
    print(f"Finished sides and regions: {changed} parts changed")


if __name__ == "__main__":
    main()
