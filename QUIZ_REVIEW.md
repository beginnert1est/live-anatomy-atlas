# Quiz review log

How the quiz questions were checked, December 2026. All questions stay `status: draft` until a human reviewer signs them off.

## Process

1. One writer per region drafted questions into `src/data/quiz/<region>.json`, using only parts shown in that region.
2. A fresh reviewer per region, who saw only the questions, checked every question in the region (new and built-in) as a consultant surgeon and MRCS examiner: wrong or debatable answers, more than one defensible answer, contested teaching, roots and variants stated as fact, mismatch with the 3D parts, unclear prompts.
3. Every flagged question was fixed or dropped. A second fresh reviewer checked the changed ones, and anything it flagged was fixed again.

## Summary

| Region | Questions reviewed | Round 1 flagged | Round 2 flagged (of changed) | Dropped |
|---|---|---|---|---|
| Upper limb | 51 | 16 | 2 of 8 | 0 |
| Hand | 53 | 7 | 2 of 7 | 0 |
| Lower limb | 53 | 17 | 1 of 6 | 0 |
| Knee | 52 | 13 | 0 of 5 | 0 |
| Foot | 50 | 7 | 1 of 6 | 0 |
| Head and neck | 52 | 15 | 0 of 6 | 1 |
| Brain | 51 | 10 | 2 of 6 | 0 |
| Thorax | 51 | 12 | 2 of 8 | 0 |
| Abdomen and pelvis | 54 | 11 | 1 of 3 | 0 |
| Pelvis and perineum | 50 | 11 | 2 of 9 | 1 |
| Back and spine | 51 | 14 | 1 of 8 | 0 |
| Built-in questions, all regions (second check) | 86 | (in the rows above) | 6 of 86 | 0 |

Round 1 flagged 133 questions. Round 2 flagged 20; all were fixed, or closed after checking that the app already accepts the typed answer (abd-n-hepatic-ducts, pp-n-levator-ani, brain-n-olfactory). Dropped: hn-l-scalenus-anterior-phrenic (no phrenic nerve in the model) and pp-f-puborectalis (the record is labelled "Pubo-analis (puborectalis)", which mixes two parts of levator ani).

Built-in question changes that apply to all of them: clinical choices no longer show the hint line before answering (several hints gave the answer away), and em dashes were removed from question text.

## Reviewing the questions yourself

