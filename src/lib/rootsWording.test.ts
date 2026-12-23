import { describe, expect, it } from 'vitest';
import { formatRoots, nerveRoots, rootsAfterNerve } from './rootsWording';
import { getStructureById } from './anatomyGraph';

const detail = (text: string) => ({ details: [{ field: 'roots', text }] }) as never;

describe('nerveRoots', () => {
  it('reads a list, a range, and stops at the description', () => {
    expect(nerveRoots(detail('C5, C6, C7 — terminal branch of the lateral cord.'))).toEqual(['C5', 'C6', 'C7']);
    expect(nerveRoots(detail('C5–T1 — largest terminal branch.'))).toEqual(['C5', 'C6', 'C7', 'C8', 'T1']);
    expect(nerveRoots(detail('C8, T1 (frequently with C7 fibres to FCU) — continuation'))).toEqual(['C8', 'T1']);
    expect(nerveRoots(detail('L1, L2; pierces the anterior surface of psoas major.'))).toEqual(['L1', 'L2']);
  });

  it('gives up on a sentence', () => {
    expect(nerveRoots(detail('Formed by union of C5 and C6 roots'))).toBeNull();
    expect(nerveRoots(detail('Anterior (ventral) rami of spinal nerves C5, C6, C7, C8, and T1.'))).toBeNull();
    expect(nerveRoots(null)).toBeNull();
  });

  it('reads the real musculocutaneous nerve as C5–C7', () => {
    expect(nerveRoots(getStructureById('musculocutaneous-nerve'))).toEqual(['C5', 'C6', 'C7']);
  });
});

describe('formatRoots', () => {
  it('writes three or more in a row as a range', () => {
    expect(formatRoots(['C5', 'C6', 'C7'])).toBe('C5–C7');
    expect(formatRoots(['C8', 'T1'])).toBe('C8, T1');
    expect(formatRoots(['C5', 'C7', 'C8'])).toBe('C5, C7, C8');
  });
});

describe('rootsAfterNerve', () => {
  const mc = getStructureById('musculocutaneous-nerve');
  it('shows the whole nerve and what the muscle takes when they differ', () => {
    expect(rootsAfterNerve(mc, ['C5', 'C6'])).toBe(' (C5–C7), C5, C6 to this muscle');
  });
  it('shows the nerve once when the muscle takes all of it', () => {
    expect(rootsAfterNerve(mc, ['C5', 'C6', 'C7'])).toBe(' (C5–C7)');
    expect(rootsAfterNerve(mc, undefined)).toBe(' (C5–C7)');
  });
  it('falls back to the muscle alone, or nothing', () => {
    expect(rootsAfterNerve(null, ['C5', 'C6'])).toBe(', C5, C6 to this muscle');
    expect(rootsAfterNerve(null, [])).toBe('');
  });
});
