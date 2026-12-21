import { describe, expect, it, vi } from 'vitest';
import { buildShareableUrl, parseViewFromUrl } from './urlState';
import { getSelectedSide, isSameSelection } from './anatomyGraph';

const share = (side?: 'l' | 'r') => {
  vi.stubGlobal('window', { location: { origin: 'http://localhost', pathname: '/', search: '' } });
  return buildShareableUrl({
    selection: [{ kind: 'structure', id: 'brachioradialis', side }],
    scope: 'whole-body',
    visibleLayers: {} as never,
    showAttachments: false,
    isolated: false,
    slice: null,
    camera: null,
  });
};

describe('selected side', () => {
  it('is kept in a shared link', () => {
    const open = (url: string) => parseViewFromUrl(new URL(url).search).selection;
    expect(open(share('r'))).toEqual([{ kind: 'structure', id: 'brachioradialis', side: 'r' }]);
    expect(open(share())).toEqual([{ kind: 'structure', id: 'brachioradialis' }]);
  });

  it('comes from the name of a part without facts', () => {
    expect(getSelectedSide({ kind: 'mesh', name: 'Subscapular vein.r' })).toBe('r');
    expect(getSelectedSide({ kind: 'mesh', name: 'Manubrium' })).toBeUndefined();
  });

  it('does not make left and right different selections', () => {
    const left = { kind: 'structure', id: 'brachioradialis', side: 'l' } as const;
    expect(isSameSelection(left, { ...left, side: 'r' })).toBe(true);
  });
});
