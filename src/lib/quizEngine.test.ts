import { describe, expect, it } from 'vitest';
import { CURATED_REGIONS, type QuizRegionFilter } from '../types/anatomy';
import { getStructureById } from './anatomyGraph';
import { buildAllQuizQuestions, filterQuizQuestions, isShownIn } from './quizEngine';
import { QUIZ_DATA_FILES } from '../data/quiz';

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

describe('quiz questions kept as data', () => {
  const kinds = ['find_it', 'name_it', 'link_it', 'clinical'];
  const texts = (q: (typeof all)[number]) => [
    q.prompt,
    q.clinicalContext ?? '',
    q.explanation,
    q.source,
    ...(q.choices ?? []).flatMap((c) => [c.label, c.sublabel ?? '']),
  ];

  it.each(Object.entries(QUIZ_DATA_FILES))('%s questions belong to their file and are well formed', (region, file) => {
    for (const raw of file) {
      const q = raw as (typeof all)[number];
      expect(q.region, q.id).toBe(region);
      expect(kinds, q.id).toContain(q.kind);
      expect(q.status, q.id).toBe('draft');
      expect(q.source.trim(), q.id).not.toBe('');
      expect(q.explanation.trim(), q.id).not.toBe('');
      for (const t of texts(q)) expect(t, q.id).not.toMatch(/\u2014/);
      if (q.kind === 'name_it') expect(q.markedIds, q.id).toEqual(q.targetIds);
      if (q.kind === 'find_it') expect([q.choices, q.markedIds], q.id).toEqual([undefined, undefined]);
      if (q.kind === 'link_it' || q.kind === 'clinical') {
        expect(q.choices!.length, q.id).toBeGreaterThanOrEqual(3);
        expect(new Set(q.choices!.map((c) => c.id)).size, q.id).toBe(q.choices!.length);
        const right = q.choices!.find((c) => c.correct)!;
        if (getStructureById(right.id)) expect(q.targetIds, q.id).toContain(right.id);
      }
    }
  });

  it('only point at parts shown in their region', () => {
    for (const raw of Object.values(QUIZ_DATA_FILES).flat()) {
      const q = raw as (typeof all)[number];
      for (const id of [...q.targetIds, ...(q.markedIds ?? []), ...q.highlightIds]) {
        expect(isShownIn(id, q.region), `${q.id}: ${id} not shown in ${q.region}`).toBe(true);
      }
    }
  });
});
