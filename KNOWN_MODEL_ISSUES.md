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
- **Flexor retinaculum of the wrist:** in the original it wraps round the ends of the radius and ulna. We replaced it with a sheet from the pisiform and the hook of the hamate to the scaphoid and trapezium [14], in front of the median nerve and the flexor tendons. It is about 2 mm thick, 33 mm wide and 22 mm long. Published averages are 2.1 mm thick, with a range of 1.3 to 3.0 mm [21], and 2.9 mm thick and 23 mm long [22].
- **Patellar ligament:** in the original, the ends of all four quadriceps muscles run past the patella to the tibia, so there is no separate ligament. We cut those ends off behind the patella and added one ligament on each side, between the original attachment areas on the patella and tibia. It is about 3.7 mm thick and 27 mm wide near the patella, narrowing to about 21 mm where it meets the tibia. Published MRI averages are 3.6 mm thick and 29 mm wide near the patella, and 5.2 mm thick and 24 mm wide near the tibia [3], so ours is a little thin at the lower end. The patella sits low in this model, about 1 cm below the top of the tibia, so the free part of the ligament is shorter than usual.
- **Quadriceps tendon:** in the original, the tendon is the lower end of the four quadriceps muscles. We cut it off as a separate part on each side. Its shape is the original one, but we chose where it starts. The original marks tendon up to about 4 cm above the patella. We start it about 6.5 cm above, because published averages run from about 5 cm to 8 cm depending on where the study stops measuring [4–6]. This turns about 2 cm of what the original marks as rectus femoris muscle into tendon.
- **Vocal cords:** the original has the cartilages and muscles of the larynx, but no cords. We added a vocal ligament on each side, from the inside of the thyroid cartilage to the tip of the vocal process, and a vocal fold around it that reaches the thyroarytenoid muscle. The cartilages fix the length at 14.3 mm. Published averages for men vary with the method: 18.4 mm on CT, with a range of 10.9 to 19.8 mm [7], and 12.4 mm in cadavers [8]. The thickness and slope of the fold are our estimate.
- **False vocal cords (vestibular folds):** missing from the original. We added one on each side, from the angle of the thyroid cartilage just below the epiglottis to the arytenoid cartilage just above the vocal process [23]. They lie 2.3 to 2.6 mm above the vocal folds; published averages for this gap are 2.5 mm on the right and 2.3 mm on the left [24]. Their width and thickness are our estimate. The ligament inside each fold is not shown.
- **Adenoid (pharyngeal tonsil):** missing from the original. We added a pad on the roof and back wall of the nasopharynx, about 5 mm thick. It is largest in childhood, with an average of 14.6 mm at 7 to 10 years, and shrinks to 4.8 mm by 60 [9]. The nasopharynx is narrow and very simplified here, so the pad is only 8 mm wide.
- **Recurrent laryngeal nerves:** missing from the original. The left one hooks under the aortic arch, the right one under the subclavian artery, and both climb between the trachea and oesophagus [10]. There is no gap between the arch and the trachea in this model, so the left nerve presses about 1 mm into both. The left lung has no groove for the arch, so the left nerve and the left vagus lie up to 5.5 mm inside its surface there. Each nerve divides into a front and a back branch 1 to 2 cm below the cricothyroid joint, the commonest place [25]. Only about half of these nerves divide in two before the larynx [25]. The branches end at the muscles they reach first, and their course over the cartilage is our estimate.
- **Vagus nerves:** in the original, the left one runs through the wall of the aortic arch and the left common carotid artery, and the right one passes behind the subclavian artery instead of in front. We rerouted both from the level of the larynx to just below the arch [10].
- **Thoracic duct:** missing from the original. It starts at L1–L2, runs between the azygos vein and the aorta, crosses to the left at about T5 and arches about 2 cm above the clavicle to the left venous angle [11, 12]. It is 40 cm long; published lengths run from 38 to 45 cm [12]. It is 2.6 mm wide, about half the published average [11], like other vessels here. We did not add a cisterna chyli, which about half of people do not have [11].
- **Right lymphatic duct:** missing from the original. It runs down beside scalenus anterior to the corner between the right internal jugular and subclavian veins [23]. It is 14 mm long, compared with about 12.5 mm in Gray [23], and 2 mm wide, about half the average on CT [26], to match the thoracic duct. The trunks that form it are not shown.
- **Finger and thumb pulleys:** the original has only nine cruciate pulleys, unevenly spread, and two of them lie at the knuckle, where there are none. We replaced them with all eight pulleys on each finger (A1 to A5 and C1 to C3) and four on the thumb, wrapped round the tendons. Their lengths and order follow dissections of 192 fingers [27] and 55 thumbs [28], scaled to the bones here. Not everyone has all of them: C2 was found in only 14% of fingers [27]. The thickness of A1, A2 and A4 follows published averages [29]. A3, A5 and the thumb A2 are drawn at 0.2 mm, thicker than the 0.10 to 0.14 mm measured, so that they can be seen. We found no published thickness for the cruciate pulleys.
- **Third molars:** missing from the original. We reshaped the second molars to make them. The jaws here are short, so all four are smaller than average: the upper crowns are 7.6 mm long from front to back and the lower ones 9 mm, compared with 9.5 and 9.7 mm [30]. The roots of the upper ones reach up to 2.4 mm into the palatine bone. The jaws have no sockets for them.
- **Bile ducts:** in the original, the bile duct runs straight into the gallbladder and there are no hepatic ducts. We made its upper end a separate cystic duct (2.5 cm), and added the common hepatic duct (3 cm) and the right and left hepatic ducts. The bile duct is 4 mm wide instead of 2 mm. Published figures are about 6 mm for the common hepatic duct and up to 8 mm for the bile duct [13], but most vessels are thin in this model. The ducts stop where they enter the liver.
- **Bursae in the wrong place:** we rebuilt four on each side, as thin pouches fitted to the bone or tendon they lie on. In the original, the teres major bursa is inside the humerus, the deep infrapatellar bursa is inside the patellar ligament, the subcutaneous trochanteric bursa is under the iliotibial tract instead of over it, and the triceps bursa cuts through the olecranon and the tendon. The deep infrapatellar bursa is about 8 mm tall and 2.5 mm thick, within the published averages of 7.3 to 9.1 mm and 2.1 to 2.7 mm [31]. The sizes of the other three are our estimate.
- **Olecranon bursa:** missing from the original. We added one on each side, under the skin behind the olecranon, 15 mm wide, 26 mm tall and 3.5 mm thick. Its size is our estimate.

