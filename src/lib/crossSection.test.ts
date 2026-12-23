import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cutColour, cutPart, prepareForSlicing } from './crossSection';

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

describe('wide openings', () => {
  /** A cup 8 cm across, open at the top: wider than a tube end. */
  const cup = () => new THREE.CylinderGeometry(0.04, 0.04, 0.1, 24, 4, true);
  const cupCut = (name: string) => {
    const part = prepareForSlicing(cup(), new THREE.Matrix4(), 'organs', name);
    return { part, cut: cutPart(part, 'axial', 0)! };
  };

  it('make an ordinary part a sheet, outlined but not filled', () => {
    const { part, cut } = cupCut('Bar');
    expect(part.isSheet).toBe(true);
    expect(cut.fill.length).toBe(0);
  });

  it('are closed with lids on a heart chamber, so its cut is filled', () => {
    for (const name of ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium']) {
      const { part, cut } = cupCut(name);
      expect(part.isSheet).toBe(false);
      expect(part.lidCount).toBe(2);
      expect(cut.fill.length).toBeGreaterThan(0);
      expect(cut.closedLoops).toBe(1);
    }
  });

  it('still leave papillary muscles and the pleura alone', () => {
    expect(cupCut('Anterior papillary muscle of right ventricle').part.isSheet).toBe(true);
    expect(cupCut('Pleura').part.isSheet).toBe(true);
  });
});

describe('the pericardium', () => {
  /** A sac with a wall 5 mm thick: two upright walls, 8 cm and 7 cm across, joined top and bottom. */
  function sac() {
    const outer = new THREE.CylinderGeometry(0.04, 0.04, 0.1, 24, 4, false);
    const inner = new THREE.CylinderGeometry(0.035, 0.035, 0.09, 24, 4, false);
    const index = inner.getIndex()!;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      index.setX(i, index.getX(i + 1));
      index.setX(i + 1, a);
    }
    return mergeGeometries([outer, inner])!;
  }

  it('is filled right across, as the heart it holds, not as a ring', () => {
    const part = prepareForSlicing(sac(), new THREE.Matrix4(), 'organs', 'Pericardium');
    const cut = cutPart(part, 'axial', 0)!;
    expect(part.isSheet).toBe(false);
    expect(cut.closedLoops).toBe(2);
    expect(cut.area).toBeCloseTo(Math.PI * 0.04 * 0.04, 3);
  });

  it('would be a ring under any other name', () => {
    const cut = cutPart(prepareForSlicing(sac(), new THREE.Matrix4(), 'organs', 'Bar'), 'axial', 0)!;
    expect(cut.area).toBeCloseTo(Math.PI * (0.04 * 0.04 - 0.035 * 0.035), 3);
  });
});

describe('cut-face colours', () => {
  it('tell the lungs, heart and liver apart', () => {
    expect(cutColour('Inferior lobe of right lung')).toBe('#E9BDB6');
    expect(cutColour('Left ventricle')).toBe('#8E3B36');
    expect(cutColour('Pericardium')).toBe('#8E3B36');
    expect(cutColour('Septal leaflet of right atrioventricular valve')).toBe('#8E3B36');
    expect(cutColour('Liver')).toBe('#6E3B2A');
    expect(cutColour('Posterior segment of liver (I)')).toBe('#6E3B2A');
  });

  it('leave other parts in the body colour', () => {
    for (const name of ['Inferior lobar bronchus', 'Thoracic aorta', 'Pleura', 'Mucosa of stomach', 'Gallbladder']) {
      expect(cutColour(name)).toBeNull();
    }
  });
});
