import {
  areMeshesWithin,
  getMeshesForBase,
  getPlaceMeshes,
  getReverseRelations,
  getStructureById,
  isInThisBody,
  isMeshInScope,
  STRUCTURE_RECORDS,
} from './anatomyGraph';
import type {
  AnatomyStructureRecord,
  CuratedRegionId,
  DetailField,
  QuizCategoryFilter,
  QuizModeFilter,
  QuizQuestion,
  QuizRegionFilter,
} from '../types/anatomy';
import { IS_FEMALE } from '../data/body';
import { DATA_QUIZ_QUESTIONS } from '../data/quiz';
import { forFemaleBody } from '../data/quiz/female';
import quizReviews from '../data/quiz/reviews.json';
import femaleReviews from '../data/quiz/female-reviews.json';
import { applyReviews, type QuizReviews } from './quizReview';

function toCategory(type: AnatomyStructureRecord['type']): Exclude<QuizCategoryFilter, 'all'> {
  if (type === 'artery' || type === 'vein') return 'vessel';
  if (type === 'ligament' || type === 'tendon' || type === 'bursa' || type === 'cartilage' || type === 'space') return 'bone';
  return type;
}

const SMALL_REGIONS: CuratedRegionId[] = ['left-hand', 'left-knee', 'left-foot', 'pelvis-perineum', 'brain', 'back-spine'];
const PARENT_REGION: Partial<Record<CuratedRegionId, CuratedRegionId>> = {
  'left-hand': 'upper-limb',
  'left-knee': 'lower-limbs',
  'left-foot': 'lower-limbs',
  'pelvis-perineum': 'abdomen-pelvis',
  brain: 'head-neck',
};

export function isShownIn(id: string, region: CuratedRegionId): boolean {
  const rec = getStructureById(id);
  const meshes = rec ? getPlaceMeshes(rec) : [];
  return meshes.every((base) => getMeshesForBase(base).some((name) => isMeshInScope(name, region)));
}

function isRecordWithin(id: string, region: CuratedRegionId): boolean {
  const rec = getStructureById(id);
  return rec !== null && areMeshesWithin(getPlaceMeshes(rec), region);
}

function isWithin(ids: string[], region: CuratedRegionId): boolean {
  return ids.length > 0 && ids.every((id) => isRecordWithin(id, region));
}

