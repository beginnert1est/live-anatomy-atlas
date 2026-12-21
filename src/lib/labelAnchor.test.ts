import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { pickLabelTarget } from './labelAnchor';

const view = { width: 400, height: 400 };
const margins = { top: 16, right: 16, bottom: 56, left: 16 };

/** A camera that sees 1 m up and down from its target at the origin. */
function cameraAt(y = 0) {
  const camera = new THREE.PerspectiveCamera(90, 1, 0.01, 10);
  camera.position.set(0, y, 1);
  camera.updateMatrixWorld();
  return camera;
}

/** An upright part, as points every centimetre. */
const upright = (from: number, to: number) =>
  Array.from({ length: Math.round((to - from) * 100) + 1 }, (_, i) => new THREE.Vector3(0, from + i / 100, 0));

const pick = (usualY: number, points: THREE.Vector3[], cameraY = 0, previous: number | null = null) =>
  pickLabelTarget(new THREE.Vector3(0, usualY, 0), points, cameraAt(cameraY), view, margins, previous);

describe('where a label line ends', () => {
  it('is the usual place while that can be seen', () => {
    const target = pick(0.2, upright(-0.5, 4))!;
    expect(target.index).toBeNull();
    expect(target.y).toBeCloseTo(160);
  });

  it('does not move for a part that is fully in view, even near an edge', () => {
    const target = pick(-0.9, upright(-0.95, -0.85))!;
    expect(target.index).toBeNull();
    expect(target.y).toBeCloseTo(380);
  });

  it('moves to the middle of what is on screen when the usual place is off screen', () => {
    // On screen from the middle of the view (200 px) up to the top margin (16 px)
    const target = pick(2, upright(0, 4))!;
    expect(target.index).not.toBeNull();
    expect(target.y).toBeGreaterThan(100);
    expect(target.y).toBeLessThan(116);
  });

  it('moves away from the buttons at the bottom when part of the structure is cut off', () => {
    expect(pick(-0.95, upright(-3, 0.5))!.y).toBeLessThanOrEqual(view.height - margins.bottom);
  });

  it('stays on the same point during small movements, and moves on after large ones', () => {
    const points = upright(0, 4);
    const first = pick(2, points)!.index!;
    expect(pick(2, points, 0.05, first)!.index).toBe(first);
    expect(pick(2, points, 0.6, first)!.index).not.toBe(first);
  });

  it('goes back to the usual place only once that is well inside the view', () => {
    const points = upright(-4, 0.9);
    const left = pick(-0.75, points)!.index!;
    expect(left).not.toBeNull();
    // 340 px is clear of the buttons, but only just
    expect(pick(-0.7, points)!.index).toBeNull();
    expect(pick(-0.7, points, 0, left)!.index).not.toBeNull();
    expect(pick(-0.2, points, 0, left)!.index).toBeNull();
  });

  it('is nowhere when no portion is on screen', () => {
    expect(pick(3, upright(2, 4))).toBeNull();
  });

  it('is nowhere for a part behind the camera', () => {
    const behind = [new THREE.Vector3(0, 0, 2)];
    expect(pickLabelTarget(behind[0], behind, cameraAt(), view, margins)).toBeNull();
  });
});
