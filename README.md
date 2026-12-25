# Live Anatomy Atlas

A free, open-source 3D surgical anatomy web application designed for postgraduate surgical exam revision (UK **MRCS Part A/B**) and medical education.

## Highlights

- **Whole-body 3D viewer (`2,934` structures, `11.89 MB` Draco-compressed GLB):** Progressive two-tier loading (left upper limb loads first at `1.09 MB`, followed by the full body) across **9 layers** (*Bones, Ligaments & joints, Cartilage, Muscles, Arteries, Veins, Nerves, Lymphatics, Organs*) with individual opacity sliders and **96** bone attachment sites (origins in red, insertions in blue).
- **Female and male models:** Switch between the two in the same view. The female model has her own skeleton, pelvic organs, pelvic floor and breasts, with facts and quiz questions to match (`2,996` parts, a separate 13.4 MB download).
- **12 region views:** Whole body, Upper limb, Hand, Head & neck, Brain & cranial cavity, Thorax, Abdomen & pelvis, Pelvis & perineum, Back & spine, Lower limb, Knee, and Foot. Limbs, hands, knees and feet can be shown on the left, the right or both sides.
- **Cross-section view:** Move an axial, coronal or sagittal cut through the model with a slider or a small body map, and click any cut surface to name it. Switch to the Slice view to see only the cut, flat or 5 mm thick, in standard scan orientation, and scroll through the body. It shows the model's own anatomy, not simulated CT or MRI.
- **Real CT beside the model:** Compare the slice with a real, anonymised CT of a healthy volunteer lying with his arms down, from the top of the head to mid-thigh. Both move together, matched by vertebral level and, for the arms, at their joints, and tapping an outline on the scan selects that structure in the atlas. The scan is a different person from the model, so organs can sit at other levels. The outlines come from a research dataset and can be wrong at the edges.
- **Bidirectional highlighting & deep-nerve X-ray:** Selecting a muscle illuminates all of its heads and its innervating nerve(s) — rendering deep occluded nerve segments as dashed gold behind muscle tissue. Selecting a nerve illuminates every muscle it supplies.
- **Curated MRCS Facts (`535` structures / `1,448` facts):** Cross-linked surgical anatomy notes across all regions with dual-innervation support, citations, forgiving search by English or Latin name, abbreviation or everyday term, and shareable URLs.
- **6 Interactive Regional Nerve Maps:** Two-way SVG lesion simulators linked directly to the 3D model for the *Brachial plexus*, *Lumbosacral plexus*, *Cranial nerves (CN I–XII) & sympathetic chain*, *Thoracic mediastinal & wall nerves*, *Abdominopelvic & inguinal nerves*, and *Spinal cord tracts & cauda equina*.
- **4-Mode MRCS Quiz (`73` questions):** *Find it* (click directly on the 3D body), *Name it* (spot test with autocomplete), *Link it* (anatomical relationships), and *Clinical vignettes*, filterable by Region, Mode, and Structure Type.
- **3D print export:** Select one or more structures and download them life size as 3MF (separate, named and coloured parts) or STL. Cut ends of vessels and nerves are closed automatically, and the app warns about parts that are very thin or still have gaps.
- **100% client-side, zero API keys:** Static Vite + React + Three.js build requiring no backend or paid APIs.

## Local Development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`.

## Production Build

```bash
npm run build
```

Production builds default to `base: '/live-anatomy-atlas/'` in `vite.config.ts` (overrideable via `VITE_BASE_PATH`). Each whole-body layer is split into an outer file, which loads first, and a deep file: `scripts/split_outer.py` does this after every export, using the list made by `scripts/find_outer_parts.py`. All GLB models and Draco decoders resolve dynamically via `import.meta.env.BASE_URL`, and `vercel.json` includes immutable cache headers for `/models/` and `/draco/`.

## Licences & Attribution

- Application code: **GPL-3.0-or-later** (see `LICENSE`) **or CC BY-SA 4.0** (see `LICENSES/CC-BY-SA-4.0.txt`), at your choice.
- 3D models: **Z-Anatomy** (**CC BY-SA 4.0**), **BodyParts3D** (DBCLS; the kidneys **CC BY 4.0**) **OpenEar** (Sieber et al. 2019; the inner ears, ossicles and eardrums **CC BY 4.0**) and **Brain for Blender** (Anderson M. Winkler; the cerebral cortex and white matter **CC BY-SA 3.0**) — see `LICENSES/CREDITS.md`.
- Female model: the male model reshaped, with parts from **BoneHub** (**CC BY 4.0**), the **Human Reference Atlas** (**CC BY 4.0**) and the **Pilsen pelvic model** (**MIT**) — see `LICENSES/CREDITS.md`.
- CT scan and its outlines: **DEPICT-RH Multimodal-HC**, participant sub-044, Hinge et al., Scientific Data 2026 (**CC BY 4.0**).
- The code may be used commercially under either licence, and the models under their licences, as long as they are credited (see `LICENSES/CREDITS.md`).
- Some parts of the model are the wrong size or missing: see [Known model issues](KNOWN_MODEL_ISSUES.md). Corrections are welcome. The parts we added or corrected are in [Changes to the model](MODEL_CHANGES.md).
- For education only, not for clinical decision-making.
