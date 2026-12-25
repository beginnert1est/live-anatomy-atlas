import { IS_FEMALE } from '../data/body';
import type { SliceAxis, ViewScope } from '../types/anatomy';
import { getLimbView } from './limbViews';
import femaleCt from './ctScan-female.json';

/** One outline on the scan, linked to the atlas parts it stands for. */
export interface CtLabel {
  name: string;
  /** What to know about the outline, such as several structures sharing it. */
  note: string;
  /** Parts follow one another along the body (aorta), so a tap picks the one at that level. */
  byLevel: boolean;
  /** Slice with the largest area, and the extent, along the scan's x, y and z. */
  best: number[];
  /** Voxels on that slice, per axis. */
  area: number[];
  lo: number[];
  hi: number[];
  /** Atlas parts with their extent in metres. */
  parts: Array<{ mesh: string; lo: number[]; hi: number[] }>;
}

interface CtMeta {
  size: [number, number, number];
  mm: number;
  cols: number;
  rows: number;
  sheets: number;
  hu: number[];
  code: number[];
  /** Index is the voxel value minus one; null where this person has nothing under that label. */
  labels: Array<CtLabel | null>;
  /** Vertebra whose body each axial slice passes through. */
  level: string[];
  /** Part of the scan shown, first and last voxel per axis. */
  crop: Array<[number, number]>;
  /** Landmark pairs per scan axis: scan slice, atlas position in metres. */
  map: Array<Array<[number, number]>>;
  /** What to show for a region. The arms have landmarks of their own, as this man's hang differently. */
  views: Record<string, Pick<CtMeta, 'crop'> & Partial<Pick<CtMeta, 'map'>>>;
}

export interface CtScan extends CtMeta {
  /** Both volumes run x fastest (patient's right first), then y (front first), then z (feet first). */
  grey: Uint8Array;
  label: Uint8Array;
}

/** Scan axis each slice direction moves along. */
export const CT_AXIS: Record<SliceAxis, 0 | 1 | 2> = { sagittal: 0, coronal: 1, axial: 2 };
/** The same axis in the atlas. */
const ATLAS_AXIS = [0, 2, 1] as const;

export type CtWindow = 'soft' | 'lung' | 'bone';
/** Lowest and highest density shown, in Hounsfield units. */
export const CT_WINDOWS: Record<CtWindow, { label: string; range: [number, number] }> = {
  soft: { label: 'Soft tissue', range: [-160, 240] },
  lung: { label: 'Lung', range: [-1000, 200] },
  bone: { label: 'Bone', range: [-450, 1050] },
};

/** Her landmarks and part positions, as the scan's own file holds the male ones. */
interface FemaleCt {
  map: CtMeta['map'];
  views: Record<string, CtMeta['map']>;
  /** Lowest and highest corner of each part. */
  parts: Record<string, [[number, number, number], [number, number, number]]>;
}

/** The scan's file matched to the female body. Parts she lacks, such as the prostate, keep their outline but select nothing. */
export function matchCtToFemale(meta: CtMeta): CtMeta {
  const her = femaleCt as unknown as FemaleCt;
  return {
    ...meta,
    map: her.map,
    views: Object.fromEntries(
      Object.entries(meta.views).map(([name, view]) => [name, her.views[name] ? { ...view, map: her.views[name] } : view])
    ),
    labels: meta.labels.map(
      (l) =>
        l && {
          ...l,
          parts: l.parts.filter((p) => her.parts[p.mesh]).map((p) => ({ ...p, lo: her.parts[p.mesh][0], hi: her.parts[p.mesh][1] })),
        }
    ),
  };
}

let loading: Promise<CtScan> | null = null;

