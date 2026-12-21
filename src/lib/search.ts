import { SEARCH_TERMS } from '../data/searchTerms';
import {
  type LayerId,
  REGION_OPTIONS,
  type SelectedItem,
  type ViewScope,
} from '../types/anatomy';
import {
  areMeshesWithin,
  getMeshesForBase,
  getMeshInfo,
  getPlaceMeshes,
  getSelectionMeshes,
  getStructureForMesh,
  isMeshInScope,
  isSameSelection,
  MANIFEST,
  STRUCTURE_RECORDS,
} from './anatomyGraph';

export interface SearchResult {
  key: string;
  label: string;
  sublabel: string;
  /** Colours the dot beside the name. Regions have none. */
  layer: LayerId | null;
  /** What gets selected. Empty for a region. */
  items: SelectedItem[];
  /** Zoom to these part names instead of the whole selection */
  focus: string[] | null;
  region: ViewScope | null;
}

interface Field {
  words: string[];
  weight: number;
}

interface IndexEntry {
  result: SearchResult;
  /** Full names that count as an exact match */
  names: string[];
  fields: Field[];
  rank: number;
}

const KIND: Record<LayerId, string> = {
  bones: 'Bone',
  ligaments: 'Ligament or joint',
  cartilage: 'Cartilage',
  muscles: 'Muscle',
  arteries: 'Artery',
  veins: 'Vein',
  nerves: 'Nervous system',
  lymphatics: 'Lymphatic',
  organs: 'Organ',
};

// Most specific place first; limbs last, because their muscles reach onto the trunk
const REGION_ORDER: ViewScope[] = [
  'brain',
  'head-neck',
  'thorax',
  'abdomen-pelvis',
  'pelvis-perineum',
  'back-spine',
  'upper-limb',
  'lower-limbs',
];

const SMALL_LIMB_REGIONS: ViewScope[] = ['left-hand', 'left-knee', 'left-foot'];

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const IGNORED = new Set(['the', 'of', 'a', 'an', 'and', 'in', 'to', 'on']);
const splitWords = (text: string) => normalize(text).split(' ').filter((w) => w && !IGNORED.has(w));

/** The smallest region showing every given part, else the whole body. */
export function getScopeForMeshes(names: string[], current: ViewScope): ViewScope {
  const bases = [...new Set(names.map((n) => getMeshInfo(n)?.baseName ?? n))];
  const shows = (scope: ViewScope) =>
    bases.every((base) => getMeshesForBase(base).some((name) => isMeshInScope(name, scope)));
  if (shows(current)) return current;
  return REGION_ORDER.find(shows) ?? 'whole-body';
}

const regionLabel = (scope: ViewScope) => REGION_OPTIONS.find((r) => r.id === scope)?.label ?? '';

/** Hand, knee or foot when every part lies inside it, else the wider region. */
function getLabelRegion(meshes: string[], wider?: ViewScope): ViewScope {
  const bases = [...new Set(meshes.map((n) => getMeshInfo(n)?.baseName ?? n))];
  const small = SMALL_LIMB_REGIONS.find((r) => areMeshesWithin(bases, r));
  return small ?? wider ?? getScopeForMeshes(meshes, 'left-foot');
}

function describe(kind: string, meshes: string[], region = getLabelRegion(meshes)): string {
  const partSides = new Set(meshes.map((n) => `${getMeshInfo(n)?.baseName}|${getMeshInfo(n)?.side}`));
  const paired = [...partSides].some((p) => p.endsWith('|left') && partSides.has(p.replace(/left$/, 'right')));
  return [kind, regionLabel(region), paired ? 'left and right' : ''].filter(Boolean).join(' · ');
}