Run `npm run dev` and open `/review.html` on the dev server (for example http://localhost:5173/review.html). Choose a region and press Approve or Flag on each question; a flag needs a note saying what is wrong. Decisions are saved to `src/data/quiz/reviews.json` as you go. Approved questions count as reviewed in the quiz. If a question is edited after you approve it, it goes back to "Edited since you reviewed it" until you look again. The page and its save endpoint exist only on the dev server, not on the live site.

## Open points

- Done (22 December 2026): the axillary node records no longer have em dashes in their names.
- Done (22 December 2026): the `puborectalis` record is now labelled Puborectalis; see the follow-up section.
- Some answers are not parts in the model (phrenic, recurrent laryngeal in the thorax, trapezius in head and neck, inferior gluteal nerve, plantar nerves, uterus and ovaries). Those questions use text choices and say so.
- Citations were written from memory by the writers. The two journal citations (Fairclough 2006, Stiell 1993) were checked on PubMed on 22 December 2026; textbook section references were not checked page by page.

## Region: upper-limb

### Round 1 findings

# Upper limb review, round 1

#### ul-l-suprascapular-notch
- Problem type: wrong
- Severity: high (wrong or misleading)
- What is wrong: The mnemonic is reversed. The standard mnemonic is "Army over the bridge, Navy under": the Artery passes over the superior transverse scapular ligament and the Nerve under it. As written ("army under the bridge, navy over") the mnemonic contradicts the fact stated in the same sentence and the keyed answer.
- Suggested fix: Change to "('Army over the bridge, Navy under': artery above, nerve below)".

#### ul-f-median-forearm-muscle
- Problem type: 3D mismatch
- Severity: medium (debatable or unclear)
- What is wrong: After answering, the model lights flexor carpi ulnaris, which is not median-supplied and is not an accepted tap. Apart from FDP, it lights none of the accepted muscles. A learner who sees FCU lit next to the median nerve will likely take FCU as part of the answer set.
- Suggested fix: Light the median nerve, AIN and the accepted muscles (pronator teres, FCR, palmaris longus, FDS, FDP, FPL, pronator quadratus). Drop FCU from the lit set, or make clear in the UI that it is shown for contrast.

#### ul-c-klumpke-palsy
- Problem type: debatable, roots/variants
- Severity: medium (debatable or unclear)
- What is wrong: Horner's syndrome puts the lesion at the T1 root, proximal to the white ramus communicans (a preganglionic avulsion), not at the lower trunk. The explanation itself says "avulsion of T1 near the cord". The vignette therefore points to C8/T1 root avulsion, which is not one of the choices, while the keyed answer is the trunk. An examiner would want the root-level localisation.
- Suggested fix: Either drop the drooping eyelid and small pupil from the vignette so that it is a pure lower trunk lesion, or change the keyed choice to "Lower roots (C8, T1), with T1 avulsed" and say in the explanation that Horner's means a preganglionic T1 injury.

#### ul-c-pulled-elbow
- Problem type: contested
- Severity: medium (debatable or unclear)
- What is wrong: The explanation says supination with flexion "usually reduces it". Current evidence (Cochrane review; most current ED guidance) finds hyperpronation more successful on the first attempt and less painful, and recommends it as the first-line manoeuvre.
- Suggested fix: "It is reduced by hyperpronation (now preferred first-line) or by supination with flexion."

#### find-suprascapular-muscle
- Problem type: unclear, wrong
- Severity: medium (debatable or unclear)
- What is wrong: The context says a cyst at the spinoglenoid notch "or" entrapment at the suprascapular notch "weakens these" muscles. Compression at the spinoglenoid notch spares supraspinatus and affects infraspinatus alone, which is the key teaching point. Calling supraspinatus a "posterior" cuff muscle is also loose.
- Suggested fix: "Entrapment at the suprascapular notch weakens both supraspinatus and infraspinatus; a paralabral cyst at the spinoglenoid notch affects infraspinatus alone."

#### name-axillary-nodes-level-1
- Problem type: unclear, other (em dash)
- Severity: medium (debatable or unclear)
- What is wrong: The expected typed answer is the model part label "Axillary lymph nodes — Level I". It contains an em dash and is not what a candidate would type. An examiner would accept "level I axillary nodes" or "low axillary nodes". The em dash also appears in the marked part, lit part and explanation.
- Suggested fix: Accept "Level I axillary lymph nodes" and close variants ("axillary nodes level 1", "level 1"). Show the label as "Axillary lymph nodes, level I" and remove the em dash.

#### ul-c-surgical-neck
- Problem type: unclear
- Severity: medium (debatable or unclear)
- What is wrong: "Cannot start abduction of the shoulder past the first few degrees" is self-contradictory. With deltoid paralysis, supraspinatus still starts abduction (about the first 15 degrees), but the patient cannot continue it. A reader could take "cannot start" as a supraspinatus or suprascapular deficit, which is a listed distractor.
- Suggested fix: "She can begin abduction through the first 15 degrees or so but cannot raise the arm further, and has a patch of numbness over the lower deltoid."

#### find-pin-muscle
- Problem type: roots/variants
- Severity: low (minor wording)
- What is wrong: The nerve to ECRB is variable. It most often arises from the deep branch of the radial nerve before that branch enters supinator, and sometimes from the superficial branch, so it is not reliably a PIN muscle. The supinator branches also usually arise before the arcade of Frohse, so supinator is often spared in that entrapment. Listing both under the PIN as fact is a simplification.
- Suggested fix: Keep the accepted taps. Add to the explanation: "ECRB and supinator are usually supplied by the deep branch at or before supinator, so they may be spared in arcade of Frohse compression."

#### ul-f-common-extensor-origin
- Problem type: multiple answers
- Severity: low (minor wording)
- What is wrong: Supinator's superficial humeral head also arises from the lateral epicondyle and blends with the common extensor origin, and several texts list it with this group. A candidate who taps supinator would have a defensible answer.
- Suggested fix: Either add supinator to the accepted taps, or reword the prompt as "one of the four superficial extensors that share the common extensor tendon".

#### ul-n-ulnar-nerve
- Problem type: roots/variants
- Severity: low (minor wording)
- What is wrong: The roots are given as C8, T1 here but as C7, C8, T1 in link-flexor-carpi-ulnaris. Gray's gives C7 (inconstant), C8, T1. The packet should state the roots one way throughout.
- Suggested fix: Use "C8, T1 (often with C7 fibres)" in both questions, or pick one value and use it in both.

#### ul-c-subacromial-impingement
- Problem type: contested
- Severity: low (minor wording)
- What is wrong: The explanation presents extrinsic mechanical impingement under the coracoacromial arch as the settled cause of a painful arc. Since the CSAW and FIMPACT trials (decompression no better than placebo surgery), UK practice speaks of "subacromial pain syndrome", and the impingement mechanism is contested. The anatomy and the keyed answer (supraspinatus) are fine.
- Suggested fix: Add "(now often termed subacromial pain syndrome; the purely mechanical impingement model is debated)".

#### link-abductor-pollicis-brevis
- Problem type: other (em dash), unclear
- Severity: low (minor wording)
- What is wrong: The explanation contains an em dash. "Thenar LOAF group" is also inaccurate: LOAF includes the lateral two lumbricals, which are not thenar muscles and are supplied by digital branches, not the recurrent branch.
- Suggested fix: "...the recurrent motor branch of the median nerve, which supplies the thenar muscles. It is tested by palmar abduction of the thumb."

#### name-biceps-brachii
- Problem type: other (em dash)
- Severity: low (minor wording)
- What is wrong: The context contains an em dash ("Anterior arm — note the two proximal heads").
- Suggested fix: "Anterior arm. Note the two proximal heads."

#### name-scaphoid
- Problem type: other (em dash)
- Severity: low (minor wording)
- What is wrong: The explanation contains an em dash ("Scaphoid — most commonly fractured...").
- Suggested fix: "The scaphoid is the most commonly fractured carpal bone; its retrograde blood supply..."

#### link-axillary-lymph
- Problem type: other (em dash)
- Severity: low (minor wording)
- What is wrong: Em dashes appear in the prompt, the keyed choice, the marked part and the lit part labels ("Axillary lymph nodes — Level I/II").
- Suggested fix: Use display labels such as "Level I axillary nodes" and "Level II (central) axillary nodes".

#### ul-l-axillary-level-3
- Problem type: other (em dash)
- Severity: low (minor wording)
- What is wrong: The marked and lit part labels contain an em dash ("Axillary lymph nodes — Level III (Apical)").
- Suggested fix: Display as "Level III (apical) axillary nodes".

Total flagged: 16 of 51

### What was done

ul-l-suprascapular-notch | fixed | Mnemonic corrected to "Army over the bridge, Navy under": artery above, nerve below.
ul-f-median-forearm-muscle | fixed | Removed flexor carpi ulnaris from highlightIds; now lights median nerve, AIN, pronator teres, FDS, FPL.
ul-c-klumpke-palsy | fixed | Removed ptosis/miosis from vignette (pupils and eyelids normal) so it is a pure lower trunk lesion; explanation now says Horner's would point to a preganglionic T1 root avulsion.
ul-c-pulled-elbow | fixed | Explanation now: reduced by hyperpronation (often preferred first-line) or supination with flexion.
ul-c-surgical-neck | fixed | Vignette now: can begin abduction through first 15 degrees but cannot raise the arm further.
ul-f-common-extensor-origin | fixed | Prompt now asks for a superficial extensor from the common extensor tendon; explanation notes supinator is deep and not in the group.
ul-n-ulnar-nerve | fixed | Roots now "C8, T1, often with C7 fibres".
ul-c-subacromial-impingement | fixed | Explanation adds that it is now often termed subacromial pain syndrome and the mechanical impingement model is debated.
ul-l-axillary-level-3 | kept | The em dash is in the structure record's name (Axillary lymph nodes — Level III (Apical)) in src/data/structures, not in upper-limb.json; my question text has none. Needs a record label fix by the coordinator.
ul-f-common-extensor-origin | fixed (round 2) | highlightIds now the four accepted muscles (ECRB, ED, EDM, ECU); ECRL and brachioradialis no longer lit.
ul-c-surgical-neck | fixed (round 2) | Vignette moved to a review six weeks later, once the fracture has united, so the abduction test is realistic.

### Round 2 findings

# Upper limb review, round 2 (revised questions)

## Status of round-1 problems

- ul-f-median-forearm-muscle: fixed. Flexor carpi ulnaris is no longer lit; the lit set is the median nerve, AIN and median-supplied muscles only. Explanation correct.
- ul-f-common-extensor-origin: fixed. "Superficial" in the prompt excludes supinator, and the explanation says why. One new minor point (below).
- ul-n-ulnar-nerve: fixed. Roots now "C8, T1, often with C7 fibres".
- ul-l-suprascapular-notch: fixed. Mnemonic now reads the right way round and agrees with the keyed answer.
- ul-c-klumpke-palsy: fixed. The vignette no longer has Horner's ("pupils and eyelids are normal"), so the lower trunk is a clean answer. The explanation now correctly places a Horner's lesion at a preganglionic T1 root avulsion.
- ul-c-surgical-neck: fixed. Abduction wording now correctly describes deltoid loss with supraspinatus intact. One new minor point (below).
- ul-c-pulled-elbow: fixed. Hyperpronation now given as often preferred first-line.
- ul-c-subacromial-impingement: fixed. Subacromial pain syndrome and the debate over the mechanical model are now noted.

No em dashes (U+2014) remain in the packet.

## New findings

#### ul-f-common-extensor-origin
- Problem type: 3D mismatch
- Severity: low (minor wording)
- What is wrong: The lit set has two muscles that are not accepted taps (extensor carpi radialis longus, brachioradialis) and leaves out two that are (extensor digiti minimi, extensor carpi ulnaris). The explanation says the two non-answers are there for contrast, but a learner looking only at the model may take ECRL and brachioradialis as part of the common extensor group. This is the same issue round 1 raised over FCU in the median question.
- Suggested fix: Light all four common extensor origin muscles (ECRB, ED, EDM, ECU). If ECRL and brachioradialis stay for contrast, show them in a different highlight colour.

#### ul-c-surgical-neck
- Problem type: other (clinical realism)
- Severity: low (minor wording)
- What is wrong: In an acute surgical neck fracture, pain stops any useful test of active abduction. In practice, axillary nerve injury is judged by sensation over the regimental badge area, and by isometric deltoid contraction where that can be tested. The anatomy and keyed answer are correct, but the vignette implies a motor test that would not be possible at presentation.
- Suggested fix: Put the vignette at a later review, e.g. "Six weeks after a fall ... once the fracture has united, she can begin abduction through the first 15 degrees or so but cannot raise the arm further". Or lead with the sensory loss and add "deltoid does not contract when she tries to abduct".

Total flagged: 2 of 8

## Region: left-hand

### Round 1 findings

# left-hand: round 1 review

#### hand-c-climber
- Problem type: debatable, unclear
- Severity: medium
- What is wrong: A2 is the right answer for "most commonly injured pulley in climbers", but the vignette describes visible bowstringing off the proximal phalanx. Visible bowstringing usually means more than one pulley has gone (typically A2 with A3, or A2 to A4). An isolated A2 tear often gives only tenderness and bowstringing seen on ultrasound or MRI, so an examiner could argue the vignette describes a multi-pulley rupture.
- Suggested fix: Change the context to "a pop and tenderness at the base of the ring finger over the proximal phalanx" and drop "the flexor tendon now lifts away", or change the prompt to "Which pulley is most commonly injured in climbers?"

#### hand-c-eip-transfer
- Problem type: other (explanation wording)
- Severity: low
- What is wrong: The phrase "keeps independent extension through extensor digitorum" overstates it. After EIP transfer the index still extends through its EDC slip, but EDC is not a truly independent extensor. Independent index extension is usually well preserved but can be slightly reduced.
- Suggested fix: "The index can still extend through its extensor digitorum slip, so the donor deficit is usually small."

#### hand-c-kienbock
- Problem type: contested
- Severity: low
- What is wrong: The link between Kienböck's disease and negative ulnar variance is classical teaching, but it is contested. It has not held up in several populations, and it is a risk factor, not a cause. The explanation states it as a plain association, which is acceptable, but the vignette uses it as a near-diagnostic clue.
- Suggested fix: Change the explanation to "is classically associated with negative ulnar variance (a risk factor, though the link is debated)".

#### hand-c-scapholunate
- Problem type: unclear
- Severity: low
- What is wrong: Naming the "Terry Thomas sign" in the context gives the answer away to anyone who knows the eponym. hand-c-lunate-teacup also states in its explanation that the Terry Thomas sign is scapholunate widening, so the two questions leak into each other.
- Suggested fix: Remove "(Terry Thomas sign)" from the context and mention it in the explanation instead.

#### hand-f-hamate-hook
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The explanation says the ulnar nerve and artery pass through Guyon's canal, but the lit-up set shows only the deep branch of the ulnar nerve. The nerve divides into superficial and deep branches within the canal, so lighting the deep branch alone suggests that only the deep branch runs in the canal.
- Suggested fix: Light up the ulnar nerve (trunk) and ulnar artery if the model has them. If it does not, drop the deep branch from the lit-up set or say in the explanation that the nerve divides in the canal.

#### hand-f-deep-ulnar-entire
- Problem type: 3D mismatch
- Severity: low
- What is wrong: Palmar interossei is an accepted tap, but it is not in the lit-up set, so a user who taps it correctly sees it stay dark.
- Suggested fix: Add Palmar interossei of hand to "Lit up after answering".

#### hand-l-pisohamate-canal
- Problem type: unclear
- Severity: low
- What is wrong: The marked part is the combined pisohamate and pisometacarpal ligaments, but the prompt says "the highlighted ligament". Only the pisohamate ligament contributes to the floor of Guyon's canal.
- Suggested fix: Reword the prompt to "The pisohamate part of the highlighted ligaments forms part of the floor of which passage?" or split the mesh if possible.

Total flagged: 7 of 53

### What was done

hand-c-climber | fixed | Vignette now gives a pop and tenderness over the proximal phalanx with no visible bowstringing; prompt asks which pulley is most commonly injured in this way
hand-c-eip-transfer | fixed | Explanation now says the index can still extend through its extensor digitorum slip, so the donor deficit is usually small
hand-c-kienbock | fixed | Removed negative ulnar variance as a vignette clue (now only "X-rays show a short ulna"); explanation calls it a classic risk factor whose link is debated
hand-c-scapholunate | fixed | Removed "(Terry Thomas sign)" from the vignette; the eponym is now named only in the explanation
hand-f-hamate-hook | fixed | Deep ulnar branch removed from the lit-up parts (the ulnar trunk and artery are not shown in this region) and pisohamate ligament lit instead; explanation says the nerve divides in the canal
hand-f-deep-ulnar-entire | fixed | Added palmar-interossei to the lit-up parts
hand-l-pisohamate-canal | fixed | Prompt now reads "The pisohamate part of the highlighted ligaments forms part of the floor of which passage?"
hand-c-scapholunate | fixed (round 2) | Vignette now places the 4 mm gap on the radial side of the lunate, with a foreshortened scaphoid and cortical ring sign; Terry Thomas sign stays in the explanation only
hand-l-pisohamate-canal | fixed (round 2) | Deep ulnar branch removed from lit-up parts; explanation now says the nerve divides into superficial and deep branches in the canal

### Round 2 findings

# left-hand: review round 2

#### hand-c-scapholunate
- Problem type: multiple answers, unclear
- Severity: medium
- What is wrong: Taking out "Terry Thomas sign" fixed the giveaway, but the context now says only "a gap between two proximal row carpal bones". That fits a lunotriquetral gap just as well, and lunotriquetral ligament is one of the choices. Scapholunate is much the likelier answer (lunotriquetral tears seldom widen the gap on a PA film), but the stem no longer says which pair of bones is involved, so the item depends on frequency, not on anatomy.
- Suggested fix: Change the context to "...a PA radiograph shows a 4 mm gap on the radial side of the lunate, and the scaphoid looks foreshortened with a cortical ring sign." Keep the Terry Thomas sign in the explanation.

#### hand-l-pisohamate-canal
- Problem type: 3D mismatch
- Severity: low
- What is wrong: This question still lights the deep branch of the ulnar nerve alone after answering. That is the problem round 1 raised for hand-f-hamate-hook, and it was fixed there. Lighting only the deep branch suggests that only the deep branch runs through Guyon's canal, but the explanation says the ulnar nerve and artery pass through it.
- Suggested fix: Remove the deep branch of the ulnar nerve from the lit-up set, as was done for hand-f-hamate-hook. Alternatively, add to the explanation: "the nerve divides into superficial and deep branches in the canal."

Revised questions with no problems: hand-f-hamate-hook, hand-f-deep-ulnar-entire (palmar interossei are now lit), hand-c-climber (bowstringing is gone from the vignette), hand-c-kienbock (the explanation now says the link is debated), hand-c-eip-transfer.

Total flagged: 2 of 7

## Region: lower-limbs

### Round 1 findings

# lower-limbs: review round 1

#### find-femoral-muscle
- Problem type: 3D mismatch, other
- Severity: low
- What is wrong: The accepted tap "Iliopsoas (iliacus & psoas major)" is one combined part, but only iliacus gets the femoral nerve. Psoas major gets direct branches from the L1 to L3 ventral rami. The explanation names iliacus correctly, but a learner who taps psoas is marked right. Iliopsoas is also hardly a "thigh muscle".
- Suggested fix: Either drop Iliopsoas from the accepted taps, or keep it and add to the explanation: "Iliacus gets the femoral nerve; psoas major is supplied directly by L1 to L3."

#### find-deep-fibular-muscle
- Problem type: roots/variants
- Severity: low
- What is wrong: The prompt gives the deep fibular nerve as "L4–L5". Gray's gives L4, L5 and S1, and the prompt is also inconsistent with the L5 to S1 given for the superficial fibular nerve elsewhere.
- Suggested fix: Change it to "(L4–S1)" or drop the root values from the prompt.

#### name-great-saphenous-vein
- Problem type: other
- Severity: low
- What is wrong: The explanation has an em dash (U+2014). The context says the vein lies "2 cm anterior" to the medial malleolus. The usual cut-down teaching is about 1 cm anterior and 1 cm superior, or simply "just anterior".
- Suggested fix: Replace the em dash with a full stop or colon, and change the context to "Ascends just anterior to the medial malleolus beside the saphenous nerve."

#### name-sciatic-nerve
- Problem type: other, roots/variants
- Severity: low
- What is wrong: The explanation has an em dash. It also states as fact that the nerve "divides at the apex of the popliteal fossa". That is the usual level, but division can happen anywhere from the pelvis down. In about 10 to 15% of people the common fibular division pierces or passes above piriformis.
- Suggested fix: Replace the em dash. Change the wording to "usually divides at the apex of the popliteal fossa".

#### name-popliteal-artery
- Problem type: other
- Severity: low
- What is wrong: The explanation has an em dash.
- Suggested fix: Replace it with a colon or full stop.

#### name-talus
- Problem type: other
- Severity: low
- What is wrong: The explanation has an em dash. It also says the talus articulates with the "calcaneus/navicular below", but the navicular lies in front of the talar head, not below it.
- Suggested fix: Change it to: "Talus: articulates with the tibia and fibula at the ankle mortise, the calcaneus below and the navicular in front."

#### name-calcaneus
- Problem type: other
- Severity: low
- What is wrong: The explanation has an em dash. "Bohler" is missing its umlaut (Böhler). The associated spinal injuries are thoracolumbar (mostly T12 to L2) burst fractures, not only lumbar.
- Suggested fix: Change it to: "Calcaneus: axial loading flattens Böhler's angle and is associated with thoracolumbar burst fractures."

#### name-patellar-ligament
- Problem type: other, unclear
- Severity: low
- What is wrong: The explanation has an em dash. "Patellar tendon" is the term most UK surgeons and examiners use, so it must be accepted as an answer to this NAME IT.
- Suggested fix: Replace the em dash, and add "patellar tendon" as an accepted answer if it is not one already.

#### link-quadriceps-femoris
- Problem type: debatable
- Severity: low
- What is wrong: Calling quadriceps "the sole extensor of the knee joint" is an overstatement. Tensor fasciae latae, acting through the iliotibial tract, helps a little in extension and maintains it. The usual examiner phrasing is "the main (principal) extensor".
- Suggested fix: Change "sole" to "principal".

#### ll-f-obturator-muscle
- Problem type: multiple answers, 3D mismatch
- Severity: low
- What is wrong: The prompt says "wholly or in part", but pectineus is not accepted. Pectineus has a recognised dual supply from the obturator nerve or the accessory obturator nerve in a minority of people. The parts lit up after answering also leave out obturator externus and adductor minimus, which are both accepted taps. The context line is a UI hint, not clinical context.
- Suggested fix: Change the prompt to "Tap a muscle typically supplied by the obturator nerve", and light up obturator externus and adductor minimus as well.

#### ll-f-adductor-canal-nerve
- Problem type: multiple answers, other
- Severity: medium
- What is wrong: The nerve to vastus medialis also runs in the adductor canal with the femoral vessels and does not pass through the hiatus, so the prompt does not single out the saphenous nerve. The explanation also merges two steps: the nerve leaves the canal at its lower end through the vasto-adductor membrane, and only lower down, at the knee, does it become superficial between sartorius and gracilis.
- Suggested fix: Change the prompt to "Tap the cutaneous nerve that runs through the adductor canal but does not pass through the adductor hiatus." Change the explanation to: "The saphenous nerve leaves the lower end of the canal through its roof, then becomes superficial between sartorius and gracilis at the medial knee."

#### ll-n-deep-femoral-artery
- Problem type: unclear
- Severity: low
- What is wrong: The expected name combines two names. "Profunda femoris" alone, the name most used clinically in the UK, and "deep femoral artery" alone must both be accepted.
- Suggested fix: Accept "profunda femoris (artery)" and "deep femoral artery" separately.

#### ll-n-small-saphenous-vein
- Problem type: unclear
- Severity: low
- What is wrong: "Short saphenous vein" is still widely used in UK practice and exams, and should be accepted.
- Suggested fix: Add "short saphenous vein" as an accepted answer.

#### ll-l-gluteus-maximus-nerve
- Problem type: 3D mismatch
- Severity: high
- What is wrong: The keyed answer is the inferior gluteal nerve, but the parts lit up after answering are the superior gluteal nerve and the sciatic nerve. Neither supplies gluteus maximus, so the learner is shown the wrong nerves as the answer.
- Suggested fix: Light up only gluteus maximus, and the inferior gluteal nerve if the model has it. If the model has no inferior gluteal nerve, light up gluteus maximus and piriformis, the landmark it exits below, and drop the superior gluteal nerve and the sciatic nerve.

#### ll-l-piriformis-sciatic
- Problem type: wrong
- Severity: low
- What is wrong: The explanation says the superior gluteal nerve is "the one structure that passes above it". The superior gluteal artery and vein also pass above piriformis.
- Suggested fix: Change it to "The superior gluteal nerve and vessels are the only structures that pass above it."

#### ll-c-nof-avn
- Problem type: 3D mismatch, roots/variants
- Severity: low
- What is wrong: The keyed answer is the medial circumflex femoral artery, but the part lit up after answering is the whole deep femoral artery. The explanation also states the medial circumflex as a branch of the deep femoral as fact, when it arises from the femoral artery itself in about 20% of people.
- Suggested fix: Change the explanation to "usually a branch of the deep femoral". If the model has no medial circumflex femoral artery, keep the deep femoral lit up, but add a line saying the circumflex branch comes off it near its origin.

#### ll-c-trochanteric-bursitis
- Problem type: contested
- Severity: medium
- What is wrong: Current teaching calls this greater trochanteric pain syndrome. Imaging shows it is mostly gluteus medius and minimus tendinopathy, with true bursitis much less common. Keying "trochanteric bursae" as settled is out of date. As anatomy (which bursa lies over the greater trochanter) the question still works.
- Suggested fix: Change the prompt to "Which bursa lies between gluteus maximus/iliotibial tract and the greater trochanter?" Alternatively, keep the vignette and add to the explanation: "Now termed greater trochanteric pain syndrome; gluteal tendinopathy is usually the main pathology."

Total flagged: 17 of 53

### What was done

ll-f-obturator-muscle | fixed | Prompt now "typically supplied by the obturator nerve" (pectineus stays out, its usual supply is femoral); highlightIds add adductor-minimus and obturator-externus.
ll-f-adductor-canal-nerve | fixed | Prompt now asks for the cutaneous nerve (excludes nerve to vastus medialis); explanation separates leaving the canal through its roof from becoming superficial between sartorius and gracilis at the knee.
ll-n-deep-femoral-artery | kept | Flag plainly wrong: matching accepts typed text that is a 4+ character substring of name or synonyms, so "deep femoral artery", "profunda femoris" and "profunda femoris artery" (a listed synonym) are all already accepted.
ll-n-small-saphenous-vein | kept | Flag plainly wrong: "short saphenous vein" is already a synonym on the record and is accepted.
ll-l-gluteus-maximus-nerve | fixed | highlightIds now gluteus-maximus and piriformis only (superior gluteal and sciatic nerves removed); explanation says the inferior gluteal nerve is not in the model and piriformis is lit as its landmark.
ll-l-piriformis-sciatic | fixed | Explanation now says the superior gluteal nerve and vessels are the only structures passing above piriformis.
ll-c-nof-avn | fixed | Explanation now says the medial circumflex femoral is "usually a branch of the deep femoral near its origin" (deep femoral stays lit, the circumflex is not in the model).
ll-c-trochanteric-bursitis | fixed | Prompt reframed as the anatomy question (which bursa lies between gluteus maximus/iliotibial tract and the greater trochanter); explanation adds that this is now called greater trochanteric pain syndrome, usually gluteal tendinopathy.
ll-c-trochanteric-bursitis | fixed (round 2) | Prompt shortened to "Which bursa is classically blamed for this pain?"; vignette now says "bony prominence on the side of the upper thigh" instead of naming the trochanter; prepatellar distractor replaced with bursae of obturator internus (choices now all hip-region bursae); explanation says "bursae" to match the keyed choice and locates each distractor.

### Round 2 findings

# lower-limbs: review round 2

#### ll-c-trochanteric-bursitis
- Problem type: unclear
- Severity: low
- What is wrong: The revised prompt now defines the bursa by its relation to "the greater trochanter", and "Trochanteric bursae" is the only choice with "trochanter" in its name. The prompt therefore gives the answer away, and the other three choices are bursae at other sites (one at the knee), so none of them is a plausible alternative. The anatomy and the greater trochanteric pain syndrome wording are now correct. A minor point: the prompt and explanation say "bursa" while the keyed choice says "bursae".
- Suggested fix: Keep the vignette, but shorten the prompt to "Which bursa is classically blamed for this pain?" and keep the location in the explanation. Alternatively, swap the distractors for other bursae around the hip region, e.g. "Subtendinous bursa of iliacus", "Bursa of obturator internus", "Ischial bursa", so the answer has to be worked out.

Revised questions with no problems: ll-f-obturator-muscle (the prompt now says "typically", obturator externus and adductor minimus are now lit, and the explanation notes that pectineus usually comes from the femoral nerve), ll-f-adductor-canal-nerve, ll-l-gluteus-maximus-nerve (the wrong nerves are no longer lit), ll-l-piriformis-sciatic, ll-c-nof-avn (the explanation now says "usually a branch of the deep femoral").

Total flagged: 1 of 6

## Region: left-knee

### Round 1 findings

# left-knee: review round 1

#### knee-c-knee-dislocation
- Problem type: 3D mismatch, unclear
- Severity: high
- What is wrong: The popliteal artery is marked on the 3D model before answering, and the keyed answer is the popliteal artery, so the question answers itself. The anatomy and explanation are correct.
- Suggested fix: Remove the pre-answer marking (leave "Marked on 3D model before answering" empty) and keep the popliteal artery in the lit-up set after answering.

#### knee-f-iliotibial-tract
- Problem type: contested
- Severity: medium
- What is wrong: The prompt and explanation give the friction model of iliotibial band syndrome ("rubs over", "friction of the iliotibial tract") as settled. Anatomical and MRI work (Fairclough et al., J Anat 2006 and later) shows the tract is anchored to the femur and cannot slide back and forth over the epicondyle. The current view is compression of the richly innervated fat and connective tissue deep to the tract at about 20 to 30 degrees of flexion. Friction is still widely taught, but an informed examiner would challenge "rubs".
- Suggested fix: Prompt: "Tap the structure implicated in lateral knee pain in distance runners, felt over the lateral femoral epicondyle." Explanation: "Iliotibial band syndrome is pain where the iliotibial tract crosses the lateral femoral epicondyle, worst at about 30 degrees of flexion. It was long put down to friction, but compression of the fat and connective tissue beneath the tract is now thought more likely. The tract is a thickening of the fascia lata." Add a source that covers the newer view.

#### clin-quadriceps-tendon
- Problem type: unclear
- Severity: medium
- What is wrong: If the bracketed hints are shown before answering, the keyed choice's hint ("Gap above the patella, which may sit low") repeats the vignette almost word for word, which gives the answer away.
- Suggested fix: Show the bracketed hints only after answering, or remove them from the choices.

#### clin-acl-tear
- Problem type: unclear
- Severity: medium
- What is wrong: The vignette describes a Lachman test (forward tibial translation in slight flexion with no firm end point), and the keyed choice's hint says "Positive Lachman test", which gives the answer away if shown before answering.
- Suggested fix: Show the hints only after answering, or remove them.

#### clin-pcl-dashboard
- Problem type: unclear
- Severity: medium
- What is wrong: The vignette describes the tibia sitting further back, and the keyed hint says "Stops the tibia sliding backwards". If shown before answering, the hint matches the finding directly.
- Suggested fix: Show the hints only after answering, or remove them.

#### clin-mcl-valgus
- Problem type: unclear
- Severity: medium
- What is wrong: The bracketed hints carry the second half of the question ("which structure is attached to its deep surface"), so the choices are in effect two-part answers. The fourth choice ("ACL attached to the patella") is absurd and does nothing as a distractor. Also, tenderness in isolated MCL injury is usually along the ligament, especially at its femoral attachment; medial joint-line tenderness points towards a medial meniscal tear, which muddies a vignette that is meant to point to the MCL alone.
- Suggested fix: Split into two questions, or write the choices as plain pairs without bracket formatting, e.g. "MCL; medial meniscus", "MCL; lateral meniscus", "LCL; lateral meniscus", "MCL; anterior cruciate ligament". Change "tenderness along the medial joint line" to "tenderness over the medial side of the knee, worst at the medial femoral epicondyle".

#### clin-bakers-cyst
- Problem type: unclear
- Severity: medium
- What is wrong: The hints "Feels the same in any knee position" on two distractors tell the user that position change matters, and that it rules those choices out, before they answer. The vignette is built to test exactly that point (Foucher's sign).
- Suggested fix: Show the hints only after answering, or replace them with neutral descriptors (e.g. "Pulsatile, expansile swelling" for the aneurysm).

#### clin-prepatellar-bursitis
- Problem type: unclear
- Severity: low
- What is wrong: The keyed hint "Between the patella and the skin" restates the vignette ("directly in front of the patella"), which makes the item trivial if the hints are shown before answering.
- Suggested fix: Show the hints only after answering, or remove them.

#### clin-meniscus-locked
- Problem type: unclear
- Severity: low
- What is wrong: Only one choice explains a block to passive extension, and its hint ("Fragment displaced into the joint") spells out the mechanism, so the hints leave nothing to decide.
- Suggested fix: Show the hints only after answering, and add a plausible locked-knee distractor such as "Loose body from osteochondritis dissecans" in place of the LCL tear.

#### knee-c-meniscal-zone
- Problem type: unclear
- Severity: low
- What is wrong: The vignette fixes the tear as longitudinal, but one choice is a radial tear, so the choices are not parallel (they mix tear pattern with tear zone).
- Suggested fix: Replace "Radial tear reaching the inner edge" with "Tear at the junction of the middle and inner thirds", so that all four choices are zones.

#### knee-c-popliteal-aneurysm
- Problem type: unclear, other
- Severity: low
- What is wrong: "Looked for first" is vague; the usual teaching is to screen for both a contralateral popliteal aneurysm (about 50%) and an AAA (about 30 to 50%), with no fixed order. Last's Anatomy is unlikely to cover this screening advice, so the source does not support the claim.
- Suggested fix: Prompt: "Which other condition should this patient be screened for?" Cite a vascular source (e.g. the ESVS 2024 clinical practice guidelines on popliteal artery aneurysms).

#### knee-l-popliteal-artery-end
- Problem type: other
- Severity: low
- What is wrong: "It then passes under the fibrous arch of soleus" describes the artery after it has ended. It is the posterior tibial artery (and the start of the anterior tibial) that runs deep to the soleal arch.
- Suggested fix: "...dividing into the anterior and posterior tibial arteries. The posterior tibial artery then passes deep to the tendinous arch of soleus."

#### knee-n-mcl
- Problem type: unclear
- Severity: low
- What is wrong: The expected name "Medial collateral ligament of knee" is longer than an examiner would ask for. "Medial collateral ligament", "tibial collateral ligament" and "MCL" should all be accepted.
- Suggested fix: Make sure the answer matcher accepts those synonyms (and likewise for similar NAME IT items).

Total flagged: 13 of 52

### What was done

knee-c-knee-dislocation | fixed | removed markedIds (popliteal artery no longer marked before answering); still lit after answering
knee-f-iliotibial-tract | fixed | prompt no longer says "rubs"; explanation gives friction as the older view and compression of tissue deep to the tract as the current one; source now Fairclough et al., J Anat 2006
knee-c-meniscal-zone | fixed | replaced the "radial tear" distractor with "Tear at the junction of the middle and inner thirds" so all four choices are zones
knee-c-popliteal-aneurysm | fixed | prompt now "Which other condition should this patient be screened for?"; source changed to Bailey & Love's Short Practice of Surgery, 28th ed. (Arterial disorders)
knee-l-popliteal-artery-end | fixed | explanation now says the posterior tibial artery passes deep to the tendinous arch of soleus
knee-n-mcl | kept | flag is plainly wrong: the record medial-collateral-ligament already has synonyms "MCL", "medial collateral ligament" and "tibial collateral ligament", and matchSpotTestAnswer accepts synonyms exactly

### Round 2 findings

# left-knee: review round 2

All five revised questions fix the round 1 problems and introduce nothing new:
- knee-f-iliotibial-tract: the friction model is now presented as the older view, with compression of the tissue deep to the tract as the more likely cause. Fairclough 2006 is the right source.
- knee-l-popliteal-artery-end: it now correctly says the posterior tibial artery runs deep to the soleal arch.
- knee-c-knee-dislocation: the artery is no longer marked before answering.
- knee-c-popliteal-aneurysm: the prompt now asks about screening, and Bailey & Love is a suitable source.
- knee-c-meniscal-zone: all four choices are now zones.

Total flagged: 0 of 5

## Region: left-foot

### Round 1 findings

# left-foot: review round 1

#### clin-jones-fifth-mt
- Problem type: contested, other
- Severity: medium
- What is wrong: The explanation says outright that fibularis brevis causes the tuberosity avulsion. This is disputed: several cadaveric and clinical studies blame the lateral cord of the plantar aponeurosis, with fibularis brevis as a contributor. "Via which tendon" with fibularis brevis is still the standard exam answer, but the explanation should not present it as settled. "1.5 cm distal" is also too precise: a Jones fracture is at the metaphyseal-diaphyseal junction (zone 2), roughly 1.5 to 3 cm from the tip. The explanation contains an em dash (U+2014).
- Suggested fix: Replace the em dash with a full stop. Reword to: "Fibularis brevis inserts on the tuberosity (styloid process) of the 5th metatarsal base. Sudden inversion can avulse the tuberosity, traditionally blamed on fibularis brevis, though the lateral cord of the plantar aponeurosis also contributes. This is distinct from a true Jones fracture at the metaphyseal-diaphyseal junction, a vascular watershed."

#### foot-f-plantar-aponeurosis
- Problem type: contested
- Severity: low
- What is wrong: The prompt says "inflamed calcaneal origin", but current teaching describes plantar fasciitis as a degenerative enthesopathy ("plantar fasciosis") with little inflammation.
- Suggested fix: Prompt: "Tap the structure whose degenerate calcaneal origin causes sharp heel pain on the first steps of the morning." Alternatively, keep "plantar fasciitis" by name and add a clause to the explanation saying it is mainly degenerative rather than inflammatory.

#### foot-f-third-layer
- Problem type: 3D mismatch
- Severity: low
- What is wrong: Opponens digiti minimi of foot is an accepted tap but does not light up after answering. A user who taps it is told they are right, then sees it left out of the reveal. The explanation also treats it as an inconstant slip.
- Suggested fix: Add "Opponens digiti minimi of foot" to the lit-up parts, or drop it from the accepted taps and from the explanation.

#### foot-f-medial-plantar
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The prompt asks for a muscle supplied entirely by the medial plantar nerve, and lumbricals are rightly left out of the accepted taps. But "Lumbricals of foot" lights up as one part with the correct answers, which suggests all four lumbricals belong to the medial plantar nerve. Only the first does; the lateral three are lateral plantar.
- Suggested fix: Remove "Lumbricals of foot" from the lit-up parts. The explanation already covers the first lumbrical.

#### foot-l-adductor-hallucis-nerve
- Problem type: wrong
- Severity: low
- What is wrong: "as are the interossei" is too broad. The interossei of the fourth intermetatarsal space (the fourth dorsal and third plantar) are usually supplied by the superficial branch of the lateral plantar nerve, not the deep branch.
- Suggested fix: Change it to "as are most of the interossei (those of the fourth space come from the superficial branch)."

#### foot-l-long-plantar
- Problem type: unclear, 3D mismatch
- Severity: low
- What is wrong: The highlighted part is the combined "Long and short plantar ligaments", yet the prompt says "the highlighted ligament", and only the long plantar ligament roofs the fibularis longus groove. In the explanation, "Both help support the lateral longitudinal arch" has no clear referent, because only the long ligament has been mentioned.
- Suggested fix: Prompt: "The longer, more superficial of the highlighted ligaments converts the groove on the cuboid into a tunnel for which tendon?" Explanation: "...Together with the short plantar (plantar calcaneocuboid) ligament, it supports the lateral longitudinal arch."

#### foot-c-ottawa
- Problem type: other
- Severity: low
- What is wrong: The Ottawa foot rules are a clinical decision rule from Stiell et al. (1992), and Moore's Clinically Oriented Anatomy is unlikely to cover them. The answer itself is correct.
- Suggested fix: Cite Stiell IG et al., JAMA 1993 (Ottawa ankle rules), or the NICE/RCEM guidance, instead of Moore's.

Total flagged: 7 of 50

### What was done

clin-jones-fifth-mt | kept (not in left-foot.json) | Built-in question in quizEngine.ts; left to the coordinator as instructed.
foot-f-plantar-aponeurosis | fixed | Prompt now says "degenerate calcaneal origin"; explanation notes plantar fasciitis is mainly degenerative, not inflammatory.
foot-f-third-layer | fixed | Added opponens-digiti-minimi-foot to highlightIds so the accepted tap also lights up.
foot-f-medial-plantar | fixed | Removed lumbricals-foot from highlightIds; explanation still covers the first lumbrical.
foot-l-adductor-hallucis-nerve | fixed | Explanation now says "most of the interossei (those of the fourth space come from the superficial branch)".
foot-l-long-plantar | fixed | Prompt now asks about "the longer, more superficial of the highlighted ligaments"; explanation names the short plantar ligament as its partner in supporting the lateral arch.
foot-c-ottawa | fixed | Source changed from Moore's to Stiell IG et al., JAMA 1993 (Ottawa ankle and foot rules).
foot-c-ottawa (round 2) | fixed | Explanation now gives the full weight-bearing criterion: cannot bear weight (four steps) both immediately after the injury and in the emergency department. Vignette now says she walked straight after the injury and can walk four steps in the department.

### Round 2 findings

# left-foot: review round 2

All six round-1 problems in this packet are fixed: the plantar fasciitis wording, the opponens digiti minimi reveal, the lumbricals reveal, the fourth-space interossei, the long plantar ligament prompt and the Ottawa source. No em dashes. One small new point:

#### foot-c-ottawa
- Problem type: other
- Severity: low
- What is wrong: The explanation shortens the weight-bearing criterion to "cannot bear weight for four steps". The rule says the patient cannot bear weight both immediately after the injury and in the emergency department (four steps). The answer and the vignette are correct.
- Suggested fix: "...or if the patient cannot bear weight (four steps) both immediately after the injury and in the emergency department."

Total flagged: 1 of 6

## Region: head-neck

### Round 1 findings

# head-neck review, round 1

#### find-cn11-scm
- Problem type: multiple answers, unclear
- Severity: low
- What is wrong: "Click the neck muscle supplied by CN XI" fits trapezius as well as sternocleidomastoid, and trapezius has a large cervical part. The context ("pierces this muscle") is what narrows it to SCM, so a learner who taps trapezius after reading only the prompt gets marked wrong.
- Suggested fix: Put the discriminator in the prompt: "Click the neck muscle that CN XI pierces before it crosses the posterior triangle."

#### find-thyroid-gland
- Problem type: other
- Severity: low
- What is wrong: It is the isthmus that overlies tracheal rings 2 to 4. The lobes extend from the oblique line of the thyroid cartilage down to about the 5th or 6th ring.
- Suggested fix: "Click the endocrine gland whose isthmus overlies tracheal rings 2–4..."

#### name-internal-jugular-vein
- Problem type: other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014). The content is correct.
- Suggested fix: "Internal jugular vein: continuation of the sigmoid sinus..."

#### name-parotid-gland
- Problem type: other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014). The content is correct (CN VII, then retromandibular vein, then ECA from superficial to deep; secretomotor via CN IX).
- Suggested fix: "Parotid gland: pierced by..."

