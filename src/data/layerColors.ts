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

/** Every tendon sheath gets this colour. The sheaths hide the tendons in them, so it has to stand out from tendon. */
export const SHEATH_COLOR = '#A99BD1';

export const isSheath = (name: string) => /\bsheaths?\b/i.test(name);

/** The gallbladder and bile ducts. Yellower than the lymphatics, which run close to them. */
export const BILE_COLOR = '#8E9A3A';

export const isBiliary = (name: string) => /^Gallbladder$|\b(bile|cystic|hepatic) duct$/i.test(name);

/** Every tendon gets this colour, whether it is part of a muscle or a part of its own. */
export const TENDON_COLOR = '#E3BBAF';

/** Parts that are tendon all through. Tendon that belongs to a muscle is marked in the model file instead. */
export const isTendon = (name: string) =>
  !isSheath(name) && /\btendon\b|\btendinous (ring|arch)\b|^(Iliotibial tract|Iliopectineal arch|Linea alba)$/i.test(name);

/** The plates that stiffen the eyelids. The model has them with the muscles, but they are fibrous, like ligament. */
export const isTarsalPlate = (name: string) => /^(Superior|Inferior) tarsus$/i.test(name);

export const dotColor = (layer: LayerId, name: string) =>
  isBursa(name) ? BURSA_COLOR : isSheath(name) ? SHEATH_COLOR : isTendon(name) ? TENDON_COLOR : isBiliary(name) ? BILE_COLOR : LAYER_COLORS[isTarsalPlate(name) ? 'ligaments' : layer];
