import bonesRaw from '../data/structures/upper-limb-bones.json';
import musclesRaw from '../data/structures/upper-limb-muscles.json';
import nervesRaw from '../data/structures/upper-limb-nerves.json';
import vesselsLymphRaw from '../data/structures/upper-limb-vessels-lymph.json';
import lowerLimbRaw from '../data/structures/lower-limb-structures.json';
import headNeckRaw from '../data/structures/head-neck-structures.json';
import thoraxRaw from '../data/structures/thorax-structures.json';
import abdomenPelvisRaw from '../data/structures/abdomen-pelvis-structures.json';
import brainSpineRaw from '../data/structures/brain-spine-structures.json';
import maleManifest from '../data/generated/body-manifest.json';
import femaleManifest from '../data/generated/female-manifest.json';
import { IS_FEMALE } from '../data/body';
import { HIDDEN_ON_HER, forFemaleBody } from '../data/femaleRecords';
import { getLimbView, keepSide } from './limbViews';
import type {
  AnatomyStructureRecord,
  BodyManifest,
  CuratedRegionId,
  ExportedStructureEntry,
  InnervationExtent,
  LayerId,
  RelationFact,
  RelationKind,
  BodySide,
  SelectedItem,
  ViewScope,
} from '../types/anatomy';

export const MANIFEST = (IS_FEMALE ? femaleManifest : maleManifest) as unknown as BodyManifest;

export const ALL_LAYERS: LayerId[] = [
  'bones',
  'ligaments',
  'cartilage',
  'muscles',
  'arteries',
  'veins',
  'nerves',
  'lymphatics',
  'organs',
];

/**
 * Cartilage has no model file of its own: the source model files it under bones, ligaments and
 * organs. These names pull it into one layer, including the fibrocartilage discs, menisci and labra.
 */
export const CARTILAGE_HOST_LAYERS: LayerId[] = ['bones', 'ligaments', 'organs'];
const CARTILAGE_NAME =
  /\bcartilage\b|\blabrum$|^(Lateral|Medial) meniscus$|^(Articular|Intervertebral|Interpubic) disc\b|^Nucleus pulposus\b|^Epiglottis$/;

export function resolveLayer(baseName: string, fileLayer: LayerId): LayerId {
  return CARTILAGE_HOST_LAYERS.includes(fileLayer) && CARTILAGE_NAME.test(baseName)
    ? 'cartilage'
    : fileLayer;
}

const SHARED_RECORDS: AnatomyStructureRecord[] = [
  ...(bonesRaw as AnatomyStructureRecord[]),
  ...(musclesRaw as AnatomyStructureRecord[]),
  ...(nervesRaw as AnatomyStructureRecord[]),
  ...(vesselsLymphRaw as AnatomyStructureRecord[]),
  ...(lowerLimbRaw as AnatomyStructureRecord[]),
  ...(headNeckRaw as AnatomyStructureRecord[]),
  ...(thoraxRaw as AnatomyStructureRecord[]),
  ...(abdomenPelvisRaw as AnatomyStructureRecord[]),
  ...(brainSpineRaw as AnatomyStructureRecord[]),
];

export const STRUCTURE_RECORDS = IS_FEMALE ? forFemaleBody(SHARED_RECORDS) : SHARED_RECORDS;

/** Every part a record lights up. For a space these belong to other records. */
export function getShownMeshes(rec: AnatomyStructureRecord): string[] {
  return [...rec.meshes, ...(rec.borders ?? []), ...(rec.contents ?? [])];
}

/** The parts that say where a record is: a space's borders run far beyond it. */
export function getPlaceMeshes(rec: AnatomyStructureRecord): string[] {
  return rec.view?.focus ?? rec.meshes;
}

export function recordMatchesScope(rec: AnatomyStructureRecord, scope: ViewScope): boolean {
  if (scope === 'whole-body') return true;
  if (rec.region === scope) return true;
  return getPlaceMeshes(rec).some(
    (base) =>
      isMeshInScope(base, scope) ||
      isMeshInScope(`${base}.l`, scope) ||
      isMeshInScope(`${base}.r`, scope)
  );
}

export function getRecordsByRegion(region: CuratedRegionId): AnatomyStructureRecord[] {
  return STRUCTURE_RECORDS.filter((r) => recordMatchesScope(r, region));
}

const recordById = new Map<string, AnatomyStructureRecord>();
const recordByMeshBaseName = new Map<string, AnatomyStructureRecord>();
const meshInfoByOriginalName = new Map<string, ExportedStructureEntry>();
const regionsByOriginalName = new Map<string, Set<ViewScope>>();
const regionLayerCounts = new Map<ViewScope, Record<LayerId, number>>();

