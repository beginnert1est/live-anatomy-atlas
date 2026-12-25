import { describe, expect, it } from 'vitest';
import levels from './spineLevels-female.json';
import rawMeta from '../../public/ct/depict-044/meta.json';
import { fromCtSlice, matchCtToFemale, toCtSlice, type CtScan } from './ctScan';

const meta = rawMeta as unknown as Parameters<typeof matchCtToFemale>[0];
const her = matchCtToFemale(meta) as CtScan;

describe('CT beside the female body', () => {
  it('shows the vertebra the slice passes through', () => {
    for (const [name, low, high] of levels as Array<[string, number, number]>) {
      if (name === 'sacrum') continue;
      expect(her.level[Math.round(toCtSlice(her, 'axial', (low + high) / 2))], name).toBe(name);
    }
  });

  it('converts there and back, in every view', () => {
    for (const map of [her.map, ...Object.values(her.views).flatMap((v) => (v.map ? [v.map] : []))]) {
      const scan = { ...her, map };
      for (const [axis, at] of [['axial', 1.2], ['coronal', 0.01], ['sagittal', 0.05]] as const) {
        expect(fromCtSlice(scan, axis, toCtSlice(scan, axis, at))).toBeCloseTo(at, 4);
      }
    }
  });

  it('selects only parts she has', () => {
    const named = (name: string) => her.labels.find((l) => l?.name === name)!;
    expect(named('Prostate').parts).toEqual([]);
    expect(named('Urinary bladder').parts).toHaveLength(1);
  });

  it('leaves the male scan as it was', () => {
    expect(meta.labels.find((l) => l?.name === 'Prostate')!.parts).toHaveLength(1);
  });
});
