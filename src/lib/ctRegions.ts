import type { SliceAxis, ViewScope } from '../types/anatomy';
import { IS_FEMALE } from '../data/body';
import { getLimbView } from './limbViews';

interface CtRegion {
  /** Atlas height to open at in metres, when the middle of the region is not on the scan or not worth seeing. */
  start?: number;
  /** Why there is no picture. */
  missing?: string;
  /** Offered instead: a level of this region, or the abdomen when the scan has none of it. */
  goTo?: string;
}

/** Its muscles and nerves reach down the back, which puts the middle of the region in the chest. */
const HEAD: CtRegion = { start: IS_FEMALE ? 1.432 : 1.49 };
const LIMBS: Record<string, CtRegion> = {
  'Lower limb': { start: IS_FEMALE ? 0.837 : 0.865, missing: 'This scan stops at mid-thigh.', goTo: 'Go to the hip' },
  Knee: { missing: 'The knee is not on this scan.' },
  Foot: { missing: 'The foot is not on this scan.' },
};

/** What the scan holds of a region, or null when it holds the middle of it. Heights only matter to axial slices. */
export function getCtRegion(scope: ViewScope, axis: SliceAxis): CtRegion | null {
  const region = scope === 'head-neck' ? HEAD : LIMBS[getLimbView(scope)?.limb.label ?? ''];
  return region && (axis === 'axial' || region.start === undefined) ? region : null;
}

/** Regions wholly below the scan, which stops at mid-thigh. */
const OFF_SCAN = new Set(['Knee', 'Foot']);

/** Whether the scan shows any of the region. */
export function isOnCt(scope: ViewScope): boolean {
  return !OFF_SCAN.has(getLimbView(scope)?.limb.label ?? '');
}
