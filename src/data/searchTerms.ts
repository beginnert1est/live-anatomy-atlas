/**
 * Everyday names, abbreviations and groups that are not the name of a single part in the model.
 * `records` are curated structure ids, `meshes` are model part names without a side.
 */
export interface SearchTerm {
  label: string;
  terms: string[];
  records?: string[];
  meshes?: string[];
  /** Shown under the name, e.g. when the model has no separate part for it */
  note?: string;
  /** Zoom to these parts instead of everything selected */
  focus?: string[];
}

const CARPAL_BONES = [
  'scaphoid', 'lunate', 'triquetrum', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate',
];
const ETHMOID_CELLS = [
  'Anterior cells of ethmoid bone', 'Middle cells of ethmoid bone', 'Posterior cells of ethmoid bone',
];
const LATERAL_PTERYGOID = [
  'Superior head of lateral pterygoid muscle', 'Inferior head of lateral pterygoid muscle',
];

const TEETH = ['Upper', 'Lower'].flatMap((jaw) =>
  ['medial incisor', 'lateral incisor', 'canine', 'first premolar', 'second premolar', 'first molar tooth', 'second molar tooth'].map(
    (tooth) => `${jaw} ${tooth}`
  )
);
const RIBS = ['Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'].map(
  (n) => `${n} rib`
);

