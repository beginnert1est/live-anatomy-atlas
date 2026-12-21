import { describe, expect, it } from 'vitest';
import type { ViewScope } from '../types/anatomy';
import { getScopeForRecord, getStructureById, isMeshInScope, MANIFEST } from './anatomyGraph';

const partsIn = (scope: ViewScope) => MANIFEST.structures.filter((m) => isMeshInScope(m.originalName, scope));

describe('region parts', () => {
  it.each([
    ['left-hand', 'right-hand', 'both-hands'],
    ['left-knee', 'right-knee', 'both-knees'],
    ['left-foot', 'right-foot', 'both-feet'],
  ] as const)('%s and %s show the same parts', (left, right, both) => {
    const names = (scope: ViewScope) => partsIn(scope).map((m) => m.baseName).sort();
    expect(names(left).length).toBeGreaterThan(0);
    expect(names(right)).toEqual(names(left));
    expect(partsIn(right).every((m) => m.side === 'right')).toBe(true);
    expect(partsIn(both)).toHaveLength(names(left).length * 2);
  });

  it('keep the knee on show when picking a knee structure', () => {
    const acl = getStructureById('anterior-cruciate-ligament')!;
    expect(getScopeForRecord(acl, 'right-knee')).toBe('right-knee');
    expect(getScopeForRecord(acl, 'thorax')).toBe('lower-limbs');
  });
});