function buildIndex(): IndexEntry[] {
  const index: IndexEntry[] = [];
  // In a group, a part with facts brings its whole record, so that the facts open with it
  const meshItem = (base: string, inGroup: boolean): SelectedItem | null => {
    const name = getMeshesForBase(base)[0];
    if (!name) return null;
    const rec = getStructureForMesh(name);
    return rec && (inGroup || rec.meshes.length === 1) ? { kind: 'structure', id: rec.id } : { kind: 'mesh', name };
  };

  for (const t of SEARCH_TERMS) {
    const inGroup = (t.records?.length ?? 0) + (t.meshes?.length ?? 0) > 1;
    const items: SelectedItem[] = [
      ...(t.records ?? []).map((id): SelectedItem => ({ kind: 'structure', id })),
      ...(t.meshes ?? []).map((base) => meshItem(base, inGroup)).filter((x): x is SelectedItem => x !== null),
    ].filter((x, i, all) => all.findIndex((y) => isSameSelection(x, y)) === i);
    const meshes = items.flatMap(getSelectionMeshes);
    if (meshes.length === 0) continue;
    const layer = getMeshInfo(meshes[0])?.layer ?? null;
    index.push({
      result: {
        key: `term-${t.label}`,
        label: t.label,
        sublabel: t.note ?? describe(layer ? KIND[layer] : '', meshes),
        layer,
        items,
        focus: t.focus ?? null,
        region: null,
      },
      names: [t.label, ...t.terms].map(normalize),
      fields: [
        { words: splitWords(t.label), weight: 10 },
        { words: splitWords(t.terms.join(' ')), weight: 7 },
      ],
      rank: 3,
    });
  }

  for (const rec of STRUCTURE_RECORDS) {
    const item: SelectedItem = { kind: 'structure', id: rec.id };
    const meshes = getSelectionMeshes(item);
    const layer = meshes.length > 0 && rec.type !== 'space' ? getMeshInfo(meshes[0])?.layer ?? null : null;
    const region = getLabelRegion(getPlaceMeshes(rec).flatMap(getMeshesForBase), rec.region);
    // The brain and cord are filed as nerves in the source data
    const isNerve = rec.type === 'nerve' && /nerve/i.test(rec.name);
    const kind = isNerve ? 'Nerve' : rec.type === 'tendon' ? 'Tendon' : rec.type === 'bursa' ? 'Bursa' : rec.type === 'space' ? 'Space' : layer ? KIND[layer] : '';
    index.push({
      result: {
        key: `record-${rec.id}`,
        label: rec.name,
        sublabel: describe(kind, meshes, region),
        layer,
        items: [item],
        focus: null,
        region: null,
      },
      names: [
        rec.name,
        rec.name.replace(/\s*\(.*\)/, ''),
        ...rec.name.split('&'),
        rec.latinName ?? '',
        ...(rec.synonyms ?? []),
      ].map(normalize),
      fields: [
        { words: splitWords(rec.name), weight: 10 },
        { words: splitWords((rec.synonyms ?? []).join(' ')), weight: 7 },
        { words: splitWords(`${rec.latinName ?? ''} ${rec.meshes.join(' ')}`), weight: 4 },
        { words: splitWords(`${kind} ${rec.type} ${regionLabel(region)} ${regionLabel(rec.region)}`), weight: 1 },
      ],
      rank: 2,
    });
  }

  // Parts whose own name is already listed above, with extra search terms
  const seen = new Set(
    SEARCH_TERMS.filter((t) => !t.records && t.meshes?.length === 1 && t.meshes[0] === t.label).map((t) => t.label)
  );
  for (const mesh of MANIFEST.structures) {
    const base = mesh.baseName;
    if (seen.has(base) || getStructureForMesh(mesh.originalName, base)) continue;
    seen.add(base);
    const meshes = getMeshesForBase(base);
    const label = base.replace(/\*/g, '').trim();
    const isNerve = mesh.layer === 'nerves' && /\bnerve\b/i.test(base) && !/nucleus|root/i.test(base);
    const sublabel = describe(isNerve ? 'Nerve' : KIND[mesh.layer], meshes);
    index.push({
      result: {
        key: `mesh-${base}`,
        label,
        sublabel,
        layer: mesh.layer,
        items: [{ kind: 'mesh', name: mesh.originalName }],
        focus: null,
        region: null,
      },
      names: [normalize(label)],
      fields: [
        { words: splitWords(label), weight: 10 },
        { words: splitWords(sublabel), weight: 1 },
      ],
      rank: 1,
    });
  }

  for (const r of REGION_OPTIONS) {
    index.push({
      result: {
        key: `region-${r.id}`,
        label: r.label,
        sublabel: 'Region',
        layer: null,
        items: [],
        focus: null,
        region: r.id,
      },
      names: [normalize(r.label), ...r.label.split('&').map(normalize)],
      fields: [{ words: splitWords(r.label), weight: 10 }],
      rank: 4,
    });
  }
  return index;
}

