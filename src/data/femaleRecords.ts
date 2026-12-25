import type { AnatomyStructureRecord, DetailField, RelationFact, RelationKind } from '../types/anatomy';
import femaleRaw from './structures/female-structures.json';

/** What differs on her from a card written for the male. Anything not named stays as it is. */
interface CardChange {
  id: string;
  /** She has no such part */
  hide?: boolean;
  name?: string;
  meshes?: string[];
  'meshes+'?: string[];
  /** Merged into the fact of that kind, so its target and roots stay */
  facts?: Partial<Record<RelationKind, Partial<RelationFact>>>;
  /** Old and new words in the details */
  replace?: string[][];
  source?: Partial<Record<DetailField, string>>;
}

/** Her cards and rewordings were approved together. The reviewer's name was not recorded. */
const REVIEWED = { status: 'reviewed', reviewed_by: 'Clinical review of the female model, 25 December 2026' } as const;

const CHANGES = new Map((femaleRaw.changes as CardChange[]).map((c) => [c.id, c]));

/** Cards for parts she lacks, such as the prostate. */
export const HIDDEN_ON_HER = new Set((femaleRaw.changes as CardChange[]).filter((c) => c.hide).map((c) => c.id));

/** Cards whose nerve note was written for her. The shared cards do not show theirs. */
export const NERVE_NOTE_SHOWN = new Set([
  ...femaleRaw.cards.filter((c) => c.facts.some((f) => f.relation === 'innervated_by')).map((c) => c.id),
  ...(femaleRaw.changes as CardChange[]).filter((c) => c.facts?.innervated_by?.note).map((c) => c.id),
]);

function changeCard(rec: AnatomyStructureRecord): AnatomyStructureRecord {
  const change = CHANGES.get(rec.id);
  if (!change) return rec;
  return {
    ...rec,
    name: change.name ?? rec.name,
    meshes: [...(change.meshes ?? rec.meshes), ...(change['meshes+'] ?? [])],
    facts: rec.facts.map((fact) => {
      const edit = change.facts?.[fact.relation];
      return edit ? { ...fact, ...edit, ...REVIEWED } : fact;
    }),
    details: rec.details.map((detail) => {
      const text = (change.replace ?? []).reduce((words, [from, to]) => words.replace(from, to), detail.text);
      if (text === detail.text) return detail;
      return { ...detail, text, source: change.source?.[detail.field] ?? detail.source, ...REVIEWED };
    }),
  };
}

/** Every card for the female body: the shared ones with her wording and parts, then those only she has. */
export function forFemaleBody(records: AnatomyStructureRecord[]): AnatomyStructureRecord[] {
  return [
    ...records.filter((r) => !HIDDEN_ON_HER.has(r.id)).map(changeCard),
    ...(femaleRaw.cards as unknown as AnatomyStructureRecord[]),
  ];
}
