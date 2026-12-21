import type { SliceAxis } from '../types/anatomy';

// Kept apart from crossSection.ts, which needs the 3D engine: the page around the 3D view uses this too.
/** World axis each slice direction moves along, and the two axes it is drawn on. */
export const SLICE_AXES: Record<SliceAxis, { normal: 0 | 1 | 2; u: 0 | 1 | 2; v: 0 | 1 | 2 }> = {
  axial: { normal: 1, u: 0, v: 2 },
  coronal: { normal: 2, u: 0, v: 1 },
  sagittal: { normal: 0, u: 2, v: 1 },
};