export const SEARCH_TERMS: SearchTerm[] = [
  // Head and neck
  {
    label: 'Skull',
    terms: ['cranium', 'skull bones'],
    records: ['temporal-bone', 'sphenoid-bone', 'mandible'],
    meshes: ['Frontal bone', 'Parietal bone', 'Occipital bone', 'Ethmoid bone', 'Maxilla', 'Zygomatic bone', 'Nasal bone'],
    note: 'Main bones of the skull',
  },
  { label: 'Teeth', terms: ['tooth', 'dentition'], meshes: TEETH, note: 'Upper and lower' },
  {
    label: 'Muscles of mastication',
    terms: ['chewing muscles', 'jaw muscles', 'masticatory muscles', 'mastication'],
    records: ['masseter', 'temporalis'],
    meshes: ['Medial pterygoid muscle', ...LATERAL_PTERYGOID],
    note: 'Masseter, temporalis and the pterygoids',
  },
  { label: 'Lateral pterygoid', terms: ['lateral pterygoid muscle'], meshes: LATERAL_PTERYGOID, note: 'Both heads' },
  {
    label: 'Temporomandibular joint (TMJ)',
    terms: ['TMJ', 'temporomandibular joint', 'jaw joint'],
    meshes: [
      'Articular capsule of temporomandibular joint',
      'Articular disc of temporomandibular joint',
      'Lateral temporomandibular ligament',
    ],
  },
  {
    label: 'Maxillary sinus',
    terms: ['maxillary sinuses', 'maxillary antrum', 'antrum of Highmore', 'cheek sinus'],
    meshes: ['Maxilla'],
    note: 'Shown as part of the maxilla',
  },
  { label: 'Frontal sinus', terms: ['frontal sinuses'], meshes: ['Sinus of frontal bone'] },
  { label: 'Sphenoidal sinus', terms: ['sphenoid sinus', 'sphenoid sinuses'], meshes: ['Sinus of sphenoid bone'] },
  { label: 'Ethmoid air cells', terms: ['ethmoid sinus', 'ethmoidal sinuses', 'ethmoidal cells'], meshes: ETHMOID_CELLS },
  {
    label: 'Paranasal sinuses',
    terms: ['nasal sinuses', 'facial sinuses', 'sinuses'],
    meshes: ['Maxilla', 'Sinus of frontal bone', 'Sinus of sphenoid bone', ...ETHMOID_CELLS],
    note: 'The maxillary sinus is part of the maxilla',
  },
  { label: 'Jaw', terms: ['jaws', 'jaw bones'], records: ['mandible'], meshes: ['Maxilla'], note: 'Mandible and maxilla' },
  { label: 'Cheekbone', terms: ['cheek bone', 'zygoma', 'malar bone'], meshes: ['Zygomatic bone'], note: 'Zygomatic bone' },
  {
    label: 'Eye',
    terms: ['eyeball', 'eyes', 'globe'],
    meshes: ['Sclera', 'Cornea', 'Iris', 'Lens', 'Retina', 'Anterior segment of eyeball', 'Posterior segment of eyeball'],
    note: 'Left and right eyeballs',
  },
  {
    label: 'Larynx',
    terms: ['voice box', 'voicebox'],
    records: ['thyroid-cricoid-cartilage'],
    meshes: ['Arytenoid cartilage', 'Corniculate cartilage', 'Epiglottis'],
    note: 'Its cartilages',
  },
  { label: "Adam's apple", terms: ['laryngeal prominence'], records: ['thyroid-cricoid-cartilage'], focus: ['Thyroid cartilage'], note: 'Thyroid cartilage' },
  { label: 'Pharynx', terms: ['throat'], meshes: ['Nasopharynx', 'Oropharynx', 'Laryngopharynx'] },
  { label: 'Eustachian tube', terms: ['pharyngotympanic tube'], meshes: ['Auditory tube'], note: 'Auditory tube' },
  { label: 'Ear', terms: ['ears'], records: ['inner-middle-ear'], note: 'Inner and middle ear' },
  { label: 'Uvula', terms: [], meshes: ['Uvula of palate'] },
  // Upper limb
  {
    label: 'Rotator cuff',
    terms: ['SITS muscles', 'rotator cuff muscles'],
    records: ['supraspinatus', 'infraspinatus', 'teres-minor', 'subscapularis'],
    note: 'Supraspinatus, infraspinatus, teres minor and subscapularis',
  },
  {
    label: 'Shoulder joint',
    terms: ['glenohumeral joint', 'shoulder'],
    meshes: ['Articular capsule of glenohumeral joint', 'Glenoid labrum'],
  },
  { label: 'AC joint', terms: ['acromioclavicular joint', 'ACJ'], meshes: ['Articular capsule of acromioclavicular joint', 'Acromioclavicular ligament'] },
  {
    label: 'Elbow joint',
    terms: ['elbow'],
    meshes: ['Articular capsule of elbow joint', 'Radial collateral ligament', 'Ulnar collateral ligament', 'Annular ligament of radius'],
  },
  {
    label: 'Wrist joint',
    terms: ['wrist', 'radiocarpal joint'],
    meshes: ['Articular capsule of radiocarpal joint', 'Radial collateral ligament of wrist joint', 'Ulnar collateral ligament of wrist joint'],
  },
  { label: 'Carpal bones', terms: ['wrist bones', 'carpals', 'carpus'], records: CARPAL_BONES },
  {
    label: 'Carpal tunnel',
    terms: ['carpal tunnel contents'],
    records: ['median-nerve', 'flexor-digitorum-superficialis', 'flexor-digitorum-profundus', 'flexor-pollicis-longus'],
    meshes: ['Flexor retinaculum of wrist'],
    focus: ['Capitate bone', 'Scaphoid bone', 'Hamate bone', 'Trapezium bone'],
    note: 'Flexor retinaculum, median nerve and flexor tendons',
  },
  {
    label: 'Flexor retinaculum of wrist',
    terms: ['transverse carpal ligament', 'roof of carpal tunnel'],
    meshes: ['Flexor retinaculum of wrist'],
  },
  {
    label: 'Cubital fossa',
    terms: ['antecubital fossa', 'elbow pit'],
    records: ['biceps-brachii', 'brachial-artery', 'median-nerve'],
    focus: ['Articular capsule of elbow joint'],
    note: 'Its contents: biceps tendon, brachial artery and median nerve',
  },
  { label: 'Funny bone', terms: [], records: ['ulnar-nerve'], focus: ['Articular capsule of elbow joint'], note: 'Ulnar nerve at the elbow' },
  // Lower limb
  {
    label: 'Knee joint',
    terms: ['knee'],
    records: ['patella', 'patellar-ligament'],
    meshes: [
      'Anterior cruciate ligament', 'Posterior cruciate ligament', 'Medial meniscus', 'Lateral meniscus',
      'Superficial part of tibial collateral ligament', 'Fibular collateral ligament',
    ],
    note: 'Patella, patellar ligament, cruciates, menisci and collaterals',
  },
  { label: 'Anterior cruciate ligament (ACL)', terms: ['ACL', 'anterior cruciate ligament'], meshes: ['Anterior cruciate ligament'] },
  { label: 'Posterior cruciate ligament (PCL)', terms: ['PCL', 'posterior cruciate ligament'], meshes: ['Posterior cruciate ligament'] },
  {
    label: 'Medial collateral ligament of knee (MCL)',
    terms: ['MCL', 'medial collateral ligament', 'tibial collateral ligament'],
    meshes: ['Superficial part of tibial collateral ligament', 'Deep part of tibial collateral ligament'],
  },
  { label: 'Lateral collateral ligament of knee (LCL)', terms: ['LCL', 'lateral collateral ligament'], meshes: ['Fibular collateral ligament'] },
  { label: 'Menisci', terms: ['meniscus', 'knee cartilage'], meshes: ['Medial meniscus', 'Lateral meniscus'] },
  { label: 'Hamstrings', terms: ['hamstring muscles'], records: ['biceps-femoris', 'semitendinosus', 'semimembranosus'], note: 'Biceps femoris, semitendinosus and semimembranosus' },
  { label: 'Gluteal muscles', terms: ['glutes', 'buttock', 'buttocks'], records: ['gluteus-maximus', 'gluteus-medius', 'gluteus-minimus'] },
  { label: 'Calf muscles', terms: ['calf', 'triceps surae'], records: ['gastrocnemius', 'soleus'], note: 'Gastrocnemius and soleus' },
  { label: 'Achilles tendon', terms: ['calcaneal tendon', 'tendo calcaneus', 'tendoachilles'], records: ['gastrocnemius'], focus: ['Calcaneal tendon'], note: 'Shown with gastrocnemius' },
  { label: 'IT band', terms: ['iliotibial band', 'ITB'], meshes: ['Iliotibial tract'], note: 'Iliotibial tract' },
  { label: 'Hip joint', terms: ['hip'], meshes: ['Articular capsule of hip joint', 'Acetabular labrum', 'Ligament of head of femur'] },
  {
    label: 'Ankle ligaments',
    terms: ['ankle', 'ankle joint'],
    meshes: ['Anterior talofibular ligament', 'Posterior talofibular ligament', 'Calcaneofibular ligament', 'Tibiocalcaneal ligament', 'Tibionavicular ligament', 'Posterior tibiotalar ligament'],
  },
  {
    label: 'Femoral triangle',
    terms: ["Scarpa's triangle"],
    records: ['femoral-nerve', 'femoral-artery', 'femoral-vein', 'sartorius', 'adductor-longus'],
    meshes: ['Inguinal ligament'],
    focus: ['Pectineus muscle'],
    note: 'Inguinal ligament, sartorius, adductor longus and the femoral nerve and vessels',
  },
  { label: 'Inguinal ligament', terms: ["Poupart's ligament", 'Poupart ligament'], meshes: ['Inguinal ligament'] },
  { label: 'Tensor fasciae latae', terms: ['TFL', 'tensor fascia lata'], meshes: ['Tensor fasciae latae'] },
  { label: 'Plantar aponeurosis', terms: ['plantar fascia'], meshes: ['Plantar aponeurosis'] },
  {
    label: 'Ankle retinacula',
    terms: ['ankle retinaculum'],
    meshes: [
      'Flexor retinaculum of ankle', 'Superior extensor retinaculum of ankle', 'Inferior extensor retinaculum of ankle',
    ],
    note: 'Flexor and extensor',
  },
  // Trunk
  { label: 'Ribs', terms: ['rib cage', 'ribcage'], records: ['first-rib'], meshes: RIBS },
  {
    label: 'Heart',
    terms: ['cardiac chambers', 'heart chambers'],
    records: ['right-atrium', 'right-ventricle', 'left-atrium', 'left-ventricle'],
    note: 'All four chambers',
  },
  { label: 'Mitral valve', terms: ['bicuspid valve', 'left atrioventricular valve'], meshes: ['Posterior leaflet of left atrioventricular valve'], note: 'Posterior leaflet only' },
  { label: 'Tricuspid valve', terms: ['right atrioventricular valve'], meshes: ['Inferior leaflet of right atrioventricular valve', 'Septal leaflet of right atrioventricular valve'], note: 'Inferior and septal leaflets' },
  { label: 'Lungs', terms: ['lung'], records: ['right-lung', 'left-lung'] },
  { label: 'Aorta', terms: [], records: ['aortic-arch', 'abdominal-aorta'], note: 'Thoracic and abdominal' },
  { label: 'Windpipe', terms: [], records: ['trachea'], note: 'Trachea and main bronchi' },
  { label: 'Thymus', terms: [], meshes: ['Left lobe of thymus', 'Right lobe of thymus'] },
  { label: 'Adrenal gland', terms: ['adrenals', 'adrenal glands'], meshes: ['Suprarenal gland'], note: 'Suprarenal gland' },
  { label: 'Tailbone', terms: [], records: ['hip-bone-pelvis'], focus: ['Coccyx'], note: 'Coccyx, shown with the pelvis' },
  {
    label: 'Spine',
    terms: ['vertebral column', 'backbone', 'vertebrae', 'spinal column'],
    records: ['atlas-axis', 'cervical-vertebrae', 'thoracic-vertebrae', 'lumbar-vertebrae'],
    note: 'C1 to L5',
  },
  { label: 'Abs', terms: ['six pack', 'abdominal muscles'], records: ['rectus-abdominis', 'external-oblique', 'internal-oblique', 'transversus-abdominis'], note: 'Abdominal wall muscles' },
  { label: 'Pecs', terms: ['chest muscles', 'pectorals'], records: ['pectoralis-major', 'pectoralis-minor'], note: 'Pectoralis major and minor' },
];
