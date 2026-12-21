# Known model issues

The 3D anatomy in this atlas comes from [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy), which builds on BodyParts3D. BodyParts3D started from MRI scans of one man, taken at 2 mm intervals, and was then refined by hand. It shows one body, and some parts are simplified, the wrong size or missing.

This page lists the problems we have checked. It is not complete.

## Wrong size or shape

We made these larger, but they are still not the published size. The original shapes come from the Z-Anatomy file, not from compressing the model for the web.

| Structure | In Z-Anatomy | In this atlas | Published average |
|---|---|---|---|
| Maxillary sinus, side wall | About 17 mm thick | About 6 mm thick, and up to 10 mm where the cheekbone joins | 2.3 to 4.6 mm, depending on height [1] |
| Masseter | 9 cm³ each side | 14 cm³ | 30 cm³ [2] |
| Medial pterygoid | 3 cm³ each side | 6 cm³ | 9 cm³ [2] |
| Lateral pterygoid | 1.4 cm³ each side | 4 cm³ | 10 cm³ [2] |

People vary, and the muscle averages come from only 12 young adults. The differences here are still too large to be normal variation alone. The muscles cannot grow further without swallowing the nerves and vessels around them, which are where Z-Anatomy put them.

The hepatic artery runs well in front of the bile ducts here. It should lie close beside them, to the left.

The superficial palmar arch lies behind the flexor tendons here. It should be in front of them.

## Rebuilt for this atlas

- **Chewing muscles:** in the original, the masseter and both pterygoids are thin sheets. We thickened them until they reached the bones, nerves and vessels around them. The masseter grew inwards, into an empty gap between it and the jaw. The medial pterygoid has shallow grooves where nerves and vessels cross it, and the lingual nerve lies up to 3 mm inside its surface, compared with 2 mm in the original.
- **Maxillary sinus:** in the original it is a hollow of 2 cm³ in thick bone. We enlarged it to about 6 cm³, leaving walls of at least about 3 mm. The outside of the bone is unchanged. The floor follows the roots of the teeth, just above them.
- **Flexor retinaculum of the wrist:** in the original it wraps round the ends of the radius and ulna. We replaced it with a sheet from the pisiform and the hook of the hamate to the scaphoid and trapezium [14], in front of the median nerve and the flexor tendons. It is 1 mm thick, about 33 mm wide and 22 mm long. The thickness and length are our estimate.
- **Patellar ligament:** in the original, the ends of all four quadriceps muscles run past the patella to the tibia, so there is no separate ligament. We cut those ends off behind the patella and added one ligament on each side, between the original attachment areas on the patella and tibia. It is about 3.7 mm thick and 27 mm wide near the patella, narrowing to about 21 mm where it meets the tibia. Published MRI averages are 3.6 mm thick and 29 mm wide near the patella, and 5.2 mm thick and 24 mm wide near the tibia [3], so ours is a little thin at the lower end. The patella sits low in this model, about 1 cm below the top of the tibia, so the free part of the ligament is shorter than usual.
- **Quadriceps tendon:** in the original, the tendon is the lower end of the four quadriceps muscles. We cut it off as a separate part on each side. Its shape is the original one, but we chose where it starts. The original marks tendon up to about 4 cm above the patella. We start it about 6.5 cm above, because published averages run from about 5 cm to 8 cm depending on where the study stops measuring [4–6]. This turns about 2 cm of what the original marks as rectus femoris muscle into tendon.
- **Vocal cords:** the original has the cartilages and muscles of the larynx, but no cords. We added a vocal ligament on each side, from the inside of the thyroid cartilage to the tip of the vocal process, and a vocal fold around it that reaches the thyroarytenoid muscle. The cartilages fix the length at 14.3 mm. Published averages for men vary with the method: 18.4 mm on CT, with a range of 10.9 to 19.8 mm [7], and 12.4 mm in cadavers [8]. The thickness and slope of the fold are our estimate. The false (vestibular) folds are still missing.
- **Adenoid (pharyngeal tonsil):** missing from the original. We added a pad on the roof and back wall of the nasopharynx, about 5 mm thick. It is largest in childhood, with an average of 14.6 mm at 7 to 10 years, and shrinks to 4.8 mm by 60 [9]. The nasopharynx is narrow and very simplified here, so the pad is only 8 mm wide.
- **Recurrent laryngeal nerves:** missing from the original. The left one hooks under the aortic arch, the right one under the subclavian artery, and both climb between the trachea and oesophagus [10]. There is no gap between the arch and the trachea in this model, so the left nerve presses about 1 mm into both. The left lung has no groove for the arch, so the left nerve and the left vagus lie up to 5.5 mm inside its surface there. The branches of the nerve are not shown.
- **Vagus nerves:** in the original, the left one runs through the wall of the aortic arch and the left common carotid artery, and the right one passes behind the subclavian artery instead of in front. We rerouted both from the level of the larynx to just below the arch [10].
- **Thoracic duct:** missing from the original. It starts at L1–L2, runs between the azygos vein and the aorta, crosses to the left at about T5 and arches about 2 cm above the clavicle to the left venous angle [11, 12]. It is 40 cm long; published lengths run from 38 to 45 cm [12]. It is 2.6 mm wide, about half the published average [11], like other vessels here. We did not add a cisterna chyli, which about half of people do not have [11]. The right lymphatic duct is still missing.
- **Bile ducts:** in the original, the bile duct runs straight into the gallbladder and there are no hepatic ducts. We made its upper end a separate cystic duct (2.5 cm), and added the common hepatic duct (3 cm) and the right and left hepatic ducts. The bile duct is 4 mm wide instead of 2 mm. Published figures are about 6 mm for the common hepatic duct and up to 8 mm for the bile duct [13], but most vessels are thin in this model. The ducts stop where they enter the liver.
- **Bursae in the wrong place:** we rebuilt four on each side, as thin pouches fitted to the bone or tendon they lie on. In the original, the teres major bursa is inside the humerus, the deep infrapatellar bursa is inside the patellar ligament, the subcutaneous trochanteric bursa is under the iliotibial tract instead of over it, and the triceps bursa cuts through the olecranon and the tendon. Their sizes are our estimate.
- **Olecranon bursa:** missing from the original. We added one on each side, under the skin behind the olecranon, 15 mm wide, 26 mm tall and 3.5 mm thick. Its size is our estimate.