#### link-lateral-rectus
- Problem type: other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014) in "(CN VI — "LR6")". The content is correct.
- Suggested fix: "(CN VI, "LR6")".

#### clin-cn11-biopsy
- Problem type: 3D mismatch
- Severity: medium
- What is wrong: The explanation says the injury paralyses trapezius, but trapezius is not lit up. Sternocleidomastoid is lit up instead, and it is spared in a posterior triangle injury because the nerve has already left SCM. A learner may conclude that SCM produces the drooping shoulder and scapular winging.
- Suggested fix: Light up Trapezius in place of Sternocleidomastoid (keep the CN XI nerve lit).

#### clin-thyroid-rln
- Problem type: other
- Severity: low
- What is wrong: The source is Wikipedia, which is a weak citation for an MRCS-level airway question when every other item cites Gray's, Last's or Moore's. The anatomy itself is correct.
- Suggested fix: Cite Last's Anatomy, 12th ed. (Head and neck: larynx / thyroid gland).

#### hn-f-subclavian-divider
- Problem type: other
- Severity: low
- What is wrong: The explanation says the brachial plexus "trunks" emerge between scalenus anterior and medius. Standard teaching is that the roots (ventral rami) pass through this interval and form the trunks there or just lateral to it. The part lit up is also "Brachial plexus roots", so the explanation does not match it.
- Suggested fix: "...the subclavian artery and the roots of the brachial plexus emerge between it and scalenus medius."

