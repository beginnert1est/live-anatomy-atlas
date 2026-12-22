import * as THREE from 'three';
import type { LayerId, SliceAxis } from '../types/anatomy';
import { SLICE_AXES } from './sliceAxes';

/** Openings up to this size are the cut ends of tubes. Anything wider is the edge of a sheet. */
const MAX_LID_DIAMETER = 0.03;
/** A ligament with more open edge than this is a joint capsule or similar thin sheet. */
const SHEET_EDGE_SHARE = 0.02;
/** Linings and folds: drawn as a line, because filling them would hide what they enclose. */
const MEMBRANE_NAME = /^(Pleura|Mucosa of|Greater omentum|Lesser omentum|Mesocolon|Meso-appendix)/;
/**
 * Heart chambers are modelled as casts with their valve and vessel openings left open, wider than a
 * tube end. They are solid in a cut, so every opening gets a lid, however wide.
 */
const SOLID_CHAMBER_NAME = /^(Left|Right) (ventricle|atrium)$/;
/**
 * The pericardium is a sac around the heart. In life the heart fills it, with only a film of fluid
 * between them, but the model's sac is larger than its chambers and has no heart wall. So everything
 * inside it is filled, as the heart wall that atlases draw, and the chambers are painted on top.
 */
const FILLED_SAC_NAME = /^Pericardium$/;
const AIRWAY_NAME = /bronchus\b|^Trachea$|^(Naso|Oro|Laryngo)pharynx$/;

export function isAirway(baseName: string): boolean {
  return AIRWAY_NAME.test(baseName);
}

/**
 * Cut-face colours for organs that share one colour on the body but must be told apart in a
 * section, set to read like the CT beside it: pale aerated lung, dark solid organs.
 */
const LUNG = /^(Superior|Middle|Inferior) lobe of (left|right) lung$/;
const HEART =
  /^(Pericardium|(Left|Right) (ventricle|atrium)|.+ papillary muscle of (left|right) ventricle|.+ leaflet of .+ valve)$/;