- **Bowel:** the original has most of the bowel under the wrong names. Its "Sigmoid colon" is the rectum and anal canal, its "Descending colon" includes the real sigmoid colon, its "Ascending colon" includes the caecum, and its "Jejunum" is all of the small bowel below the duodenum. We cut these into their named parts, and the outside of the bowel is unchanged. The caecum ends in a groove just above where the ileum joins. The sigmoid colon starts about level with the top of the iliac crest. The anal canal is the lowest 3 cm; published lengths run from 2.5 to 4 cm [17]. The small bowel has no visible border, so we made the first two fifths jejunum and the rest ileum [18]. It is drawn 1.9 m long, shorter than the 6 to 7 m measured after death [18] or the 3 m or so in life [20].
- **Pericardium:** missing from the original. We added a sac 1.2 mm thick that follows the outside of the heart and opens around the great vessels. The heart overlaps the lungs, thymus, oesophagus and diaphragm slightly in the original, so the sac does too. It would hide the heart, so it shows only while it is selected.
- **Mitral valve:** the original has only the posterior leaflet and one papillary muscle. We added the anterior leaflet with 12 cords, and the second (superior, or anterolateral) papillary muscle, which holds half of them. The leaflet is attached along about half of the valve ring, instead of the usual third [19], because the original posterior leaflet leaves that much free. Its length and the number of cords are our estimate.
- **Tricuspid valve:** the original has only the inferior (posterior) and septal leaflets, although it has all three papillary muscles. We added the anterior leaflet, which fills the part of the valve ring the other two leave free, with 12 cords to the two tips of the anterior papillary muscle. Its shape, its length and the number of cords are our estimate.
- **Conus elasticus:** the original calls this membrane the cricopharyngeal ligament. It runs from the cricoid cartilage up to the vocal ligaments, so we corrected the name. The true cricopharyngeal ligament, which runs back to the pharynx, is not in the model.

## Tendons shown as muscle

Tendon is coloured pale pink where the original file marks it, which is on 241 of the 483 muscle parts. We marked it on 14 more, which are seven muscles on each side:

- **Supraspinatus, subscapularis, teres minor and gluteus minimus:** where the tendon starts is our estimate, 2 to 4 cm from the middle of the insertion.
- **External oblique:** the flat tendon starts at about the midclavicular line [15].
- **Internal oblique and transversus abdominis:** the flat tendon starts at the outer edge of rectus abdominis [16]. The flat tendon at the back of these muscles is still shown as muscle.

The linea alba, the iliopectineal arch and the intermediate tendon of digastric are tendon all through, so we coloured them by name. The other parts have no marks and are all red. Many of those have little visible tendon, but some may have one we do not show.

## Left out because the original shape is wrong

