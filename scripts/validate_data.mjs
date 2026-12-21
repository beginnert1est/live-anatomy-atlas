import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const manifestPath = path.join(root, 'src', 'data', 'generated', 'body-manifest.json');
const structureFiles = [
  'upper-limb-bones.json',
  'upper-limb-muscles.json',
  'upper-limb-nerves.json',
  'upper-limb-vessels-lymph.json',
  'lower-limb-structures.json',
  'head-neck-structures.json',
  'thorax-structures.json',
  'abdomen-pelvis-structures.json',
  'brain-spine-structures.json',
].map((f) => path.join(root, 'src', 'data', 'structures', f));

if (!fs.existsSync(manifestPath)) {
  console.error(`FAIL: Export manifest missing at ${manifestPath}. Run npm run export:whole-body first.`);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const records = [];
for (const filePath of structureFiles) {
  const arr = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  for (const item of arr) records.push({ ...item, _file: path.basename(filePath) });
}

const exportedBaseNames = new Set(manifest.structures.map((s) => s.baseName));
const exportedOriginalNames = new Set(manifest.structures.map((s) => s.originalName));
const recordIds = new Set();

const errors = [];

// Knee scope is kept here so the validator can enforce the examiner's core
// structures while naming optional gaps for the lead to review.
const KNEE_SCOPE = [
  { concept: 'femur (distal end and articular landmarks)', baseNames: ['Femur'], core: true },
  { concept: 'tibia (proximal end and articular landmarks)', baseNames: ['Tibia'], core: true },
  { concept: 'fibula (head)', baseNames: ['Fibula'], core: true },
  { concept: 'patella', baseNames: ['Patella'], core: true },
  { concept: 'ACL', baseNames: ['Anterior cruciate ligament'], core: true },
  { concept: 'PCL', baseNames: ['Posterior cruciate ligament'], core: true },
  { concept: 'MCL (tibial collateral ligament)', baseNames: ['Superficial part of tibial collateral ligament', 'Deep part of tibial collateral ligament'], core: true },
  { concept: 'LCL (fibular collateral ligament)', baseNames: ['Fibular collateral ligament'], core: true },
  { concept: 'medial meniscus', baseNames: ['Medial meniscus'], core: true },
  { concept: 'lateral meniscus', baseNames: ['Lateral meniscus'], core: true },
  { concept: 'popliteal artery', baseNames: ['Popliteal artery'], core: true },
  { concept: 'common fibular nerve', baseNames: ['Common fibular nerve'], core: true },
  { concept: 'quadriceps tendon', baseNames: ['Quadriceps tendon'], core: false },
  { concept: 'rectus femoris', baseNames: ['Rectus femoris muscle'], core: false },
  { concept: 'vastus medialis', baseNames: ['Vastus medialis muscle'], core: false },
  { concept: 'vastus lateralis', baseNames: ['Vastus lateralis muscle'], core: false },
  { concept: 'vastus intermedius', baseNames: ['Vastus intermedius muscle'], core: false },
  { concept: 'biceps femoris', baseNames: ['Long head of biceps femoris', 'Short head of biceps femoris'], core: false },
  { concept: 'semitendinosus', baseNames: ['Semitendinosus muscle'], core: false },
  { concept: 'semimembranosus', baseNames: ['Semimembranosus muscle'], core: false },
  { concept: 'sartorius', baseNames: ['Sartorius muscle'], core: false },
  { concept: 'gracilis (pes anserinus)', baseNames: ['Gracilis muscle'], core: false },
  { concept: 'medial head of gastrocnemius', baseNames: ['Medial head of gastrocnemius'], core: false },
  { concept: 'lateral head of gastrocnemius', baseNames: ['Lateral head of gastrocnemius'], core: false },
  { concept: 'popliteus', baseNames: ['Popliteus muscle'], core: false },
  { concept: 'iliotibial tract', baseNames: ['Iliotibial tract'], core: false },
  { concept: 'popliteal vein', baseNames: ['Popliteal vein'], core: false },
  { concept: 'tibial nerve', baseNames: ['Tibial nerve'], core: false },
  { concept: 'popliteal fossa', baseNames: ['Popliteal fossa'], core: false },
  { concept: 'knee joint capsule', baseNames: ['Articular capsule of knee joint'], core: false },
  { concept: 'prepatellar bursa', baseNames: ['Prepatellar bursa'], core: false },
];

const KNEE_KNOWN_GAPS = [
  { concept: 'patellar ligament', baseNames: ['Patellar ligament'], reason: 'no mesh in the Z-Anatomy export' },
];

const kneeWarnings = [];
for (const item of KNEE_SCOPE) {
  const found = manifest.structures.filter((s) => item.baseNames.includes(s.baseName));
  const taggedBases = new Set(found.filter((s) => s.regions?.includes('left-knee')).map((s) => s.baseName));
  const leftFound = found.some((s) => (s.side === 'left' || s.side === 'midline') && taggedBases.has(s.baseName));
  const rightFound = found.some((s) => (s.side === 'right' || s.side === 'midline') && taggedBases.has(s.baseName));
  const missingSides = [];
  if (!leftFound) missingSides.push('left');
  if (!rightFound) missingSides.push('right');
  if (missingSides.length === 0) continue;

  const detail = 'missing or untagged ' + missingSides.join('/') + ' mesh';
  const message = 'Knee scope ' + (item.core ? 'core' : 'nice-to-have') + ' "' + item.concept + '": ' + detail;
  if (item.core) errors.push(message);
  else kneeWarnings.push(message);
}

for (const gap of KNEE_KNOWN_GAPS) {
  const found = manifest.structures.filter((s) => gap.baseNames.includes(s.baseName));
  if (found.length === 0) {
    console.warn('GAP (core, no mesh): ' + gap.concept + ' — ' + gap.reason);
    continue;
  }
  const taggedBases = new Set(found.filter((s) => s.regions?.includes('left-knee')).map((s) => s.baseName));
  const leftFound = found.some((s) => (s.side === 'left' || s.side === 'midline') && taggedBases.has(s.baseName));
  const rightFound = found.some((s) => (s.side === 'right' || s.side === 'midline') && taggedBases.has(s.baseName));
  if (!leftFound || !rightFound) {
    const missingSides = [];
    if (!leftFound) missingSides.push('left');
    if (!rightFound) missingSides.push('right');
    errors.push('Knee scope core "' + gap.concept + '": missing or untagged ' + missingSides.join('/') + ' mesh');
  }
}

if (kneeWarnings.length > 0) {
  console.warn('Knee scope warnings:');
  for (const warning of kneeWarnings) console.warn('  - ' + warning);
}

for (const rec of records) {
  if (recordIds.has(rec.id)) {
    errors.push(`Duplicate record id "${rec.id}" in ${rec._file}`);
  }
  recordIds.add(rec.id);
}

let totalFacts = 0;
let reviewedFacts = 0;

for (const rec of records) {
  if (!rec.id || !rec.name || !rec.type || !Array.isArray(rec.meshes) || rec.meshes.length === 0) {
    errors.push(`Record missing required fields: ${JSON.stringify(rec.id)} (${rec._file})`);
    continue;
  }

  for (const meshName of rec.meshes) {
    if (!exportedBaseNames.has(meshName) && !exportedOriginalNames.has(meshName)) {
      errors.push(`Record "${rec.id}" (${rec._file}) references missing exported mesh "${meshName}"`);
    }
  }

  for (const fact of rec.facts || []) {
    totalFacts++;
    if (fact.status === 'reviewed') reviewedFacts++;
    if (!recordIds.has(fact.target)) {
      errors.push(`Record "${rec.id}" fact "${fact.relation}" points to unknown target "${fact.target}"`);
    }
    if (!fact.source || typeof fact.source !== 'string' || !fact.source.trim()) {
      errors.push(`Record "${rec.id}" fact "${fact.relation}" -> "${fact.target}" is missing a source`);
    }
    if (fact.status !== 'draft' && fact.status !== 'reviewed') {
      errors.push(`Record "${rec.id}" fact has invalid status "${fact.status}"`);
    }
    if (fact.status === 'reviewed' && !fact.reviewed_by) {
      errors.push(`Record "${rec.id}" fact marked reviewed without reviewed_by`);
    }
  }

  for (const detail of rec.details || []) {
    totalFacts++;
    if (detail.status === 'reviewed') reviewedFacts++;
    if (!detail.source || !detail.source.trim()) {
      errors.push(`Record "${rec.id}" detail "${detail.field}" is missing a source`);
    }
    if (detail.status === 'reviewed' && !detail.reviewed_by) {
      errors.push(`Record "${rec.id}" detail "${detail.field}" marked reviewed without reviewed_by`);
    }
    const matches = detail.text.matchAll(/\[\[([a-z0-9-]+)\|([^\]]+)\]\]/g);
    for (const m of matches) {
      const targetId = m[1];
      if (!recordIds.has(targetId)) {
        errors.push(`Record "${rec.id}" detail "${detail.field}" links to unknown structure "${targetId}"`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('Anatomy data validation FAILED:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

console.log(
  `Anatomy data validated OK: ${records.length} MRCS records (${totalFacts} facts: ${reviewedFacts} reviewed, ${totalFacts - reviewedFacts} draft) matched against ${manifest.structures.length} exported whole-body meshes + ${manifest.attachments.count} muscle attachments.`
);