const LIVER = /^Liver$|segment of liver \(/;
const SPLEEN = /^Spleen$/;
const STOMACH = /^(Stomach|Duodenum)$/;
const PANCREAS = /^Pancreas$/;
const KIDNEY = /^Kidney$/;
const SUPRARENAL = /^Suprarenal gland$/;

const CUT_COLOURS: Array<[RegExp, string]> = [
  [LUNG, '#E9BDB6'],
  [HEART, '#8E3B36'],
  [LIVER, '#6E3B2A'],
  [SPLEEN, '#5B3550'],
  [STOMACH, '#C4876F'],
  [PANCREAS, '#D2A46E'],
  [KIDNEY, '#9C5530'],
  [SUPRARENAL, '#C9A24A'],
];

/**
 * The same organs on the 3D body, in lighter versions of their cut colours, and the bowel and
 * its fatty folds in the same family, so the body and its slice read as one.
 */
const BODY_COLOURS: Array<[RegExp, string]> = [
  // The pleura wraps the lungs and is what shows of them on the body
  [LUNG, '#E2ACA3'],
  [/^Pleura$/, '#E2ACA3'],
  [HEART, '#A94A43'],
  [LIVER, '#8A4C38'],
  [SPLEEN, '#7A4C6E'],
  [STOMACH, '#D29E88'],
  [PANCREAS, '#DDB784'],
  [KIDNEY, '#B4683F'],
  [SUPRARENAL, '#D6B464'],
  [/^(Jejunum|Ileum)$/, '#D4958A'],
  [
    /^(Caecum|Ascending colon|Transverse colon|Descending colon|Sigmoid colon|Rectum|Anal canal|Vermiform appendix)$/,
    '#C08470',
  ],
  // The colon's three bands, a shade darker so they still show on it
  [/^(Free|Mesocolic|Omental) taenia$/, '#AC7260'],
  // The omentum in front of the bowel, and the bowel's own mesenteries: fat
  [/^(Greater|Lesser) omentum$/, '#E3C39A'],
  [/^(Mesocolon|Meso-appendix)$/, '#DDB596'],
];

/** The colour a part is drawn in on the 3D body, when it has one of its own. */
export function bodyColour(baseName: string): string | null {
  return BODY_COLOURS.find(([name]) => name.test(baseName))?.[1] ?? null;
}

/** The colour a part's cut face is drawn in, when it has one of its own. */
export function cutColour(baseName: string): string | null {
  return CUT_COLOURS.find(([name]) => name.test(baseName))?.[1] ?? null;
}

/** A part ready for cutting: duplicate vertices merged, and tube ends closed with flat lids. */
export interface SliceablePart {
  positions: Float32Array;
  triangles: Uint32Array;
  /** 1 for each triangle that is tendon rather than muscle. */
  tendon: Uint8Array;
  /** Thin sheets are outlined, never filled. */
  isSheet: boolean;
  /** Filled right across, inner outlines included: a sac standing for what it holds. */
  fillsWhole: boolean;
  lidCount: number;
  box: THREE.Box3;
}

export interface PartCut {
  /** Triangles of the filled area, as flat (u, v) pairs. */
  fill: number[];
  /** Outline segments, as flat (u1, v1, u2, v2). */
  lines: number[];
  /** Which triangles of `fill` and segments of `lines` are tendon rather than muscle. */
  fillIsTendon: boolean[];
  lineIsTendon: boolean[];
  area: number;
  /** Centre of the largest filled area, or of the outline when nothing is filled. */
  center: [number, number];
  closedLoops: number;
  openLoops: number;
}

export function prepareForSlicing(
  geometry: THREE.BufferGeometry,
  matrixWorld: THREE.Matrix4,
  layer: LayerId,
  baseName: string
): SliceablePart {
  const source = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const marks = layer === 'muscles' ? geometry.getAttribute('uv') : undefined;
  const point = new THREE.Vector3();
  const merged = new Map<string, number>();
  const remap = new Uint32Array(source.count);
  const pos: number[] = [];
  for (let i = 0; i < source.count; i++) {
    point.fromBufferAttribute(source, i).applyMatrix4(matrixWorld);
    const key = `${Math.round(point.x * 1e5)},${Math.round(point.y * 1e5)},${Math.round(point.z * 1e5)}`;
    let id = merged.get(key);
    if (id === undefined) {
      id = pos.length / 3;
      merged.set(key, id);
      pos.push(point.x, point.y, point.z);
    }
    remap[i] = id;
  }

  const tris: number[] = [];
  const tendon: number[] = [];
  const cornerCount = index ? index.count : source.count;
  for (let i = 0; i < cornerCount; i += 3) {
    const a = remap[index ? index.getX(i) : i];
    const b = remap[index ? index.getX(i + 1) : i + 1];
    const c = remap[index ? index.getX(i + 2) : i + 2];
    if (a === b || b === c || a === c) continue;
    tris.push(a, b, c);
    tendon.push(marks && marks.getX(index ? index.getX(i) : i) > 0.5 ? 1 : 0);
  }

  // Edges used by a single triangle are the rims of openings
  const span = pos.length / 3 + 1;
  const edgeUse = new Map<number, number>();
  const edgeKey = (a: number, b: number) => (a < b ? a * span + b : b * span + a);
  for (let i = 0; i < tris.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const key = edgeKey(tris[i + j], tris[i + ((j + 1) % 3)]);
      edgeUse.set(key, (edgeUse.get(key) ?? 0) + 1);
    }
  }
  const rimEdges: Array<[number, number, number]> = [];
  const rimNeighbours = new Map<number, number[]>();
  const link = (a: number, b: number) => {
    const list = rimNeighbours.get(a);
    if (list) list.push(b);
    else rimNeighbours.set(a, [b]);
  };
  for (let i = 0; i < tris.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = tris[i + j];
      const b = tris[i + ((j + 1) % 3)];
      if (edgeUse.get(edgeKey(a, b)) !== 1) continue;
      rimEdges.push([a, b, tendon[i / 3]]);
      link(a, b);
      link(b, a);
    }
  }

  let isSheet =
    MEMBRANE_NAME.test(baseName) ||
    (layer === 'ligaments' && rimEdges.length / Math.max(edgeUse.size, 1) > SHEET_EDGE_SHARE);

  let lidCount = 0;
  if (!isSheet && rimEdges.length > 0) {
    const rimOf = new Map<number, number>();
    const rims: Array<{ box: THREE.Box3; centre: THREE.Vector3; count: number; vertex: number }> = [];
    for (const start of rimNeighbours.keys()) {
      if (rimOf.has(start)) continue;
      const rim = { box: new THREE.Box3(), centre: new THREE.Vector3(), count: 0, vertex: -1 };
      const queue = [start];
      rimOf.set(start, rims.length);
      while (queue.length > 0) {
        const v = queue.pop()!;
        point.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
        rim.box.expandByPoint(point);
        rim.centre.add(point);
        rim.count += 1;
        for (const next of rimNeighbours.get(v)!) {
          if (rimOf.has(next)) continue;
          rimOf.set(next, rims.length);
          queue.push(next);
        }
      }
      rims.push(rim);
    }
    const size = new THREE.Vector3();
    const lidsAnyOpening = SOLID_CHAMBER_NAME.test(baseName) || FILLED_SAC_NAME.test(baseName);
    if (!lidsAnyOpening && rims.some((r) => Math.max(...r.box.getSize(size).toArray()) > MAX_LID_DIAMETER)) {
      isSheet = true;
    } else {
      lidCount = rims.length;
      for (const rim of rims) {
        rim.centre.divideScalar(rim.count);
        rim.vertex = pos.length / 3;
        pos.push(rim.centre.x, rim.centre.y, rim.centre.z);
      }
      // Wound against the rim, so the lid faces the same way as the wall it closes
      for (const [a, b, isTendon] of rimEdges) {
        tris.push(b, a, rims[rimOf.get(a)!].vertex);
        tendon.push(isTendon);
      }
    }
  }

  const positions = new Float32Array(pos);
  return {
    positions,
    triangles: new Uint32Array(tris),
    tendon: new Uint8Array(tendon),
    isSheet,
    fillsWhole: FILLED_SAC_NAME.test(baseName),
    lidCount,
    box: new THREE.Box3().setFromArray(positions),
  };
}