for (const rec of STRUCTURE_RECORDS) {
  recordById.set(rec.id, rec);
  for (const m of rec.meshes) {
    recordByMeshBaseName.set(m, rec);
  }
}

function emptyLayerCountMap(): Record<LayerId, number> {
  return {
    bones: 0,
    ligaments: 0,
    cartilage: 0,
    muscles: 0,
    arteries: 0,
    veins: 0,
    nerves: 0,
    lymphatics: 0,
    organs: 0,
  };
}

const originalNamesByBase = new Map<string, string[]>();

function addSideRegions(mesh: ExportedStructureEntry, regs: Set<ViewScope>): void {
  if (regs.has('lower-limbs')) {
    // Midline parts such as the sacrum belong to either leg
    if (mesh.side !== 'right') regs.add('left-lower-limb');
    if (mesh.side !== 'left') regs.add('right-lower-limb');
  }
  if (regs.has('upper-limb') || regs.has('right-upper-limb')) regs.add('both-upper-limbs');
  if (regs.has('left-hand') || regs.has('right-hand')) regs.add('both-hands');
  if (regs.has('left-knee') || regs.has('right-knee')) regs.add('both-knees');
  if (regs.has('left-foot') || regs.has('right-foot')) regs.add('both-feet');
}

for (const mesh of MANIFEST.structures) {
  mesh.layer = resolveLayer(mesh.baseName, mesh.layer);
  meshInfoByOriginalName.set(mesh.originalName, mesh);
  const sameBase = originalNamesByBase.get(mesh.baseName);
  if (sameBase) sameBase.push(mesh.originalName);
  else originalNamesByBase.set(mesh.baseName, [mesh.originalName]);
  const regs = new Set<ViewScope>(mesh.regions ?? (mesh.tier === 'upper-limb-left' ? ['upper-limb'] : []));
  addSideRegions(mesh, regs);
  regionsByOriginalName.set(mesh.originalName, regs);

  // Tally whole-body + per-region layer counts
  const wb = regionLayerCounts.get('whole-body') ?? emptyLayerCountMap();
  wb[mesh.layer] = (wb[mesh.layer] ?? 0) + 1;
  regionLayerCounts.set('whole-body', wb);

  for (const r of regs) {
    const m = regionLayerCounts.get(r) ?? emptyLayerCountMap();
    m[mesh.layer] = (m[mesh.layer] ?? 0) + 1;
    regionLayerCounts.set(r, m);
  }
}

export function isMeshInScope(originalName: string, scope: ViewScope): boolean {
  if (scope === 'whole-body') return true;
  const regs = regionsByOriginalName.get(originalName);
  return regs ? regs.has(scope) : false;
}

/** Where to show a record: stay put if the current view already contains it. */
export function getScopeForRecord(rec: AnatomyStructureRecord, current: ViewScope): ViewScope {
  if (current === 'whole-body') return current;
  if (
    getLimbView(current) &&
    getPlaceMeshes(rec).some((base) => getMeshesForBase(base).some((name) => isMeshInScope(name, current)))
  ) {
    return current;
  }
  return keepSide(rec.region, current);
}

export function getLayerCountsForScope(scope: ViewScope): Record<LayerId, number> {
  return regionLayerCounts.get(scope) ?? emptyLayerCountMap();
}

/** Parts that would cover what people came to see, so they show only while they are selected. */
export const SHOWN_WHEN_SELECTED = new Set(['Pericardium', 'Thenar fascia', 'Hypothenar fascia']);

export function stripSide(name: string): string {
  if (name.endsWith('.l') || name.endsWith('.r')) return name.slice(0, -2);
  return name;
}

/** Whether every part lies inside the region, rather than merely running through it. */
export function areMeshesWithin(bases: string[], region: ViewScope): boolean {
  return (
    bases.length > 0 &&
    bases.every((base) =>
      getMeshesForBase(base).some(
        (name) =>
          isMeshInScope(name, region) &&
          !meshInfoByOriginalName.get(name)?.passesThrough?.includes(region)
      )
    )
  );
}

/** Every mesh sharing a base name: left, right and midline. */
export function getMeshesForBase(baseName: string): string[] {
  return originalNamesByBase.get(baseName) ?? [];
}

export function getStructureById(id: string | null | undefined): AnatomyStructureRecord | null {
  if (!id) return null;
  return recordById.get(id) ?? null;
}

