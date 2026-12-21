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
- **Third molars:** all four are smaller than average, because the jaws are short. The bone behind the upper ones is thinner than published averages, because the medial pterygoid is in the way.
- **Small bowel:** drawn 1.9 m long, shorter than the 3 m or so in life [3].
- **Finger and thumb pulleys:** the thinnest are drawn thicker than published, so that they can be seen.

## Wrong place or overlapping

- **Median nerve:** presses up to 1.6 mm into the deep flexor tendons above the wrist, where it comes forward between them. Higher in the forearm it lies up to 2.3 mm inside flexor digitorum profundus, as in the original.
- **Lingual nerve:** lies up to 3 mm inside the medial pterygoid.
- **Toe flexor tendons and their sheaths:** the tendons lie up to 1.3 mm inside the toe bones and the sheaths up to 2 mm. The sheaths also overlap the plantar digital veins by up to 2.4 mm.
- **Inferior extensor retinaculum:** dips up to 3 mm into the navicular and medial cuneiform.
- **Third molar sockets:** the bone around the roots is under 0.5 mm thick in a few spots, and missing in places at the fork between the lower roots. The bone we added overlaps the medial pterygoid, buccinator, mylohyoid, oropharynx, submandibular gland and a vein by up to 1.3 mm. The lower teeth lie up to 2.2 mm inside the oropharynx, compared with 1.6 mm before they had sockets.
- **Nasopharynx:** overlaps the bones around it by up to 1.2 mm, and the ethmoid by up to 2.2 mm. The original overlapped them too, by up to 0.3 to 0.4 mm less.
- **Auditory tube:** stops a few millimetres short of the nasopharynx.
- **Pericardium:** lies up to 1.3 mm inside the diaphragm.
- **Vagus nerves:** the branches to the abdomen all come from the right nerve, and some run up to 8 mm inside the stomach and 6 mm inside the pancreas. The network the nerves form on the oesophagus is not shown.
- **Aorta and diaphragm:** the abdominal aorta runs up to 7.5 mm into the back of the diaphragm, and the lower end of the descending aorta up to 4.8 mm.
- **Heart:** the left ventricle and right atrium overlap by up to 4 mm.
- **Liver and diaphragm:** the liver still lies up to 2.1 mm inside the diaphragm.
- **Thymus:** the two lobes overlap by up to 3 mm, and lie up to 1.4 mm inside the pericardium.
- **Lungs and pleura:** the pleura lies up to 3.3 mm inside the ninth thoracic vertebra and 2.8 mm inside the cartilage of the left third rib. On the right it crosses the lower oesophagus, and it crosses the edges of a few veins and airways at the root of each lung by up to 5 mm.
- **Lymph ducts and trunks:** the thoracic duct lies up to 2.8 mm inside the right renal artery. The ducts and the right bronchomediastinal trunk overlap nearby lymph nodes by up to 1.6 mm.

## Estimated

These are our estimate, not a measurement:

- The thickness of the vocal cords, false vocal cords, vestibular ligaments, cricopharyngeal ligament, ulnar bursa and cruciate pulleys
- The size of the olecranon, teres major, subcutaneous trochanteric and triceps bursae
- Where the tendon sheaths of the toes start, and how far they stand out from the tendons
- The course of the sural nerve and small saphenous vein beside the ankle
- The shape of the anterior tricuspid leaflet, and the number of cords on it and on the anterior mitral leaflet
- The width of the adenoid, and the shape of the bone added around the third molars
- The border between the jejunum and ileum
- The course of the recurrent laryngeal nerve branches over the cartilage
- The course of the link between the median and ulnar nerves at the wrist, and where the palmar branch of the ulnar nerve ends
- The shape of the palmar aponeurosis, and the outlines of the thenar and hypothenar fasciae
- Where the tendon starts in gluteus minimus, gluteus maximus, adductor brevis, subclavius, scalenus anterior, superior oblique, the palmar interosseous, and the small muscles of the sole and between the metatarsals
- The edge of the flat tendon at the back of the erector spinae between its highest and outermost points, and of transversus abdominis above L2 and below L4
- The depth of the grooves we made in the lungs, the dent in the trachea and the hollows in the liver and the back of the heart
- The shape of the front of the thymus
- The width and course of the three right lymphatic trunks, and how much of them is shown

## Missing

- **Female reproductive organs:** the model is male.
- **Small parts of the ankle and toes:** the fibres of the inferior fibular retinaculum between the two fibularis tendons, the fascia that the upper band of the superior one ends in, and the pulleys of the toes.
- **Two of the three palmar interossei of the hand:** only the one for the little finger is shown.
- **Three of the four lumbricals of the foot:** only the first, for the second toe, is shown.

## Tendons shown as muscle

Tendon is pale pink where the original file or we have marked it, which is on 311 of the 483 muscle parts. Five more are tendon all through and coloured by name, and the four tarsal plates of the eyelids have the colour of ligament. The rest are all red:

- **Little or no visible tendon:** the muscles of the face, throat, tongue and pelvic floor, the intercostals, the short neck muscles, quadratus femoris, adductor minimus and inferior oblique
- **Many small tendons that the model does not separate:** iliocostalis thoracis and colli, longissimus capitis and colli, semispinalis, multifidus, rotatores, levatores costarum, splenius colli, and scalenus medius and posterior
- **Tendon mostly inside the muscle, or only a thin edge:** serratus anterior, quadratus lumborum, supinator, occipitalis, quadratus plantae, the pterygoids and stylohyoid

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
