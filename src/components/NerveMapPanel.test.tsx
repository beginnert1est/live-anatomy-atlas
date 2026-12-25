// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { getLesionNodesForRegion } from '../data/regionalNerveMaps';
import { NerveMapPanel } from './NerveMapPanel';

afterEach(cleanup);

const LIT = '#C98508';
const noop = () => undefined;

function litSciaticRoots(lesionId: string): string[] {
  const { container } = render(
    <NerveMapPanel region="lower-limbs" selectedLesionId={lesionId} onChangeRegion={noop} onSelectLesion={noop} onInspectStructure={noop} />
  );
  const lines = [...container.querySelectorAll('[data-sciatic-root]')];
  expect(lines).toHaveLength(5);
  return lines
    .filter((l) => l.getAttribute('stroke') === LIT)
    .map((l) => l.getAttribute('data-sciatic-root')!.toUpperCase())
    .sort();
}

it.each(getLesionNodesForRegion('lower-limbs').map((n) => [n.id, n] as const))(
  'lights only the roots of %s on the way to the sciatic nerve',
  (id, node) => {
    const expected = node.activeSegments.includes('t-sci') ? node.roots.split(', ').sort() : [];
    expect(litSciaticRoots(id)).toEqual(expected);
  }
);
