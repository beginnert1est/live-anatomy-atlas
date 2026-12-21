import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cutPart, prepareForSlicing } from './crossSection';

/** An upright bar, 20 cm tall and open at both ends, marked as tendon below its middle. */
function bar(marked: boolean) {
  const geometry = new THREE.CylinderGeometry(0.01, 0.01, 0.2, 12, 4, true).toNonIndexed();
  const position = geometry.getAttribute('position');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 3) {
    const y = (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3;
    for (let j = 0; j < 3; j++) uv[(i + j) * 2] = y < 0 ? 1 : 0;
  }
  if (marked) geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  else geometry.deleteAttribute('uv');
  return geometry;
}

const cut = (marked: boolean, layer: 'muscles' | 'organs', height: number) =>
  cutPart(prepareForSlicing(bar(marked), new THREE.Matrix4(), layer, 'Bar'), 'axial', height)!;

describe('tendon in a cut surface', () => {
  it('is coloured as tendon below the join and as muscle above it', () => {
    const low = cut(true, 'muscles', -0.06);
    const high = cut(true, 'muscles', 0.06);
    expect(low.fillIsTendon).toHaveLength(low.fill.length / 6);
    expect(low.lineIsTendon).toHaveLength(low.lines.length / 4);
    expect([...low.fillIsTendon, ...low.lineIsTendon].every(Boolean)).toBe(true);
    expect([...high.fillIsTendon, ...high.lineIsTendon].some(Boolean)).toBe(false);
    expect(high.fill.length).toBeGreaterThan(0);
  });

  it('is not found in unmarked muscles or in other layers', () => {
    expect(cut(false, 'muscles', -0.06).fillIsTendon.some(Boolean)).toBe(false);
    expect(cut(true, 'organs', -0.06).fillIsTendon.some(Boolean)).toBe(false);
  });
});
