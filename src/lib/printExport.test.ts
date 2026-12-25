import * as THREE from 'three';
import { strFromU8, unzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { describe, expect, it } from 'vitest';
import { buildPrintFile, buildStl, getCreditsText, getPrintSize, isFromBrainder, isFromOpenEar, preparePart, type PrintPart } from './printExport';

const part = (geometry: THREE.BufferGeometry, name = 'Humerus.l', matrixWorld = new THREE.Matrix4()): PrintPart => ({
  name,
  color: '#DDD2BC',
  geometry,
  matrixWorld,
});

/** Volume from an STL, which is positive only when its faces point outwards. */
function stlVolume(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const count = view.getUint32(80, true);
  expect(bytes.length).toBe(84 + count * 50);
  let volume = 0;
  for (let i = 0; i < count; i++) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const at = 84 + i * 50 + 12 + k * 12;
      return new THREE.Vector3(view.getFloat32(at, true), view.getFloat32(at + 4, true), view.getFloat32(at + 8, true));
    });
    volume += a.dot(b.cross(c)) / 6;
  }
  return volume;
}

describe('preparing a part for printing', () => {
  it('turns metres with y up into millimetres with z up', () => {
    const mesh = preparePart(part(new THREE.BoxGeometry(0.01, 0.03, 0.02)));
    getPrintSize([mesh]).forEach((size, k) => expect(size).toBeCloseTo([10, 20, 30][k], 3));
    expect(mesh.needsRepair).toBe(false);
    expect(stlVolume(buildStl([mesh]))).toBeCloseTo(6000, 0);
  });

  it('closes the cut ends of a vessel', () => {
    const tube = new THREE.CylinderGeometry(0.002, 0.002, 0.05, 16, 4, true);
    const mesh = preparePart(part(tube, 'Brachial artery.l'));
    expect(mesh.needsRepair).toBe(false);
    expect(stlVolume(buildStl([mesh]))).toBeCloseTo(612.3, 1); // a 16-sided tube
  });

  it('closes openings that touch at a corner, and drops doubled faces', () => {
    const box = new THREE.BoxGeometry(0.01, 0.01, 0.01, 4, 4, 4);
    const index = [...box.getIndex()!.array];
    // Two whole squares that share one corner, on a face with a grid of four by four
    const holed = index.filter((_, i) => ![5, 6, 10, 11].includes(Math.floor(i / 3)) || i >= 32 * 3);
    box.setIndex([...holed, ...holed.slice(-3)]);
    const mesh = preparePart(part(box));
    expect(mesh.needsRepair).toBe(false);
    expect(stlVolume(buildStl([mesh]))).toBeCloseTo(1000, 0);
  });

  it('gives a named sheet a 1 mm wall and leaves its openings open', () => {
    const tube = new THREE.CylinderGeometry(0.01, 0.01, 0.04, 64, 4, true);
    const mesh = preparePart({ ...part(tube), name: 'Articular capsule of hip joint.l' });
    expect(mesh.isWalled).toBe(true);
    expect(mesh.needsRepair).toBe(false);
    // A 20 mm tube, 40 mm long, with a 1 mm wall
    expect(stlVolume(buildStl([mesh])) / (Math.PI * 20 * 40)).toBeCloseTo(1, 1);
  });

  it('says so when a flat sheet cannot be made solid', () => {
    const sheet = preparePart(part(new THREE.PlaneGeometry(0.05, 0.05, 3, 3)));
    expect(sheet.needsRepair).toBe(true);
  });

  it('keeps faces outwards on a mirrored or inside-out part', () => {
    const mirrored = preparePart(part(new THREE.BoxGeometry(0.01, 0.01, 0.01), 'A', new THREE.Matrix4().makeScale(-1, 1, 1)));
    expect(stlVolume(buildStl([mirrored]))).toBeCloseTo(1000, 0);
    const inside = new THREE.BoxGeometry(0.01, 0.01, 0.01);
    inside.setIndex([...inside.getIndex()!.array].reverse());
    expect(stlVolume(buildStl([preparePart(part(inside))]))).toBeCloseTo(1000, 0);
  });

  it('flags parts too thin to print', () => {
    expect(preparePart(part(new THREE.CylinderGeometry(0.0003, 0.0003, 0.05))).isThin).toBe(true);
    expect(preparePart(part(new THREE.CylinderGeometry(0.005, 0.005, 0.05))).isThin).toBe(false);
  });
});

describe('print files', () => {
  const meshes = [
    preparePart(part(new THREE.BoxGeometry(0.01, 0.01, 0.01), 'Bone "A" & B.l')),
    preparePart(part(new THREE.BoxGeometry(0.01, 0.01, 0.01), 'Cochlea', new THREE.Matrix4().makeTranslation(0.05, 0, 0))),
  ];

  it('keeps parts apart, named and in place in 3MF, with credits', () => {
    const { name, bytes } = buildPrintFile(meshes, 'Two parts', '3mf');
    expect(name).toBe('two-parts.3mf');
    const xml = strFromU8(unzipSync(bytes)['3D/3dmodel.model']);
    expect(xml).toContain('<model unit="millimeter"');
    expect([...xml.matchAll(/<object [^>]*name="([^"]*)"/g)].map((m) => m[1])).toEqual([
      'Bone &quot;A&quot; &amp; B.l',
      'Cochlea',
      'Two parts',
    ]);
    expect(xml.match(/<component /g)).toHaveLength(2);
    const vertices = [...xml.matchAll(/<vertex x="([^"]+)" y="[^"]+" z="([^"]+)"/g)];
    const xs = vertices.map((m) => Number(m[1]));
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([-30, 30]);
    expect(Math.min(...vertices.map((m) => Number(m[2])))).toBe(0);
    expect(xml).toContain('CC BY-SA 4.0');
  });

  it('puts the credits beside an STL and credits OpenEar for ear parts', () => {
    const { name, bytes } = buildPrintFile(meshes, 'Two parts', 'stl');
    expect(name).toBe('two-parts-stl.zip');
    const files = unzipSync(bytes);
    expect(Object.keys(files)).toEqual(['two-parts.stl', 'CREDITS.txt']);
    expect(strFromU8(files['CREDITS.txt'])).toContain('OpenEar');
    expect(strFromU8(files['CREDITS.txt'])).not.toContain('Non-commercial');
    expect(getCreditsText([meshes[0]])).not.toContain('OpenEar');
    expect(isFromOpenEar('Stapes.l')).toBe(true);
    expect(isFromOpenEar('Kidney.r')).toBe(false);
  });

  it('credits Brainder only when the cortex or white matter is in the file', () => {
    expect(isFromBrainder('Angular gyrus.l')).toBe(true);
    expect(isFromBrainder('White matter of telencephalon.r')).toBe(true);
    expect(isFromBrainder('Thalamus.l')).toBe(false);
    expect(getCreditsText([meshes[0]])).not.toContain('Winkler');
    expect(getCreditsText([{ ...meshes[0], name: 'Precentral gyrus.l' }])).toContain('Brain for Blender, Anderson M. Winkler');
  });

  it('credits the sources of the female parts', () => {
    const credits = (name: string, female = true) => getCreditsText([{ ...meshes[0], name }], female);
    expect(credits('Uterus')).toContain('Human Reference Atlas');
    expect(credits('Uterus')).not.toContain('Pilsen');
    expect(credits('Femur.l')).toContain('BoneHub');
    expect(credits('Iliococcygeus muscle.l')).toContain('Copyright (c) 2025 University of West Bohemia in Pilsen');
    expect(credits('Femur.l', false)).not.toMatch(/BoneHub|Female body/);
  });
});
