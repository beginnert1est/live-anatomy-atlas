import { describe, expect, it } from 'vitest';
import { buildAllQuizQuestions } from '../../lib/quizEngine';
import { getShownMeshes, getStructureById } from '../../lib/anatomyGraph';
import femaleManifest from '../generated/female-manifest.json';
import { FEMALE_EDITS, forFemaleBody } from './female';

const names = new Set(femaleManifest.structures.flatMap((s) => [s.baseName, s.originalName]));
const isShown = (id: string) => {
  const rec = getStructureById(id);
  return !rec || getShownMeshes(rec).some((name) => names.has(name));
};
const male = buildAllQuizQuestions();
const female = forFemaleBody(male, isShown);

describe('quiz for the female body', () => {
  it('asks about no part she lacks', () => {
    const asked = female.flatMap((q) => [...q.targetIds, ...(q.markedIds ?? [])]);
    expect(asked.filter((id) => !isShown(id))).toEqual([]);
    expect(isShown('testis') || isShown('prostate')).toBe(false);
    const listed = Object.keys(FEMALE_EDITS).flatMap((id) => female.find((q) => q.id === `${id}-female`)?.highlightIds ?? []);
    expect(listed.filter((id) => !isShown(id))).toEqual([]);
  });

  it('has no male anatomy in its wording', () => {
    const words = /penis|penile|scrot|testi[cs]|prostat|vas deferens|spermatic|cremaster|varicocele/i;
    const text = (q: (typeof female)[number]) =>
      [q.prompt, q.clinicalContext, q.explanation, ...(q.choices ?? []).map((c) => c.label)].join(' ');
    expect(female.filter((q) => words.test(text(q))).map((q) => q.id)).toEqual([]);
  });

  it('uses every edit, keeps one right answer and gives edited questions their own id', () => {
    for (const id of Object.keys(FEMALE_EDITS)) {
      const q = female.find((f) => f.id === `${id}-female`);
      expect(q, id).toBeDefined();
      expect(female.some((f) => f.id === id)).toBe(false);
      if (q?.choices) expect(q.choices.filter((c) => c.correct)).toHaveLength(1);
    }
  });
});