- **Palmar aponeurosis:** the original part covers the whole hand like a glove, including the fingers.
- **Common flexor tendon sheath (ulnar bursa):** the original part lies in front of the digital nerves and even the palmaris longus fan. We tried moving it back onto the tendons, but the nerves and the palmar arches, which should be in front of it, still ran through or behind it.
- **Superior fibular retinaculum:** the original part crosses the front of the ankle and does not reach the fibula. It may be a mislabelled inferior extensor retinaculum.
- **Inferior fibular retinaculum:** the original part does not reach the calcaneus.

## No separate part in the original model

- Female reproductive organs (the model is male)
- Third molars
- The annular pulleys of the fingers, and some of the cruciate ones
- Tendon sheaths of the toes

## Report a problem

Please [open an issue](https://github.com/musi27/live-anatomy-atlas/issues/new) with:

1. The name of the structure
2. What looks wrong
3. A link to the view (use **Share** in the atlas)
4. A source, if you have one

## Sources

1. Talo Yildirim T, et al. Maxillary sinus lateral wall thickness on cone-beam CT, measured at the first molar in 716 sinuses. *Med Princ Pract.* 2019;28(2):109–114. [doi:10.1159/000494325](https://doi.org/10.1159/000494325)
2. Ng HP, et al. Quantitative analysis of human masticatory muscles using magnetic resonance imaging. 12 adults aged 20 to 25. *Dentomaxillofac Radiol.* 2009;38(4):224–231. [doi:10.1259/dmfr/75198413](https://doi.org/10.1259/dmfr/75198413)
3. Köksal A, Tuğtağ Demir B, Çankal F. Evaluation of patellar tendon morphology in Turkish population: a cross-sectional study. MRI of 348 adults without anterior knee disease. *J Health Sci Med.* 2023;6(3):650–655. [doi:10.32322/jhsm.1279829](https://doi.org/10.32322/jhsm.1279829)
4. MR arthrography, to the suprapatellar recess: about 5 cm. [PubMed 10470905](https://pubmed.ncbi.nlm.nih.gov/10470905/)
5. CT and MRI of cadaver knees: 6.0 cm. [PubMed 37399632](https://pubmed.ncbi.nlm.nih.gov/37399632/)
6. 3D MRI, to the rectus femoris muscle: 7.4 cm in women and 8.1 cm in men. [PubMed 23893419](https://pubmed.ncbi.nlm.nih.gov/23893419/)
7. El-Anwar MW, et al. Laryngeal dimensions: a computed tomography study. CT of 100 people, 48 of them men. *Int Arch Otorhinolaryngol.* 2025. [doi:10.1055/s-0045-1810117](https://doi.org/10.1055/s-0045-1810117)
8. Woodson GE, et al. Changes in length and spatial orientation of the vocal fold with arytenoid adduction in cadaver larynges. *Ann Otol Rhinol Laryngol.* 1997;106(7):552–555. [doi:10.1177/000348949710600703](https://doi.org/10.1177/000348949710600703)
9. Vogler RC, et al. Age-specific size of the normal adenoid pad on magnetic resonance imaging. MRI of 189 people. *Clin Otolaryngol Allied Sci.* 2000;25(5):392–395. [doi:10.1046/j.1365-2273.2000.00381.x](https://doi.org/10.1046/j.1365-2273.2000.00381.x)
10. Wikipedia: [Recurrent laryngeal nerve](https://en.wikipedia.org/wiki/Recurrent_laryngeal_nerve) and [Vagus nerve](https://en.wikipedia.org/wiki/Vagus_nerve)
11. Wikipedia: [Thoracic duct](https://en.wikipedia.org/wiki/Thoracic_duct)
12. [The thoracic duct](https://theodora.com/anatomy/the_thoractic_duct.html), an older anatomy text
13. Wikipedia: [Common bile duct](https://en.wikipedia.org/wiki/Common_bile_duct), [Common hepatic duct](https://en.wikipedia.org/wiki/Common_hepatic_duct) and [Cystic duct](https://en.wikipedia.org/wiki/Cystic_duct)
14. Wikipedia: [Flexor retinaculum of the hand](https://en.wikipedia.org/wiki/Flexor_retinaculum_of_the_hand)
15. Wikipedia: [Abdominal external oblique muscle](https://en.wikipedia.org/wiki/Abdominal_external_oblique_muscle)
16. Wikipedia: [Linea semilunaris](https://en.wikipedia.org/wiki/Linea_semilunaris)
17. Wikipedia: [Anal canal](https://en.wikipedia.org/wiki/Anal_canal)
18. Wikipedia: [Jejunum](https://en.wikipedia.org/wiki/Jejunum) and [Ileum](https://en.wikipedia.org/wiki/Ileum)
19. Wikipedia: [Mitral valve](https://en.wikipedia.org/wiki/Mitral_valve)
20. Wikipedia: [Small intestine](https://en.wikipedia.org/wiki/Small_intestine)