export function buildAllQuizQuestions(): QuizQuestion[] {
  let questions: QuizQuestion[] = [];

  // --- 1. FIND IT (click directly on 3D body) ---
  const addFindItNerve = (
    id: string,
    region: CuratedRegionId,
    nerveId: string,
    prompt: string,
    clinicalContext: string,
    explanation: string,
    exclude: string[] = []
  ) => {
    const supplied = getReverseRelations(nerveId, 'innervated_by').filter(({ sourceRecord }) => !exclude.includes(sourceRecord.id));
    if (supplied.length === 0) return;
    questions.push({
      id,
      region,
      kind: 'find_it',
      category: 'muscle',
      prompt,
      clinicalContext,
      targetIds: supplied.map(({ sourceRecord }) => sourceRecord.id),
      highlightIds: [nerveId, ...supplied.map(({ sourceRecord }) => sourceRecord.id)],
      explanation,
      source: supplied[0].fact.source,
      status: 'draft',
    });
  };

  const addFindItTarget = (
    id: string,
    region: CuratedRegionId,
    targetId: string,
    prompt: string,
    clinicalContext: string,
    highlightIds: string[],
    explanation: string
  ) => {
    const rec = getStructureById(targetId);
    if (!rec) return;
    const refFact = rec.details[0] ?? rec.facts[0];
    questions.push({
      id,
      region,
      kind: 'find_it',
      category: toCategory(rec.type),
      prompt,
      clinicalContext,
      targetIds: [targetId],
      highlightIds,
      explanation,
      source: refFact?.source ?? "Gray's Anatomy, 42nd ed.",
      status: 'draft',
    });
  };

  // Upper limb Find It
  addFindItNerve(
    'find-mcn-muscle',
    'upper-limb',
    'musculocutaneous-nerve',
    'Click a muscle supplied by the musculocutaneous nerve on the 3D limb.',
    'Retraction of the conjoint tendon during anterior shoulder surgery (Latarjet) risks the musculocutaneous nerve (C5–C7).',
    'The musculocutaneous nerve supplies coracobrachialis, biceps brachii, and most of brachialis before continuing as the lateral cutaneous nerve of the forearm.'
  );

  addFindItNerve(
    'find-axillary-muscle',
    'upper-limb',
    'axillary-nerve',
    'Click a muscle supplied by the axillary nerve (C5, C6) on the 3D limb.',
    'Anterior shoulder dislocation or surgical neck fracture of the humerus threatens the axillary nerve in the quadrangular space.',
    'The axillary nerve supplies deltoid and teres minor, plus regimental badge sensation over the lateral shoulder.'
  );

  addFindItTarget(
    'find-brachialis-dual',
    'upper-limb',
    'brachialis',
    'Click the arm flexor that has dual innervation (musculocutaneous main + radial lateral).',
    'An anterior humeral shaft surgical approach splits this muscle longitudinally along its internervous plane.',
    ['brachialis', 'musculocutaneous-nerve', 'radial-nerve'],
    'Brachialis is supplied mainly by the musculocutaneous nerve (C5–C7), from its C5 and C6 fibres. Its small lateral part is usually supplied by the radial nerve (C5–T1), from its C7 fibres.'
  );

  addFindItNerve(
    'find-suprascapular-muscle',
    'upper-limb',
    'suprascapular-nerve',
    'Click a rotator cuff muscle supplied by the suprascapular nerve (C5, C6).',
    'Entrapment at the suprascapular notch weakens both supraspinatus and infraspinatus. A paralabral cyst at the spinoglenoid notch affects infraspinatus alone.',
    'The suprascapular nerve passes beneath the superior transverse scapular ligament to supply supraspinatus and then winds around the spinoglenoid notch to supply infraspinatus.'
  );

  addFindItNerve(
    'find-pin-muscle',
    'upper-limb',
    'posterior-interosseous-nerve',
    'Click a posterior forearm muscle supplied by the posterior interosseous nerve (PIN).',
    'Monteggia fracture-dislocation or arcade of Frohse entrapment causes finger drop without true wrist drop (ECRL spared).',
    'The posterior interosseous nerve supplies supinator, ECRB, EDC, EDM, ECU, APL, EPB, EPL, and extensor indicis with no cutaneous sensory loss. ECRB and supinator are usually supplied by the deep branch at or before supinator, so they may be spared in arcade of Frohse compression.'
  );

  // Lower limb Find It
  addFindItNerve(
    'find-femoral-muscle',
    'lower-limbs',
    'femoral-nerve',
    'Click a muscle supplied by the femoral nerve (L2–L4) on the 3D lower limb.',
    'A retroperitoneal haematoma compressing the femoral nerve abolishes knee extension and the patellar reflex.',
    'The femoral nerve supplies the anterior thigh compartment (quadriceps femoris and sartorius), iliacus and pectineus. Iliopsoas is not accepted here: iliacus gets the femoral nerve, but psoas major, shown with it as one part, is supplied directly by the anterior rami of L1 to L3.',
    ['iliopsoas']
  );

  addFindItTarget(
    'find-patellar-ligament',
    'lower-limbs',
    'patellar-ligament',
    'Click the structure struck to test the knee jerk reflex (L3, L4).',
    'Rupture of this structure lets the patella ride high and abolishes active knee extension.',
    ['patellar-ligament', 'patella', 'tibia', 'quadriceps-femoris'],
    'The patellar ligament joins the apex of the patella to the tibial tuberosity and carries the pull of quadriceps femoris to the tibia.'
  );

  addFindItTarget(
    'find-lateral-collateral',
    'left-knee',
    'lateral-collateral-ligament',
    'Click the ligament that is the main restraint to varus stress at the knee.',
    'It is tested with the knee flexed to 30°. Hide the muscles if they cover it.',
    ['lateral-collateral-ligament', 'femur', 'fibula'],
    'The lateral collateral ligament runs from the lateral epicondyle of the femur to the head of the fibula.'
  );

  addFindItNerve(
    'find-deep-fibular-muscle',
    'lower-limbs',
    'deep-fibular-nerve',
    'Click a muscle supplied by the deep fibular nerve.',
    'Acute anterior leg compartment syndrome after tibial shaft fracture paralyses ankle dorsiflexion and causes 1st web-space numbness.',
    'The deep fibular nerve supplies tibialis anterior, extensor hallucis longus, extensor digitorum longus, and fibularis tertius in the leg, and extensor digitorum brevis and extensor hallucis brevis on the foot.'
  );

  addFindItNerve(
    'find-sup-gluteal-muscle',
    'lower-limbs',
    'superior-gluteal-nerve',
    'Click a hip abductor supplied by the superior gluteal nerve (L4–S1).',
    'Weakness causes a positive Trendelenburg sign with contralateral pelvic drop during single-leg stance.',
    'The superior gluteal nerve exits above piriformis to supply gluteus medius, gluteus minimus, and tensor fasciae latae.'
  );

  // Head & neck Find It
  addFindItNerve(
    'find-cn11-scm',
    'head-neck',
    'accessory-nerve',
    'Click the neck muscle that the spinal accessory nerve (CN XI) pierces before it crosses the posterior triangle.',
    'After leaving this muscle, CN XI crosses the posterior triangle superficially on levator scapulae.',
    'The spinal accessory nerve (CN XI) supplies sternocleidomastoid and trapezius.'
  );

  addFindItTarget(
    'find-thyroid-gland',
    'head-neck',
    'thyroid-gland',
    'Click the endocrine gland whose isthmus overlies tracheal rings 2–4 and whose excision risks the recurrent laryngeal nerve.',
    'Invested in pretracheal fascia so it rises on swallowing.',
    ['thyroid-gland', 'recurrent-laryngeal-nerve', 'parathyroid-glands'],
    'The thyroid gland sits directly anterior to the trachea with the recurrent laryngeal nerve ascending in the tracheo-oesophageal groove behind it.'
  );

  // Thorax Find It
  addFindItTarget(
    'find-diaphragm',
    'thorax',
    'diaphragm',
    'Click the primary muscle of inspiration innervated by the phrenic nerves (C3–C5).',
    'Contains the T8 caval, T10 oesophageal, and T12 aortic openings.',
    ['diaphragm', 'oesophagus'],
    'The diaphragm receives all its motor supply from the left and right phrenic nerves (C3, C4, C5).'
  );

  addFindItTarget(
    'find-right-ventricle',
    'thorax',
    'right-ventricle',
    'Click the cardiac chamber forming most of the anterior surface of the heart (most injured in anterior stab wounds).',
    'Lies directly posterior to the body of the sternum.',
    ['right-ventricle', 'pulmonary-arteries'],
    'The right ventricle forms most of the sternocostal (anterior) cardiac surface, making it the chamber most frequently injured in penetrating anterior chest trauma.'
  );

  // Abdomen & pelvis Find It
  addFindItTarget(
    'find-gallbladder',
    'abdomen-pelvis',
    'gallbladder',
    'Click the biliary organ whose fundus lies at the tip of the right 9th costal cartilage (Murphy sign).',
    'Supplied by the cystic artery within Calot hepatocystic triangle.',
    ['gallbladder', 'cystic-duct', 'hepatic-ducts', 'liver'],
    'The gallbladder sits beneath segments IVb and V of the liver; its cystic duct, common hepatic duct, and inferior liver border bound Calot triangle.'
  );

  addFindItTarget(
    'find-spleen',
    'abdomen-pelvis',
    'spleen',
    'Click the solid organ deep to left ribs 9–11 that is one of the organs most often injured in blunt abdominal trauma.',
    'Its hilum abuts the tail of the pancreas inside the splenorenal ligament.',
    ['spleen', 'pancreas', 'coeliac-trunk'],
    'The spleen lies in the left hypochondrium deep to ribs 9–11 and is supplied by the tortuous splenic artery from the coeliac trunk.'
  );

  // --- 2. NAME IT (anatomy lab spot test: structure marked on ghosted 3D model) ---
  const spotTargets: Array<{ id: string; extraHint?: string; explain: string }> = [
    // Upper limb
    {
      id: 'biceps-brachii',
      extraHint: 'Anterior arm. Note the two proximal heads.',
      explain: 'Biceps brachii (long and short heads), supplied by the musculocutaneous nerve (C5–C7), from its C5 and C6 fibres.',
    },
    {
      id: 'coracobrachialis',
      extraHint: 'Pierced directly by the musculocutaneous nerve below the coracoid process.',
      explain: 'Coracobrachialis arises from the coracoid tip with the short head of biceps and inserts on the medial mid-humerus.',
    },
    {
      id: 'musculocutaneous-nerve',
      extraHint: 'Runs deep through the anterior compartment of the arm.',
      explain: 'Musculocutaneous nerve (C5–C7) from the lateral cord; supplies coracobrachialis, biceps, and brachialis.',
    },
    {
      id: 'brachial-artery',
      extraHint: 'Main arterial trunk of the arm entering the cubital fossa medial to the biceps tendon.',
      explain: 'Brachial artery continues from the axillary artery at the lower border of teres major and bifurcates at the radial neck.',
    },
    {
      id: 'cephalic-vein',
      extraHint: 'Superficial lateral vein ascending into the deltopectoral groove.',
      explain: 'Cephalic vein pierces the clavipectoral fascia to drain into the axillary vein; key landmark for deltopectoral shoulder surgery and AV fistulae.',
    },
    {
      id: 'scaphoid',
      extraHint: 'Proximal row carpal bone forming the floor of the anatomical snuffbox.',
      explain: 'The scaphoid is the most commonly fractured carpal bone. Its retrograde blood supply puts waist and proximal pole fractures at high risk of AVN.',
    },
    {
      id: 'axillary-nodes-level-1',
      extraHint: 'Primary sentinel lymph node basin lateral to pectoralis minor.',
      explain: 'Level I axillary lymph nodes (lateral, anterior or pectoral, and posterior or subscapular groups) lie lateral to pectoralis minor and drain into the level II central nodes.',
    },
    // Lower limb
    {
      id: 'great-saphenous-vein',
      extraHint: 'Ascends just anterior to the medial malleolus beside the saphenous nerve.',
      explain: 'Great saphenous vein: drains into the femoral vein at the saphenofemoral junction. It is the standard conduit for bypass grafting.',
    },
    {
      id: 'sciatic-nerve',
      extraHint: 'Largest nerve in the body, usually emerging inferior to piriformis.',
      explain: 'Sciatic nerve (L4–S3). It usually divides at the apex of the popliteal fossa into the tibial and common fibular nerves, but can divide anywhere from the pelvis down.',
    },
    {
      id: 'popliteal-artery',
      extraHint: 'Deepest neurovascular structure behind the knee joint; most common site of peripheral aneurysm.',
      explain: 'Popliteal artery: continuation of the femoral artery distal to the adductor hiatus.',
    },
    // Head & neck
    {
      id: 'internal-jugular-vein',
      extraHint: 'Descends inside the carotid sheath lateral to the common carotid artery.',
      explain: 'Internal jugular vein: continuation of the sigmoid sinus. It is the main target for ultrasound-guided central venous cannulation.',
    },
    {
      id: 'parotid-gland',
      extraHint: 'Largest salivary gland, traversed superficially by the facial nerve (CN VII).',
      explain: 'Parotid gland: pierced by CN VII, the retromandibular vein and the external carotid artery (superficial to deep). Its secretomotor supply comes from CN IX.',
    },
    // Thorax
    {
      id: 'aortic-arch',
      extraHint: 'Begins and ends at the level of the sternal angle (T4/T5) and continues as the descending thoracic aorta. The left recurrent laryngeal nerve hooks under it.',
      explain: 'Aortic arch and descending thoracic aorta. The aortic arch gives off the brachiocephalic trunk, left common carotid and left subclavian arteries.',
    },
    {
      id: 'superior-vena-cava',
      extraHint: 'Receives the azygos vein posteriorly at T4 before entering the right atrium.',
      explain: 'The superior vena cava (SVC) is formed by the union of the right and left brachiocephalic veins.',
    },
    // Abdomen & pelvis
    {
      id: 'abdominal-aorta',
      extraHint: 'Gives coeliac (T12), SMA (L1), renal (L1/L2), and IMA (L3) branches before bifurcating at L4.',
      explain: 'Abdominal aorta: more than 90% of abdominal aortic aneurysms are infrarenal.',
    },
    {
      id: 'pancreas',
      extraHint: 'Retroperitoneal organ across L1/L2; portal vein forms directly behind its neck.',
      explain: "Pancreas: a head tumour compresses the intrapancreatic bile duct, giving painless obstructive jaundice. A palpable gallbladder in a jaundiced patient is unlikely to be due to stones (Courvoisier's law).",
    },
    // Brain & cranial cavity
    {
      id: 'pituitary-gland',
      extraHint: 'Sits in the sella turcica, below the diaphragma sellae and the optic chiasm.',
      explain: 'Pituitary gland: a macroadenoma with suprasellar extension compresses the optic chiasm, causing bitemporal hemianopia. These tumours are usually resected transsphenoidally.',
    },
    {
      id: 'circle-of-willis',
      extraHint: 'Arterial anastomosis around the interpeduncular cistern connecting ICA and vertebrobasilar systems.',
      explain: 'Circle of Willis (ACA, PCA, anterior and posterior communicating arteries). It is the classic site of saccular berry aneurysms.',
    },
    {
      id: 'brainstem',
      extraHint: 'Midbrain, pons and medulla: attachment of cranial nerves III–XII (the spinal root of XI arises from the upper cervical cord).',
      explain: 'Brainstem. Rule of 4s: CN I–IV above the pons (III–IV from the midbrain), CN V–VIII pons, CN IX–XII medulla.',
    },
    // Back & spine
    {
      id: 'spinal-cord-tracts',
      extraHint: 'Peripheral region of the cord surrounding the grey matter.',
      explain: 'Spinal cord white matter, arranged in dorsal, lateral and anterior funiculi. The dorsal columns carry fine touch, vibration and proprioception; the lateral funiculus holds the lateral corticospinal and spinothalamic tracts. Hemisection causes Brown–Séquard syndrome, and anterior spinal artery occlusion spares the dorsal columns.',
    },
    {
      id: 'erector-spinae',
      extraHint: 'Deep paravertebral extensor column lying in the groove beside the spinous processes, supplied by posterior rami.',
      explain: 'Erector spinae is the primary extensor of the vertebral column.',
    },
    // Left foot
    {
      id: 'talus',
      extraHint: 'No muscles attach to it; retrograde blood supply puts neck fractures at high risk of AVN.',
      explain: 'Talus: articulates with the tibia and fibula at the ankle mortise, the calcaneus below and the navicular in front.',
    },
    {
      id: 'calcaneus',
      extraHint: 'Largest tarsal bone; bears the sustentaculum tali medially and receives the Achilles tendon.',
      explain: "Calcaneus: a fall from height onto the heel flattens Böhler's angle. These fractures are associated with thoracolumbar burst fractures.",
    },
    // Knee
    {
      id: 'patellar-ligament',
      extraHint: 'Its central third, with a bone block at each end, can be used as a graft for anterior cruciate ligament reconstruction.',
      explain: 'Patellar ligament (patellar tendon): runs from the apex of the patella to the tibial tuberosity.',
    },
    {
      id: 'urinary-bladder',
      extraHint: 'When full, its extraperitoneal anterior wall rises above the pubic symphysis, peeling peritoneum off the abdominal wall, which allows safe suprapubic catheterisation.',
      explain: 'Urinary bladder: detrusor contraction is parasympathetic, via the S2–S4 pelvic splanchnic nerves.',
    },
    {
      id: 'kidney',
      extraHint: 'Retroperitoneal T12–L3 organ with VAP hilum relations (Vein, Artery, Pelvis anterior to posterior).',
      explain: "Kidney: supplied by segmental end-arteries, with a relatively avascular plane (Brödel's line) just posterior to the lateral border.",
    },
  ];

  for (const spot of spotTargets) {
    const rec = getStructureById(spot.id);
    if (!rec) continue;
    const refFact = rec.facts[0] ?? rec.details[0];
    questions.push({
      id: `name-${rec.id}`,
      region: rec.region,
      kind: 'name_it',
      category: toCategory(rec.type),
      prompt: 'Name the highlighted structure on the 3D model (spot test).',
      clinicalContext: spot.extraHint,
      markedIds: [rec.id],
      targetIds: [rec.id],
      highlightIds: [rec.id],
      explanation: spot.explain,
      source: refFact?.source ?? "Gray's Anatomy, 42nd ed.",
      status: 'draft',
    });
  }

  // --- 3. LINK IT (relationships across all 5 regions) ---
  const addMuscleNerveLink = (
    muscleId: string,
    correctNerveId: string,
    distractorNerveIds: string[],
    explanation: string
  ) => {
    const muscle = getStructureById(muscleId);
    const nerve = getStructureById(correctNerveId);
    const rel = muscle?.facts.find(
      (f) => f.relation === 'innervated_by' && f.target === correctNerveId
    );
    if (!muscle || !nerve || !rel) return;

    const choices = [
      { id: nerve.id, label: nerve.name, correct: true },
      ...distractorNerveIds
        .map((id) => getStructureById(id))
        .filter((r): r is AnatomyStructureRecord => Boolean(r))
        .map((r) => ({ id: r.id, label: r.name, correct: false })),
    ];
    choices.sort((a, b) => a.label.localeCompare(b.label));

    questions.push({
      id: `link-${muscle.id}`,
      region: muscle.region,
      kind: 'link_it',
      category: 'muscle',
      prompt: `Which nerve supplies ${muscle.name} (highlighted in 3D)?`,
      markedIds: [muscle.id],
      targetIds: [nerve.id],
      choices,
      highlightIds: [muscle.id, nerve.id],
      explanation,
      source: rel.source,
      status: 'draft',
    });
  };

  // Upper limb Link It
  addMuscleNerveLink(
    'biceps-brachii',
    'musculocutaneous-nerve',
    ['median-nerve', 'radial-nerve', 'axillary-nerve'],
    'Biceps brachii is supplied by the musculocutaneous nerve (C5–C7), from its C5 and C6 fibres. The nerve also supplies coracobrachialis and most of brachialis.'
  );
  addMuscleNerveLink(
    'deltoid',
    'axillary-nerve',
    ['suprascapular-nerve', 'radial-nerve', 'musculocutaneous-nerve'],
    'Deltoid (and teres minor) are supplied by the axillary nerve (C5, C6) from the posterior cord.'
  );
  addMuscleNerveLink(
    'flexor-carpi-ulnaris',
    'ulnar-nerve',
    ['median-nerve', 'anterior-interosseous-nerve', 'radial-nerve'],
    'Flexor carpi ulnaris (and the ulnar half of FDP) are the only forearm muscles supplied by the ulnar nerve (C7, C8, T1).'
  );
  addMuscleNerveLink(
    'abductor-pollicis-brevis',
    'median-nerve',
    ['deep-ulnar-nerve', 'posterior-interosseous-nerve', 'anterior-interosseous-nerve'],
    'Abductor pollicis brevis is supplied by the recurrent motor branch of the median nerve, which supplies the thenar muscles. It is tested by palmar abduction of the thumb.'
  );

  // Lower limb Link It
  addMuscleNerveLink(
    'quadriceps-femoris',
    'femoral-nerve',
    ['obturator-nerve', 'sciatic-nerve', 'superior-gluteal-nerve'],
    'Quadriceps femoris is supplied by the femoral nerve (L2–L4) and is the principal extensor of the knee joint.'
  );
  addMuscleNerveLink(
    'fibularis-longus',
    'superficial-fibular-nerve',
    ['deep-fibular-nerve', 'tibial-nerve', 'saphenous-nerve'],
    'Fibularis longus and brevis occupy the lateral compartment of the leg and are supplied by the superficial fibular nerve (L5–S1).'
  );

  // Head & neck Link It
  addMuscleNerveLink(
    'lateral-rectus',
    'abducens-nerve',
    ['oculomotor-nerve', 'trochlear-nerve', 'facial-nerve'],
    'Lateral rectus is supplied by the abducens nerve (CN VI, "LR6") which traverses the cavernous sinus beside the internal carotid artery.'
  );
  addMuscleNerveLink(
    'genioglossus',
    'hypoglossal-nerve',
    ['vagus-nerve', 'glossopharyngeal-nerve', 'trigeminal-nerve'],
    'Genioglossus is supplied by the hypoglossal nerve (CN XII); unilateral palsy causes the protruded tongue to deviate TOWARDS the lesion.'
  );

  // Custom multi-region Link It questions
  const customLinks: Array<Omit<QuizQuestion, 'kind' | 'status'>> = [
    {
      id: 'link-acl-artery',
      region: 'left-knee',
      category: 'bone',
      prompt: 'The highlighted ligament is supplied mainly by the middle genicular artery. Which artery gives off that branch?',
      markedIds: ['anterior-cruciate-ligament'],
      targetIds: ['popliteal-artery'],
      choices: [
        { id: 'anterior-tibial-artery', label: 'Anterior tibial artery', correct: false },
        { id: 'deep-femoral-artery', label: 'Deep femoral artery', correct: false },
        { id: 'popliteal-artery', label: 'Popliteal artery', correct: true },
        { id: 'posterior-tibial-artery', label: 'Posterior tibial artery', correct: false },
      ],
      highlightIds: ['anterior-cruciate-ligament', 'popliteal-artery'],
      explanation: 'The middle genicular artery leaves the popliteal artery behind the knee and is the main supply of the anterior cruciate ligament.',
      source: 'Banovetz et al., Ann Jt 2023;8:28',
    },
    {
      id: 'link-lateral-meniscus-popliteus',
      region: 'left-knee',
      category: 'bone',
      prompt: 'Which muscle’s tendon separates the highlighted meniscus from its collateral ligament?',
      markedIds: ['lateral-meniscus'],
      targetIds: ['popliteus'],
      choices: [
        { id: 'biceps-femoris', label: 'Biceps femoris', correct: false },
        { id: 'gastrocnemius', label: 'Gastrocnemius', correct: false },
        { id: 'popliteus', label: 'Popliteus', correct: true },
        { id: 'semimembranosus', label: 'Semimembranosus', correct: false },
      ],
      highlightIds: ['lateral-meniscus', 'popliteus', 'lateral-collateral-ligament'],
      explanation: 'The popliteus tendon runs between the lateral meniscus and the lateral collateral ligament. The medial meniscus, by contrast, is fused with its collateral ligament and moves less.',
      source: 'Wikipedia: Lateral meniscus (read Dec 2026)',
    },
    {
      id: 'link-lcl-nerve',
      region: 'left-knee',
      category: 'bone',
      prompt: 'Which nerve is most at risk when the highlighted ligament is torn with the rest of the posterolateral corner?',
      markedIds: ['lateral-collateral-ligament'],
      targetIds: ['common-fibular-nerve'],
      choices: [
        { id: 'common-fibular-nerve', label: 'Common fibular nerve', correct: true },
        { id: 'femoral-nerve', label: 'Femoral nerve', correct: false },
        { id: 'saphenous-nerve', label: 'Saphenous nerve', correct: false },
        { id: 'tibial-nerve', label: 'Tibial nerve', correct: false },
      ],
      highlightIds: ['lateral-collateral-ligament', 'common-fibular-nerve', 'fibula'],
      explanation: 'The common fibular nerve winds around the neck of the fibula, just below this ligament. It is injured in at least 13% of posterolateral corner injuries, which can cause foot drop.',
      source: 'Dean & LaPrade, Curr Rev Musculoskelet Med 2020;13(1):123–132',
    },
    {
      id: 'link-hamate-nerve',
      region: 'upper-limb',
      category: 'bone',
      prompt: 'Fracture of the hook of the highlighted carpal bone (hamate) directly endangers which nerve?',
      markedIds: ['hamate'],
      targetIds: ['deep-ulnar-nerve'],
      choices: [
        { id: 'anterior-interosseous-nerve', label: 'Anterior interosseous nerve', correct: false },
        { id: 'deep-ulnar-nerve', label: 'Deep branch of ulnar nerve', correct: true },
        { id: 'median-nerve', label: 'Median nerve (carpal tunnel)', correct: false },
        { id: 'superficial-radial-nerve', label: 'Superficial branch of radial nerve', correct: false },
      ],
      highlightIds: ['hamate', 'deep-ulnar-nerve', 'dorsal-interossei', 'adductor-pollicis'],
      explanation:
        'The deep motor branch of the ulnar nerve curves directly around the hook of hamate exiting Guyon canal to supply interossei, adductor pollicis, and hypothenar muscles.',
      source: "Last's Anatomy, 12th ed. (Upper limb: hand)",
    },
    {
      id: 'link-axillary-lymph',
      region: 'upper-limb',
      category: 'lymph',
      prompt: 'Efferents from the highlighted level I axillary nodes drain next into which nodal group?',
      markedIds: ['axillary-nodes-level-1'],
      targetIds: ['axillary-nodes-level-2'],
      choices: [
        { id: 'axillary-nodes-level-2', label: 'Level II (central) axillary nodes', correct: true },
        { id: 'cubital-supratrochlear-nodes', label: 'Cubital & supratrochlear nodes', correct: false },
        { id: 'axillary-nodes-level-3', label: 'Cervical deep nodes directly', correct: false },
        { id: 'subclavian-vein', label: 'Thoracic duct directly', correct: false },
      ],
      highlightIds: ['axillary-nodes-level-1', 'axillary-nodes-level-2'],
      explanation:
        'Level I axillary nodes (lateral to pectoralis minor) drain into Level II central nodes deep to pectoralis minor, then into Level III apical nodes.',
      source: "Last's Anatomy, 12th ed. (Upper limb: axilla)",
    },
    {
      id: 'link-fibula-neck-nerve',
      region: 'lower-limbs',
      category: 'bone',
      prompt: 'Fracture of the neck of the highlighted bone (fibula) directly endangers which nerve?',
      markedIds: ['fibula'],
      targetIds: ['common-fibular-nerve'],
      choices: [
        { id: 'common-fibular-nerve', label: 'Common fibular (peroneal) nerve', correct: true },
        { id: 'tibial-nerve', label: 'Tibial nerve', correct: false },
        { id: 'saphenous-nerve', label: 'Saphenous nerve', correct: false },
        { id: 'sural-nerve', label: 'Sural nerve', correct: false },
      ],
      highlightIds: ['fibula', 'common-fibular-nerve', 'tibialis-anterior'],
      explanation:
        'The common fibular nerve winds subcutaneously around the neck of the fibula; injury causes foot drop (loss of dorsiflexion and eversion) and dorsal foot numbness.',
      source: "Gray's Anatomy, 42nd ed. (Lower limb: common fibular nerve)",
    },
    {
      id: 'link-left-ventricle-coronary',
      region: 'thorax',
      category: 'vessel',
      prompt: 'Which coronary artery primarily supplies the anterior wall of the highlighted left ventricle and anterior 2/3 of the septum?',
      markedIds: ['left-ventricle'],
      targetIds: ['left-coronary-artery'],
      choices: [
        { id: 'left-coronary-artery', label: 'Anterior interventricular (LAD) branch of LCA', correct: true },
        { id: 'circumflex', label: 'Circumflex branch of LCA', correct: false },
        { id: 'right-coronary-artery', label: 'Right coronary artery (RCA)', correct: false },
        { id: 'pda', label: 'Posterior interventricular (PDA) artery', correct: false },
      ],
      highlightIds: ['left-ventricle', 'left-coronary-artery'],
      explanation:
        'The anterior interventricular (LAD) branch of the left coronary artery supplies the anterior left ventricle, apex, and anterior two-thirds of the interventricular septum. The circumflex artery supplies the lateral and posterior left ventricle. The posterior interventricular artery, usually from the RCA, supplies the posterior third of the septum.',
      source: "Last's Anatomy, 12th ed. (Thorax: heart)",
    },
    {
      id: 'link-hesselbach-artery',
      region: 'abdomen-pelvis',
      category: 'vessel',
      prompt: 'Which vessel, highlighted, forms the lateral border of the inguinal (Hesselbach) triangle?',
      markedIds: ['inferior-epigastric-artery'],
      targetIds: ['inferior-epigastric-artery'],
      choices: [
        { id: 'inferior-epigastric-artery', label: 'Inferior epigastric artery', correct: true },
        { id: 'deep-circumflex-iliac', label: 'Deep circumflex iliac artery', correct: false },
        { id: 'superficial-epigastric', label: 'Superficial epigastric artery', correct: false },
        { id: 'obliterated-umbilical', label: 'Obliterated umbilical artery (medial umbilical ligament)', correct: false },
      ],
      highlightIds: ['inferior-epigastric-artery', 'rectus-abdominis', 'external-iliac-artery'],
      explanation:
        'Hesselbach triangle is bounded by the inferior epigastric vessels laterally, lateral border of rectus abdominis medially, and inguinal ligament inferiorly. Direct hernias emerge medial to the vessels, and indirect hernias lateral to them through the deep ring. The obliterated umbilical artery lies further medial, the deep circumflex iliac artery runs laterally towards the iliac crest, and the superficial epigastric artery lies in the superficial fascia.',
      source: "Last's Anatomy, 12th ed. (Abdomen: inguinal canal)",
    },
    {
      id: 'link-testis-lymph',
      region: 'abdomen-pelvis',
      category: 'organ',
      prompt: 'Where do the primary lymphatics of the highlighted testis drain?',
      markedIds: ['testis'],
      targetIds: ['abdominal-aorta'],
      choices: [
        { id: 'para-aortic', label: 'Para-aortic lymph nodes', correct: true },
        { id: 'superficial-inguinal', label: 'Superficial inguinal lymph nodes', correct: false },
        { id: 'internal-iliac', label: 'Internal iliac lymph nodes', correct: false },
        { id: 'external-iliac', label: 'External iliac lymph nodes', correct: false },
      ],
      highlightIds: ['testis', 'abdominal-aorta'],
      explanation:
        'The testis develops on the posterior abdominal wall and descends, taking its vessels with it, so its lymphatics ascend with the testicular vessels to the para-aortic (lateral aortic) nodes at about L1/L2. The scrotal skin, by contrast, drains to the superficial inguinal nodes.',
      source: "Last's Anatomy, 12th ed. (Abdomen & pelvis: testis)",
    },
  ];

  for (const l of customLinks) {
    questions.push({ ...l, kind: 'link_it', status: 'draft' });
  }

  // --- 4. CLINICAL (MRCS surgical deficit vignettes across ALL 5 body regions) ---
  const clinicalCases: Array<{
    id: string;
    region: CuratedRegionId;
    subregions?: CuratedRegionId[];
    refStructureId: string;
    /** Field of the reference structure whose source backs the question; the first fact otherwise */
    sourceField?: DetailField;
    category: Exclude<QuizCategoryFilter, 'all'>;
    prompt: string;
    vignette: string;
    choices: Array<{ id: string; label: string; correct: boolean }>;
    /** Overrides the reference structure's source */
    source?: string;
    highlightIds: string[];
    explanation: string;
  }> = [
    // Upper limb
    {
      id: 'clin-mcn-latarjet',
      region: 'upper-limb',
      refStructureId: 'musculocutaneous-nerve',
      category: 'nerve',
      prompt: 'Which nerve is injured?',
      vignette:
        'After a Latarjet anterior shoulder stabilisation, a 26-year-old rugby player has weak elbow flexion, marked loss of supination when the elbow is flexed, and numbness along the lateral forearm.',
      choices: [
        { id: 'axillary', label: 'Axillary nerve', correct: false },
        { id: 'mcn', label: 'Musculocutaneous nerve', correct: true },
        { id: 'radial', label: 'Radial nerve', correct: false },
        { id: 'median', label: 'Median nerve', correct: false },
      ],
      highlightIds: ['musculocutaneous-nerve', 'coracobrachialis', 'biceps-brachii', 'brachialis'],
      explanation:
        'Retraction of the conjoint tendon during coracoid transfer stretches the musculocutaneous nerve where it enters coracobrachialis (~5–8 cm distal to the coracoid), weakening anterior arm flexors/supination and causing lateral antebrachial cutaneous numbness.',
    },
    {
      id: 'clin-radial-shaft',
      region: 'upper-limb',
      refStructureId: 'radial-nerve',
      category: 'nerve',
      prompt: 'Which nerve and level explain this clinical picture?',
      vignette:
        'A patient sustains a closed mid-shaft humeral fracture after a fall. On examination they have wrist drop, cannot extend their MCP joints, and have numbness in the 1st dorsal web space, but elbow extension remains strong.',
      choices: [
        { id: 'pin', label: 'Posterior interosseous nerve at the arcade of Frohse', correct: false },
        { id: 'rad-axilla', label: 'Radial nerve in the axilla', correct: false },
        { id: 'rad-spiral', label: 'Radial nerve in the radial groove of the humerus', correct: true },
        { id: 'ulnar', label: 'Ulnar nerve at the medial epicondyle', correct: false },
      ],
      highlightIds: ['radial-nerve', 'humerus', 'extensor-carpi-radialis-longus', 'extensor-digitorum'],
      explanation:
        'In a mid-shaft humeral fracture (radial groove), branches to triceps have already been given off proximally (so elbow extension is spared), while wrist/finger extensors and the superficial radial sensory branch (1st dorsal web space) are lost. A lesion in the axilla would also weaken triceps. A posterior interosseous nerve lesion spares wrist extension and sensation.',
    },
    {
      id: 'clin-pin-monteggia',
      region: 'upper-limb',
      refStructureId: 'posterior-interosseous-nerve',
      category: 'nerve',
      prompt: 'Which nerve is compressed?',
      vignette:
        'Following a Monteggia fracture-dislocation of the proximal ulna and radial head, a patient cannot extend their fingers or thumb at the MCP joints. Wrist extension is still possible (deviating radially), and skin sensation across the entire hand is completely normal.',
      choices: [
        { id: 'pin', label: 'Posterior interosseous nerve', correct: true },
        { id: 'rad', label: 'Main radial nerve', correct: false },
        { id: 'ain', label: 'Anterior interosseous nerve', correct: false },
        { id: 'srad', label: 'Superficial radial nerve', correct: false },
      ],
      highlightIds: ['posterior-interosseous-nerve', 'supinator', 'extensor-digitorum', 'extensor-pollicis-longus'],
      explanation:
        'The posterior interosseous nerve is purely motor and winds around the radial neck through supinator. Because ECRL is supplied proximally by the main radial nerve, the wrist extends with radial deviation and cutaneous sensation is completely spared.',
    },
    {
      id: 'clin-ain-supracondylar',
      region: 'upper-limb',
      refStructureId: 'anterior-interosseous-nerve',
      category: 'nerve',
      prompt: 'Which nerve injury causes this isolated motor deficit?',
      vignette:
        'A 7-year-old child presents with a displaced extension-type supracondylar humeral fracture. When asked to make an "OK" sign, the thumb IP and index DIP joints flatten instead of flexing, while fingertip sensation is intact.',
      choices: [
        { id: 'ain', label: 'Anterior interosseous nerve', correct: true },
        { id: 'ulnar', label: 'Ulnar nerve', correct: false },
        { id: 'pin', label: 'Posterior interosseous nerve', correct: false },
        { id: 'mcn', label: 'Musculocutaneous nerve', correct: false },
      ],
      highlightIds: ['anterior-interosseous-nerve', 'flexor-pollicis-longus', 'flexor-digitorum-profundus', 'pronator-quadratus'],
      explanation:
        'The anterior interosseous nerve is the most commonly injured nerve in paediatric supracondylar fractures. Paralysis of FPL and the radial half of FDP prevents thumb IP and index DIP flexion ("OK" sign) without sensory loss.',
    },
    {
      id: 'clin-ltn-axilla',
      region: 'upper-limb',
      refStructureId: 'long-thoracic-nerve',
      category: 'nerve',
      prompt: 'Which nerve was injured during surgery?',
      vignette:
        'Two weeks after a Level II axillary lymph node clearance for breast carcinoma, a patient notices her medial scapular border protrudes sharply when she pushes open a heavy door, and she struggles to raise her arm above shoulder height.',
      choices: [
        { id: 'tdn', label: 'Thoracodorsal nerve', correct: false },
        { id: 'ltn', label: 'Long thoracic nerve', correct: true },
        { id: 'axil', label: 'Axillary nerve', correct: false },
        { id: 'dsn', label: 'Dorsal scapular nerve', correct: false },
      ],
      highlightIds: ['long-thoracic-nerve', 'scapula'],
      explanation:
        'The long thoracic nerve (C5–C7) descends superficially on serratus anterior along the medial wall of the axilla; injury paralyses serratus anterior, producing medial scapular winging and loss of overhead abduction above 90°.',
    },
    {
      id: 'clin-scaphoid-avn',
      region: 'upper-limb',
      refStructureId: 'scaphoid',
      category: 'bone',
      prompt: 'Which bone is most likely fractured?',
      vignette:
        'A 24-year-old cyclist falls onto an outstretched hand and has focal tenderness in the anatomical snuffbox and on axial loading of the thumb.',
      choices: [
        { id: 'lunate', label: 'Lunate', correct: false },
        { id: 'scaphoid', label: 'Scaphoid', correct: true },
        { id: 'hamate', label: 'Hook of hamate', correct: false },
        { id: 'triquetrum', label: 'Triquetrum', correct: false },
      ],
      highlightIds: ['scaphoid', 'radial-artery'],
      explanation:
        'Snuffbox tenderness and pain on axial loading of the thumb after a fall on an outstretched hand point to a scaphoid fracture, the most commonly fractured carpal bone. The lunate, hook of hamate and triquetrum do not lie in the snuffbox. Scaphoid waist and proximal pole fractures disrupt the retrograde blood supply entering distally from dorsal carpal branches of the radial artery, leading to high rates of proximal pole avascular necrosis.',
    },
    // Lower limb clinical
    {
      id: 'clin-ant-compartment',
      region: 'lower-limbs',
      refStructureId: 'deep-fibular-nerve',
      category: 'nerve',
      prompt: 'Which nerve is compressed by rising compartment pressure?',
      vignette:
        'Six hours after intramedullary nailing of a closed tibial shaft fracture, a 31-year-old develops severe pain out of proportion on passive toe flexion and numbness strictly in the first dorsal web space, with intact foot eversion.',
      choices: [
        { id: 'dfn', label: 'Deep fibular (peroneal) nerve', correct: true },
        { id: 'sfn', label: 'Superficial fibular nerve', correct: false },
        { id: 'tib', label: 'Tibial nerve', correct: false },
        { id: 'saph', label: 'Saphenous nerve', correct: false },
      ],
      highlightIds: ['deep-fibular-nerve', 'tibialis-anterior', 'extensor-hallucis-longus', 'tibia'],
      explanation:
        'The anterior leg compartment is the most frequent site of acute compartment syndrome; ischaemia of the deep fibular nerve causes 1st web-space paraesthesia and weak dorsiflexion while sparing lateral-compartment eversion.',
    },
    {
      id: 'clin-trendelenburg',
      region: 'lower-limbs',
      refStructureId: 'superior-gluteal-nerve',
      category: 'nerve',
      prompt: 'Which nerve was injured during hip surgery?',
      vignette:
        'Following a lateral (Hardinge) approach for total hip arthroplasty with proximal splitting of gluteus medius >5 cm above the greater trochanter, the patient develops a contralateral pelvic drop when standing on the operated leg.',
      choices: [
        { id: 'sgl', label: 'Superior gluteal nerve', correct: true },
        { id: 'sci', label: 'Sciatic nerve', correct: false },
        { id: 'fem', label: 'Femoral nerve', correct: false },
        { id: 'obt', label: 'Obturator nerve', correct: false },
      ],
      highlightIds: ['superior-gluteal-nerve', 'gluteus-medius', 'gluteus-minimus'],
      explanation:
        'The superior gluteal nerve supplies gluteus medius, gluteus minimus, and TFL; splitting gluteus medius >5 cm above the greater trochanter threatens it, producing a Trendelenburg gait.',
    },
    // Knee clinical
    {
      id: 'clin-bakers-cyst',
      region: 'left-knee',
      refStructureId: 'popliteal-fossa',
      sourceField: 'clinical_tests',
      category: 'bone',
      prompt: 'What is the most likely cause of the swelling?',
      vignette:
        'A 60-year-old with osteoarthritis of the knee has a painless swelling at the inner side of the popliteal fossa. It is firm when the knee is straight and soft when it is bent.',
      choices: [
        { id: 'paa', label: 'Popliteal artery aneurysm', correct: false },
        { id: 'bc', label: "Baker's cyst", correct: true },
        { id: 'ppb', label: 'Prepatellar bursitis', correct: false },
        { id: 'tum', label: 'Soft tissue tumour', correct: false },
      ],
      highlightIds: ['popliteal-fossa', 'semimembranosus', 'gastrocnemius-bursae'],
      explanation:
        'Straightening the knee squeezes the cyst between the medial head of gastrocnemius and semimembranosus, so it feels firm. Bending the knee softens it. This is Foucher’s sign. An aneurysm or a tumour does not change with knee position.',
    },
    {
      id: 'clin-prepatellar-bursitis',
      region: 'left-knee',
      refStructureId: 'prepatellar-bursae',
      sourceField: 'injury_deficit',
      category: 'bone',
      prompt: 'Which structure is inflamed?',
      vignette:
        'A 45-year-old carpet layer has a tender, fluid-filled swelling directly in front of the patella. The knee joint itself is not swollen, and the knee can be straightened fully against gravity.',
      choices: [
        { id: 'dib', label: 'Deep infrapatellar bursa', correct: false },
        { id: 'mm', label: 'Medial meniscus', correct: false },
        { id: 'pb', label: 'Prepatellar bursa', correct: true },
        { id: 'qt', label: 'Quadriceps tendon', correct: false },
      ],
      highlightIds: ['prepatellar-bursae', 'patella'],
      explanation:
        'Repeated kneeling can inflame the prepatellar bursa, known as housemaid’s knee. The swelling lies in front of the patella, outside the joint. Fever, warmth or broken skin would suggest infection.',
    },
    {
      id: 'clin-quadriceps-tendon',
      region: 'left-knee',
      refStructureId: 'quadriceps-tendon',
      sourceField: 'injury_deficit',
      category: 'bone',
      prompt: 'Which structure has ruptured?',
      vignette:
        'A 62-year-old with diabetes stumbles on the stairs and feels sudden pain at the front of the knee. They cannot straighten it against gravity. There is a gap just above the patella, which sits slightly lower than on the other side.',
      choices: [
        { id: 'pl', label: 'Patellar ligament', correct: false },
        { id: 'qt', label: 'Quadriceps tendon', correct: true },
        { id: 'acl', label: 'Anterior cruciate ligament', correct: false },
        { id: 'pcl', label: 'Posterior cruciate ligament', correct: false },
      ],
      highlightIds: ['quadriceps-tendon', 'patella', 'patellar-ligament'],
      explanation:
        'Both ruptures stop the knee being straightened. The gap and the patella tell them apart: above a low patella for the quadriceps tendon, below a high patella for the patellar ligament. Quadriceps tendon tears also tend to happen at an older age.',
    },
    {
      id: 'clin-acl-tear',
      region: 'left-knee',
      refStructureId: 'anterior-cruciate-ligament',
      sourceField: 'clinical_tests',
      category: 'bone',
      prompt: 'Which structure is torn?',
      vignette:
        'A 23-year-old footballer changes direction suddenly without being tackled, feels a pop, and the knee swells within an hour or two. With the knee slightly flexed, the tibia slides forwards on the femur with no firm end point.',
      choices: [
        { id: 'acl', label: 'Anterior cruciate ligament', correct: true },
        { id: 'pcl', label: 'Posterior cruciate ligament', correct: false },
        { id: 'mcl', label: 'Medial collateral ligament', correct: false },
        { id: 'mm', label: 'Medial meniscus', correct: false },
      ],
      highlightIds: ['anterior-cruciate-ligament', 'femur', 'tibia'],
      explanation:
        'The anterior cruciate ligament stops the tibia sliding forwards. A sudden turn without contact, a pop and rapid swelling from bleeding are typical, and the Lachman test is the most useful bedside test.',
    },
    {
      id: 'clin-pcl-dashboard',
      region: 'left-knee',
      refStructureId: 'posterior-cruciate-ligament',
      category: 'bone',
      prompt: 'Which ligament is torn?',
      vignette:
        'In a head-on car crash, a front-seat passenger’s flexed knee hits the dashboard. Lying with the hip and knee at 90°, the injured tibia sits further back than the other side.',
      choices: [
        { id: 'acl', label: 'Anterior cruciate ligament', correct: false },
        { id: 'pcl', label: 'Posterior cruciate ligament', correct: true },
        { id: 'lcl', label: 'Lateral collateral ligament', correct: false },
        { id: 'pl', label: 'Patellar ligament', correct: false },
      ],
      highlightIds: ['posterior-cruciate-ligament', 'femur', 'tibia'],
      explanation:
        'The dashboard drives the tibia backwards on the femur and tears the posterior cruciate ligament, leaving a posterior sag and a positive posterior drawer test.',
    },
    {
      id: 'clin-mcl-valgus',
      region: 'left-knee',
      refStructureId: 'medial-collateral-ligament',
      sourceField: 'injury_deficit',
      category: 'bone',
      prompt: 'Which ligament is injured, and which structure is attached to its deep surface?',
      vignette:
        'A rugby player is tackled from the outer side of the knee. There is tenderness over the medial side of the knee, worst at the medial femoral epicondyle, and the joint opens on valgus stress at 30° of flexion but not in full extension.',
      choices: [
        { id: 'lcl-lm', label: 'Lateral collateral ligament; lateral meniscus', correct: false },
        { id: 'mcl-mm', label: 'Medial collateral ligament; medial meniscus', correct: true },
        { id: 'mcl-lm', label: 'Medial collateral ligament; lateral meniscus', correct: false },
        { id: 'mcl-acl', label: 'Medial collateral ligament; anterior cruciate ligament', correct: false },
      ],
      highlightIds: ['medial-collateral-ligament', 'medial-meniscus'],
      explanation:
        'A blow to the outer side of the knee forces it into valgus and strains the medial collateral ligament. Its deep part is attached to the medial meniscus, so the two can be injured together. The lateral collateral ligament is separate from the lateral meniscus, with the popliteus tendon between them.',
    },
    {
      id: 'clin-meniscus-locked',
      region: 'left-knee',
      refStructureId: 'medial-meniscus',
      sourceField: 'injury_deficit',
      category: 'bone',
      prompt: 'Which injury best explains the locked knee?',
      vignette:
        'A 30-year-old twists a loaded, bent knee. It is painful along the medial joint line and cannot be fully straightened, even passively. The Lachman and posterior drawer tests are normal.',
      choices: [
        { id: 'bucket', label: 'Bucket-handle tear of the medial meniscus', correct: true },
        { id: 'acl', label: 'Anterior cruciate ligament tear', correct: false },
        { id: 'pl', label: 'Patellar ligament rupture', correct: false },
        { id: 'ocd', label: 'Loose body from osteochondritis dissecans', correct: false },
      ],
      highlightIds: ['medial-meniscus', 'medial-collateral-ligament'],
      explanation:
        'A long vertical tear lets the inner part of the meniscus flip into the middle of the joint and block extension. A loose body can also lock the knee, but a twisting injury with medial joint-line pain points to the meniscus. A patellar ligament rupture stops active, not passive, extension. Only the outer 10–30% of the meniscus has a direct blood supply, so repair works best for tears near the edge.',
    },
    // Head & neck clinical
    {
      id: 'clin-pterion-mma',
      region: 'head-neck',
      refStructureId: 'middle-meningeal-artery',
      category: 'vessel',
      prompt: 'Which vessel is most likely torn?',
      vignette:
        'A 22-year-old is struck on the side of the head at the pterion by a cricket ball, briefly loses consciousness, recovers for 45 minutes ("lucid interval"), then rapidly deteriorates with an ipsilateral fixed dilated pupil and a biconvex lens-shaped bleed on CT.',
      choices: [
        { id: 'mma', label: 'Middle meningeal artery', correct: true },
        { id: 'mca', label: 'Middle cerebral artery', correct: false },
        { id: 'bridging', label: 'Cortical bridging veins', correct: false },
        { id: 'ica', label: 'Internal carotid artery', correct: false },
      ],
      highlightIds: ['middle-meningeal-artery', 'temporal-bone', 'sphenoid-bone'],
      explanation:
        'The anterior branch of the middle meningeal artery grooves the inner table of the skull directly beneath the pterion; tearing produces an arterial extradural haematoma whose mass effect causes uncal herniation (CN III compression).',
    },
    {
      id: 'clin-cn11-biopsy',
      region: 'head-neck',
      refStructureId: 'accessory-nerve',
      category: 'nerve',
      prompt: 'Which nerve was damaged during the procedure?',
      vignette:
        'Following excision biopsy of an enlarged lymph node in the posterior triangle of the neck, a patient develops a drooping shoulder and difficulty abducting the arm above 90° with lateral winging of the scapula.',
      choices: [
        { id: 'cn11', label: 'Spinal accessory nerve (CN XI)', correct: true },
        { id: 'cn10', label: 'Vagus nerve (CN X)', correct: false },
        { id: 'cn12', label: 'Hypoglossal nerve (CN XII)', correct: false },
        { id: 'cn7', label: 'Facial nerve (CN VII)', correct: false },
      ],
      highlightIds: ['accessory-nerve'],
      explanation:
        'The answer is the spinal accessory nerve (CN XI), lit in this view. It runs superficially beneath the investing fascia across the posterior triangle. It has already supplied sternocleidomastoid, so injury here spares that muscle and paralyses trapezius, which causes the drooping shoulder and winging. Trapezius is not shown in this head and neck view.',
    },
    {
      id: 'clin-thyroid-rln',
      region: 'head-neck',
      refStructureId: 'recurrent-laryngeal-nerve',
      category: 'nerve',
      prompt: 'Which nerve injury explains acute stridor after total thyroidectomy?',
      vignette:
        'Immediately following extubation after total thyroidectomy for a retrosternal goitre, a patient develops severe inspiratory stridor and both vocal folds are fixed in a paramedian adducted position on fibreoptic laryngoscopy.',
      choices: [
        { id: 'rln', label: 'Bilateral recurrent laryngeal nerves (CN X)', correct: true },
        { id: 'eln', label: 'External laryngeal nerves', correct: false },
        { id: 'cn12', label: 'Hypoglossal nerves (CN XII)', correct: false },
        { id: 'symp', label: 'Cervical sympathetic trunk', correct: false },
      ],
      highlightIds: ['recurrent-laryngeal-nerve', 'posterior-cricoarytenoid', 'thyroid-gland'],
      source: "Last's Anatomy, 12th ed. (Head and neck: larynx and thyroid gland)",
      explanation:
        'Posterior cricoarytenoid (supplied by the recurrent laryngeal branch of CN X) is the only abductor of the vocal folds. Bilateral RLN injury leaves both cords adducted and threatens the airway.',
    },
    // Thorax clinical
    {
      id: 'clin-chest-drain-van',
      region: 'thorax',
      refStructureId: 'intercostal-nerves',
      category: 'nerve',
      prompt: 'Where in the 5th intercostal space should the drain be inserted to avoid the neurovascular bundle?',
      vignette:
        'You are inserting an intercostal chest drain in the "safe triangle" for a large traumatic haemopneumothorax.',
      choices: [
        { id: 'above-rib', label: 'Just above the upper border of the rib below', correct: true },
        { id: 'below-rib', label: 'Just below the lower border of the rib above', correct: false },
        { id: 'midway', label: 'Midway between the two ribs', correct: false },
        { id: 'parasternal', label: '1 cm from the edge of the sternum', correct: false },
      ],
      highlightIds: ['intercostal-nerves', 'intercostal-muscles', 'intercostal-membranes'],
      explanation:
        'The intercostal vein, artery and nerve (VAN, top to bottom) run in the subcostal groove along the lower border of each rib, so the drain is passed just over the upper border of the rib below. Only small collateral branches run there. Close to the sternum the internal thoracic artery would be at risk.',
    },
    {
      id: 'clin-aortic-rln',
      region: 'thorax',
      refStructureId: 'aortic-arch',
      category: 'vessel',
      prompt: 'Compression of which nerve explains the hoarseness?',
      vignette:
        'A 64-year-old smoker presents with a 6-week history of progressive hoarseness and a weak "bovine" cough; CT chest shows a mass in the aortopulmonary window.',
      choices: [
        { id: 'left-rln', label: 'Left recurrent laryngeal nerve', correct: true },
        { id: 'right-rln', label: 'Right recurrent laryngeal nerve', correct: false },
        { id: 'phrenic', label: 'Left phrenic nerve', correct: false },
        { id: 'symp', label: 'Thoracic sympathetic trunk', correct: false },
      ],
      highlightIds: ['aortic-arch', 'vagus-nerve'],
      explanation:
        'The answer is the left recurrent laryngeal nerve. It is not shown in this thorax view, so the vagus nerve it comes from and the aortic arch it hooks under are lit instead. The left recurrent laryngeal nerve branches from the left vagus in the thorax and hooks under the aortic arch at the ligamentum arteriosum, in the aortopulmonary window, before ascending in the tracheo-oesophageal groove. The right nerve hooks around the right subclavian artery in the root of the neck. Phrenic nerve palsy raises the hemidiaphragm, and sympathetic trunk involvement causes Horner syndrome.',
    },
    // Abdomen & pelvis clinical
    {
      id: 'clin-post-duodenal-ulcer',
      region: 'abdomen-pelvis',
      refStructureId: 'coeliac-trunk',
      category: 'vessel',
      prompt: 'Erosion of a posterior first-part duodenal ulcer causes massive upper GI haemorrhage from which artery?',
      vignette:
        'A 58-year-old with chronic NSAID use presents with melaena and hypovolaemic shock; urgent OGD reveals a spurting arterial ulcer on the posterior wall of D1.',
      choices: [
        { id: 'gda', label: 'Gastroduodenal artery', correct: true },
        { id: 'sma', label: 'Superior mesenteric artery', correct: false },
        { id: 'left-gastric', label: 'Left gastric artery', correct: false },
        { id: 'splenic', label: 'Splenic artery', correct: false },
      ],
      highlightIds: ['coeliac-trunk', 'duodenum', 'pancreas'],
      explanation:
        'The gastroduodenal artery (branch of the common hepatic artery) runs directly posterior to the 1st part of the duodenum. Posterior D1 ulcers erode into it, whereas anterior D1 ulcers perforate freely into the peritoneum. Lesser curve gastric ulcers can erode the left gastric artery, and posterior gastric ulcers the splenic artery.',
    },
    {
      id: 'clin-lichtenstein-nerve',
      region: 'abdomen-pelvis',
      refStructureId: 'ilioinguinal-nerve',
      category: 'nerve',
      prompt: 'Which nerve was most likely entrapped during mesh fixation?',
      vignette:
        'Three months after an open Lichtenstein inguinal hernia repair, a 45-year-old man reports persistent burning pain and numbness radiating to the anterior scrotum and upper medial thigh.',
      choices: [
        { id: 'ilioing', label: 'Ilioinguinal nerve', correct: true },
        { id: 'iliohypo', label: 'Iliohypogastric nerve', correct: false },
        { id: 'genfem', label: 'Genital branch of genitofemoral nerve', correct: false },
        { id: 'lcnt', label: 'Lateral cutaneous nerve of thigh', correct: false },
      ],
      highlightIds: ['ilioinguinal-nerve', 'external-oblique', 'internal-oblique'],
      explanation:
        'The ilioinguinal nerve (L1) runs on the spermatic cord through the superficial inguinal ring and supplies the anterior scrotum and upper medial thigh. It is the nerve most often injured in open inguinal hernia repair. The iliohypogastric nerve supplies suprapubic skin, the genital branch of the genitofemoral nerve supplies the cremaster and scrotal skin but not the thigh, and the lateral cutaneous nerve of thigh supplies the lateral thigh.',
    },
    {
      id: 'clin-cauda-equina',
      region: 'back-spine',
      subregions: ['pelvis-perineum', 'abdomen-pelvis'],
      refStructureId: 'cauda-equina',
      category: 'nerve',
      prompt: 'What is the anatomical diagnosis requiring emergency surgical decompression?',
      vignette:
        'A 49-year-old with severe low back pain develops acute bilateral sciatica, numbness around the perineum/buttocks when wiping, and painless urinary retention with a 900 mL post-void residual.',
      choices: [
        { id: 'cauda', label: 'Cauda equina compression', correct: true },
        { id: 'conus', label: 'Conus medullaris compression', correct: false },
        { id: 'l5-foraminal', label: 'Bilateral L5 foraminal stenosis', correct: false },
        { id: 'plexopathy', label: 'Lumbosacral plexopathy', correct: false },
      ],
      highlightIds: ['cauda-equina', 'lumbar-vertebrae'],
      explanation:
        'A central L4/L5 or L5/S1 disc prolapse lies below the conus medullaris (usually at L1/L2) and compresses the cauda equina roots (L2 to the coccygeal root). This causes bilateral sciatica, saddle anaesthesia (S2–S4), painless urinary retention and reduced anal tone. It is a neurosurgical emergency.',
    },
    {
      id: 'clin-brown-sequard',
      region: 'back-spine',
      refStructureId: 'spinal-cord-tracts',
      category: 'nerve',
      prompt: 'Which spinal cord lesion best explains these findings?',
      vignette:
        'A 28-year-old sustains a knife wound to the mid-thoracic back. Below T6 he has right-sided leg weakness and loss of vibration/proprioception, with loss of pinprick and temperature sensation on the LEFT leg.',
      choices: [
        { id: 'bs', label: 'Right hemisection of the spinal cord', correct: true },
        { id: 'asa', label: 'Anterior spinal artery occlusion', correct: false },
        { id: 'central', label: 'Central cord syndrome', correct: false },
        { id: 'cauda', label: 'Cauda equina syndrome', correct: false },
      ],
      highlightIds: ['spinal-cord-tracts', 'thoracic-vertebrae'],
      explanation:
        'This is Brown–Séquard syndrome. Lateral corticospinal and dorsal column fibres cross in the medulla, so cord hemisection affects them on the same side. Spinothalamic fibres cross within 1–2 cord segments, so pain and temperature are lost on the opposite side. Anterior spinal artery occlusion spares the dorsal columns, and cauda equina syndrome gives lower motor neuron signs with saddle anaesthesia. Weakness is often flaccid at first (spinal shock) and becomes spastic over days to weeks.',
    },
    {
      id: 'clin-pcom-cn3',
      region: 'brain',
      refStructureId: 'circle-of-willis',
      category: 'vessel',
      prompt: 'An aneurysm at which site best explains these signs?',
      vignette:
        'A 52-year-old develops sudden severe retro-orbital headache, complete right ptosis, a "down and out" right eye, and a fixed 7 mm pupil.',
      choices: [
        { id: 'pcom', label: 'Posterior communicating artery', correct: true },
        { id: 'acom', label: 'Anterior communicating artery', correct: false },
        { id: 'mca', label: 'Middle cerebral artery bifurcation', correct: false },
        { id: 'pica', label: 'Posterior inferior cerebellar artery', correct: false },
      ],
      highlightIds: ['circle-of-willis', 'oculomotor-nerve'],
      explanation:
        'A posterior communicating artery aneurysm sits beside CN III and compresses its superficial parasympathetic pupillomotor fibres first, giving a painful, pupil-involving third nerve palsy. An anterior communicating aneurysm usually presents with subarachnoid haemorrhage and rarely compresses the chiasm. MCA and PICA aneurysms usually present with subarachnoid haemorrhage. They do not cause an isolated third nerve palsy.',
    },
    {
      id: 'clin-pudendal-block',
      region: 'pelvis-perineum',
      refStructureId: 'pudendal-nerve',
      category: 'nerve',
      prompt: 'Which bony landmark is palpated transvaginally to infiltrate local anaesthetic around the pudendal nerve (S2–S4)?',
      vignette:
        'A pudendal nerve block is performed for obstetric perineal analgesia prior to an instrumental delivery.',
      choices: [
        { id: 'ischial-spine', label: 'Ischial spine', correct: true },
        { id: 'pubic-tubercle', label: 'Pubic tubercle', correct: false },
        { id: 'asis', label: 'Anterior superior iliac spine (ASIS)', correct: false },
        { id: 'greater-troch', label: 'Greater trochanter', correct: false },
      ],
      highlightIds: ['pudendal-nerve', 'levator-ani', 'hip-bone-pelvis'],
      explanation:
        'The pudendal nerve exits the greater sciatic foramen below piriformis, hooks immediately posterior to the ischial spine and sacrospinous ligament, and enters Alcock canal to supply the perineum and external anal sphincter.',
    },
    {
      id: 'clin-jones-fifth-mt',
      region: 'left-foot',
      refStructureId: 'metatarsals-foot-arch',
      category: 'bone',
      prompt: 'Forced inversion can avulse the tuberosity at the base of the 5th metatarsal. Which tendon inserts there?',
      vignette:
        'A footballer rolls his ankle sharply into inversion and has pinpoint tenderness over the proximal lateral border of the midfoot.',
      choices: [
        { id: 'fib-brevis', label: 'Fibularis (peroneus) brevis', correct: true },
        { id: 'tib-post', label: 'Tibialis posterior', correct: false },
        { id: 'tib-ant', label: 'Tibialis anterior', correct: false },
        { id: 'fhl', label: 'Flexor hallucis longus', correct: false },
      ],
      highlightIds: ['metatarsals-foot-arch', 'fibularis-sheaths'],
      explanation:
        'Fibularis brevis inserts on the tuberosity (styloid process) of the 5th metatarsal base. Sudden inversion can avulse the tuberosity, traditionally blamed on fibularis brevis, though the lateral cord of the plantar aponeurosis also contributes. This is distinct from a true Jones fracture at the metaphyseal-diaphyseal junction, a vascular watershed.',
    },
  ];

  for (const c of clinicalCases) {
    const rec = getStructureById(c.refStructureId);
    const refFact = rec?.details.find((d) => d.field === c.sourceField) ?? rec?.details[0] ?? rec?.facts[0];
    if (!rec) continue;
    questions.push({
      id: c.id,
      region: c.region,
      subregions: c.subregions,
      kind: 'clinical',
      category: c.category,
      prompt: c.prompt,
      clinicalContext: c.vignette,
      targetIds: [c.refStructureId],
      // No hints under the choices: they show before answering and give the answer away
      choices: c.choices,
      highlightIds: c.highlightIds,
      explanation: c.explanation,
      source: c.source ?? refFact?.source ?? "Last's Anatomy, 12th ed.",
      status: 'draft',
    });
  }

  // Questions kept as data, one file per region
  for (const q of DATA_QUIZ_QUESTIONS) questions.push({ ...q });

  if (IS_FEMALE) questions = forFemaleBody(questions, isInThisBody);

  // List each question under every smaller region that contains what it asks about, and under the larger region around it
  for (const q of questions) {
    const found = new Set<CuratedRegionId>([q.region, ...(q.subregions ?? [])]);
    for (const region of SMALL_REGIONS) {
      const marked = q.markedIds ?? [];
      // A structure the question points at has to be on show there
      if (!marked.every((id) => isShownIn(id, region))) continue;
      if (isWithin(q.targetIds, region) || isWithin(marked, region)) found.add(region);
    }
    for (const region of [...found]) {
      const parent = PARENT_REGION[region];
      if (parent) found.add(parent);
    }
    found.delete(q.region);
    if (found.size > 0) q.subregions = [...found];
  }

  // Questions the author has approved on the review page count as reviewed
  applyReviews(questions, (IS_FEMALE ? { ...quizReviews, ...femaleReviews } : quizReviews) as QuizReviews);

  return questions;
}

