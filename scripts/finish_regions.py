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
from pathlib import Path

MANIFEST_PATH = Path(__file__).resolve().parents[1] / "src/data/generated/body-manifest.json"

SIDED_REGIONS = {"left-hand": "right-hand", "left-knee": "right-knee", "left-foot": "right-foot"}

# Parts built for this atlas, which the Z-Anatomy inventory read by tag_regions.py does not list
BUILT_REGIONS = {
    "Vocal ligament": ["head-neck"],
    "Vocal fold": ["head-neck"],
    "Pharyngeal tonsil (adenoid)": ["head-neck"],
}

# A forearm muscle whose tendon ends in the hand
HAND_PASSES_THROUGH = {"Extensor indicis"}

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
    unknown = (HAND_PASSES_THROUGH | KNEE_PASSES_THROUGH) - {s["baseName"] for s in structures}
    if unknown:
        raise SystemExit(f"Not in the model: {', '.join(sorted(unknown))}")

    for s in structures:
        if s["side"] == "midline":
            if s["baseName"] + ".l" in names:
                s["side"] = "right"
            elif s["baseName"] + ".r" in names:
                s["side"] = "left"

    for s in structures:
        if s["baseName"] in BUILT_REGIONS:
            s["regions"] = BUILT_REGIONS[s["baseName"]]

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