interface Loop {
  points: THREE.Vector2[];
  closed: boolean;
  /** Positive or negative depending on which side of the outline is solid. */
  facing: number;
  area: number;
  /** More of the outline runs through tendon than through muscle. */
  isTendon: boolean;
}

function signedArea(points: THREE.Vector2[]): number {
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    sum += points[j].x * points[i].y - points[i].x * points[j].y;
  }
  return sum / 2;
}

function contains(points: THREE.Vector2[], p: THREE.Vector2): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** Traces where the plane crosses a part. */
function traceLoops(part: SliceablePart, axis: SliceAxis, height: number): Loop[] {
  const { normal, u, v } = SLICE_AXES[axis];
  const { positions: pos, triangles: tris } = part;
  const span = pos.length / 3 + 1;
  const pointAt = new Map<number, THREE.Vector2>();
  const from: number[] = [];
  const to: number[] = [];
  const tendonLength: number[] = [];
  const segmentsAt = new Map<number, number[]>();

  const crossing = (a: number, b: number): number => {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const key = lo * span + hi;
    if (!pointAt.has(key)) {
      const ha = pos[lo * 3 + normal];
      const t = (height - ha) / (pos[hi * 3 + normal] - ha);
      pointAt.set(
        key,
        new THREE.Vector2(
          pos[lo * 3 + u] + t * (pos[hi * 3 + u] - pos[lo * 3 + u]),
          pos[lo * 3 + v] + t * (pos[hi * 3 + v] - pos[lo * 3 + v])
        )
      );
    }
    return key;
  };

  for (let i = 0; i < tris.length; i += 3) {
    const above = [0, 1, 2].map((j) => pos[tris[i + j] * 3 + normal] > height);
    if (above[0] === above[1] && above[1] === above[2]) continue;
    let start = -1;
    let end = -1;
    for (let j = 0; j < 3; j++) {
      const k = (j + 1) % 3;
      if (above[j] === above[k]) continue;
      const key = crossing(tris[i + j], tris[i + k]);
      if (above[j]) start = key;
      else end = key;
    }
    const id = from.length;
    from.push(start);
    to.push(end);
    const length = pointAt.get(start)!.distanceTo(pointAt.get(end)!);
    tendonLength.push(part.tendon[i / 3] ? length : -length);
    for (const key of [start, end]) {
      const list = segmentsAt.get(key);
      if (list) list.push(id);
      else segmentsAt.set(key, [id]);
    }
  }

  const used = new Uint8Array(from.length);
  const loops: Loop[] = [];
  for (let s = 0; s < from.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    let keys = [from[s], to[s]];
    let direction = 1;
    let tendonBalance = tendonLength[s];
    const extend = (sign: 1 | -1) => {
      for (;;) {
        const here = keys[keys.length - 1];
        if (keys.length > 3 && here === keys[0]) return;
        const next = segmentsAt.get(here)!.find((id) => !used[id]);
        if (next === undefined) return;
        used[next] = 1;
        tendonBalance += tendonLength[next];
        const forward = from[next] === here;
        direction += forward ? sign : -sign;
        keys.push(forward ? to[next] : from[next]);
      }
    };
    extend(1);
    let closed = keys.length > 3 && keys[0] === keys[keys.length - 1];
    if (!closed) {
      keys.reverse();
      extend(-1);
      keys.reverse();
      closed = keys.length > 3 && keys[0] === keys[keys.length - 1];
    }
    if (closed) keys = keys.slice(0, -1);
    const points = keys.map((key) => pointAt.get(key)!);
    const area = closed ? signedArea(points) : 0;
    loops.push({
      points,
      closed,
      area: Math.abs(area),
      facing: Math.sign(area) * Math.sign(direction),
      isTendon: tendonBalance > 0,
    });
  }
  return loops;
}

