import { describe, expect, it } from 'vitest';
import { buildAllQuizQuestions } from './quizEngine';
import { applyReviews, questionFingerprint, reviewState, type QuizReviews } from './quizReview';
import savedReviews from '../data/quiz/reviews.json';

describe('quiz review decisions', () => {
  const questions = buildAllQuizQuestions();

  it('every saved review names a real question and a valid decision', () => {
    const ids = new Set(questions.map((q) => q.id));
    for (const [id, r] of Object.entries(savedReviews as QuizReviews)) {
      expect(ids.has(id), id).toBe(true);
      expect(['approved', 'flagged']).toContain(r.decision);
      expect(r.at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (r.decision === 'flagged') expect(r.note.trim(), id).not.toBe('');
    }
  });

  it('only approved, unchanged questions become reviewed', () => {
    const [a, b, c] = questions.slice(0, 3).map((q) => ({ ...q, status: 'draft' as const }));
    const reviews: QuizReviews = {
      [a.id]: { decision: 'approved', note: '', at: '2026-12-22', fingerprint: questionFingerprint(a) },
      [b.id]: { decision: 'approved', note: '', at: '2026-12-22', fingerprint: questionFingerprint(b) },
      [c.id]: { decision: 'flagged', note: 'Wrong nerve', at: '2026-12-22', fingerprint: questionFingerprint(c) },
    };
    const edited = { ...b, explanation: b.explanation + ' Edited.' };
    const list = [a, edited, c];
    applyReviews(list, reviews);
    expect(list.map((q) => q.status)).toEqual(['reviewed', 'draft', 'draft']);
    expect(reviewState(edited, reviews)).toBe('changed');
    expect(reviewState(c, reviews)).toBe('flagged');
  });
});
