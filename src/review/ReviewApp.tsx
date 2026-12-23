import { useEffect, useMemo, useState } from 'react';
import { buildAllQuizQuestions } from '../lib/quizEngine';
import { getStructureById } from '../lib/anatomyGraph';
import { questionFingerprint, reviewState, type QuizReview, type QuizReviews, type ReviewState } from '../lib/quizReview';
import { CURATED_REGIONS, type CuratedRegionId, type QuizQuestion } from '../types/anatomy';
import { DATA_QUIZ_QUESTIONS } from '../data/quiz';
import aiNotes from '../data/quiz/ai-notes.json';

const AI_NOTES = aiNotes as Record<string, string>;

type Filter = 'todo' | 'flagged' | 'approved' | 'all';

const KIND_LABEL: Record<QuizQuestion['kind'], string> = {
  find_it: 'Find it',
  name_it: 'Name it',
  link_it: 'Link it',
  clinical: 'Clinical',
};

const STATE_LABEL: Record<ReviewState, string> = {
  todo: 'To review',
  changed: 'Edited since you reviewed it',
  approved: 'Approved',
  flagged: 'Flagged',
};

const STATE_STYLE: Record<ReviewState, string> = {
  todo: 'bg-atlas-panelSoft text-atlas-muted',
  changed: 'bg-amber-100 text-amber-900',
  approved: 'bg-teal-50 text-atlas-teal',
  flagged: 'bg-red-50 text-red-800',
};

const DATA_IDS = new Set(DATA_QUIZ_QUESTIONS.map((q) => q.id));

function names(ids: string[] = []): string {
  return ids.map((id) => getStructureById(id)?.name ?? id).join('; ');
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function matches(state: ReviewState, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'todo') return state === 'todo' || state === 'changed';
  return state === filter;
}