/** Cuts a part, filling solid areas and leaving cavities open. */
export function cutPart(part: SliceablePart, axis: SliceAxis, height: number): PartCut | null {
  const loops = traceLoops(part, axis, height);
  if (loops.length === 0) return null;

  const lines: number[] = [];
  const lineIsTendon: boolean[] = [];
  for (const { points, closed, isTendon } of loops) {
    for (let i = closed ? 0 : 1; i < points.length; i++) {
      const a = points[i === 0 ? points.length - 1 : i - 1];
      lines.push(a.x, a.y, points[i].x, points[i].y);
      lineIsTendon.push(isTendon);
    }
  }

  const fill: number[] = [];
  const fillIsTendon: boolean[] = [];
  let area = 0;
  let largest: Loop | null = null;
  if (!part.isSheet) {
    const solid = loops
      .filter((l) => l.closed && l.points.length > 2 && l.area > 1e-9)
      .sort((a, b) => b.area - a.area);
    const holes = new Map<Loop, Loop[]>();
    for (let i = 0; i < solid.length; i++) {
      // The closest larger outline around this one. Facing the other way makes this its cavity.
      let parent: Loop | null = null;
      for (let j = i - 1; j >= 0; j--) {
        if (contains(solid[j].points, solid[i].points[0])) {
          parent = solid[j];
          break;
        }
      }
      if (parent && part.fillsWhole) continue;
      if (parent && holes.has(parent) && parent.facing !== solid[i].facing) {
        holes.get(parent)!.push(solid[i]);
      } else {
        holes.set(solid[i], []);
      }
    }
    for (const [outer, cavities] of holes) {
      const all = [outer.points, ...cavities.map((c) => c.points)].flat();
      for (const face of THREE.ShapeUtils.triangulateShape(
        outer.points,
        cavities.map((c) => c.points)
      )) {
        for (const corner of face) fill.push(all[corner].x, all[corner].y);
        fillIsTendon.push(outer.isTendon);
      }
      area += outer.area - cavities.reduce((sum, c) => sum + c.area, 0);
      if (!largest || outer.area > largest.area) largest = outer;
    }
  }

  const label = (largest ?? loops.reduce((a, b) => (b.points.length > a.points.length ? b : a))).points;
  const center = label.reduce((sum, p) => sum.add(p), new THREE.Vector2()).divideScalar(label.length);
  return {
    fill,
    lines,
    fillIsTendon,
    lineIsTendon,
    area,
    center: [center.x, center.y],
    closedLoops: loops.filter((l) => l.closed).length,
    openLoops: loops.filter((l) => !l.closed).length,
  };
}