#### hn-f-surgical-airway
- Problem type: multiple answers
- Severity: medium
- What is wrong: Conus elasticus is accepted as a correct tap, but most of it (its lateral parts deep to cricothyroid, rising to the vocal ligaments) is not where you would cut. Only the median cricothyroid ligament, its thickened anterior part, is the correct answer. Accepting any tap on the conus rewards a tap on its lateral or upper part.
- Suggested fix: Accept only Median cricothyroid ligament. If the model has no separate median ligament mesh, keep Conus elasticus but restrict the tap region to its anterior midline, or reword the prompt so it asks for the region rather than "the membrane you would cut".

#### hn-n-vocal-folds
- Problem type: unclear
- Severity: medium
- What is wrong: The expected name is "Vocal cords", but examiners and the explanation itself ("Vocal folds (true cords)") use "vocal folds". A trainee who types "vocal folds" or "true vocal cords" must not be marked wrong.
- Suggested fix: Make "Vocal folds" the expected name, and accept "vocal cords", "true vocal cords" and "true vocal folds" as synonyms.

#### hn-n-omohyoid
- Problem type: unclear
- Severity: low
- What is wrong: The wording implies that the intermediate tendon divides the posterior triangle. In fact the inferior belly crosses the posterior triangle and divides it into occipital and supraclavicular (omoclavicular) triangles, and the intermediate tendon lies deep to SCM over the IJV, outside the posterior triangle.
- Suggested fix: "Its intermediate tendon crosses the internal jugular vein, and its inferior belly divides the posterior triangle into two smaller triangles."

#### hn-l-scalenus-anterior-phrenic
- Problem type: 3D mismatch
- Severity: high
- What is wrong: The keyed answer is the phrenic nerve, but the phrenic nerve is not lit up after answering. The long thoracic nerve, a distractor, is lit up instead, so the model points at the wrong nerve on the front of scalenus anterior and teaches the opposite of the answer.
- Suggested fix: Light up Phrenic nerve (and drop Long thoracic nerve from the lit parts, or keep it only if it is clearly labelled as the distractor). If the model has no phrenic nerve mesh, drop the question.

#### hn-c-external-laryngeal
- Problem type: unclear
- Severity: low
- What is wrong: Marking cricothyroid before answering largely gives the answer away, because cricothyroid is the one muscle the external laryngeal nerve supplies. The vignette (high notes, normal fold movement) should be the clue.
- Suggested fix: Mark the Thyroid gland (upper pole) instead, or mark nothing before answering, and keep Cricothyroid in the lit-up parts.

#### hn-c-marginal-mandibular
- Problem type: debatable
- Severity: low
- What is wrong: Injury to the cervical branch (platysma) can also weaken depression of the lower lip ("pseudo-marginal mandibular palsy"). Surgeons tell the two apart by whether the patient can still evert the lower lip and show the lower teeth, and the vignette does not give that clue. The keyed answer stands for an exam, but a picky examiner could raise this.
- Suggested fix: Add a discriminator such as "and cannot evert the lower lip to show the lower teeth", or note the pseudo-palsy in the explanation.

#### hn-c-forehead-sparing
- Problem type: unclear
- Severity: medium
- What is wrong: Occipitofrontalis is highlighted before answering, which points straight at the keyed answer ("Weakness of the forehead").
- Suggested fix: Mark nothing, or mark the Facial nerve (CN VII), before answering, and leave Occipitofrontalis in the lit-up parts only.

Total flagged: 15 of 52

### What was done

hn-f-subclavian-divider | fixed | Explanation now says the roots of the brachial plexus, not the trunks, emerge between scalenus anterior and medius (matches the lit "Brachial plexus roots").
hn-f-surgical-airway | fixed | targetIds now only cricothyroid-ligament (it has its own mesh); conus-elasticus stays lit after answering but is no longer a correct tap.
hn-n-vocal-folds | kept | Flag premise is wrong: the record already lists "vocal folds", "true vocal cords", "vocal cord" and "vocal ligament" as synonyms, so typing "vocal folds" is accepted by matchSpotTestAnswer. One gap: "true vocal folds" is not matched, since the matcher only accepts input that is a substring of a name or synonym. Fixing that means adding the synonym to the vocal-folds record in head-neck-structures.json, which is outside my file (coordinator).
hn-n-omohyoid | fixed | clinicalContext now says the intermediate tendon crosses the IJV and the inferior belly divides the posterior triangle.
hn-l-scalenus-anterior-phrenic | dropped | The model has no phrenic nerve record or mesh, so the answer cannot be lit. A rework (roots between the scalenes) would duplicate hn-f-subclavian-divider.
hn-c-external-laryngeal | fixed | markedIds changed from cricothyroid to thyroid-gland. Cricothyroid stays in highlightIds and targetIds.
hn-c-marginal-mandibular | fixed | Vignette adds "cannot evert that side of the lower lip to show the lower teeth"; explanation notes that cervical branch (platysma) injury can mimic it.
hn-c-forehead-sparing | fixed | markedIds changed from occipitofrontalis to facial-nerve. Occipitofrontalis stays lit after answering.

### Round 2 findings

# head-neck review, round 2

All six revised questions fix the round 1 problems, and the revisions introduce no new errors. No em dashes found.

Total flagged: 0 of 6

## Region: brain

### Round 1 findings

# Brain: reviewer round 1

#### name-pituitary-gland
- Problem type: other, unclear
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014). The context says the gland sits "immediately beneath" the optic chiasm, but the diaphragma sellae and the suprasellar cistern separate them, often by several millimetres. That gap is why only a macroadenoma with suprasellar extension reaches the chiasm.
- Suggested fix: Replace the em dash with a full stop or colon. Reword the context to "Sits in the sella turcica, below the diaphragma sellae and the optic chiasm."

#### name-circle-of-willis
- Problem type: other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014).
- Suggested fix: Replace it with a full stop, e.g. "...posterior communicating arteries). It is the classic site of saccular berry aneurysms." Make sure "Circle of Willis" and "cerebral arterial circle" are accepted without the bracketed text.

#### name-brainstem
- Problem type: other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014). Also, the "Rule of 4s" as written (III–IV midbrain) leaves out its usual first four (I–IV above the pons). The context's "origin of III–XII" glosses over the fact that the spinal part of XI arises from the cervical cord.
- Suggested fix: Replace the em dash. Write "Rule of 4s: I–IV above the pons (III–IV from the midbrain), V–VIII pons, IX–XII medulla." Optionally add "(spinal root of XI from the upper cervical cord)".

#### clin-pcom-cn3
- Problem type: unclear, debatable
- Severity: medium
- What is wrong: Each choice carries a bracketed annotation, and the keyed one ("Compresses superficial parasympathetic fibres of CN III") restates the prompt's fixed dilated pupil, so it gives the answer away. The prompt also states the whole clinical answer ("painful CN III palsy with a fixed dilated pupil"), which makes the vignette redundant. The anterior communicating annotation ("Compresses optic chiasm") is not classic teaching. AComm aneurysms usually present with subarachnoid haemorrhage. Chiasmal or optic nerve compression is more typical of ophthalmic or superior hypophyseal ICA aneurysms.
- Suggested fix: Remove the bracketed annotations from the choices, or show them only after answering. Reword the prompt to "An aneurysm at which site best explains these signs?" Change the AComm rationale to "usually presents with SAH; rarely compresses the chiasm".

#### brain-f-optic-canal
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The internal carotid artery is lit up as a stand-in for the ophthalmic artery. A learner may take this to mean the ICA itself passes through the optic canal.
- Suggested fix: Light up the optic nerve only. Alternatively, add to the explanation that the ophthalmic artery is the ICA's first intracranial branch, arising just as the ICA leaves the cavernous sinus.

#### brain-n-olfactory
- Problem type: 3D mismatch, unclear
- Severity: medium
- What is wrong: The true olfactory nerve is a set of fine filaments, about 20 bundles, in the cribriform plate. A 3D "olfactory nerve" mesh normally shows the olfactory bulb and tract. An examiner pointing at that structure would expect "olfactory bulb" or "olfactory tract", and an answer of only "olfactory nerve" could be marked wrong. The same applies to brain-f-cribriform if the mesh is the bulb and tract.
- Suggested fix: Accept "olfactory bulb", "olfactory tract" and "CN I" as correct names. Add a sentence saying the visible structure is the bulb and tract, with the nerve filaments below it in the cribriform plate.

#### brain-n-dural-sinuses
- Problem type: unclear
- Severity: low
- What is wrong: The context ("venous channels between the two layers of dura") is nearly the definition of the expected name, so it gives the answer away.
- Suggested fix: Use a less direct clue, e.g. "Thrombosis here can present with headache, papilloedema and seizures."

#### brain-l-pituitary-approach
- Problem type: unclear
- Severity: low
- What is wrong: "Reaches it without opening the cranial cavity" is not quite right. The sellar floor and the dura are opened, and the pituitary fossa is intracranial. The true advantage is that the approach avoids a craniotomy and brain retraction.
- Suggested fix: Write "...so a transsphenoidal approach reaches it without a craniotomy or brain retraction."

#### brain-c-aca-stroke
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The middle cerebral artery is lit up after answering. In this question it is the distractor territory, while the keyed artery (ACA) appears only within the combined Circle of Willis part. A learner could link the wrong vessel to leg weakness.
- Suggested fix: Light up the Circle of Willis only, or an ACA part if one exists. Remove the middle cerebral artery.

#### brain-c-acom-aneurysm
- Problem type: contested
- Severity: low
- What is wrong: The anterior communicating artery is the commonest site among ruptured aneurysms. However, large unruptured series (e.g. ISUIA) put the internal carotid and posterior communicating region, or the MCA, ahead of it. Overall, AComm and PComm are close (about 30–35% each). The prompt asks a general question that the SAH vignette does not narrow.
- Suggested fix: Reword the prompt to "At which site do ruptured saccular (berry) aneurysms most commonly arise?" Add "in most series of ruptured aneurysms" to the explanation.

Total flagged: 10 of 51

### What was done

brain-f-optic-canal | fixed | highlightIds now optic nerve only; explanation says the ophthalmic artery is the first intracranial branch of the ICA
brain-n-olfactory | fixed | prompt now "Name the highlighted cranial nerve." so "olfactory nerve" is the expected answer; explanation says the visible part is the bulb and tract, with ~20 filament bundles in the cribriform plate. Typing "olfactory" already matches. Adding synonyms "olfactory bulb" and "olfactory tract" needs a change to the structure record, outside brain.json (not done)
brain-n-dural-sinuses | fixed | clinicalContext replaced with "Thrombosis here can present with headache, papilloedema and seizures."
brain-l-pituitary-approach | fixed | explanation now says "without a craniotomy or brain retraction" instead of "without opening the cranial cavity"
brain-c-aca-stroke | fixed | highlightIds now circle-of-willis only (MCA removed)
brain-c-acom-aneurysm | fixed | prompt now asks about ruptured aneurysms; explanation says "in most series of ruptured aneurysms" and that PCom is close behind
name-pituitary-gland | not mine | built-in question in quizEngine.ts, left to the coordinator
name-circle-of-willis | not mine | built-in question in quizEngine.ts, left to the coordinator
name-brainstem | not mine | built-in question in quizEngine.ts, left to the coordinator
clin-pcom-cn3 | not mine | built-in question in quizEngine.ts, left to the coordinator
brain-f-optic-canal | fixed (round 2) | explanation now says the ophthalmic artery lies inferolateral to the nerve in the canal and is usually the first ICA branch after the cavernous sinus

### Round 2 findings

# brain: reviewer round 2

