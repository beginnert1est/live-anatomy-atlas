import { describe, expect, it } from 'vitest';
import { CURATED_REGIONS, type QuizRegionFilter } from '../types/anatomy';
import { getStructureById } from './anatomyGraph';
import { buildAllQuizQuestions, filterQuizQuestions } from './quizEngine';

const all = buildAllQuizQuestions();
const ids = (region: QuizRegionFilter) => filterQuizQuestions(all, region, 'all', 'all').map((q) => q.id);

describe('quiz region filters', () => {
  it('list questions about knee structures under Knee', () => {
    expect(ids('left-knee')).toEqual(
      expect.arrayContaining(['find-patellar-ligament', 'find-lateral-collateral', 'link-acl-artery', 'clin-acl-tear', 'clin-quadriceps-tendon', 'clin-prepatellar-bursitis', 'clin-bakers-cyst'])
    );
  });

  it('leave thigh questions out of Knee, although the muscles cross it', () => {
    expect(ids('lower-limbs')).toEqual(expect.arrayContaining(['find-femoral-muscle', 'link-quadriceps-femoris']));
    expect(ids('left-knee')).not.toContain('find-femoral-muscle');
    expect(ids('left-knee')).not.toContain('link-quadriceps-femoris');
  });

  it('leave out a region that does not show the highlighted structure', () => {
    expect(ids('head-neck')).toContain('link-genioglossus');
    expect(ids('brain')).not.toContain('link-genioglossus');
  });

  it('keep a question that belongs to a second region', () => {
    expect(ids('back-spine')).toContain('clin-cauda-equina');
    expect(ids('pelvis-perineum')).toContain('clin-cauda-equina');
  });

  it.each([
    ['left-hand', 'upper-limb'],
    ['left-knee', 'lower-limbs'],
    ['left-foot', 'lower-limbs'],
    ['brain', 'head-neck'],
    ['pelvis-perineum', 'abdomen-pelvis'],
  ] as const)('list everything in %s under %s too', (small, large) => {
    expect(ids(small).length).toBeGreaterThan(0);
    expect(ids(large)).toEqual(expect.arrayContaining(ids(small)));
  });

  it('have at least one question for every region', () => {
    for (const { id } of CURATED_REGIONS) expect(ids(id), id).not.toHaveLength(0);
  });
});

describe('quiz questions', () => {
  it('have unique ids and point to structures that exist', () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    for (const q of all) {
      expect(q.targetIds.length, q.id).toBeGreaterThan(0);
      for (const id of [...q.targetIds, ...(q.markedIds ?? []), ...q.highlightIds]) {
        expect(getStructureById(id), `${q.id}: ${id}`).not.toBeNull();
      }
    }
  });

  it('have exactly one correct choice', () => {
    for (const q of all.filter((x) => x.choices)) {
      expect(q.choices!.filter((c) => c.correct), q.id).toHaveLength(1);
    }
  });
});