/** Fetches the scan the first time it is wanted. A failed download can be tried again. */
export function loadCtScan(): Promise<CtScan> {
  loading ??= fetchScan().catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

async function fetchScan(): Promise<CtScan> {
  const base = `${import.meta.env.BASE_URL}ct/depict-044/`;
  const get = async (file: string) => {
    const response = await fetch(base + file);
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    return response;
  };
  const labelBytes = get('labels.bin').then((r) =>
    new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  );
  // Handled below; this only stops an early failure elsewhere from leaving it unhandled
  labelBytes.catch(() => {});
  const meta = (await (await get('meta.json')).json()) as CtMeta;
  const [nx, ny, nz] = meta.size;
  const grey = new Uint8Array(nx * ny * nz);
  const perSheet = meta.cols * meta.rows;
  await Promise.all(
    Array.from({ length: meta.sheets }, async (_, sheet) => {
      const image = await createImageBitmap(await (await get(`ct-${sheet}.webp`)).blob());
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.drawImage(image, 0, 0);
      image.close();
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < perSheet && sheet * perSheet + i < nz; i++) {
        const left = (i % meta.cols) * nx;
        const top = Math.floor(i / meta.cols) * ny;
        let out = (sheet * perSheet + i) * nx * ny;
        for (let y = 0; y < ny; y++) {
          let from = ((top + y) * canvas.width + left) * 4;
          for (let x = 0; x < nx; x++, from += 4) grey[out++] = data[from];
        }
      }
    })
  );
  const label = new Uint8Array(await labelBytes);
  if (label.length !== grey.length) throw new Error('labels.bin does not match the scan');
  return { ...(IS_FEMALE ? matchCtToFemale(meta) : meta), grey, label };
}

/** The scan framed and matched to the model for one region. */
export function getCtView(scan: CtScan, scope: ViewScope): CtScan {
  const limb = getLimbView(scope);
  let name = scope === 'head-neck' || scope === 'brain' ? 'head' : scope === 'whole-body' ? '' : 'trunk';
  if (limb) {
    const part = { 'Upper limb': 'arm', Hand: 'hand' }[limb.limb.label] ?? 'leg';
    name = limb.side === 'both' ? `${part}s` : `${part}-${limb.side}`;
  }
  const view = scan.views[name];
  // Beside an arm the spine says nothing about the level of the arm
  return view ? { ...scan, ...view, level: /^(arm|hand)/.test(name) ? [] : scan.level } : scan;
}