brain-n-dural-sinuses, brain-l-pituitary-approach, brain-c-aca-stroke and brain-c-acom-aneurysm: the round 1 problems are fixed and nothing new is wrong.

#### brain-f-optic-canal
- Problem type: other
- Severity: low
- What is wrong: The 3D mismatch is fixed: only the optic nerve lights up now. The new explanation calls the ophthalmic artery "the first intracranial branch of the internal carotid", but this is loose. The cavernous ICA already gives the meningohypophyseal and inferolateral trunks, which are intracranial. Standard teaching is the first branch of the ICA after it leaves the cavernous sinus, or the first branch of its supraclinoid (cerebral) part. Also, in the canal the artery lies inferolateral to the nerve, not simply below it.
- Suggested fix: "...with the ophthalmic artery (the first branch of the internal carotid after it leaves the cavernous sinus) inferolateral to it."

#### brain-n-olfactory
- Problem type: unclear
- Severity: low
- What is wrong: The explanation now says correctly that the visible part is the olfactory bulb and tract. However, the packet shows only "Olfactory nerve (CN I)" as the expected answer. Nothing shows that "olfactory bulb", "olfactory tract" or "CN I" are accepted, and those are the names an examiner pointing at this mesh would expect.
- Suggested fix: Make sure the answer check accepts "olfactory bulb", "olfactory tract", "olfactory nerve" and "CN I".

Total flagged: 2 of 6

## Region: thorax

### Round 1 findings

# Thorax review, round 1

#### name-aortic-arch
- Problem type: unclear, 3D mismatch, other
- Severity: medium
- What is wrong: The expected typed name is the mesh label "Aortic arch & thoracic aorta", which no examiner would expect anyone to type; a spot-test answer of "aortic arch" (or "descending thoracic aorta") should be accepted. The context and explanation describe only the arch, while the highlighted part also includes the descending thoracic aorta. The explanation contains an em dash (U+2014).
- Suggested fix: Accept "aortic arch", "arch of aorta", "thoracic aorta" and "aorta" as answers; say in the prompt that the whole thoracic aorta is highlighted, or word the context to cover the arch and descending aorta; replace the em dash, e.g. "The aortic arch gives off the brachiocephalic trunk, left common carotid and left subclavian arteries."

#### name-superior-vena-cava
- Problem type: other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014). The content is correct.
- Suggested fix: "The superior vena cava (SVC) is formed by the union of the right and left brachiocephalic veins."

#### clin-chest-drain-van
- Problem type: unclear, wrong
- Severity: medium
- What is wrong: Each choice carries a bracketed rationale ("Avoids subcostal VAN", "Endangers ...") that gives the answer away. The distractor "posterior subscapular triangle (Endangers long thoracic nerve)" is anatomically muddled: the long thoracic nerve lies on serratus anterior in the mid-axillary line, inside the safe triangle, not in a posterior subscapular triangle. Lighting up the sternum is irrelevant to a lateral chest drain.
- Suggested fix: Remove the bracketed rationales from all choices (move the teaching to the explanation). Replace the fourth distractor with something accurate, e.g. "Midway between the two ribs". Light up intercostal nerves, intercostal muscles and ribs, not the sternum.

#### clin-aortic-rln
- Problem type: unclear
- Severity: medium
- What is wrong: The prompt says "left apical/hilar lung tumour" but the vignette puts the mass in the aortopulmonary window. An apical tumour causes Pancoast/Horner features, not left RLN palsy, so "apical" is misleading. The bracketed rationales in every choice give the answer away.
- Suggested fix: Prompt: "Compression of which nerve explains the hoarseness?" Drop "apical". Remove the bracketed rationales from the choices.

#### thx-f-thoracic-duct
- Problem type: wrong, unclear
- Severity: medium
- What is wrong: "Drains everything except the right upper quadrant of the body" is loose and misleading, as "right upper quadrant" normally means the abdominal RUQ, which the duct does drain. The right lymphatic duct drains the right side of the head and neck, right upper limb and right side of the thorax. The prompt also leaves out the left head, neck and upper limb, so it reads as a complete list when it is not.
- Suggested fix: Explanation: "It drains all of the body except the right side of the head and neck, the right upper limb and the right side of the thorax, which drain to the right lymphatic duct." Prompt: "...from the lower limbs, abdomen, left thorax, left upper limb and left side of the head and neck...", or "the largest lymphatic vessel in the body".

#### thx-f-sympathetic-trunk
- Problem type: contested
- Severity: low
- What is wrong: "Dividing it at the level of the second and third ribs relieves palmar sweating" is stated as settled. Current consensus (STS 2011 expert consensus) favours interrupting at R3 or R3/R4 for palmar hyperhidrosis to reduce compensatory sweating; R2 is mainly for facial sweating and blushing.
- Suggested fix: "Interrupting it over the third (and fourth) ribs relieves palmar sweating; higher levels (R2) cause more compensatory sweating."

#### thx-f-carina
- Problem type: multiple answers
- Severity: medium
- What is wrong: "The structure that divides at about the level of the sternal angle" also fits the pulmonary trunk, which many texts and revision guides place at the same plane (about T4/T5 to T5/T6, under the arch). A student who taps the pulmonary trunk has a defensible case.
- Suggested fix: "Tap the airway that bifurcates at about the level of the sternal angle," or accept the pulmonary trunk as well.

#### thx-l-caval-opening
- Problem type: 3D mismatch
- Severity: low
- What is wrong: After answering, the thoracic duct (a distractor) and the oesophagus light up, but neither the IVC nor the phrenic nerve does. The lit-up distractor may suggest that it is the answer.
- Suggested fix: Light up only the diaphragm (plus IVC or phrenic nerve meshes if they exist), not the thoracic duct or oesophagus.

#### thx-l-thoracic-duct-end
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The superior vena cava lights up after answering although it is a distractor ("Superior vena cava") and not where the duct ends.
- Suggested fix: Light up the thoracic duct with the left internal jugular and subclavian veins if available; otherwise light up only the duct.

#### thx-c-pda-ligation
- Problem type: unclear
- Severity: low
- What is wrong: The prompt asks "Which nerve", but one choice, "Thoracic duct", is not a nerve, so the choices are not parallel and it is an obvious throwaway.
- Suggested fix: Replace "Thoracic duct" with "Left vagus nerve (trunk above the RLN origin)" or "Left greater splanchnic nerve".

#### thx-c-pericardiocentesis
- Problem type: contested
- Severity: medium
- What is wrong: The vignette is penetrating trauma with tamponade. Current ATLS (10th ed.) teaching is that the definitive treatment of traumatic tamponade is surgical (thoracotomy or sternotomy); needle pericardiocentesis is at most a temporising step when surgery is unavailable. In non-trauma practice, echo-guided puncture (often apical or parasternal) has largely replaced the blind subxiphoid approach. Asking for "the standard approach" in a stab-wound setting teaches out-of-date management.
- Suggested fix: Change the vignette to a non-traumatic effusion (e.g. malignant effusion with tamponade, no echo available). Or keep the trauma scenario, note in the explanation that definitive management is surgical, and frame the question as the anatomical landmark route only.

#### thx-c-parasternal-nodes
- Problem type: unclear
- Severity: low
- What is wrong: "Not removed in an axillary clearance" rules out the axillary distractor in the prompt and gives the answer away. Supraclavicular nodes are also not removed by axillary clearance, which muddies the logic.
- Suggested fix: Prompt: "Apart from the axillary nodes, which nodes commonly receive lymph from this part of the breast?" Replace the axillary distractor with "Apical axillary nodes" or "Contralateral axillary nodes".

Total flagged: 12 of 51

### What was done

thx-f-thoracic-duct | fixed | Prompt now "the largest lymphatic vessel in the body"; explanation names the right lymphatic duct territory (right head and neck, right upper limb, right thorax) instead of "right upper quadrant".
thx-f-sympathetic-trunk | fixed | Explanation now says palmar sweating is usually treated by interrupting it over the 3rd (and 4th) ribs, and that higher levels cause more compensatory sweating.
thx-f-carina | fixed | Prompt now asks for the airway that bifurcates at the sternal angle, so the pulmonary trunk no longer fits.
thx-l-caval-opening | fixed | Only the diaphragm lights up after answering (no IVC or phrenic mesh in the region); thoracic duct and oesophagus removed.
thx-l-thoracic-duct-end | fixed | Only the thoracic duct lights up (no IJV or subclavian vein in the region); SVC and oesophagus removed.
thx-c-pda-ligation | fixed | "Thoracic duct" distractor replaced with "Left greater splanchnic nerve", so all choices are nerves.
thx-c-pericardiocentesis | fixed | Vignette changed from a stab wound to a malignant effusion with no ultrasound available; prompt asks which landmark route avoids the pleura and internal thoracic artery; explanation notes echo guidance is preferred where available.
thx-c-parasternal-nodes | fixed | Prompt now "Apart from the axillary nodes, which nodes commonly receive lymph directly..."; the axillary distractor is now "Contralateral axillary nodes".
name-aortic-arch | not mine | Built-in question in quizEngine.ts; left to coordinator.
name-superior-vena-cava | not mine | Built-in; left to coordinator.
clin-chest-drain-van | not mine | Built-in; left to coordinator.
clin-aortic-rln | not mine | Built-in; left to coordinator.
thx-c-pericardiocentesis | fixed (round 2) | Diagnosis is now clinical and radiological (low-voltage ECG with electrical alternans, globular heart on chest X-ray) with no ultrasound available, so the vignette no longer contradicts itself.
thx-c-parasternal-nodes | fixed (round 2) | "Tracheobronchial nodes" distractor replaced with "Posterior mediastinal nodes", so no lit-up part is a distractor; explanation notes that the lit-up group also contains the tracheobronchial nodes, which drain the lungs.

### Round 2 findings

# thorax: review round 2

The round-1 problems in these eight questions are fixed: the thoracic duct drainage wording and prompt, the R3/R4 sympathectomy levels, the carina prompt (now "airway"), the lit-up distractors for the caval opening and the end of the duct, the non-parallel PDA choice, the trauma framing of pericardiocentesis, and the axillary give-away in the parasternal nodes prompt. No em dashes. Two new points:

#### thx-c-pericardiocentesis
- Problem type: unclear
- Severity: medium
- What is wrong: The vignette says "a bedside test confirms a large pericardial effusion" but also that "no ultrasound guidance is available". At the bedside, only echocardiography confirms an effusion, so a careful reader sees a contradiction: if echo was done, echo guidance was available. The anatomy and the keyed answer are correct.
- Suggested fix: Make the diagnosis clinical or radiological without echo, e.g. "Her ECG shows low voltages with electrical alternans and a chest X-ray shows a large globular heart. No ultrasound is available." Or say "A bedside echo confirms a large effusion, but no one is available to perform echo-guided drainage."

#### thx-c-parasternal-nodes
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The lit-up part is the combined mesh "Tracheobronchial & parasternal nodes", so after answering the distractor "Tracheobronchial nodes" lights up alongside the keyed answer. A user who picked tracheobronchial may think they were partly right.
- Suggested fix: If a separate parasternal mesh exists, light up only that. Otherwise add to the explanation: "Only the parasternal nodes in the lit-up group (along the internal thoracic vessels) are relevant; the tracheobronchial nodes drain the lungs, not the breast."

Total flagged: 2 of 8

## Region: abdomen-pelvis

### Round 1 findings

# abdomen-pelvis: round 1 review

#### find-spleen
- Problem type: contested
- Severity: medium
- What is wrong: The prompt says the spleen is "most commonly injured in blunt abdominal trauma" as settled fact. This is the traditional (ATLS-era) teaching, but several CT-era trauma series put the liver level with or ahead of the spleen. An examiner could dispute the superlative.
- Suggested fix: Reword to "one of the solid organs most often injured in blunt abdominal trauma", or base the prompt on a fact that is not disputed (e.g. "lies deep to left ribs 9 to 11, its long axis along the 10th rib").

#### name-abdominal-aorta
- Problem type: other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014): "Abdominal aorta — >90% ...".
- Suggested fix: "Abdominal aorta: over 90% of abdominal aortic aneurysms are infrarenal."

#### name-pancreas
- Problem type: other, unclear
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014). It also misstates Courvoisier's law. The law is about a palpable, non-tender gallbladder in a jaundiced patient, which makes gallstones unlikely. It is not a law of "painless obstructive jaundice".
- Suggested fix: "Pancreas: a head tumour compresses the intrapancreatic bile duct, giving painless obstructive jaundice; a palpable gallbladder in that setting is unlikely to be due to stones (Courvoisier's law)."

#### name-urinary-bladder
- Problem type: wrong, other
- Severity: medium
- What is wrong: The context says the "full extraperitoneal dome rises above the pubic symphysis". The dome (superior surface) is covered by peritoneum. As the bladder fills it strips the peritoneum off the anterior abdominal wall, so the part above the symphysis that is safe to puncture is the extraperitoneal anterior (anteroinferior) wall, not the dome. The explanation also contains an em dash (U+2014).
- Suggested fix: Context: "When full, its extraperitoneal anterior wall rises above the pubic symphysis, peeling peritoneum off the abdominal wall, which allows safe suprapubic catheterisation." Replace the em dash with a colon.

#### name-kidney
- Problem type: unclear, other
- Severity: low
- What is wrong: The explanation contains an em dash (U+2014). Brödel's line is described as an "avascular lateral plane", but it lies about 1 cm posterior to the lateral convex border, between the anterior and posterior segmental territories. The expected answer "Kidney & renal pelvis" is a model part label; an examiner would accept "kidney", so make sure the answer check does too.
- Suggested fix: "Kidney: supplied by segmental end-arteries, with a relatively avascular plane (Brödel's line) just posterior to the lateral border." Accept "kidney" as a correct answer.

#### link-testis-lymph
- Problem type: 3D mismatch, roots/variants
- Severity: low
- What is wrong: The testis drains to the lateral aortic (para-aortic) nodes, but the part that lights up is "Inguinal & pre-aortic lymph nodes", which suggests the pre-aortic group. "Develops retroperitoneally at L2" is also loose: the gonad forms on the posterior abdominal wall at about T10 to L1, and L1/L2 is where its artery arises and its lymph drains.
- Suggested fix: Prompt: "Because the highlighted testis develops on the posterior abdominal wall and descends, taking its vessels with it, where do its primary lymphatics drain?" Add a note in the explanation that the target nodes are para-aortic (lateral aortic), not pre-aortic, or use a para-aortic part if the model has one.

#### clin-post-duodenal-ulcer
- Problem type: unclear
- Severity: medium
- What is wrong: The bracketed hints in the choices give the answer away. The keyed choice reads "(Descends directly behind D1)", which is the question itself, and the distractor hints ("Arises at L3 for hindgut", "Crosses anterior to D3") rule them out. The choice text is also not parallel because only the key has an origin note.
- Suggested fix: Strip the bracketed hints and use plain, parallel choices: "Gastroduodenal artery", "Superior mesenteric artery", "Left gastric artery", "Right gastroepiploic artery" (or "Splenic artery"). Use the plausible distractors rather than the IMA.

