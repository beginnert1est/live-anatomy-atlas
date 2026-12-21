import type { LayerId } from '../types/anatomy';

/** Dot colour of each layer, in the layers panel and in search results. */
export const LAYER_COLORS: Record<LayerId, string> = {
  bones: '#C8BA9D',
  ligaments: '#ABA08A',
  cartilage: '#9DBAC6',
  muscles: '#B05B5C',
  arteries: '#C53644',
  veins: '#2F65AA',
  nerves: '#C98508',
  lymphatics: '#5C8D5A',
  organs: '#A77266',
};

/** Every bursa gets this colour, in 3D and in search results, whichever layer it is in. */
export const BURSA_COLOR = '#E0A07A';

export const isBursa = (name: string) => /\bbursae?\b/i.test(name);

export const dotColor = (layer: LayerId, name: string) => (isBursa(name) ? BURSA_COLOR : LAYER_COLORS[layer]);
