import { describe, expect, it } from 'vitest';
import manifest from './generated/body-manifest.json';
import { BURSA_COLOR, dotColor, isBursa, LAYER_COLORS } from './layerColors';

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