#### clin-lichtenstein-nerve
- Problem type: unclear
- Severity: low
- What is wrong: The bracketed location hints give the answer away. The keyed choice reads "(Anterior surface of spermatic cord exiting superficial ring)", which matches the vignette, and the distractors (pudendal, obturator, femoral) do not travel through the operative field. The question tests no real discrimination.
- Suggested fix: Remove the hints and use nerves that are actually in the field as distractors: "Ilioinguinal nerve", "Iliohypogastric nerve", "Genital branch of genitofemoral nerve", "Lateral cutaneous nerve of thigh".

#### abd-n-sma
- Problem type: other
- Severity: low
- What is wrong: The context says an SMA embolus causes ischaemia "from the jejunum to the proximal transverse colon". That is the full SMA territory. Emboli usually lodge 3 to 10 cm beyond the origin, just distal to the middle colic artery, and so typically spare the proximal jejunum and transverse colon, as abd-c-sma-embolus correctly states. The two items are inconsistent.
- Suggested fix: "Arises from the aorta at about L1 and supplies the midgut, from the distal duodenum to the proximal two thirds of the transverse colon."

#### abd-n-hepatic-ducts
- Problem type: unclear, 3D mismatch
- Severity: medium
- What is wrong: The context describes one duct ("Below, it is joined by the duct from the gallbladder"), which is the common hepatic duct, but the expected answer is the plural part label "Hepatic ducts". An examiner would expect "common hepatic duct", and a student who types that may be marked wrong.
- Suggested fix: Accept "common hepatic duct", "hepatic duct" and "hepatic ducts". Alternatively, reword the context to cover the whole marked part: "The right and left ducts unite at the porta hepatis to form a single duct, which is joined below by the duct from the gallbladder."

#### abd-l-conjoint-tendon
- Problem type: contested
- Severity: low
- What is wrong: The conjoint tendon is presented as a constant structure. Dissection studies find a true fused tendon in only a minority of people. More often the lowest fibres of internal oblique and transversus insert separately, or transversus forms the main reinforcement as the falx inguinalis. MRCS still teaches the classic version, so the key is acceptable.
- Suggested fix: Keep the key and add to the explanation: "A distinct fused tendon is present in only a minority of people; often the two muscles insert separately."

Total flagged: 11 of 54

### What was done

abd-n-sma | fixed | clinicalContext now describes the SMA territory (distal duodenum to proximal two thirds of transverse colon) instead of implying an embolus infarcts the whole territory; consistent with abd-c-sma-embolus.
abd-n-hepatic-ducts | fixed | clinicalContext reworded to cover the whole marked part (right and left ducts uniting to form the common hepatic duct). Answer check already accepts "common hepatic duct", "hepatic duct" and "hepatic ducts" (record synonyms and name substring).
abd-l-conjoint-tendon | fixed | Key kept; explanation now notes a distinct fused tendon is present in only a minority of people and the muscles often insert separately (replaced the deep-ring sentence).
find-spleen, name-abdominal-aorta, name-pancreas, name-urinary-bladder, name-kidney, link-testis-lymph, clin-post-duodenal-ulcer, clin-lichtenstein-nerve | not mine | Built-in questions, not in abdomen-pelvis.json; left to the coordinator.

### Round 2 findings

# abdomen-pelvis: reviewer round 2

abd-n-sma: fixed. The context now gives the full SMA territory and no longer conflicts with abd-c-sma-embolus.
abd-l-conjoint-tendon: fixed. The variability caveat has been added and nothing new is wrong.

#### abd-n-hepatic-ducts
- Problem type: unclear
- Severity: medium
- What is wrong: The context was reworded as suggested, but it still ends on one duct, "a single duct, which is joined below by the duct from the gallbladder". That is the common hepatic duct, which is what a student will type. The packet shows only "Hepatic ducts" as the expected answer. Nothing shows that "common hepatic duct" (or "hepatic duct") is accepted, which was the main fix asked for in round 1.
- Suggested fix: Make sure the answer check accepts "common hepatic duct", "hepatic duct" and "hepatic ducts". If it cannot, end the context at the junction, e.g. "The right and left ducts draining the liver unite at the porta hepatis."

Total flagged: 1 of 3

## Region: pelvis-perineum

### Round 1 findings

# pelvis-perineum: review round 1

#### clin-pudendal-block
- Problem type: unclear
- Severity: medium
- What is wrong: Each choice has a note in brackets. The keyed choice's note, "Pudendal nerve hooks around spine into Alcock canal", tells the user the answer if it is shown, while the distractors' notes just describe other landmarks. The choices are also not parallel: only the keyed one adds a second structure, "(sacrospinous ligament)".
- Suggested fix: Remove the bracketed notes from all choices (or show them only after answering), and make the keyed choice read just "Ischial spine".

#### pp-f-puborectalis
- Problem type: 3D mismatch, other
- Severity: medium
- What is wrong: The model part is labelled "Pubo-analis (puborectalis)", but in Terminologia Anatomica 2 pubo-analis and puborectalis are separate parts of levator ani. Pubo-analis is the fibres that insert into the anal canal between the sphincters; puborectalis is the sling behind the anorectal junction. The question describes the sling, so this label tells trainees that two different muscles are the same. The same label appears in pp-n-levator-ani, pp-l-tendinous-arch and pp-c-fistula-puborectalis.
- Suggested fix: Rename the part's display label to "Puborectalis" if the mesh is the sling. If the mesh really is pubo-analis, do not use it as the answer for puborectalis questions.

#### pp-n-levator-ani
- Problem type: unclear
- Severity: medium
- What is wrong: The expected typed answer is "Levator ani & external anal sphincter", but the context and explanation are only about levator ani. An examiner would accept "levator ani", and a user who types that may be marked wrong.
- Suggested fix: Accept "levator ani" (and "pelvic diaphragm" if aliases are allowed) as correct, and show the combined part name only in the feedback.

#### pp-n-testis
- Problem type: unclear
- Severity: medium
- What is wrong: The expected typed answer is "Testis & vas deferens", but the context (torsion) is only about the testis. "Testis" is the answer an examiner would expect and must count as correct.
- Suggested fix: Accept "testis" (and "testicle") as correct, and show the combined part name only in the feedback.

#### pp-l-sacrospinous-coccygeus
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The keyed answer is coccygeus, but the part lit up after answering is "Levator ani & external anal sphincter". Coccygeus is not part of levator ani, so this lights up the wrong muscle.
- Suggested fix: Light up a coccygeus part if the model has one. If not, light up only the sacrospinous ligament and say in the explanation that coccygeus is not shown.

#### pp-l-prostate-vertebral-veins
- Problem type: unclear
- Severity: low
- What is wrong: The prompt asks "Which veins", but one distractor is the thoracic duct, which is a lymph vessel, not a vein. The choices are not parallel and that distractor can be ruled out on wording alone.
- Suggested fix: Replace "Thoracic duct" with a vein, e.g. "Internal iliac vein to inferior vena cava (systemic route via the lungs)" or "Inferior mesenteric vein".

#### pp-l-tendinous-arch
- Problem type: multiple answers, debatable
- Severity: medium
- What is wrong: Gray's describes pubococcygeus as arising from the back of the pubis and also from the anterior part of the tendinous arch (obturator fascia). That makes "Pubococcygeus" partly defensible. The explanation's statement that pubococcygeus arises from the pubis only is too absolute.
- Suggested fix: Change the prompt to "Which part of levator ani arises mainly from the posterior part of the highlighted fascial thickening and the ischial spine?" Change the explanation to say pubococcygeus arises from the pubis and the anterior part of the arch.

#### pp-c-ureter-sigmoid
- Problem type: unclear
- Severity: low
- What is wrong: The parts marked before answering (ureter and common iliac artery) point straight to the keyed choice, the common iliac bifurcation. No distractor involves the common iliac artery.
- Suggested fix: Mark only the ureter before answering, and light up the iliac arteries afterwards (as now).

#### pp-c-pelvic-fracture-urethra
- Problem type: contested
- Severity: medium
- What is wrong: The classic teaching that the prostate is sheared off the membranous urethra at the prostatic apex is stated as settled. Modern urological and imaging evidence (EAU and AUA trauma guidance) puts most pelvic fracture urethral injuries at the bulbomembranous junction. That is the distal end of the membranous urethra, not just below the prostatic apex, which makes the "Bulbar urethra" distractor partly defensible.
- Suggested fix: Change the keyed choice to "Posterior (membranous) urethra" without "just below the prostatic apex". Add to the explanation: "the tear is usually at the bulbomembranous junction". Reword the bulbar distractor as "Bulbar (anterior) urethra, as in a straddle injury", so it is clearly the anterior urethra.

#### pp-c-pudendal-neuralgia
- Problem type: unclear
- Severity: low
- What is wrong: The parts marked before answering include both the sacrospinous and sacrotuberous ligaments, which are exactly the structures in the keyed choice. That gives the answer away.
- Suggested fix: Mark only the pudendal nerve before answering, and light up the ligaments afterwards.

#### pp-c-obturator-hernia
- Problem type: unclear
- Severity: low
- What is wrong: The obturator membrane is marked before answering, and the keyed choice is the only one that mentions it ("Obturator canal, above the obturator membrane"). That gives the answer away.
- Suggested fix: Mark nothing (or the hip bone) before answering. Shorten the keyed choice to "Obturator canal", and light up the obturator membrane afterwards.

Total flagged: 11 of 50

### What was done

