import { describe, expect, it } from 'vitest';
import { STRUCTURE_RECORDS } from '../lib/anatomyGraph';
import { forFemaleBody, HIDDEN_ON_HER } from './femaleRecords';
import { FEMALE_EDITS } from './quiz/female';
import femaleManifest from './generated/female-manifest.json';
import femaleRaw from './structures/female-structures.json';

const female = forFemaleBody(STRUCTURE_RECORDS);
const byId = new Map(female.map((r) => [r.id, r]));
const words = (id: string) => (byId.get(id)?.details ?? []).map((d) => d.text).join(' ');

describe('cards for the female body', () => {
  it('has one card for each id and hides the parts she lacks', () => {
    expect(byId.size).toBe(female.length);
    expect([...HIDDEN_ON_HER].sort()).toEqual(['prostate', 'testis']);
    expect(female).toHaveLength(STRUCTURE_RECORDS.length - HIDDEN_ON_HER.size + femaleRaw.cards.length);
  });

  it('applies every change', () => {
    for (const change of femaleRaw.changes) {
      if (change.hide) continue;
      const before = STRUCTURE_RECORDS.find((r) => r.id === change.id);
      expect(before, change.id).toBeDefined();
      expect(byId.get(change.id)).not.toEqual(before);
      for (const [from, to] of change.replace ?? []) {
        expect(before?.details.some((d) => d.text.includes(from)), from).toBe(true);
        expect(words(change.id)).toContain(to);
      }
    }
  });

  it('keeps the target and roots of a changed fact', () => {
    const fact = byId.get('levator-ani')?.facts.find((f) => f.relation === 'innervated_by');
    expect(fact?.target).toBe('pudendal-nerve');
    expect(fact?.extent).toBe('partial');
  });

  it('never says on her that levator ani includes coccygeus', () => {
    const quiz = Object.values(FEMALE_EDITS).map((e) => e.explanation ?? '');
    expect(quiz.filter((x) => /coccygeus is included|includes coccygeus|iliococcygeus and coccygeus/.test(x))).toEqual([]);
    expect(FEMALE_EDITS['pp-l-sacrospinous-coccygeus'].highlightIds).toContain('coccygeus');
  });

  it('gives coccygeus its own card, apart from levator ani', () => {
    expect(byId.get('levator-ani')?.meshes).not.toContain('Coccygeus muscle');
    expect(byId.get('coccygeus')?.meshes).toEqual(['Coccygeus muscle']);
    expect(byId.get('levator-ani')?.facts.find((f) => f.relation === 'innervated_by')?.lead).toMatch(/^Levator ani nerve/);
  });

  it('gives the male body the same coccygeus card', () => {
    const male = new Map(STRUCTURE_RECORDS.map((r) => [r.id, r]));
    expect(male.get('levator-ani')?.meshes).toEqual(['Pubococcygeus muscle', 'Iliococcygeus muscle', 'External anal sphincter']);
    expect(male.get('coccygeus')).toEqual(byId.get('coccygeus'));
  });

  it('marks everything written for her as reviewed', () => {
    const own = femaleRaw.cards.flatMap((c) => [...c.facts, ...c.details]);
    expect(own.filter((x) => x.status !== 'reviewed' || !x.reviewed_by)).toEqual([]);
    expect(byId.get('levator-ani')?.facts[0].status).toBe('reviewed');
  });

  it('points only at cards and parts she has', () => {
    const parts = new Set(femaleManifest.structures.flatMap((s) => [s.baseName, s.originalName]));
    const own = [...femaleRaw.cards, ...femaleRaw.changes.filter((c) => c.meshes)];
    expect(own.flatMap((r) => r.meshes ?? []).filter((m) => !parts.has(m))).toEqual([]);
    const targets = female.flatMap((r) => [
      ...r.facts.map((f) => f.target),
      ...r.details.flatMap((d) => [...d.text.matchAll(/\[\[([^|\]]+)\|/g)].map((m) => m[1])),
    ]);
    expect(targets.filter((id) => !byId.has(id))).toEqual([]);
  });

  it('has no male anatomy left in the wording', () => {
    const male = /penis|penile|scrot|testi[cs]|prostat|spermatic|cremaster|varicocele/i;
    const left = female.filter((r) => r.details.some((d) => male.test(d.text)) || r.facts.some((f) => male.test(f.note ?? '')));
    expect(left.map((r) => r.id)).toEqual(['vestibular-bulb']);
  });
});