export function filterQuizQuestions(
  all: QuizQuestion[],
  regionFilter: QuizRegionFilter,
  modeFilter: QuizModeFilter,
  categoryFilter: QuizCategoryFilter
): QuizQuestion[] {
  return all.filter((q) => {
    if (
      regionFilter !== 'all' &&
      q.region !== regionFilter &&
      !(q.subregions && q.subregions.includes(regionFilter))
    ) {
      return false;
    }
    if (modeFilter !== 'all' && q.kind !== modeFilter) return false;
    if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
    return true;
  });
}

/**
 * Checks whether a user's typed answer in "Name it" matches any target structure's
 * English name, Latin name, or common synonym/abbreviation.
 */
export function matchSpotTestAnswer(input: string, targetIds: string[]): boolean {
  const norm = input.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (!norm) return false;

  for (const id of targetIds) {
    const rec = getStructureById(id);
    if (!rec) continue;
    const candidates = [rec.name, rec.latinName ?? '', ...(rec.synonyms ?? [])]
      .map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())
      .filter(Boolean);
    if (candidates.some((c) => c === norm || (norm.length >= 4 && c.includes(norm)))) {
      return true;
    }
  }
  return false;
}

export function getNameSuggestions(query: string): AnatomyStructureRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return STRUCTURE_RECORDS.filter(
    (r) =>
      isInThisBody(r.id) &&
      [r.name, r.latinName ?? '', ...(r.synonyms ?? [])].join(' ').toLowerCase().includes(q)
  ).slice(0, 6);
}