export function getStructureForMesh(originalName: string, baseName?: string): AnatomyStructureRecord | null {
  const b = baseName ?? stripSide(originalName);
  return recordByMeshBaseName.get(b) ?? recordByMeshBaseName.get(originalName) ?? null;
}

export function getSide(meshName: string): BodySide | undefined {
  return meshName.endsWith('.l') ? 'l' : meshName.endsWith('.r') ? 'r' : undefined;
}

export function getSelectedSide(item: SelectedItem | undefined): BodySide | undefined {
  return item?.kind === 'mesh' ? getSide(item.name) : item?.side;
}

export function isSameSelection(a: SelectedItem, b: SelectedItem): boolean {
  if (a.kind === 'structure') return b.kind === 'structure' && a.id === b.id;
  // Left and right are highlighted together, so either side counts as the same selection
  return b.kind === 'mesh' && stripSide(a.name) === stripSide(b.name);
}

export function getSelectionLabel(item: SelectedItem): string {
  return item.kind === 'structure'
    ? getStructureById(item.id)?.name ?? item.id
    : stripSide(item.name);
}

/** Every mesh belonging to a selected item, on both sides. */
export function getSelectionMeshes(item: SelectedItem): string[] {
  const rec = item.kind === 'structure' ? getStructureById(item.id) : null;
  const bases = item.kind === 'mesh' ? [stripSide(item.name)] : rec ? getShownMeshes(rec) : [];
  return bases.flatMap(getMeshesForBase);
}

export function getMeshInfo(originalName: string): ExportedStructureEntry | null {
  return meshInfoByOriginalName.get(originalName) ?? null;
}

/** Whether the body shown now has any part of a structure. An id with no record is left to the data validator. */
export function isInThisBody(id: string): boolean {
  if (IS_FEMALE && HIDDEN_ON_HER.has(id)) return false;
  const rec = getStructureById(id);
  return !rec || getShownMeshes(rec).some((name) => meshInfoByOriginalName.has(name) || getMeshesForBase(name).length > 0);
}

/** The same part in the body shown now. One body can have a left and a right where the other has a single part. */
export function matchInThisBody(names: string[]): string[] {
  return [...new Set(names.flatMap((name) => (meshInfoByOriginalName.has(name) ? [name] : getMeshesForBase(stripSide(name)))))];
}

export interface ReverseRelationEntry {
  sourceRecord: AnatomyStructureRecord;
  fact: RelationFact;
}

export function getReverseRelations(targetId: string, relation: RelationKind): ReverseRelationEntry[] {
  const results: ReverseRelationEntry[] = [];
  for (const rec of STRUCTURE_RECORDS) {
    for (const fact of rec.facts) {
      if (fact.relation === relation && fact.target === targetId) {
        results.push({ sourceRecord: rec, fact });
      }
    }
  }
  return results;
}

export function getForwardRelations(
  id: string,
  relation: RelationKind
): Array<{ targetRecord: AnatomyStructureRecord; fact: RelationFact }> {
  const rec = getStructureById(id);
  if (!rec) return [];
  const results: Array<{ targetRecord: AnatomyStructureRecord; fact: RelationFact }> = [];
  for (const fact of rec.facts) {
    if (fact.relation === relation) {
      const targetRecord = getStructureById(fact.target);
      if (targetRecord) results.push({ targetRecord, fact });
    }
  }
  return results;
}

export interface HighlightResolution {
  primaryMeshBases: Set<string>;
  relatedMeshBases: Set<string>;
  xrayNerveMeshBases: Set<string>;
  hasFocus: boolean;
}

