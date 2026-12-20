# Credits & Licences

This application is for education and is **not** intended for clinical decision-making.

The code and the 3D models have separate licences. The code may be used commercially under the GPL. The inner ear and kidney models are licensed for **non-commercial use only**, so remove or replace them before any commercial use of the whole atlas.

## 3D Anatomical Model
- **Z-Anatomy** (https://github.com/Z-Anatomy/Models-of-human-anatomy)
  - Source archive: `Z-Anatomy.zip` (`Startup.blend`)
  - Commit: `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`
  - SHA-256: `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`
  - Licence: **CC BY-SA 4.0** for core whole-body models, except the non-commercial models below.
  - Adapted for this atlas: exported by layer and region, and compressed for the web.
- Non-commercial models included via Z-Anatomy:
  - "Anatomy of the Inner Ear", University of Dundee School of Medicine: **CC BY-NC-SA 4.0**
  - "Kidney", Lissie Cowley: **CC BY-NC 4.0**
- **BodyParts3D**, © The Database Center for Life Science (DBCLS), attributed via Z-Anatomy.

## CT Scan
- **TotalSegmentator dataset v3** (https://zenodo.org/records/22688904), Jakob Wasserthal, University Hospital Basel
  - Scan: `s0739`, anonymised, in `public/ct/`
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: reoriented, compressed to 8-bit images, outlines merged into one volume, renamed and linked to atlas parts. The stomach and duodenum outlines were corrected at the top of the stomach and at its outlet.

## Application Source Code
- Application code, data validation scripts, and Blender export scripts are licensed under **GPL-3.0-or-later**: version 3 of the GNU General Public License (full text in `LICENSE`) or, at your option, any later version.
