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

- **Bile ducts:** narrower than published averages, like other vessels here.
- **Patellar ligament:** a little thin at its lower end. The patella sits low in this model, so the free part of the ligament is also shorter than usual.
- **Third molars:** all four are smaller than average, because the jaws are short.
- **Adenoid:** only 8 mm wide, because the nasopharynx is narrow and very simplified.
- **Small bowel:** drawn 1.9 m long, shorter than the 3 m or so in life [3].
- **Finger and thumb pulleys:** the thinnest are drawn thicker than published, so that they can be seen.

## Wrong place or overlapping

- **Hepatic artery:** runs well in front of the bile ducts. It should lie close beside them, to the left.
- **Vagus nerves:** the branches to the abdomen all come from the right nerve, and some run up to 8 mm inside the stomach and 6 mm inside the pancreas. The network the nerves form on the oesophagus is not shown.
- **Aorta and diaphragm:** the abdominal aorta runs up to 7.5 mm into the back of the diaphragm, and the lower end of the descending aorta up to 4.8 mm.
- **Heart:** the left ventricle and right atrium overlap by up to 4 mm.
- **Liver and diaphragm:** the liver still lies up to 2.1 mm inside the diaphragm.
- **Thymus:** the two lobes overlap by up to 3 mm, and lie up to 1.4 mm inside the pericardium.
- **Lungs and pleura:** the pleura lies up to 3.3 mm inside the ninth thoracic vertebra and 2.8 mm inside the cartilage of the left third rib. On the right it crosses the lower oesophagus, and it crosses the edges of a few veins and airways at the root of each lung by up to 5 mm.
- **Lymph ducts and trunks:** the thoracic duct lies up to 2.8 mm inside the right renal artery. The ducts and the right bronchomediastinal trunk overlap nearby lymph nodes by up to 1.6 mm.
- **Median nerve:** lies up to 4 mm inside the ulnar bursa in places.
- **Lingual nerve:** lies up to 3 mm inside the medial pterygoid.
- **Third molars:** the jaws have no sockets for them, and the upper roots reach up to 2.4 mm into the palatine bone.
- **Pericardium:** lies up to 1.3 mm inside the diaphragm.

## Estimated

These are our estimate, not a measurement:

- The thickness of the vocal cords, false vocal cords, ulnar bursa and cruciate pulleys
- The size of the olecranon, teres major, subcutaneous trochanteric and triceps bursae
- The shape of the anterior tricuspid leaflet, and the number of cords on it and on the anterior mitral leaflet
- The border between the jejunum and ileum
- The course of the recurrent laryngeal nerve branches over the cartilage
- The depth of the grooves we made in the lungs, the dent in the trachea and the hollows in the liver and the back of the heart
- The shape of the front of the thymus
- The width and course of the three right lymphatic trunks, and how much of them is shown
- Where the tendon starts in supraspinatus, subscapularis, teres minor and gluteus minimus

## Missing

- **Female reproductive organs:** the model is male.
- **Superior and inferior fibular retinacula:** left out, because the original ones do not reach the bones they should.
- **Tendon sheaths of the toes**
- **Palmar aponeurosis, outer parts:** only the central part is shown, and its slips to the fingers are ragged.
- **Small parts of the throat and neck:** the vestibular ligaments and the true cricopharyngeal ligament.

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