function interpolate(pairs: Array<[number, number]>, value: number): number {
  const rising = pairs[pairs.length - 1][0] > pairs[0][0];
  let i = 1;
  while (i < pairs.length - 1 && (rising ? value > pairs[i][0] : value < pairs[i][0])) i++;
  const [a, b] = [pairs[i - 1], pairs[i]];
  return a[1] + ((value - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
}

/** Scan slice at the same landmarks as an atlas position. The two are different people. */
export function toCtSlice(scan: CtScan, axis: SliceAxis, position: number): number {
  return interpolate(scan.map[CT_AXIS[axis]].map(([ct, atlas]) => [atlas, ct]), position);
}

/** Atlas position at the same landmarks as a scan slice. */
export function fromCtSlice(scan: CtScan, axis: SliceAxis, index: number): number {
  return interpolate(scan.map[CT_AXIS[axis]], index);
}

/** Whether an atlas part reaches a given position along the slice direction. */
export function partReaches(part: CtLabel['parts'][number], axis: SliceAxis, position: number): boolean {
  const a = ATLAS_AXIS[CT_AXIS[axis]];
  return part.lo[a] <= position && position <= part.hi[a];
}

export function partCentre(part: CtLabel['parts'][number], axis: SliceAxis): number {
  const a = ATLAS_AXIS[CT_AXIS[axis]];
  return (part.lo[a] + part.hi[a]) / 2;
}

/**
 * Outlines standing for the selected atlas parts. An outline covering only some of them, or more
 * than them, counts only when nothing fits better: a rib does not light up every cartilage.
 */
export function findCtLabels(scan: CtScan, meshes: Set<string>): number[] {
  const touching: number[] = [];
  const whole: number[] = [];
  scan.labels.forEach((l, i) => {
    if (!l?.parts.some((p) => meshes.has(p.mesh))) return;
    touching.push(i + 1);
    if (l.parts.every((p) => meshes.has(p.mesh))) whole.push(i + 1);
  });
  return whole.length > 0 ? whole : touching;
}

export interface CtSlice {
  width: number;
  height: number;
  grey: Uint8Array;
  label: Uint8Array;
}

/** One slice as seen on a scan: from the feet, the front or the left, with the head or front at the top. */
export function cutCt(scan: CtScan, axis: SliceAxis, index: number): CtSlice {
  const [nx, ny] = scan.size;
  const [uAxis, vAxis] = axis === 'axial' ? [0, 1] : axis === 'coronal' ? [0, 2] : [1, 2];
  const step = [1, nx, nx * ny];
  const [u0, u1] = scan.crop[uAxis];
  const [v0, v1] = scan.crop[vAxis];
  const width = u1 - u0 + 1;
  const height = v1 - v0 + 1;
  const grey = new Uint8Array(width * height);
  const label = new Uint8Array(width * height);
  const start = index * step[CT_AXIS[axis]];
  let out = 0;
  for (let row = 0; row < height; row++) {
    const v = vAxis === 2 ? v1 - row : v0 + row;
    let from = start + v * step[vAxis] + u0 * step[uAxis];
    for (let column = 0; column < width; column++, out++, from += step[uAxis]) {
      grey[out] = scan.grey[from];
      label[out] = scan.label[from];
    }
  }
  return { width, height, grey, label };
}

/** Screen brightness for each stored value in a given window. */
export function windowTable(scan: CtScan, { range: [low, high] }: { range: [number, number] }): Uint8ClampedArray {
  const table = new Uint8ClampedArray(256);
  const pairs = scan.code.map((c, i) => [c, scan.hu[i]] as [number, number]);
  for (let i = 0; i < 256; i++) table[i] = ((interpolate(pairs, i) - low) / (high - low)) * 255;
  return table;
}

export interface CtOutline {
  path: Path2D;
  area: number;
  /** Extent in slice pixels. */
  box: { left: number; top: number; right: number; bottom: number };
}

/** Traces every label on a slice, in slice pixels, with the voxel steps smoothed off. */
export function traceOutlines(slice: CtSlice): Map<number, CtOutline> {
  const { width, height, label } = slice;
  const span = width + 1;
  const edges = new Map<number, Map<number, number[]>>();
  const out = new Map<number, CtOutline>();
  const add = (l: number, from: number, to: number) => {
    let map = edges.get(l);
    if (!map) edges.set(l, (map = new Map()));
    const list = map.get(from);
    if (list) list.push(to);
    else map.set(from, [to]);
  };
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const l = label[i];
      if (l === 0) continue;
      const corner = y * span + x;
      if (y === 0 || label[i - width] !== l) add(l, corner, corner + 1);
      if (x === width - 1 || label[i + 1] !== l) add(l, corner + 1, corner + 1 + span);
      if (y === height - 1 || label[i + width] !== l) add(l, corner + 1 + span, corner + span);
      if (x === 0 || label[i - 1] !== l) add(l, corner + span, corner);
      const entry = out.get(l);
      if (!entry) out.set(l, { path: new Path2D(), area: 1, box: { left: x, top: y, right: x + 1, bottom: y + 1 } });
      else {
        entry.area++;
        entry.box.left = Math.min(entry.box.left, x);
        entry.box.right = Math.max(entry.box.right, x + 1);
        entry.box.bottom = y + 1;
      }
    }
  }
  for (const [l, map] of edges) {
    const { path } = out.get(l)!;
    for (const [start, targets] of map) {
      while (targets.length > 0) {
        const loop: Array<[number, number]> = [];
        let at = start;
        do {
          const next = map.get(at)!.pop()!;
          loop.push([((at % span) + (next % span)) / 2, (Math.floor(at / span) + Math.floor(next / span)) / 2]);
          at = next;
        } while (at !== start);
        let points = loop;
        for (let pass = 0; pass < 2 && points.length > 6; pass++) {
          const n = points.length;
          points = points.map(([x, y], i) => {
            const before = points[(i + n - 1) % n];
            const after = points[(i + 1) % n];
            return [(before[0] + 2 * x + after[0]) / 4, (before[1] + 2 * y + after[1]) / 4];
          });
        }
        points.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
        path.closePath();
      }
    }
  }
  return out;
}

/** Closest position that cuts well into a part, a quarter of the way in from its nearer end. */
export function nearestCut(part: CtLabel['parts'][number], axis: SliceAxis, position: number): number {
  const a = ATLAS_AXIS[CT_AXIS[axis]];
  const inset = (part.hi[a] - part.lo[a]) / 4;
  return Math.min(part.hi[a] - inset, Math.max(part.lo[a] + inset, position));
}
