import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Another folder can be checked by naming it, which the tests use
const root = path.resolve(process.argv[2] ?? path.join(__dirname, '..'));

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

// The regions a record can belong to: CuratedRegionId in src/types/anatomy.ts
const RECORD_REGIONS = [
  'upper-limb', 'left-hand', 'lower-limbs', 'left-knee', 'left-foot', 'head-neck',
  'brain', 'thorax', 'abdomen-pelvis', 'pelvis-perineum', 'back-spine',
];
const RIGHT_TAGS = { 'left-hand': 'right-hand', 'left-knee': 'right-knee', 'left-foot': 'right-foot' };
const PART_REGIONS = new Set([...RECORD_REGIONS, ...Object.values(RIGHT_TAGS), 'right-upper-limb']);

const taggedBases = {};
for (const left of Object.keys(RIGHT_TAGS)) {
  taggedBases[left] = new Set(manifest.structures.filter((s) => s.regions?.includes(left)).map((s) => s.baseName));
}
for (const s of manifest.structures) {
  for (const region of s.regions ?? []) {
    if (!PART_REGIONS.has(region)) errors.push(`Model part "${s.originalName}" has unknown region "${region}"`);
  }
  if (s.side === 'midline' && (exportedOriginalNames.has(`${s.baseName}.l`) || exportedOriginalNames.has(`${s.baseName}.r`))) {
    errors.push(`Model part "${s.originalName}" has a left or right twin but no side. Run python3 scripts/finish_regions.py`);
  }
  for (const [left, right] of Object.entries(RIGHT_TAGS)) {
    if (s.side === 'right' && taggedBases[left].has(s.baseName) !== Boolean(s.regions?.includes(right))) {
      errors.push(`Model part "${s.originalName}" does not match its left twin for "${right}". Run python3 scripts/finish_regions.py`);
    }
  }
}

// Knee scope is kept here so the validator can enforce the examiner's core
// structures while naming optional gaps for the lead to review.
const KNEE_SCOPE = [
  { concept: 'femur (distal end and articular landmarks)', baseNames: ['Femur'], core: true },
  { concept: 'tibia (proximal end and articular landmarks)', baseNames: ['Tibia'], core: true },
  { concept: 'fibula (head)', baseNames: ['Fibula'], core: true },
  { concept: 'patella', baseNames: ['Patella'], core: true },
  { concept: 'patellar ligament', baseNames: ['Patellar ligament'], core: true },
  { concept: 'ACL', baseNames: ['Anterior cruciate ligament'], core: true },
  { concept: 'PCL', baseNames: ['Posterior cruciate ligament'], core: true },
  { concept: 'MCL (tibial collateral ligament)', baseNames: ['Superficial part of tibial collateral ligament', 'Deep part of tibial collateral ligament'], core: true },
  { concept: 'LCL (fibular collateral ligament)', baseNames: ['Fibular collateral ligament'], core: true },
  { concept: 'medial meniscus', baseNames: ['Medial meniscus'], core: true },
  { concept: 'lateral meniscus', baseNames: ['Lateral meniscus'], core: true },
  { concept: 'popliteal artery', baseNames: ['Popliteal artery'], core: true },
  { concept: 'common fibular nerve', baseNames: ['Common fibular nerve'], core: true },
  { concept: 'quadriceps tendon', baseNames: ['Quadriceps tendon'], core: true },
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
  { concept: 'knee joint capsule', baseNames: ['Articular capsule of knee joint'], core: false },
  { concept: 'prepatellar bursae', baseNames: ['Subcutaneous prepatellar bursa', 'Subfascial prepatellar bursa', 'Subtendinous prepatellar bursa'], core: true },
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

// A space such as the popliteal fossa has no mesh: it lights up the parts around and inside it
const shownMeshes = (rec) => [...(rec.meshes ?? []), ...(rec.borders ?? []), ...(rec.contents ?? [])];

let totalFacts = 0;
let reviewedFacts = 0;

for (const rec of records) {
  if (!rec.id || !rec.name || !rec.type || !Array.isArray(rec.meshes) || shownMeshes(rec).length === 0) {
    errors.push(`Record missing required fields: ${JSON.stringify(rec.id)} (${rec._file})`);
    continue;
  }

  if (!RECORD_REGIONS.includes(rec.region)) {
    errors.push(`Record "${rec.id}" (${rec._file}) has unknown region "${rec.region}"`);
  }

  for (const meshName of [...shownMeshes(rec), ...(rec.view?.focus ?? [])]) {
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


// Quiz questions kept as data: one file per region, every part they name must be a record
const quizDir = path.join(root, 'src', 'data', 'quiz');
let quizCount = 0;
const quizIds = new Set();
for (const region of RECORD_REGIONS) {
  const file = path.join(quizDir, `${region}.json`);
  if (!fs.existsSync(file)) {
    errors.push(`Quiz file missing: src/data/quiz/${region}.json`);
    continue;
  }
  for (const q of JSON.parse(fs.readFileSync(file, 'utf8'))) {
    quizCount++;
    if (quizIds.has(q.id)) errors.push(`Duplicate quiz question id "${q.id}"`);
    quizIds.add(q.id);
    if (q.region !== region) errors.push(`Quiz question "${q.id}" has region "${q.region}" but sits in ${region}.json`);
    if (!q.source || !q.source.trim()) errors.push(`Quiz question "${q.id}" is missing a source`);
    if (q.status !== 'draft' && q.status !== 'reviewed') errors.push(`Quiz question "${q.id}" has invalid status "${q.status}"`);
    for (const id of [...(q.targetIds ?? []), ...(q.markedIds ?? []), ...(q.highlightIds ?? [])]) {
      if (!recordIds.has(id)) errors.push(`Quiz question "${q.id}" points to unknown structure "${id}"`);
    }
    if (!q.targetIds?.length) errors.push(`Quiz question "${q.id}" has no target`);
    if (q.choices && q.choices.filter((c) => c.correct).length !== 1) {
      errors.push(`Quiz question "${q.id}" needs exactly one correct choice`);
    }
  }
}

if (errors.length > 0) {
  console.error('Anatomy data validation FAILED:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

console.log(
  `Anatomy data validated OK: ${records.length} MRCS records (${totalFacts} facts: ${reviewedFacts} reviewed, ${totalFacts - reviewedFacts} draft) matched against ${manifest.structures.length} exported whole-body meshes + ${manifest.attachments.count} muscle attachments. ${quizCount} quiz questions in data files.`
);
