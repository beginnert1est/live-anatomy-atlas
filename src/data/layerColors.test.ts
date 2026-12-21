import { describe, expect, it } from 'vitest';
import manifest from './generated/body-manifest.json';
import { BILE_COLOR, BURSA_COLOR, dotColor, isBiliary, isBursa, isSheath, isTarsalPlate, isTendon, LAYER_COLORS, SHEATH_COLOR, TENDON_COLOR } from './layerColors';

describe('bursa colour', () => {
  it('applies to every bursa in the model and to nothing else', () => {
    const bursae = new Set(manifest.structures.map((s) => s.baseName).filter(isBursa));
    expect(bursae.size).toBe(40);
    expect([...bursae].filter((name) => isSheath(name) || isTendon(name))).toEqual([]);
  });

  it('has every bursa and tendon sheath on both sides', () => {
    const parts = manifest.structures.filter((s) => isBursa(s.baseName) || isSheath(s.baseName));
    for (const side of ['left', 'right']) expect(parts.filter((s) => s.side === side)).toHaveLength(59);
  });

  it('replaces the layer colour in search results', () => {
    expect(dotColor('ligaments', 'Prepatellar bursae')).toBe(BURSA_COLOR);
    expect(dotColor('ligaments', 'Patellar ligament')).toBe(LAYER_COLORS.ligaments);
  });
});

describe('tendon sheath colour', () => {
  it('is not the colour of the tendon in it', () => {
    const sheaths = new Set(manifest.structures.map((s) => s.baseName).filter(isSheath));
    expect(sheaths.size).toBe(19);
    expect(dotColor('ligaments', 'Tendon sheath of tibialis anterior')).toBe(SHEATH_COLOR);
  });
});

describe('bile colour', () => {
  it('applies to the gallbladder and bile ducts and to nothing else', () => {
    const parts = new Set(manifest.structures.map((s) => s.baseName).filter(isBiliary));
    expect([...parts].sort()).toEqual([
      'Bile duct', 'Common hepatic duct', 'Cystic duct', 'Gallbladder', 'Left hepatic duct', 'Right hepatic duct',
    ]);
    expect(dotColor('organs', 'Cystic duct')).toBe(BILE_COLOR);
    expect(dotColor('organs', 'Pancreatic duct')).toBe(LAYER_COLORS.organs);
  });
});

describe('tendon colour', () => {
  it('applies to every part that is all tendon and to nothing else', () => {
    const tendons = new Set(manifest.structures.map((s) => s.baseName).filter(isTendon));
    expect([...tendons].sort()).toEqual([
      'Calcaneal tendon',
      'Common tendinous ring',
      'Iliopectineal arch',
      'Iliotibial tract',
      'Intermediate tendon of digastric muscle',
      'Linea alba',
      'Quadriceps tendon',
      'Tendinous arch of levator ani',
      'Tendon of extensor digitorum longus',
    ]);
  });

  it('leaves muscles with a tendon, and the patellar ligament, in their layer colour', () => {
    expect(dotColor('muscles', 'Calcaneal tendon')).toBe(TENDON_COLOR);
    expect(dotColor('muscles', 'Semitendinosus muscle')).toBe(LAYER_COLORS.muscles);
    expect(dotColor('ligaments', 'Patellar ligament')).toBe(LAYER_COLORS.ligaments);
  });
});

describe('tarsal plate colour', () => {
  it('is the colour of ligament, for all four plates and nothing else', () => {
    const plates = manifest.structures.filter((s) => isTarsalPlate(s.baseName)).map((s) => s.originalName);
    expect(plates.sort()).toEqual(['Inferior tarsus.l', 'Inferior tarsus.r', 'Superior tarsus.l', 'Superior tarsus.r']);
    expect(dotColor('muscles', 'Superior tarsus')).toBe(LAYER_COLORS.ligaments);
  });
});