let cachedIndex: IndexEntry[] | null = null;

/** Edits needed to turn one word into the other, counting a swap of neighbours as one. */
function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], before[j - 2] + 1);
      }
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

/** 0 to 1: how well a typed word matches a word in a name. */
function matchWord(typed: string, word: string, allowTypos: boolean): number {
  if (word === typed) return 1;
  // Kidneys finds kidney, and the other way round
  if (word === `${typed}s` || typed === `${word}s`) return 0.95;
  if (word.startsWith(typed)) return 0.8;
  // Short fragments turn up inside unrelated words: "acl" is in "supraclavicular"
  if (typed.length >= 4 && word.includes(typed)) return 0.4;
  if (allowTypos && typed.length >= 4) {
    const limit = typed.length >= 8 ? 2 : 1;
    if (editDistance(typed, word, limit) <= limit) return 0.3;
    // Still typing: compare with the start of the word
    if (word.length > typed.length && editDistance(typed, word.slice(0, typed.length), limit) <= limit) return 0.2;
  }
  return 0;
}

const SIDES = ['left', 'right'];
const isSameName = (a: string, b: string) => a === b || a === `${b}s` || a === `${b}es` || b === `${a}s`;

function score(entry: IndexEntry, phrase: string, typed: string[], sides: string[], allowTypos: boolean): number {
  let total = 0;
  for (const t of typed) {
    let best = 0;
    for (const f of entry.fields) {
      for (const w of f.words) best = Math.max(best, matchWord(t, w, allowTypos) * f.weight);
    }
    if (best === 0) return 0;
    total += best;
  }
  total /= typed.length;

  // "Left kidney" opens the kidneys, but "left lung" must not offer the right one
  const nameWords = entry.fields[0].words;
  for (const side of sides) {
    const other = side === 'left' ? 'right' : 'left';
    if (nameWords.includes(side)) total += 4;
    else if (nameWords.includes(other)) return 0;
  }

  const core = typed.join(' ');
  if (entry.names.some((n) => isSameName(n, phrase))) total += 30;
  else if (entry.names.some((n) => isSameName(n, core))) total += 20;
  else if (entry.names.some((n) => n.startsWith(phrase))) total += 6;
  return total + entry.rank * 0.3 - Math.min(entry.result.label.length, 80) / 40;
}

export function searchStructures(query: string, limit = 12): SearchResult[] {
  const all = splitWords(query);
  if (all.length === 0) return [];
  const withoutSides = all.filter((w) => !SIDES.includes(w));
  const typed = withoutSides.length > 0 ? withoutSides : all;
  const sides = withoutSides.length > 0 ? all.filter((w) => SIDES.includes(w)) : [];
  const phrase = normalize(query);
  cachedIndex ??= buildIndex();

  const run = (allowTypos: boolean) =>
    cachedIndex!
      .map((entry) => ({ entry, value: score(entry, phrase, typed, sides, allowTypos) }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value || a.entry.result.label.localeCompare(b.entry.result.label));

  const exact = run(false);
  return (exact.length > 0 ? exact : run(true)).slice(0, limit).map((x) => x.entry.result);
}
