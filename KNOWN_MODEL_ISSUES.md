# Known model issues

The 3D anatomy in this atlas comes from [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy), which builds on BodyParts3D. BodyParts3D started from MRI scans of one man, taken at 2 mm intervals, and was then refined by hand. It shows one body, and some parts are simplified, the wrong size or missing.

This page lists the problems we have checked. It is not complete.

For the parts we have added or corrected, and how, see [Changes to the model](MODEL_CHANGES.md).

## Wrong size

We made these larger, but they are still not the published size. The original shapes come from the Z-Anatomy file, not from compressing the model for the web.

| Structure | In Z-Anatomy | In this atlas | Published average |
|---|---|---|---|
| Maxillary sinus, side wall | About 17 mm thick | About 6 mm thick, and up to 10 mm where the cheekbone joins | 2.3 to 4.6 mm, depending on height [1] |
| Masseter | 9 cm³ each side | 14 cm³ | 30 cm³ [2] |
| Medial pterygoid | 3 cm³ each side | 6 cm³ | 9 cm³ [2] |
| Lateral pterygoid | 1.4 cm³ each side | 4 cm³ | 10 cm³ [2] |

People vary, and the muscle averages come from only 12 young adults. The differences here are still too large to be normal variation alone. The muscles cannot grow further without swallowing the nerves and vessels around them, which are where Z-Anatomy put them.

These are off too:

- **Lymphatic and bile ducts:** the thoracic duct, right lymphatic duct and bile ducts are narrower than published averages, like other vessels here. The two lymphatic ducts are about half as wide.
- **Patellar ligament:** a little thin at its lower end. The patella sits low in this model, so the free part of the ligament is also shorter than usual.
- **Third molars:** all four are smaller than average, because the jaws are short. The bone behind the upper ones is thinner than published averages, because the medial pterygoid is in the way.
- **Small bowel:** drawn 1.9 m long, shorter than the 3 m or so in life [3].
- **Finger and thumb pulleys:** the thinnest are drawn thicker than published, so that they can be seen.

## Wrong place or overlapping

- **Hepatic artery:** runs well in front of the bile ducts. It should lie close beside them, to the left.
- **Vagus and recurrent laryngeal nerves:** on the left, both lie up to 5.5 mm inside the lung, which has no groove for the aortic arch. The left recurrent nerve also presses about 1 mm into the arch and the trachea.
- **Median nerve:** lies up to 4 mm inside the ulnar bursa in places.
- **Lingual nerve:** lies up to 3 mm inside the medial pterygoid.
- **Third molar sockets:** the bone around the roots is under 0.5 mm thick in a few spots. The bone we added overlaps the medial pterygoid, buccinator, mylohyoid, submandibular gland and a vein by up to about 1 mm.
- **Auditory tube:** stops a few millimetres short of the nasopharynx.
- **Pericardium:** overlaps the lungs, thymus, oesophagus and diaphragm slightly, as the heart does.

## Estimated

These are our estimate, not a measurement:

- The thickness of the vocal cords, false vocal cords, vestibular ligaments, cricopharyngeal ligament, ulnar bursa and cruciate pulleys
- The size of the olecranon, teres major, subcutaneous trochanteric and triceps bursae
- The shape of the anterior tricuspid leaflet, and the number of cords on it and on the anterior mitral leaflet
- The width of the adenoid, and the shape of the bone added around the third molars
- The border between the jejunum and ileum
- The course of the recurrent laryngeal nerve branches over the cartilage
- Where the tendon starts in supraspinatus, subscapularis, teres minor and gluteus minimus

## Missing

- **Female reproductive organs:** the model is male.
- **Superior and inferior fibular retinacula:** left out, because the original ones do not reach the bones they should.
- **Tendon sheaths of the toes**
- **Palmar aponeurosis, outer parts:** only the central part is shown, and its slips to the fingers are ragged.
- **Trunks that form the right lymphatic duct**

## Tendons shown as muscle

Tendon is pale pink where the original file or we have marked it, which is on 255 of the 483 muscle parts. The rest are all red, and some may have a tendon that we do not show.

## Report a problem

Please [open an issue](https://github.com/musi27/live-anatomy-atlas/issues/new) with:

1. The name of the structure
2. What looks wrong
3. A link to the view (use **Share** in the atlas)
4. A source, if you have one

## Sources

1. Talo Yildirim T, et al. Maxillary sinus lateral wall thickness on cone-beam CT, measured at the first molar in 716 sinuses. *Med Princ Pract.* 2019;28(2):109–114. [doi:10.1159/000494325](https://doi.org/10.1159/000494325)
2. Ng HP, et al. Quantitative analysis of human masticatory muscles using magnetic resonance imaging. 12 adults aged 20 to 25. *Dentomaxillofac Radiol.* 2009;38(4):224–231. [doi:10.1259/dmfr/75198413](https://doi.org/10.1259/dmfr/75198413)
3. Wikipedia: [Small intestine](https://en.wikipedia.org/wiki/Small_intestine)