export default function ReviewApp() {
  const questions = useMemo(() => buildAllQuizQuestions(), []);
  const [reviews, setReviews] = useState<QuizReviews | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [region, setRegion] = useState<CuratedRegionId>('upper-limb');
  const [filter, setFilter] = useState<Filter>('todo');

  useEffect(() => {
    fetch('/__quiz-review')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then(setReviews)
      .catch(() => setError('Could not load reviews. This page only works on the local dev server (npm run dev).'));
  }, []);

  async function save(q: QuizQuestion, review: QuizReview | null) {
    setError(null);
    const res = await fetch('/__quiz-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: q.id, review }),
    });
    if (!res.ok) {
      setError(`Could not save ${q.id}: ${await res.text()}`);
      return;
    }
    setReviews(await res.json());
  }

  if (!reviews) {
    return <div className="p-8 text-atlas-muted">{error ?? 'Loading…'}</div>;
  }

  const stateOf = (q: QuizQuestion) => reviewState(q, reviews);
  const counts = (qs: QuizQuestion[]) => {
    const c = { todo: 0, approved: 0, flagged: 0 };
    for (const q of qs) {
      const s = stateOf(q);
      if (s === 'approved') c.approved++;
      else if (s === 'flagged') c.flagged++;
      else c.todo++;
    }
    return c;
  };
  const total = counts(questions);
  const aiApproved = questions.filter((q) => stateOf(q) === 'approved' && reviews[q.id]?.by === 'ai').length;
  const inRegion = questions.filter((q) => q.region === region);
  const shown = inRegion.filter((q) => matches(stateOf(q), filter));
  const regionLabel = CURATED_REGIONS.find((r) => r.id === region)?.label;

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 border-b border-atlas-border bg-atlas-panel/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-baseline gap-x-6 gap-y-1 px-6 py-3">
          <h1 className="font-serif text-xl">Quiz review</h1>
          <p className="text-sm text-atlas-muted">
            {questions.length} questions: <span className="text-atlas-teal">
              {total.approved} approved
              {aiApproved > 0 ? ` (${aiApproved} by AI)` : ''}
            </span>
            ,{' '}
            <span className="text-red-800">{total.flagged} flagged</span>, {total.todo} to review
          </p>
          <p className="text-xs text-atlas-muted">
            Saved to src/data/quiz/reviews.json. Approved questions count as reviewed. Editing a question sends it back for review.
          </p>
        </div>
        {error && <div className="bg-red-50 px-6 py-2 text-sm text-red-800">{error}</div>}
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-6 py-6">
        <nav className="w-56 shrink-0">
          <ul className="sticky top-24 space-y-1">
            {CURATED_REGIONS.map((r) => {
              const c = counts(questions.filter((q) => q.region === r.id));
              const active = r.id === region;
              return (
                <li key={r.id}>
                  <button
                    onClick={() => setRegion(r.id)}
                    className={`w-full rounded-md px-3 py-2 text-left text-sm ${active ? 'bg-atlas-ink text-atlas-paper' : 'hover:bg-atlas-panelSoft'}`}
                  >
                    <span className="block">{r.label}</span>
                    <span className={`block text-xs ${active ? 'text-atlas-paper/75' : 'text-atlas-muted'}`}>
                      {c.approved} approved · {c.flagged} flagged · {c.todo} to review
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <main className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="mr-4 font-serif text-lg">{regionLabel}</h2>
            {(['todo', 'flagged', 'approved', 'all'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full border px-3 py-1 text-sm ${filter === f ? 'border-atlas-ink bg-atlas-ink text-atlas-paper' : 'border-atlas-border bg-atlas-panel hover:bg-atlas-panelSoft'}`}
              >
                {f === 'todo' ? 'To review' : f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)} (
                {inRegion.filter((q) => matches(stateOf(q), f)).length})
              </button>
            ))}
          </div>

          {shown.length === 0 && <p className="text-atlas-muted">Nothing here.</p>}
          <ol className="space-y-4">
            {shown.map((q) => (
              <QuestionCard
                key={q.id}
                q={q}
                state={stateOf(q)}
                review={reviews[q.id]}
                onSave={(r) => save(q, r)}
              />
            ))}
          </ol>
        </main>
      </div>
    </div>
  );
}

function QuestionCard({
  q,
  state,
  review,
  onSave,
}: {
  q: QuizQuestion;
  state: ReviewState;
  review: QuizReview | undefined;
  onSave: (r: QuizReview | null) => void;
}) {
  const [flagging, setFlagging] = useState(false);
  const [note, setNote] = useState(review?.note ?? '');

  const decide = (decision: QuizReview['decision'], text: string) =>
    onSave({ decision, note: text.trim(), at: today(), fingerprint: questionFingerprint(q) });

  return (
    <li className="rounded-lg border border-atlas-border bg-atlas-panel p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-atlas-ink px-2 py-0.5 font-medium text-atlas-paper">{KIND_LABEL[q.kind]}</span>
        <span className={`rounded px-2 py-0.5 ${STATE_STYLE[state]}`}>
          {STATE_LABEL[state]}
          {state === 'approved' && review?.by === 'ai' ? ' by AI' : ''}
        </span>
        <span className="font-mono text-atlas-muted">{q.id}</span>
        <span className="text-atlas-muted">{DATA_IDS.has(q.id) ? 'data file' : 'built in'}</span>
      </div>

      {q.clinicalContext && <p className="mb-2 text-sm italic text-atlas-muted">{q.clinicalContext}</p>}
      <p className="mb-3 font-serif text-lg leading-snug">{q.prompt}</p>

      <dl className="grid grid-cols-[10rem_1fr] gap-x-4 gap-y-1.5 text-sm">
        {q.markedIds?.length ? (
          <>
            <dt className="text-atlas-muted">Lit before answering</dt>
            <dd>{names(q.markedIds)}</dd>
          </>
        ) : null}
        {q.choices ? (
          <>
            <dt className="text-atlas-muted">Choices</dt>
            <dd>
              <ul className="space-y-0.5">
                {q.choices.map((c) => (
                  <li key={c.id} className={c.correct ? 'font-medium text-atlas-teal' : ''}>
                    {c.correct ? '✓ ' : '· '}
                    {c.label}
                    {c.sublabel && <span className="text-atlas-muted"> ({c.sublabel})</span>}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        ) : (
          <>
            <dt className="text-atlas-muted">{q.kind === 'find_it' ? 'Accepted taps' : 'Answer'}</dt>
            <dd className="font-medium text-atlas-teal">{names(q.targetIds)}</dd>
          </>
        )}
        <dt className="text-atlas-muted">Lit after answering</dt>
        <dd>{names(q.highlightIds)}</dd>
        <dt className="text-atlas-muted">Explanation</dt>
        <dd>{q.explanation}</dd>
        <dt className="text-atlas-muted">Source</dt>
        <dd className="text-atlas-muted">{q.source}</dd>
      </dl>

      {AI_NOTES[q.id] && state !== 'approved' && (
        <p className="mt-3 rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <span className="font-medium">AI reviewer held this:</span> {AI_NOTES[q.id]}
        </p>
      )}

      {review?.note && !flagging && (
        <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-900">
          <span className="font-medium">Your note:</span> {review.note}
        </p>
      )}

      {flagging ? (
        <div className="mt-4 space-y-2">
          <textarea
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What is wrong, and how should it change?"
            className="h-24 w-full rounded-md border border-atlas-border bg-white p-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              disabled={!note.trim()}
              onClick={() => {
                decide('flagged', note);
                setFlagging(false);
              }}
              className="rounded-md bg-red-800 px-3 py-1.5 text-sm text-white disabled:opacity-40"
            >
              Save flag
            </button>
            <button onClick={() => setFlagging(false)} className="rounded-md px-3 py-1.5 text-sm hover:bg-atlas-panelSoft">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => decide('approved', '')}
            className="rounded-md bg-atlas-teal px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
          >
            Approve
          </button>
          <button
            onClick={() => setFlagging(true)}
            className="rounded-md border border-red-800 px-4 py-1.5 text-sm font-medium text-red-800 hover:bg-red-50"
          >
            Flag
          </button>
          {review && (
            <button onClick={() => onSave(null)} className="ml-auto rounded-md px-3 py-1.5 text-sm text-atlas-muted hover:bg-atlas-panelSoft">
              Clear decision
            </button>
          )}
        </div>
      )}
    </li>
  );
}
