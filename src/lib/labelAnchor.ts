import * as THREE from 'three';

export interface ViewSize {
  width: number;
  height: number;
}

/** Pixels at each edge of the view where the label line should not end. */
export interface EdgeMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface LabelTarget {
  /** Where the label line ends, in pixels. */
  x: number;
  y: number;
  /** Position in `points` when the line had to leave its usual place, otherwise null. */
  index: number | null;
  /** Left and right ends of the part that is on screen, when the line left its usual place. */
  span: { minX: number; maxX: number } | null;
}

/** The line stays where it is until a better place is this far away, as a share of the view's shorter side. */
const STAY_WITHIN = 0.12;
/** After leaving its usual place, the line goes back only once that is this far inside the margins. */
const RETURN_INSIDE = 0.2;

const projected = new THREE.Vector3();

/**
 * Where the label line of a selected part should end. It is the part's usual place while that can be seen, or
 * while the whole part is on screen. Otherwise it is the point nearest the middle of what is on screen.
 * Returns null when none of the points are on screen.
 *
 * @param points Points spread over the surface of the part, in world space.
 * @param previous The `index` from the last frame, so that the line does not jitter while the view moves.
 */
export function pickLabelTarget(
  usual: THREE.Vector3 | null,
  points: THREE.Vector3[],
  camera: THREE.Camera,
  view: ViewSize,
  margins: EdgeMargins,
  previous: number | null = null
): LabelTarget | null {
  const toScreen = (point: THREE.Vector3) => {
    projected.copy(point).project(camera);
    if (projected.z < -1 || projected.z > 1) return null;
    const x = (projected.x * 0.5 + 0.5) * view.width;
    const y = (-projected.y * 0.5 + 0.5) * view.height;
    return x >= 0 && x <= view.width && y >= 0 && y <= view.height ? { x, y } : null;
  };
  const isClear = (p: { x: number; y: number }, inset = 0) =>
    p.x >= margins.left + inset &&
    p.x <= view.width - margins.right - inset &&
    p.y >= margins.top + inset &&
    p.y <= view.height - margins.bottom - inset;

  const usualOnScreen = usual && toScreen(usual);
  const inset = previous === null ? 0 : RETURN_INSIDE * Math.min(view.width, view.height);
  if (usualOnScreen && isClear(usualOnScreen, inset)) return { ...usualOnScreen, index: null, span: null };

  const seen: { x: number; y: number; index: number }[] = [];
  points.forEach((point, index) => {
    const p = toScreen(point);
    if (p) seen.push({ ...p, index });
  });
  if (usualOnScreen && seen.length === points.length) return { ...usualOnScreen, index: null, span: null };
  if (seen.length === 0) return usualOnScreen && { ...usualOnScreen, index: null, span: null };

  const clear = seen.filter((p) => isClear(p));
  const candidates = clear.length > 0 ? clear : seen;
  let midX = 0;
  let midY = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of candidates) {
    midX += p.x / candidates.length;
    midY += p.y / candidates.length;
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
  }
  const fromMiddle = (p: { x: number; y: number }) => Math.hypot(p.x - midX, p.y - midY);
  const best = candidates.reduce((a, b) => (fromMiddle(b) < fromMiddle(a) ? b : a));
  const last = previous === null ? undefined : candidates.find((p) => p.index === previous);
  const stays =
    last && Math.hypot(last.x - best.x, last.y - best.y) <= STAY_WITHIN * Math.min(view.width, view.height);
  return { ...(stays ? last : best), span: { minX, maxX } };
}
