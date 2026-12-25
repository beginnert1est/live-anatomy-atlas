import { describe, expect, it } from 'vitest';
import { getScopeForRecord, getStructureById, STRUCTURE_RECORDS } from '../lib/anatomyGraph';
import { CURATED_REGIONS } from '../types/anatomy';
import { forFemaleBody } from './femaleRecords';
import { getMrcsStarters, MRCS_STARTERS } from './mrcsStarters';

const herIds = new Set(forFemaleBody(STRUCTURE_RECORDS).map((r) => r.id));

describe('MRCS starting points', () => {
  it('offers eight different structures in every region and ten for the whole body', () => {
    expect(getMrcsStarters('whole-body')).toBe(MRCS_STARTERS);
    for (const { id } of CURATED_REGIONS)
      for (const female of [false, true]) {
        expect(new Set(getMrcsStarters(id, female).map(([s]) => s)).size, id).toBe(8);
      }
  });

  it('opens each one without leaving the region', () => {
    for (const { id } of CURATED_REGIONS)
      for (const [s] of getMrcsStarters(id, false)) {
        const rec = getStructureById(s);
        expect(rec, s).toBeTruthy();
        expect(getScopeForRecord(rec!, id), `${s} in ${id}`).toBe(id);
      }
  });

  it('offers her only structures she has', () => {
    for (const scope of ['whole-body' as const, ...CURATED_REGIONS.map((r) => r.id)])
      for (const [s] of getMrcsStarters(scope, true)) expect(herIds.has(s), `${s} in ${scope}`).toBe(true);
  });

  it('gives both sides of a limb the same list', () => {
    expect(getMrcsStarters('right-knee')).toBe(getMrcsStarters('left-knee'));
  });
});
