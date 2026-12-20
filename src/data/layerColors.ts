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
