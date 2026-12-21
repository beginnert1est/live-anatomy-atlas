import { describe, expect, it } from 'vitest';
import manifest from './generated/body-manifest.json';
import { BURSA_COLOR, dotColor, isBursa, isTendon, LAYER_COLORS, TENDON_COLOR } from './layerColors';

describe('bursa colour', () => {
  it('applies to every bursa in the model and to nothing else', () => {
    const bursae = new Set(manifest.structures.map((s) => s.baseName).filter(isBursa));
    expect([...bursae].sort()).toEqual([
      'Subcutaneous prepatellar bursa',
      'Subfascial prepatellar bursa',
      'Subtendinous prepatellar bursa',
    ]);
  });

  it('replaces the layer colour in search results', () => {
    expect(dotColor('ligaments', 'Prepatellar bursae')).toBe(BURSA_COLOR);
    expect(dotColor('ligaments', 'Patellar ligament')).toBe(LAYER_COLORS.ligaments);
  });
});

describe('tendon colour', () => {
  it('applies to every part that is all tendon and to nothing else', () => {
    const tendons = new Set(manifest.structures.map((s) => s.baseName).filter(isTendon));
    expect([...tendons].sort()).toEqual([
      'Calcaneal tendon',
      'Common tendinous ring',
      'Iliotibial tract',
      'Intermediate tendon of digastric muscle',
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