- **Bowel:** the original has most of the bowel under the wrong names. Its "Sigmoid colon" is the rectum and anal canal, its "Descending colon" includes the real sigmoid colon, its "Ascending colon" includes the caecum, and its "Jejunum" is all of the small bowel below the duodenum. We cut these into their named parts, and the outside of the bowel is unchanged. The caecum ends in a groove just above where the ileum joins. The sigmoid colon starts about level with the top of the iliac crest. The anal canal is the lowest 3 cm; published lengths run from 2.5 to 4 cm [17]. The small bowel has no visible border, so we made the first two fifths jejunum and the rest ileum [18]. It is drawn 1.9 m long, shorter than the 6 to 7 m measured after death [18] or the 3 m or so in life [20].
- **Pericardium:** missing from the original. We added a sac 1.2 mm thick that follows the outside of the heart and opens around the great vessels. The heart overlaps the lungs, thymus, oesophagus and diaphragm slightly in the original, so the sac does too. It would hide the heart, so it shows only while it is selected.
- **Mitral valve:** the original has only the posterior leaflet and one papillary muscle. We added the anterior leaflet with 12 cords, and the second (superior, or anterolateral) papillary muscle, which holds half of them. The leaflet is attached along about half of the valve ring, instead of the usual third [19], because the original posterior leaflet leaves that much free. It is about 18 mm tall at the middle; published averages are 17.0 mm [32] and 19.6 mm [33]. The number of cords is our estimate.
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
21. Pacek CA, et al. Morphological analysis of the transverse carpal ligament. *Hand (N Y).* 2010;5(2):135–140. [doi:10.1007/s11552-009-9219-2](https://doi.org/10.1007/s11552-009-9219-2)
22. Ma NT, et al. *Malays Orthop J.* 2022. [doi:10.5704/MOJ.2203.002](https://doi.org/10.5704/MOJ.2203.002)
23. Gray H. [*Anatomy of the Human Body*](https://archive.org/details/anatomyofhumanbo1918gray), 20th ed. Philadelphia: Lea & Febiger; 1918
24. Saldarriaga TB, et al. Asimetría del ventrículo laríngeo. 16 cadaver larynges. *Int J Morphol.* 2016;34(3):1092–1096. [doi:10.4067/s0717-95022016000300045](https://doi.org/10.4067/s0717-95022016000300045)
25. Henry BM, et al. Extralaryngeal branching of the recurrent laryngeal nerve: a meta-analysis of 28,387 nerves. *Langenbecks Arch Surg.* 2016;401(7):913–923. [doi:10.1007/s00423-016-1455-7](https://doi.org/10.1007/s00423-016-1455-7)
26. Kammerer FJ, et al. Morphology of the distal thoracic duct and the right lymphatic duct in different head and neck pathologies. CT of 197 people. *Head Face Med.* 2016;12:15. [doi:10.1186/s13005-016-0108-y](https://doi.org/10.1186/s13005-016-0108-y)
27. De Las Heras J, et al. What is new in flexor tendon pulleys and the gaps between them in triphalangeal fingers of the hand? *J Anat.* 2024;245(1):126–137. [doi:10.1111/joa.14031](https://doi.org/10.1111/joa.14031)
28. Gnanasekaran D, et al. Morphometric study of pulleys of the thumb. *Anat Cell Biol.* 2018;51(2):71–77. [doi:10.5115/acb.2018.51.2.71](https://doi.org/10.5115/acb.2018.51.2.71)
29. Coronel L, et al. Ultrasound of the [finger pulleys](https://doi.org/10.1093/rheumatology/kead614), *Rheumatology (Oxford).* 2024;63(6):1622–1630, and the [thumb pulleys](https://doi.org/10.1136/rmdopen-2025-005544), *RMD Open.* 2025;11(2):e005544
30. Hadziabdic N, et al. The clinical and radiological evaluation of impacted third molar position, crown and root morphology. 176 extracted teeth. *Acta Med Acad.* 2023;52(2):77–87. [doi:10.5644/ama2006-124.407](https://doi.org/10.5644/ama2006-124.407)
31. Aydingoz U, et al. The deep infrapatellar bursa: prevalence and morphology on routine magnetic resonance imaging of the knee. *J Comput Assist Tomogr.* 2004;28(4):557–561. [doi:10.1097/00004728-200407000-00020](https://doi.org/10.1097/00004728-200407000-00020)
32. Barry M, et al. Anatomical and biometric study of the mitral valve apparatus. 31 cadaver hearts. *J Cardiothorac Surg.* 2023;18(1):115. [doi:10.1186/s13019-023-02232-2](https://doi.org/10.1186/s13019-023-02232-2)
33. Gunnal SA, et al. Study of mitral valve in human cadaveric hearts. *Heart Views.* 2012;13(4):132–135. [doi:10.4103/1995-705X.105729](https://doi.org/10.4103/1995-705X.105729)
