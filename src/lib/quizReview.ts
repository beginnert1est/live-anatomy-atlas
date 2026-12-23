import type { QuizQuestion } from '../types/anatomy';

export type ReviewDecision = 'approved' | 'flagged';

export interface QuizReview {
  decision: ReviewDecision;
  /** What is wrong, for a flag; optional for an approval */
  note: string;
  /** Date of the decision, YYYY-MM-DD */
  at: string;
  /** Fingerprint of the question as it was reviewed. If the question changes, the review no longer applies. */
  fingerprint: string;
  /** Set when an AI pre-review made the decision rather than the author */
  by?: 'ai';
}

export type QuizReviews = Record<string, QuizReview>;

/** Short hash of everything a reviewer reads, so an edit after approval sends the question back to draft. */
export function questionFingerprint(q: QuizQuestion): string {
  const content = JSON.stringify([
    q.kind,
    q.prompt,
    q.clinicalContext ?? '',
    q.markedIds ?? [],
    q.targetIds,
    (q.choices ?? []).map((c) => [c.id, c.label, c.sublabel ?? '', c.correct]),
    q.highlightIds,
    q.explanation,
    q.source,
  ]);
  let h = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    h ^= content.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export type ReviewState = 'todo' | 'approved' | 'flagged' | 'changed';

/** Where a question stands: an approval or flag only counts for the version of the question that was reviewed. */
export function reviewState(q: QuizQuestion, reviews: QuizReviews): ReviewState {
  const r = reviews[q.id];
  if (!r) return 'todo';
  if (r.fingerprint !== questionFingerprint(q)) return 'changed';
  return r.decision;
}

/** Mark approved questions as reviewed, in place. */
export function applyReviews(questions: QuizQuestion[], reviews: QuizReviews): void {
  for (const q of questions) {
    if (reviewState(q, reviews) === 'approved') q.status = 'reviewed';
  }
}
