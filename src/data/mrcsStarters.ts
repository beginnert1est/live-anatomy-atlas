import type { CuratedRegionId, ViewScope } from '../types/anatomy';
import { getLimbView } from '../lib/limbViews';
import { IS_FEMALE } from './body';

/** [record id, label] */
export type MrcsStarter = [string, string];

/** High-yield structures offered before anything is selected, for the whole body. */
export const MRCS_STARTERS: MrcsStarter[] = [
  ['biceps-brachii', 'Biceps brachii'],
  ['scaphoid', 'Scaphoid (hand)'],
  ['sciatic-nerve', 'Sciatic nerve'],
  ['circle-of-willis', 'Circle of Willis'],
  ['facial-nerve', 'Facial nerve (CN VII)'],
  ['spinal-cord-tracts', 'Spinal cord tracts'],
  ['aortic-arch', 'Aortic arch'],
  ['kidney', 'Kidney'],
  ['gallbladder', 'Gallbladder'],
  ['pudendal-nerve', 'Pudendal nerve'],
];

/** The same for each region. A phone shows about three without scrolling, so the first three matter most. */
export const REGION_STARTERS: Record<CuratedRegionId, MrcsStarter[]> = {
  'upper-limb': [
    ['median-nerve', 'Median nerve'],
    ['radial-nerve', 'Radial nerve'],
    ['axillary-nerve', 'Axillary nerve'],
    ['ulnar-nerve', 'Ulnar nerve'],
    ['brachial-plexus-roots', 'Brachial plexus roots'],
    ['supraspinatus', 'Supraspinatus'],
    ['brachial-artery', 'Brachial artery'],
    ['biceps-brachii', 'Biceps brachii'],
  ],
  'left-hand': [
    ['scaphoid', 'Scaphoid'],
    ['flexor-retinaculum-wrist', 'Flexor retinaculum'],
    ['median-nerve', 'Median nerve'],
    ['deep-ulnar-nerve', 'Deep branch of ulnar nerve'],
    ['lunate', 'Lunate'],
    ['superficial-palmar-arch', 'Superficial palmar arch'],
    ['finger-pulleys', 'Finger pulleys'],
    ['first-extensor-sheath', 'First extensor compartment'],
  ],
  'head-neck': [
    ['facial-nerve', 'Facial nerve (CN VII)'],
    ['recurrent-laryngeal-nerve', 'Recurrent laryngeal nerve'],
    ['parotid-gland', 'Parotid gland'],
    ['thyroid-gland', 'Thyroid gland'],
    ['submandibular-gland', 'Submandibular gland'],
    ['trigeminal-nerve', 'Trigeminal nerve (CN V)'],
    ['internal-jugular-vein', 'Internal jugular vein'],
    ['common-carotid-artery', 'Common carotid artery'],
  ],
  brain: [
    ['circle-of-willis', 'Circle of Willis'],
    ['middle-meningeal-artery', 'Middle meningeal artery'],
    ['cavernous-sinus', 'Cavernous sinus'],
    ['oculomotor-nerve', 'Oculomotor nerve (CN III)'],
    ['abducens-nerve', 'Abducens nerve (CN VI)'],
    ['ventricular-system', 'Ventricles'],
    ['pituitary-gland', 'Pituitary gland'],
    ['brainstem', 'Brainstem'],
  ],
  thorax: [
    ['aortic-arch', 'Aortic arch'],
    ['left-coronary-artery', 'Left coronary artery'],
    ['thoracic-duct', 'Thoracic duct'],
    ['right-coronary-artery', 'Right coronary artery'],
    ['azygos-vein', 'Azygos vein'],
    ['oesophagus', 'Oesophagus'],
    ['diaphragm', 'Diaphragm'],
    ['internal-thoracic-artery', 'Internal thoracic artery'],
  ],
  'abdomen-pelvis': [
    ['appendix', 'Appendix'],
    ['gallbladder', 'Gallbladder'],
    ['inguinal-ligament', 'Inguinal ligament'],
    ['bile-duct', 'Common bile duct'],
    ['pancreas', 'Pancreas'],
    ['superior-mesenteric-artery', 'Superior mesenteric artery'],
    ['kidney', 'Kidney'],
    ['hepatic-portal-vein', 'Portal vein'],
  ],
  'pelvis-perineum': [
    ['pudendal-nerve', 'Pudendal nerve'],
    ['levator-ani', 'Levator ani'],
    ['ureter', 'Ureter'],
    ['prostate', 'Prostate'],
    ['urinary-bladder', 'Bladder'],
    ['internal-iliac-artery', 'Internal iliac artery'],
    ['anal-canal', 'Anal canal'],
    ['testis', 'Testis'],
  ],
  'back-spine': [
    ['spinal-cord-tracts', 'Spinal cord tracts'],
    ['cauda-equina', 'Cauda equina'],
    ['intervertebral-discs', 'Intervertebral discs'],
    ['atlas-axis', 'Atlas and axis'],
    ['lumbar-vertebrae', 'Lumbar vertebrae'],
    ['ligamenta-flava', 'Ligamenta flava'],
    ['erector-spinae', 'Erector spinae'],
    ['trapezius', 'Trapezius'],
  ],
  'lower-limbs': [
    ['sciatic-nerve', 'Sciatic nerve'],
    ['femoral-artery', 'Femoral artery'],
    ['common-fibular-nerve', 'Common fibular nerve'],
    ['femoral-nerve', 'Femoral nerve'],
    ['great-saphenous-vein', 'Great saphenous vein'],
    ['obturator-nerve', 'Obturator nerve'],
    ['piriformis', 'Piriformis'],
    ['deep-femoral-artery', 'Deep femoral artery'],
  ],
  'left-knee': [
    ['anterior-cruciate-ligament', 'Anterior cruciate'],
    ['medial-meniscus', 'Medial meniscus'],
    ['popliteal-artery', 'Popliteal artery'],
    ['posterior-cruciate-ligament', 'Posterior cruciate'],
    ['medial-collateral-ligament', 'Medial collateral'],
    ['common-fibular-nerve', 'Common fibular nerve'],
    ['patella', 'Patella'],
    ['anserine-bursa', 'Anserine bursa'],
  ],
  'left-foot': [
    ['talus', 'Talus'],
    ['atfl', 'Anterior talofibular ligament'],
    ['calcaneus', 'Calcaneus'],
    ['deltoid-ligament', 'Deltoid ligament'],
    ['dorsalis-pedis-artery', 'Dorsalis pedis artery'],
    ['spring-ligament', 'Spring ligament'],
    ['lisfranc-ligaments', 'Lisfranc ligaments'],
    ['plantar-aponeurosis', 'Plantar aponeurosis'],
  ],
};

/** Lists that differ on the female body. */
export const FEMALE_REGION_STARTERS: Partial<Record<CuratedRegionId, MrcsStarter[]>> = {
  'pelvis-perineum': [
    ['pudendal-nerve', 'Pudendal nerve'],
    ['levator-ani', 'Levator ani'],
    ['uterus', 'Uterus'],
    ['ureter', 'Ureter'],
    ['uterine-artery', 'Uterine artery'],
    ['ovary', 'Ovary'],
    ['urinary-bladder', 'Bladder'],
    ['internal-iliac-artery', 'Internal iliac artery'],
  ],
};

/** The starting points for the region shown. Left, right and both sides of a limb share a list. */
export function getMrcsStarters(scope: ViewScope, female = IS_FEMALE): MrcsStarter[] {
  const view = getLimbView(scope);
  const region = view ? view.limb.scopes[view.limb.defaultSide] : scope;
  if (region === 'whole-body') return MRCS_STARTERS;
  const id = region as CuratedRegionId;
  return (female && FEMALE_REGION_STARTERS[id]) || REGION_STARTERS[id];
}