export function resolveHighlights(
  selectedStructureId: string | null,
  selectedRawMeshName: string | null
): HighlightResolution {
  const primaryMeshBases = new Set<string>();
  const relatedMeshBases = new Set<string>();
  const xrayNerveMeshBases = new Set<string>();

  if (selectedStructureId) {
    const rec = getStructureById(selectedStructureId);
    if (rec) {
      for (const m of rec.meshes) {
        primaryMeshBases.add(m);
        if (rec.type === 'nerve') xrayNerveMeshBases.add(m);
      }

      for (const m of rec.contents ?? []) primaryMeshBases.add(m);
      for (const m of rec.borders ?? []) relatedMeshBases.add(m);

      if (rec.type === 'muscle') {
        for (const { targetRecord } of getForwardRelations(rec.id, 'innervated_by')) {
          for (const m of targetRecord.meshes) {
            relatedMeshBases.add(m);
            if (targetRecord.type === 'nerve') xrayNerveMeshBases.add(m);
          }
        }
      } else if (rec.type === 'nerve') {
        for (const { sourceRecord } of getReverseRelations(rec.id, 'innervated_by')) {
          for (const m of sourceRecord.meshes) relatedMeshBases.add(m);
        }
      } else if (rec.type === 'bone') {
        for (const { sourceRecord } of getReverseRelations(rec.id, 'at_risk_in_fracture_of')) {
          for (const m of sourceRecord.meshes) {
            relatedMeshBases.add(m);
            if (sourceRecord.type === 'nerve') xrayNerveMeshBases.add(m);
          }
        }
      } else if (rec.type === 'artery') {
        for (const { sourceRecord } of getReverseRelations(rec.id, 'supplied_by')) {
          for (const m of sourceRecord.meshes) relatedMeshBases.add(m);
        }
        for (const { sourceRecord } of getReverseRelations(rec.id, 'continuation_of')) {
          for (const m of sourceRecord.meshes) relatedMeshBases.add(m);
        }
      } else if (rec.type === 'vein' || rec.type === 'lymph') {
        for (const { targetRecord } of getForwardRelations(rec.id, 'drains_to')) {
          for (const m of targetRecord.meshes) relatedMeshBases.add(m);
        }
        for (const { sourceRecord } of getReverseRelations(rec.id, 'drains_to')) {
          for (const m of sourceRecord.meshes) relatedMeshBases.add(m);
        }
      } else if (rec.type === 'organ') {
        for (const { targetRecord } of getForwardRelations(rec.id, 'supplied_by')) {
          for (const m of targetRecord.meshes) relatedMeshBases.add(m);
        }
      }
    }
  } else if (selectedRawMeshName) {
    const base = stripSide(selectedRawMeshName);
    primaryMeshBases.add(base);
    const info = getMeshInfo(selectedRawMeshName);
    if (info?.layer === 'nerves') {
      xrayNerveMeshBases.add(base);
    }
  }

  return {
    primaryMeshBases,
    relatedMeshBases,
    xrayNerveMeshBases,
    hasFocus: primaryMeshBases.size > 0,
  };
}

export function resolveSelectionHighlights(selection: SelectedItem[]): HighlightResolution {
  const parts = selection.map((item) =>
    item.kind === 'structure' ? resolveHighlights(item.id, null) : resolveHighlights(null, item.name)
  );
  const union = (pick: (h: HighlightResolution) => Set<string>) =>
    new Set(parts.flatMap((h) => [...pick(h)]));
  const primaryMeshBases = union((h) => h.primaryMeshBases);
  return {
    primaryMeshBases,
    relatedMeshBases: union((h) => h.relatedMeshBases),
    xrayNerveMeshBases: union((h) => h.xrayNerveMeshBases),
    hasFocus: primaryMeshBases.size > 0,
  };
}

/**
 * Matches exported `.ol` / `.el` bone attachment patch `muscleBase` names to the selected muscle record.
 */
export function getMatchingAttachmentBases(selectedStructureId: string | null): Set<string> {
  const out = new Set<string>();
  if (!selectedStructureId) return out;
  const rec = getStructureById(selectedStructureId);
  if (!rec || rec.type !== 'muscle') return out;

  const needles = [
    rec.name.toLowerCase(),
    `${rec.name.toLowerCase()} muscle`,
    ...rec.meshes.map((m) => m.toLowerCase()),
  ];

  for (const att of MANIFEST.attachments.items) {
    const mb = att.muscleBase.toLowerCase();
    if (needles.some((n) => mb === n || mb.includes(n) || n.includes(mb))) {
      out.add(att.originalName);
    }
  }
  return out;
}

export function formatExtentLabel(extent?: InnervationExtent): string {
  if (extent === 'main') return 'main supply';
  if (extent === 'partial') return 'partial';
  return 'full supply';
}

export function getReviewStats() {
  let totalFacts = 0;
  let reviewedFacts = 0;
  const byType: Record<string, number> = {};
  for (const rec of STRUCTURE_RECORDS) {
    byType[rec.type] = (byType[rec.type] ?? 0) + 1;
    for (const f of rec.facts) {
      totalFacts++;
      if (f.status === 'reviewed') reviewedFacts++;
    }
    for (const d of rec.details) {
      totalFacts++;
      if (d.status === 'reviewed') reviewedFacts++;
    }
  }
  return {
    totalRecords: STRUCTURE_RECORDS.length,
    totalFacts,
    reviewedFacts,
    draftFacts: totalFacts - reviewedFacts,
    byType,
  };
}