clin-pudendal-block | n/a | Built-in question, not in pelvis-perineum.json; left for the coordinator.
pp-f-puborectalis | dropped | The record `puborectalis` is labelled "Pubo-analis (puborectalis)". I cannot confirm whether the mesh is the sling or pubo-analis, so no question now uses that record as an answer or highlight. The record label needs a fix outside my file.
pp-n-levator-ani | fixed | Removed the `puborectalis` record from highlightIds (label issue). Answer matching was already fine: "levator ani" is a 4+ character substring of the name and latinName, and "pelvic floor" is a synonym, so a typed "levator ani" is accepted.
pp-n-testis | kept | Flag is plainly wrong on matching: "testis" is a substring of the name "Testis & vas deferens", and "testicle" is a listed synonym, so both are accepted. The combined name only shows in feedback.
pp-l-sacrospinous-coccygeus | fixed | highlightIds is now only the sacrospinous ligament. The explanation says coccygeus is not shown.
pp-l-prostate-vertebral-veins | fixed | Replaced the "Thoracic duct" distractor with "Inferior mesenteric vein".
pp-l-tendinous-arch | fixed | Prompt now asks which part arises mainly from the posterior part of the arch and the ischial spine. The explanation says pubococcygeus arises from the pubis and the anterior arch. Removed the `puborectalis` record from highlights.
pp-c-ureter-sigmoid | fixed | Only the ureter is marked before answering. The iliac arteries still light up afterwards.
pp-c-pelvic-fracture-urethra | fixed | Keyed choice is now "Posterior (membranous) urethra". The bulbar distractor reads "Bulbar (anterior) urethra, as in a straddle injury". The explanation notes the tear is usually at the bulbomembranous junction.
pp-c-pudendal-neuralgia | fixed | Only the pudendal nerve is marked before answering. The ligaments light up afterwards.
pp-c-obturator-hernia | fixed | Marked part is now the hip bone, not the obturator membrane. Keyed choice shortened to "Obturator canal". The membrane still lights up afterwards.
pp-c-fistula-puborectalis | fixed (knock-on, not flagged) | The reviewer named it under the puborectalis label issue. targetIds, marked and highlight now use levator-ani (the record that includes the external anal sphincter), not the `puborectalis` record. The correct choice id is now the slug `puborectalis-ring`.
pp-c-pelvic-fracture-urethra | fixed (round 2) | Explanation rewritten so it no longer contradicts itself: the prostate and membranous urethra are pulled up together, and the urethra usually tears at the bulbomembranous junction (reviewer's suggested text).

### Round 2 findings

# pelvis-perineum review, round 2

#### pp-n-levator-ani
- Problem type: unclear
- Severity: medium
- What is wrong: The round 1 problem is not visibly fixed. The expected typed answer is still "Levator ani & external anal sphincter". The explanation now leads with "Levator ani", but nothing in the packet shows that typing "levator ani" alone (or "pelvic diaphragm") is accepted. If the engine accepts it as an alias, this is resolved. If not, a correct answer is still marked wrong.
- Suggested fix: Make "Levator ani" the expected answer, or add "levator ani" as an accepted synonym. Show the combined part name only in the feedback.

#### pp-c-pelvic-fracture-urethra
- Problem type: contested, unclear
- Severity: medium
- What is wrong: The keyed choice is now correct, but the revised explanation contradicts itself. Its first sentence says the prostate is "torn upwards from the fixed membranous urethra", which puts the tear at the prostatomembranous junction. Its second sentence says the tear is usually at the bulbomembranous junction. Current teaching is that the prostate and membranous urethra are displaced upwards together, and the urethra usually tears at or just below the bulbomembranous junction.
- Suggested fix: "With pelvic ring disruption, the prostate and membranous urethra are pulled upwards with the bladder, so the prostate rides high. The urethra usually tears at the bulbomembranous junction. Isolated bulbar injuries follow straddle falls."

Total flagged: 2 of 9

## Region: back-spine

### Round 1 findings

# back-spine review, round 1

#### name-spinal-cord-tracts
- Problem type: unclear, other
- Severity: medium
- What is wrong: The expected name "Spinal cord white-matter tracts" is not a single spot-test structure, and an examiner would accept "white matter of the spinal cord", "spinal cord" or a named tract/funiculus, so the typed answer is hard to match. The context lists the tracts, which partly gives the answer away. The explanation contains an em dash (U+2014).
- Suggested fix: Accept "spinal cord", "white matter" and "spinal cord white matter" as synonyms (or mark a named funiculus instead). Change the context to a function-free description (e.g. "Peripheral region of the cord surrounding the grey matter"). Replace the em dash with a full stop: "Spinal cord white-matter tracts. Hemisection causes...".

#### name-erector-spinae
- Problem type: unclear, other
- Severity: low
- What is wrong: The context names iliocostalis, longissimus and spinalis, so it hands over the answer for a spot test. The explanation contains an em dash (U+2014).
- Suggested fix: Context: "Deep paravertebral extensor column lying in the groove beside the spinous processes, supplied by posterior rami." Accept "erector spinae" or "sacrospinalis" without the parenthesis. Explanation: "Erector spinae is the primary extensor of the vertebral column."

#### clin-cauda-equina
- Problem type: unclear, other
- Severity: medium
- What is wrong: The choices are not parallel: the keyed answer carries a long two-part parenthesis about disc level and the conus, which flags it, and the distractors (iliohypogastric, genitofemoral, meralgia) are unilateral sensory neuropathies that no candidate would choose for bilateral sciatica with retention. The explanation contains an em dash (U+2014). "L2–S5" also leaves out the coccygeal root.
- Suggested fix: Use parallel, plausible choices without parentheses, for example "Cauda equina compression", "Conus medullaris compression", "Bilateral L5 foraminal stenosis", "Lumbosacral plexopathy". Replace the em dash with a full stop ("...reduced anal tone. It is a neurosurgical emergency.").

#### clin-brown-sequard
- Problem type: unclear, debatable
- Severity: medium
- What is wrong: The prompt restates the finding pattern and each choice carries a parenthetical description of its own deficits, so the question answers itself. Also, an acute stab wound would usually cause flaccid weakness at first (spinal shock), not spastic weakness. Spasticity develops days to weeks later.
- Suggested fix: Prompt: "Which spinal cord lesion best explains these findings?" Remove the parentheses from all choices. Change "spastic leg weakness" to "leg weakness" or put the examination "three weeks later".

#### back-f-supraspinous
- Problem type: multiple answers
- Severity: medium
- What is wrong: The prompt describes the supraspinous ligament as continuing above C7 as the ligamentum nuchae, and the nuchal ligament also joins the cervical spinous processes. A user who taps the nuchal ligament has tapped a correct structure, but that tap is rejected because only "Interspinous and supraspinous ligaments" is accepted.
- Suggested fix: Add "Nuchal ligament" to accepted taps, or limit the prompt to the thoracolumbar spine ("in the lumbar region") so the nuchal ligament is clearly excluded.

#### back-f-transversospinalis
- Problem type: multiple answers
- Severity: medium
- What is wrong: Semispinalis capitis belongs to the transversospinalis group (semispinalis capitis, cervicis and thoracis), but it is not among the accepted taps, although the explanation names "semispinalis" without restriction. It is probably in the model, because another question says to hide semispinalis. Semispinalis capitis inserts on the occipital bone, not on spinous processes, so the prompt's wording also does not fit the whole group.
- Suggested fix: Add "Semispinalis capitis" to accepted taps and reword the prompt to "Tap a muscle of the transversospinalis group, the deep layer running upward and medially from transverse processes." Alternatively, state in the prompt that semispinalis capitis is excluded.

#### back-f-serratus-posterior
- Problem type: contested
- Severity: low
- What is wrong: The prompt labels the intermediate layer "(respiratory)" as settled fact. The respiratory role of the serratus posterior muscles is doubtful: Vilensky et al. (2001) and Moore's suggest a mainly proprioceptive role.
- Suggested fix: Drop "(respiratory)" from the prompt, or add to the explanation: "Traditionally described as respiratory, although this role is now doubted."

#### back-f-erector-spinae-parts
- Problem type: 3D mismatch
- Severity: low
- What is wrong: "Longissimus cervicis" is an accepted tap but does not light up after answering, unlike the other accepted parts. The explanation says each column has "cervical or capitis parts", which could be read as iliocostalis having a capitis part. It does not.
- Suggested fix: Add Longissimus cervicis to the lit-up list. Reword as "iliocostalis has lumborum, thoracis and cervicis parts; longissimus and spinalis also have capitis parts."

#### back-n-cauda-equina
- Problem type: other
- Severity: low
- What is wrong: "Lumbar puncture below the conus is safe" overstates it. Radicular irritation and root injury still occur. The point is that the free-floating roots are much less vulnerable than the cord.
- Suggested fix: "...so lumbar puncture below the conus avoids the cord and rarely injures the roots."

#### back-n-levator-scapulae
- Problem type: other
- Severity: low
- What is wrong: The part of levator scapulae in the floor of the posterior triangle is covered by investing fascia, not by trapezius. Only its lower part, near the superior angle, is deep to trapezius. "Lies in the floor of the posterior triangle, deep to trapezius" mixes the two.
- Suggested fix: "It forms part of the floor of the posterior triangle, and its lower end passes deep to trapezius to reach the superior angle."

#### back-l-oci-gon
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The keyed answer, the greater occipital nerve, is not among the parts that light up after answering, so the user never sees the structure being taught.
- Suggested fix: Add the greater occipital nerve to the lit-up list if the model has it. If not, leave it as is.

#### back-l-atlas-vertebral-artery
- Problem type: 3D mismatch
- Severity: low
- What is wrong: The keyed answer, the vertebral artery, is not among the parts that light up, so the groove relationship the question teaches is not shown.
- Suggested fix: Add the vertebral artery (V3 segment) to the lit-up list if the model has it.

#### back-l-multifidus-medial-branch
- Problem type: other
- Severity: low
- What is wrong: In the lumbar spine the posterior ramus has three branches (Bogduk): the intermediate branch supplies longissimus and the lateral branch supplies iliocostalis. "The lateral branches supply iliocostalis and longissimus" is a simplification that a pain or spinal examiner may challenge.
- Suggested fix: "The intermediate and lateral branches supply longissimus and iliocostalis."

#### back-c-accessory-nerve
- Problem type: unclear
- Severity: low
- What is wrong: Two weeks after the nerve injury, visible wasting is unlikely to be established. The vignette describes weakness, so "wasted" does not fit the timeline.
- Suggested fix: Change the prompt to "Which muscle is most likely to be denervated?", or set the vignette "three months after" the biopsy.

Total flagged: 14 of 51

### What was done

back-f-supraspinous | fixed | prompt limited to thoracic and lumbar vertebrae so the nuchal ligament is not a correct tap; nuchae continuation moved to explanation
back-f-transversospinalis | fixed | prompt reworded to "deep layer running upward and medially from transverse processes"; explanation lists semispinalis capitis and notes it is not shown in this region (it is not in the region's shown list, so it cannot be added as a target)
back-f-serratus-posterior | fixed | dropped "(respiratory)" from prompt; explanation notes the respiratory role is now doubted
back-f-erector-spinae-parts | fixed | added longissimus-cervicis to highlightIds; explanation now says iliocostalis has lumborum/thoracis/cervicis parts, longissimus and spinalis also capitis parts
back-n-cauda-equina | fixed | explanation now says LP below the conus avoids the cord and rarely injures the roots
back-n-levator-scapulae | fixed | explanation: part of floor of posterior triangle, lower end passes deep to trapezius to the superior angle
back-l-oci-gon | kept | greater occipital nerve is not a part in the model or the region's shown list, so it cannot be highlighted (reviewer: leave as is if absent)
back-l-atlas-vertebral-artery | kept | vertebral artery is not in the region's shown list, so it cannot be highlighted (reviewer: leave as is if absent)
back-l-multifidus-medial-branch | fixed | explanation: intermediate and lateral branches supply longissimus and iliocostalis
back-c-accessory-nerve | fixed | vignette set three months after the biopsy so wasting fits the timeline
name-spinal-cord-tracts, name-erector-spinae, clin-cauda-equina, clin-brown-sequard | not mine | built-in questions in quizEngine.ts, left to coordinator
back-f-erector-spinae-parts | fixed (round 2) | split comma splice into two sentences: "...spinalis medially. Iliocostalis has..."

### Round 2 findings

# back-spine review, round 2

All eight revised questions fix the problems raised in round 1. One new minor problem was found.

#### back-f-erector-spinae-parts
- Problem type: other
- Severity: low (minor wording)
- What is wrong: The revised explanation has a comma splice with a capital letter after the comma: "...spinalis medially, Iliocostalis has lumborum...". The facts are now correct: iliocostalis has no capitis part, and longissimus cervicis is now lit up.
- Suggested fix: "...longissimus in the middle and spinalis medially. Iliocostalis has lumborum, thoracis and cervicis parts; longissimus and spinalis also have capitis parts."

Total flagged: 1 of 8

## Built-in questions

### Round 1 findings
(listed under each region above)

### What was done

#### Built-in question fixes (src/lib/quizEngine.ts)

GLOBAL sublabels | fixed | The clinical loop now builds choices as { id, label, correct }, so no built-in clinical question shows a sublabel. `sublabel` is optional in the clinicalCases type; rewritten choices no longer have one. Teaching that lived only in a keyed sublabel moved into the explanation where it mattered (radial-shaft, mcl-valgus, meniscus-locked, chest-drain-van, aortic-rln, cauda-equina, brown-sequard). clin-radial-shaft had two choices both labelled "Radial nerve" that differed only by sublabel, so its labels now give the site. Its prompt still says "nerve and level". clin-mcn-latarjet and clin-scaphoid-avn prompts asked for a site or a reason that only the sublabels gave, so they now ask only "which nerve" / "which bone".
GLOBAL em dashes | fixed | Removed every em dash from built-in question text in quizEngine.ts (spot hints and explanations for abdominal-aorta, pancreas, pituitary, circle of Willis, brainstem, urinary bladder and kidney as well as the flagged ones; the cauda-equina and jones explanations; link prompts and labels). Also changed one code comment. `grep —` now finds none in quizEngine.ts.
GLOBAL 3D | fixed | Unflagged built-ins that lit parts not shown in their region: link-axillary-lymph (pectoralis-minor removed), clin-ltn-axilla (serratus-anterior removed), clin-bakers-cyst (gastrocnemius -> gastrocnemius-bursae), clin-cauda-equina (urinary-bladder and pudendal-nerve removed), clin-jones-fifth-mt (fibularis-brevis -> fibularis-sheaths). I checked every built-in with a throwaway isShownIn test, which I then deleted. All are clean now.
name-spinal-cord-tracts | fixed | Hint is now "Peripheral region of the cord surrounding the grey matter." Removed the em dash from the explanation. Added synonyms. "white matter" was already accepted as a substring of the name.
name-erector-spinae | fixed | The hint no longer names the three columns. Explanation: "Erector spinae is the primary extensor of the vertebral column." Added the synonyms "erector spinae" and "sacrospinalis".
clin-cauda-equina | fixed | Choices are now Cauda equina compression / Conus medullaris compression / Bilateral L5 foraminal stenosis / Lumbosacral plexopathy. Removed the em dash. The explanation gives the disc level below the conus (usually L1/L2) and the roots as L2 to the coccygeal root. Removed the bladder and pudendal highlights, which were not shown in back-spine. Id and subregions are unchanged.
clin-brown-sequard | fixed | Prompt: "Which spinal cord lesion best explains these findings?" Choices have no parentheses, and Brown–Séquard is named only in the explanation. "spastic leg weakness" is now "leg weakness". The explanation adds the distractor teaching and the note on spinal shock (flaccid first, spastic later).
find-cn11-scm | fixed | Prompt: "Click the neck muscle that the spinal accessory nerve (CN XI) pierces before it crosses the posterior triangle." The context no longer repeats this. Only SCM has an innervated_by link to CN XI, so it is the only accepted tap.
find-thyroid-gland | fixed | The prompt now says "whose isthmus overlies tracheal rings 2–4".
name-internal-jugular-vein | fixed | Em dash -> colon. Split into two sentences.
name-parotid-gland | fixed | Em dash -> colon. Split into two sentences.
link-lateral-rectus | fixed | (CN VI — "LR6") -> (CN VI, "LR6").
clin-cn11-biopsy | fixed | Trapezius is not shown in head-neck, so it cannot be lit. Highlights are now accessory-nerve and levator-scapulae, not SCM. The explanation says SCM is spared and trapezius is paralysed.
clin-thyroid-rln | fixed | Added a per-case `source` override: "Last's Anatomy, 12th ed. (Head and neck: larynx and thyroid gland)". "SOLE" -> "only".
clin-jones-fifth-mt | fixed | Prompt: "Forced inversion can avulse the tuberosity at the base of the 5th metatarsal. Which tendon inserts there?" The explanation is the reviewer's wording (the role of fibularis brevis is contested and the plantar aponeurosis contributes; a Jones fracture is at the metaphyseal-diaphyseal junction; no "1.5 cm"). Removed the em dash. Now lights fibularis-sheaths in place of fibularis-brevis, which is not shown in left-foot.
clin-quadriceps-tendon | fixed | Sublabels removed by the global change. The explanation already holds the teaching.
clin-acl-tear | fixed | Sublabels removed by the global change. The explanation already names the Lachman test.
clin-pcl-dashboard | fixed | Sublabels removed by the global change.
clin-mcl-valgus | fixed | Choices are now plain pairs: "LCL; lateral meniscus", "MCL; medial meniscus" (correct), "MCL; lateral meniscus", "MCL; anterior cruciate ligament". This replaces the absurd "ACL attached to the patella". Tenderness is now "over the medial side of the knee, worst at the medial femoral epicondyle". The explanation adds that the LCL is separate from the lateral meniscus.
clin-bakers-cyst | fixed | Sublabels removed by the global change. Foucher's sign is already in the explanation. Gastrocnemius was not shown in left-knee, so it now lights gastrocnemius-bursae.
clin-prepatellar-bursitis | fixed | Sublabels removed by the global change.
clin-meniscus-locked | fixed | Sublabels removed. "Loose body from osteochondritis dissecans" replaces the LCL distractor. The explanation says why the history points to the meniscus and why a patellar ligament rupture does not block passive extension.
find-femoral-muscle | fixed | Kept iliopsoas as an accepted tap: it comes from the innervated_by data, and iliacus does get the femoral nerve. "thigh muscle" is now "muscle". The explanation adds that psoas major, shown with iliacus as iliopsoas, is supplied directly by the anterior rami of L1 to L3.
find-deep-fibular-muscle | fixed | Dropped the root values from the prompt.
name-great-saphenous-vein | fixed | Hint: "Ascends just anterior to the medial malleolus beside the saphenous nerve." Em dash -> colon.
name-sciatic-nerve | fixed | Em dash removed. Now says it "usually divides" at the popliteal apex and can divide anywhere from the pelvis down. The hint says "usually emerging inferior to piriformis".
name-popliteal-artery | fixed | Em dash -> colon.
name-talus | fixed | "...the calcaneus below and the navicular in front."
name-calcaneus | fixed | Böhler's angle; thoracolumbar burst fractures. Em dash removed.
name-patellar-ligament | fixed | Em dash -> colon. "patellar tendon" was already a synonym, so nothing was added. Corrected the misleading "// Pelvis & perineum" code comment to "// Knee".
link-quadriceps-femoris | fixed | "sole" -> "principal".
clin-pudendal-block | fixed | The keyed label is now "Ischial spine". Sublabels removed by the global change. The explanation already covers the sacrospinous ligament and Alcock canal.
name-aortic-arch | fixed | The hint now covers the arch and the descending thoracic aorta. Explanation: "Aortic arch and descending thoracic aorta. The aortic arch gives off..." Em dash removed. Added synonyms. The bare word "aorta" is already accepted as a substring of the name, and I did not add it as a synonym because search weights synonyms and it would push the arch above the abdominal aorta.
name-superior-vena-cava | fixed | Reviewer's sentence; em dash removed.
clin-chest-drain-van | fixed | Choices are now: just above the upper border of the rib below (correct) / just below the lower border of the rib above / midway between the two ribs / 1 cm from the edge of the sternum. The muddled subscapular-triangle distractor is gone. Prompt reworded. Lights intercostal-nerves, intercostal-muscles and intercostal-membranes, not the sternum. No ribs record apart from first-rib is shown in thorax. The explanation covers VAN, the collateral branches and the internal thoracic artery.
clin-aortic-rln | fixed | Prompt: "Compression of which nerve explains the hoarseness?" ("apical" is gone). Choices have no parentheses ("Thoracic sympathetic trunk"). recurrent-laryngeal-nerve is replaced by vagus-nerve in highlightIds. The explanation adds the aortopulmonary window and the distractor teaching.
find-suprascapular-muscle | fixed | Context: "Entrapment at the suprascapular notch weakens both supraspinatus and infraspinatus. A paralabral cyst at the spinoglenoid notch affects infraspinatus alone." The word "posterior" is gone.
name-axillary-nodes-level-1 | fixed | Explanation rewritten without the em dash. Added synonyms. The record name "Axillary lymph nodes — Level I", which is used as the marked and lit label, still has an em dash. Rule 4 forbids renaming records, so that needs a separate decision.
find-pin-muscle | fixed | Added: "ECRB and supinator are usually supplied by the deep branch at or before supinator, so they may be spared in arcade of Frohse compression."
link-abductor-pollicis-brevis | fixed | "...which supplies the thenar muscles. It is tested by palmar abduction of the thumb." Removed "LOAF" and the em dash.
name-biceps-brachii | fixed | "Anterior arm. Note the two proximal heads."
name-scaphoid | fixed | Reviewer's wording, as two sentences.
link-axillary-lymph | fixed | Prompt: "Efferents from the highlighted level I axillary nodes drain next into which nodal group?" Keyed label: "Level II (central) axillary nodes". The marked and lit part labels are the record names, which still contain em dashes; renaming records is out of scope. Removed the pectoralis-minor highlight because it is not shown in upper-limb.
SYNONYM aortic-arch | added | "aortic arch", "arch of aorta", "thoracic aorta" (thorax-structures.json)
SYNONYM axillary-nodes-level-1 | added | "level I axillary nodes", "level I axillary lymph nodes", "level 1 axillary lymph nodes", "axillary nodes level I", "axillary nodes level 1", "low axillary nodes". "Level 1 axillary nodes" already existed. (upper-limb-vessels-lymph.json)
SYNONYM spinal-cord-tracts | added | "spinal cord", "spinal cord white matter", "white matter of the spinal cord" (brain-spine-structures.json)
SYNONYM erector-spinae | added | "erector spinae", "sacrospinalis" (new synonyms array; brain-spine-structures.json)
SYNONYM common-fibular-nerve | added | "common fibular nerve". "common peroneal nerve" already existed. (lower-limb-structures.json)
SYNONYM knee-capsule | added | "knee capsule" (new synonyms array; lower-limb-structures.json)
SYNONYM vocal-folds | added | "true vocal folds" (head-neck-structures.json)
SYNONYM patellar-ligament | none | "patellar tendon" already existed.

#### Batch 2 (abdomen-pelvis, brain)
GLOBAL sublabel dead data | fixed | Deleted all 67 sublabel strings from the clinicalCases data and removed `sublabel` from that list's type. The loop passes `c.choices` straight through again. No built-in question has a sublabel.
find-spleen | fixed | The prompt now says "one of the organs most often injured in blunt abdominal trauma".
name-abdominal-aorta | fixed | The em dash was already removed in batch 1 ("Abdominal aorta: more than 90%...").
name-pancreas | fixed | Courvoisier's law is now stated correctly: a palpable gallbladder in a jaundiced patient is unlikely to be due to stones. The em dash was already gone.
name-urinary-bladder | fixed | The hint now says the extraperitoneal anterior wall rises above the symphysis and peels the peritoneum off the abdominal wall, replacing "extraperitoneal dome". The em dash was already gone.
name-kidney | fixed | Explanation: "Kidney: supplied by segmental end-arteries, with a relatively avascular plane (Brödel's line) just posterior to the lateral border." "kidney" is already accepted, because it appears inside the name "Kidney & renal pelvis" (checked).
link-testis-lymph | fixed | The prompt is the reviewer's wording, replacing "develops retroperitoneally at L2". The target and lit part change from inguinal-nodes ("Inguinal & pre-aortic lymph nodes") to abdominal-aorta, because the model has no para-aortic node part. The explanation says the nodes are para-aortic (lateral aortic) beside the aorta at about L1/L2, not the pre-aortic group.
clin-post-duodenal-ulcer | fixed | Choices are plain and parallel: Gastroduodenal / Superior mesenteric / Left gastric / Splenic artery. The giveaway parenthesis is gone, and the IMA is replaced by the splenic artery. The explanation adds the left gastric and splenic erosion teaching.
clin-lichtenstein-nerve | fixed | Distractors are now nerves in the operative field: Iliohypogastric, Genital branch of genitofemoral, and Lateral cutaneous nerve of thigh, replacing pudendal, obturator and femoral. Root values are removed from the labels. The explanation says why each distractor does not fit the scrotal plus medial thigh distribution.
name-pituitary-gland | fixed | Hint: "Sits in the sella turcica, below the diaphragma sellae and the optic chiasm." The explanation now specifies a macroadenoma with suprasellar extension and says "usually" transsphenoidal. The em dash was already gone.
name-circle-of-willis | fixed | The em dash is now a full stop. "Circle of Willis" is already accepted as part of the name. Added the synonym "cerebral arterial circle".
name-brainstem | fixed | Rule of 4s: I–IV above the pons (III–IV from the midbrain), V–VIII pons, IX–XII medulla. The hint notes that the spinal root of XI arises from the upper cervical cord. The em dash was already gone.
clin-pcom-cn3 | fixed | Prompt: "An aneurysm at which site best explains these signs?" Choices are plain, with the "(Circle of Willis)" giveaway gone. The explanation says an AComm aneurysm usually presents with SAH and rarely compresses the chiasm, and adds the MCA and PICA teaching.
SYNONYM olfactory-nerve | added | "olfactory bulb", "olfactory tract" (head-neck-structures.json). No other record uses these words, so search ranking is unaffected.
SYNONYM circle-of-willis | added | "cerebral arterial circle" (brain-spine-structures.json)

#### Round 2
clin-cn11-biopsy | fixed | Trapezius is not shown in head-neck, so it cannot be lit. Removed levator scapulae, which could mislead, so only accessory-nerve is lit now. The explanation now opens with the answer, CN XI, which is lit. It says injury paralyses trapezius, causing the drooping shoulder and winging, and that trapezius is not shown in this head and neck view.
clin-aortic-rln | fixed | recurrent-laryngeal-nerve is not shown in thorax, so it cannot be lit. Removed left-lung, which suggested a lung lesion. Highlights are aortic-arch and vagus-nerve. The explanation now opens by saying the answer, the left recurrent laryngeal nerve, is not shown in this thorax view, so the vagus and the aortic arch are lit instead.
link-hesselbach-artery | fixed | The prompt no longer gives "direct hernias medial to" away. It is now "Which vessel, highlighted, forms the lateral border of the inguinal (Hesselbach) triangle?" The distractors are now local vessels: deep circumflex iliac artery, superficial epigastric artery, and obliterated umbilical artery (medial umbilical ligament). The explanation says where each one runs.
link-left-ventricle-coronary | fixed | Choices are now LAD, Circumflex branch of LCA, RCA, and Posterior interventricular (PDA) artery. The internal thoracic artery and pulmonary trunk are gone. The explanation adds the circumflex and PDA territories.
clin-scaphoid-avn | fixed | The explanation now opens by saying why: snuffbox and axial thumb tenderness after a fall on an outstretched hand point to the scaphoid, the most commonly fractured carpal bone, and the other three bones do not lie in the snuffbox. The AVN sentence follows unchanged.
clin-pcom-cn3 | fixed | The MCA and PICA teaching is replaced with "MCA and PICA aneurysms usually present with subarachnoid haemorrhage. They do not cause an isolated third nerve palsy."

### Round 2 findings

#### [head-neck] clin-cn11-biopsy
- Problem type: 3D mismatch
- Severity: medium
- What is wrong: The first-round problem is only half fixed. Sternocleidomastoid has been removed from the lit-up parts, but trapezius, the muscle the explanation says is paralysed, is still not lit. Levator scapulae was lit instead. It is only the bed the nerve crosses, and it is not affected by a CN XI injury, so a learner may link it to the drooping shoulder and scapular winging.
- Suggested fix: Light up Trapezius with the Spinal accessory nerve (CN XI). Keep Levator scapulae only if it is shown as a landmark, and add a line saying it is the floor the nerve crosses and is not weakened.

#### [thorax] clin-aortic-rln
- Problem type: 3D mismatch
- Severity: medium
- What is wrong: The keyed answer is the left recurrent laryngeal nerve, but the lit-up parts are the aortic arch, the vagus nerve and the left lung. The answer itself is not lit. The model has a "Recurrent laryngeal nerve" part, which clin-thyroid-rln and find-thyroid-gland light up. Lighting the left lung also suggests a lung lesion, which is the "apical tumour" idea that was removed from the prompt.
- Suggested fix: Light up Recurrent laryngeal nerve, Vagus nerve (CN X) and Aortic arch & thoracic aorta. Drop Left lung.

#### [abdomen-pelvis] link-hesselbach-artery
- Problem type: unclear
- Severity: low
- What is wrong: The vessel is highlighted, and the prompt already says it forms the lateral border of Hesselbach's triangle. The distractors (internal iliac artery, inferior mesenteric artery, coeliac trunk) are not in the inguinal region, so the item tests nothing.
- Suggested fix: Use local distractors: "Deep circumflex iliac artery", "Superficial epigastric artery", "Obliterated umbilical artery (medial umbilical ligament)". Or change the prompt to "Direct inguinal hernias emerge on which side of the highlighted vessel?"

#### [thorax] link-left-ventricle-coronary
- Problem type: unclear
- Severity: low
- What is wrong: Two of the distractors are not coronary arteries (internal thoracic artery and pulmonary trunk), so the question comes down to LAD versus RCA. The obvious competing answer for the left ventricle, the circumflex artery, is missing.
- Suggested fix: Use these choices: "Anterior interventricular (LAD) branch of LCA", "Circumflex branch of LCA", "Right coronary artery (RCA)" and "Posterior interventricular (PDA) artery".

#### [upper-limb] clin-scaphoid-avn
- Problem type: other
- Severity: low
- What is wrong: The prompt asks which bone is fractured, but the explanation only covers the AVN complication. It never says why snuffbox tenderness and pain on axial thumb loading point to the scaphoid, or why the lunate, hook of hamate and triquetrum are less likely.
- Suggested fix: Start with: "Snuffbox tenderness and pain on axial loading of the thumb after a FOOSH point to a scaphoid fracture, the most commonly fractured carpal bone." Then keep the AVN sentence.

#### [brain] clin-pcom-cn3
- Problem type: other
- Severity: low
- What is wrong: The distractor rationale mixes aneurysm with infarct. PICA aneurysms usually present with subarachnoid haemorrhage (sometimes with lower cranial nerve signs). Lateral medullary syndrome usually comes from PICA or vertebral artery occlusion, not from an aneurysm. In the same way, contralateral face and arm signs come from an MCA haematoma or infarct, not from the aneurysm itself.
- Suggested fix: "MCA and PICA aneurysms usually present with subarachnoid haemorrhage. They do not cause an isolated third nerve palsy."

Total flagged: 6 of 86

## Follow-up: puborectalis label and citations (22 December 2026)

- The `puborectalis` record's mesh ("Pubo-analis muscle" in Z-Anatomy) was measured from the model file. Each half runs from the back of the pubis, and the halves meet in the midline behind the anal canal, just above the external anal sphincter: the U-shaped puborectalis sling. The record is now labelled "Puborectalis" (Musculus puborectalis). "puboanalis" was removed as a synonym so it is not accepted as a typed answer for puborectalis.
- pp-f-puborectalis is restored. pp-c-fistula-puborectalis now keys the `puborectalis` record. pp-n-levator-ani lights puborectalis after answering and explains that it is a separate part in this model.
- The axillary node records are now "Axillary lymph nodes, level I / level II / level III (apical)", without em dashes.
- Citations were checked on PubMed. Fairclough et al., J Anat 2006;208(3):309-316 (PMID 16533314): the abstract supports fat compression rather than friction. Stiell et al., JAMA 1993;269(9):1127-1132 (PMID 8433468): this is the refinement and validation paper. Both sources now give the full title and PMID.

### Round 3 check (fresh reviewer, 4 questions)

pp-f-puborectalis, pp-l-tendinous-arch and pp-c-fistula-puborectalis: OK.
pp-n-levator-ani: flagged that typed "levator ani" must be accepted. It already is, as part of the record name, so this was closed (same as round 2). The reviewer's optional wording change was made: the context now says the sheet "can be stretched or torn in childbirth".

## AI pre-review (23 December 2026)

At the author's request, one fresh AI reviewer per region read every question and approved only those it was confident in. Approvals are saved in `src/data/quiz/reviews.json` with `"by": "ai"` and show as "Approved by AI" on the review page; the reasons for holding a question are in `src/data/quiz/ai-notes.json` and show on its card. The author's own decisions were never overwritten.

Result: 480 approved by AI, 21 held for the author, plus 15 the author had already approved. Back and spine (51) has no AI decisions: the reviewer would have approved all 51, but auto mode blocked it from saving its result, so those stay "To review".

Held questions are mostly fairness problems (the keyed choice longer or more specific than the rest, or the answer lit before answering), not wrong anatomy. One real error: find-femoral-muscle accepts a tap on "Iliopsoas", but psoas major is not supplied by the femoral nerve. One contradiction: pp-n-levator-ani says the levator ani part includes coccygeus, while pp-l-sacrospinous-coccygeus says coccygeus is not shown.

### Fixes to held questions and back and spine rerun (23 December 2026)

- Back and spine was run again and saved: 50 approved by AI, 1 held (name-spinal-cord-tracts: the explanation did not say what the structure is).
- 21 held questions were rewritten. Choices were evened out so the key no longer stands out by length or detail; parts lit before answering no longer show the answer (foot Lisfranc, Weber/deltoid, fibular retinaculum; varices); hints no longer name the structure (aortic arch, coracoacromial ligament); the testis prompt no longer gives the reasoning; find-femoral-muscle no longer accepts iliopsoas; pp-l-sacrospinous-coccygeus now says coccygeus is part of the levator ani model part; the spinal cord tracts explanation now names the funiculi.
- A fresh AI check approved 19 of the 21. foot-c-lisfranc and thx-l-oesophageal-hiatus were held again for a long keyed choice, then shortened; they were not rechecked and wait for the author.
- brain-l-circle-not-part was not changed: it was held because the lit part's label names some choices, but part names are hidden until after answering. It waits for the author.

Now: 564 of 567 approved (549 by AI, 15 by the author), 3 to review.
