"""Add the left-knee region tag to the existing body manifest.

This is deliberately independent of Blender and idempotent. The right knee is
tagged from these left-side tags by finish_regions.py, as for hand and foot.
"""

import json
from pathlib import Path

from finish_regions import finish


ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "src/data/generated/body-manifest.json"

# Meshes that directly support the examiner's knee scope. The whole femur,
# tibia, and fibula meshes represent the described articular landmarks.
KNEE_BASE_NAMES = {
    "Femur",
    "Tibia",
    "Fibula",
    "Patella",
    "Anterior cruciate ligament",
    "Posterior cruciate ligament",
    "Patellar ligament",
    "Quadriceps tendon",
    "Subcutaneous prepatellar bursa",
    "Subfascial prepatellar bursa",
    "Subtendinous prepatellar bursa",
    "Deep part of tibial collateral ligament",
    "Superficial part of tibial collateral ligament",
    "Fibular collateral ligament",
    "Medial meniscus",
    "Lateral meniscus",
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
    "Popliteus muscle",
    "Iliotibial tract",
    "Popliteal artery",
    "Popliteal vein",
    "Tibial nerve",
    "Common fibular nerve",
    "Articular capsule of knee joint",
}


def main():
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    tagged = []
    for structure in manifest["structures"]:
        if structure["baseName"] not in KNEE_BASE_NAMES:
            continue
        if structure.get("side") not in ("left", "midline"):
            continue
        regions = structure.setdefault("regions", [])
        if "left-knee" not in regions:
            regions.append("left-knee")
            regions.sort()
            tagged.append(structure["baseName"])

    finish(manifest)
    MANIFEST_PATH.write_text(
        json.dumps(manifest, separators=(",", ":")), encoding="utf-8"
    )
    print(f"Tagged {len(tagged)} meshes for left-knee:")
    for base_name in sorted(tagged):
        print(f"  {base_name}")


if __name__ == "__main__":
    main()
