# Known model issues

The 3D anatomy in this atlas comes from [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy), which builds on BodyParts3D. BodyParts3D started from MRI scans of one man, taken at 2 mm intervals, and was then refined by hand. It shows one body, and some parts are simplified, the wrong size or missing.

This page lists the problems we have checked. It is not complete.

## Wrong size or shape

These are the same in the original Z-Anatomy file, so they do not come from compressing the model for the web.

| Structure | In this model | Published average |
|---|---|---|
| Maxillary sinus, side wall | About 13 to 15 mm thick where measured. The sinus is a small hollow in thick bone. | 2.3 to 4.6 mm, depending on height [1] |
| Masseter | 9 cm³ each side | 30 cm³ [2] |
| Medial pterygoid | 3 cm³ each side | 9 cm³ [2] |
| Lateral pterygoid | 1.4 cm³ each side | 10 cm³ [2] |

People vary, and the muscle averages come from only 12 young adults. The differences here are still too large to be normal variation alone.

## Missing from this atlas, but in the original model

Our export left these out, so they can be added back:

- Flexor and extensor retinacula of the wrist and ankle
- Fibular and patellar retinacula
- Inguinal ligament
- Palmar and plantar aponeuroses

## No separate part in the original model

- Female reproductive organs (the model is male)
- Caecum, ileum, rectum and anal canal
- Anterior leaflet of the mitral valve
- Pericardium
- Third molars

## Report a problem

Please [open an issue](https://github.com/musi27/live-anatomy-atlas/issues/new) with:

1. The name of the structure
2. What looks wrong
3. A link to the view (use **Share** in the atlas)
4. A source, if you have one

## Sources

1. Talo Yildirim T, et al. Maxillary sinus lateral wall thickness on cone-beam CT, measured at the first molar in 716 sinuses. *Med Princ Pract.* 2019;28(2):109–114. [doi:10.1159/000494325](https://doi.org/10.1159/000494325)
2. Ng HP, et al. Quantitative analysis of human masticatory muscles using magnetic resonance imaging. 12 adults aged 20 to 25. *Dentomaxillofac Radiol.* 2009;38(4):224–231. [doi:10.1259/dmfr/75198413](https://doi.org/10.1259/dmfr/75198413)
