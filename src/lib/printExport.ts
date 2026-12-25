import { IS_FEMALE } from '../data/body';
import femaleSources from '../data/generated/female-sources.json';
import * as THREE from 'three';
import { strToU8, zipSync } from 'three/examples/jsm/libs/fflate.module.js';

/** A part as shown in the scene: metres, y up. */
export interface PrintPart {
  /** With its side, for example "Humerus.l". */
  name: string;
  color: string;
  geometry: THREE.BufferGeometry;
  matrixWorld: THREE.Matrix4;
}

/** A part ready to print: millimetres, z up. */
export interface PrintMesh {
  name: string;
  color: string;
  positions: Float32Array;
  triangles: Uint32Array;
  /** Whether the surface still has openings, so it is not a solid. */
  needsRepair: boolean;
  /** Whether a thin surface was given a wall so that it can be printed. */
  isWalled: boolean;
  /** Roughly under 1 mm across, so a printer may skip it. */
  isThin: boolean;
}

export type PrintFormat = '3mf' | 'stl';

/** Openings up to this share of the part's surface, taken as a disc, are closed with a fan of faces.
 * Larger ones are closed with the smallest surface that fits, so that a long slit does not grow a fin. */
const FAN_LIMIT = 0.15;

/** Parts that are a surface rather than a solid: closing them would fill a joint or a heart chamber.
 * They are given a wall instead, with their openings left open. */
const WALLED =
  /^(Articular capsule of (hip joint|knee joint|interphalangeal joint of great toe)|Frenula capsulae|Plantar aponeurosis|Iliopectineal arch|Falx cerebri|Ligament of head of femur|(Left|Right) (atrium|ventricle))$/;
const WALL_MM = 1;
const FLAT_MM = 0.02;
const THIN_MM = 0.5;

/** Welds the seams, makes the part a solid and turns the faces outwards. */
export function preparePart(part: PrintPart): PrintMesh {
  const source = part.geometry.getAttribute('position');
  const index = part.geometry.getIndex();
  const positions: number[] = [];
  const welded = new Map<string, number>();
  const newIndex = new Uint32Array(source.count);
  const v = new THREE.Vector3();
  for (let i = 0; i < source.count; i++) {
    v.fromBufferAttribute(source, i).applyMatrix4(part.matrixWorld).multiplyScalar(1000);
    const key = `${Math.round(v.x * 500)},${Math.round(v.y * 500)},${Math.round(v.z * 500)}`;
    let at = welded.get(key);
    if (at === undefined) {
      at = positions.length / 3;
      welded.set(key, at);
      positions.push(v.x, -v.z, v.y);
    }
    newIndex[i] = at;
  }

  const faces: number[] = [];
  const mirrored = part.matrixWorld.determinant() < 0;
  const corners = index ? index.count : source.count;
  for (let i = 0; i < corners; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => newIndex[index ? index.getX(i + k) : i + k]);
    if (a === b || b === c || c === a) continue;
    if (mirrored) faces.push(a, c, b);
    else faces.push(a, b, c);
  }

  let triangles = dropDoubledFaces(faces);
  const isWalled = WALLED.test(part.name.replace(/\.[lr]$/, '')) && findOpenEdges(triangles).size > 0;
  if (isWalled) triangles = addWall(positions, triangles);
  else closeOpenings(positions, triangles);

  const { area, volume } = measure(positions, triangles);
  const depth = area > 0 ? (2 * Math.abs(volume)) / area : 0;
  if (volume < 0) {
    for (let i = 0; i < triangles.length; i += 3) {
      [triangles[i + 1], triangles[i + 2]] = [triangles[i + 2], triangles[i + 1]];
    }
  }
  return {
    name: part.name,
    color: part.color,
    positions: new Float32Array(positions),
    triangles: new Uint32Array(triangles),
    // A sheet closed onto itself has no openings, but no depth to print either
    needsRepair: depth < FLAT_MM || findOpenEdges(triangles).size > 0,
    isWalled,
    isThin: depth < THIN_MM,
  };
}

const EDGE = 2 ** 26;

/** Drops faces that lie exactly on each other: one of a repeated pair, or both of a back-to-back pair. */
function dropDoubledFaces(triangles: number[]): number[] {
  const facing = new Map<string, number>();
  const keyOf = (i: number) => {
    const corners = [triangles[i], triangles[i + 1], triangles[i + 2]];
    const low = corners.indexOf(Math.min(...corners));
    const [a, b, c] = [corners[low], corners[(low + 1) % 3], corners[(low + 2) % 3]];
    return b < c ? { key: `${a},${b},${c}`, sign: 1 } : { key: `${a},${c},${b}`, sign: -1 };
  };
  for (let i = 0; i < triangles.length; i += 3) {
    const { key, sign } = keyOf(i);
    facing.set(key, (facing.get(key) ?? 0) + sign);
  }
  const kept: number[] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const { key, sign } = keyOf(i);
    if (sign * facing.get(key)! <= 0) continue;
    facing.set(key, 0);
    kept.push(triangles[i], triangles[i + 1], triangles[i + 2]);
  }
  return kept;
}

/** Edges used more often in one direction than the other, as end points by starting point. A solid has none. */
function findOpenEdges(triangles: number[]): Map<number, number[]> {
  const count = new Map<number, number>();
  for (let i = 0; i < triangles.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const from = triangles[i + k];
      const to = triangles[i + ((k + 1) % 3)];
      const edge = Math.min(from, to) * EDGE + Math.max(from, to);
      count.set(edge, (count.get(edge) ?? 0) + (from < to ? 1 : -1));
    }
  }
  const open = new Map<number, number[]>();
  for (const [edge, n] of count) {
    const low = Math.floor(edge / EDGE);
    const high = edge % EDGE;
    const [from, to] = n > 0 ? [low, high] : [high, low];
    for (let i = 0; i < Math.abs(n); i++) {
      const list = open.get(from);
      if (list) list.push(to);
      else open.set(from, [to]);
    }
  }
  return open;
}

function closeOpenings(positions: number[], triangles: number[]): void {
  const next = findOpenEdges(triangles);
  if (next.size === 0) return;
  const limit = FAN_LIMIT * measure(positions, triangles).area;

  // As many open edges enter each point as leave it, so every walk along them comes back round.
  // Cutting a loop off whenever a point repeats keeps openings that touch at a corner apart.
  for (const start of [...next.keys()]) {
    const path = [start];
    while (path.length > 0) {
      const onward = next.get(path[path.length - 1])?.pop();
      if (onward === undefined) break;
      const back = path.indexOf(onward);
      if (back < 0) path.push(onward);
      else capLoop(path.splice(back + 1).concat(onward), positions, triangles, limit);
    }
  }
}

function capLoop(loop: number[], positions: number[], triangles: number[], limit: number): void {
  const centre = [0, 0, 0];
  let length = 0;
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    let squared = 0;
    for (let k = 0; k < 3; k++) {
      centre[k] += positions[p * 3 + k] / loop.length;
      squared += (positions[q * 3 + k] - positions[p * 3 + k]) ** 2;
    }
    length += Math.sqrt(squared);
  });
  if (loop.length === 3) {
    triangles.push(loop[0], loop[2], loop[1]);
    return;
  }
  if ((length * length) / (4 * Math.PI) > limit && loop.length <= 400) {
    fillWithLeastArea(loop, positions, triangles);
    return;
  }
  const middle = positions.length / 3;
  positions.push(...centre);
  loop.forEach((p, i) => triangles.push(loop[(i + 1) % loop.length], p, middle));
}

/** Fills a loop with the triangles between its own points that have the smallest total area. */
function fillWithLeastArea(loop: number[], positions: number[], triangles: number[]): void {
  const n = loop.length;
  const points = loop.map((p) => new THREE.Vector3().fromArray(positions, p * 3));
  const u = new THREE.Vector3();
  const w = new THREE.Vector3();
  const best = new Float64Array(n * n);
  const split = new Int32Array(n * n);
  for (let gap = 2; gap < n; gap++) {
    for (let i = 0; i + gap < n; i++) {
      const k = i + gap;
      let least = Infinity;
      for (let m = i + 1; m < k; m++) {
        const area = u.subVectors(points[m], points[i]).cross(w.subVectors(points[k], points[i])).length() / 2;
        const total = best[i * n + m] + best[m * n + k] + area;
        if (total < least) {
          least = total;
          split[i * n + k] = m;
        }
      }
      best[i * n + k] = least;
    }
  }
  const pending: Array<[number, number]> = [[0, n - 1]];
  while (pending.length > 0) {
    const [i, k] = pending.pop()!;
    if (k - i < 2) continue;
    const m = split[i * n + k];
    triangles.push(loop[i], loop[k], loop[m]);
    pending.push([i, m], [m, k]);
  }
}

/** Turns a surface into a sheet of even thickness, half to each side, with its rims closed off. */
function addWall(positions: number[], triangles: number[]): number[] {
  // Where three or more faces meet at an edge, or two pieces touch at a point, each piece gets a wall of its own
  const joined = Array.from({ length: triangles.length }, (_, i) => i);
  const root = (i: number) => {
    while (joined[i] !== i) i = joined[i] = joined[joined[i]];
    return i;
  };
  const edges = new Map<number, number[]>();
  for (let i = 0; i < triangles.length; i++) {
    const from = triangles[i];
    const to = triangles[i - (i % 3) + ((i + 1) % 3)];
    const edge = Math.min(from, to) * EDGE + Math.max(from, to);
    const list = edges.get(edge);
    if (list) list.push(i);
    else edges.set(edge, [i]);
  }
  const after = (i: number) => i - (i % 3) + ((i + 1) % 3);
  const rims: number[] = [];
  for (const users of edges.values()) {
    if (users.length === 2 && triangles[users[0]] !== triangles[users[1]]) {
      joined[root(users[0])] = root(after(users[1]));
      joined[root(after(users[0]))] = root(users[1]);
    } else rims.push(...users);
  }

  const source = positions.slice();
  positions.length = 0;
  const normals = new Map<number, THREE.Vector3>();
  const at = (i: number) => new THREE.Vector3().fromArray(source, triangles[i] * 3);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = at(i);
    const normal = at(i + 1).sub(a).cross(at(i + 2).sub(a));
    for (let k = 0; k < 3; k++) {
      const r = root(i + k);
      const sum = normals.get(r);
      if (sum) sum.add(normal);
      else normals.set(r, normal.clone());
    }
  }
  const outer = new Map<number, number>();
  for (const [r, normal] of normals) {
    outer.set(r, positions.length / 3);
    const p = at(r);
    normal.setLength(WALL_MM / 2);
    positions.push(p.x + normal.x, p.y + normal.y, p.z + normal.z, p.x - normal.x, p.y - normal.y, p.z - normal.z);
  }
  const out = (i: number) => outer.get(root(i))!;
  const walled: number[] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [out(i), out(i + 1), out(i + 2)];
    walled.push(a, b, c, a + 1, c + 1, b + 1);
  }
  for (const i of rims) {
    const a = out(i);
    const b = out(after(i));
    walled.push(b, a, a + 1, b, a + 1, b + 1);
  }
  return walled;
}

/** Surface area and signed volume, in square and cubic millimetres. */
function measure(positions: ArrayLike<number>, triangles: ArrayLike<number>) {
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const origin = new THREE.Vector3().fromArray(positions as number[], 0);
  let area = 0;
  let volume = 0;
  for (let i = 0; i < triangles.length; i += 3) {
    a.fromArray(positions as number[], triangles[i] * 3).sub(origin);
    b.fromArray(positions as number[], triangles[i + 1] * 3).sub(origin);
    c.fromArray(positions as number[], triangles[i + 2] * 3).sub(origin);
    volume += a.dot(b.clone().cross(c)) / 6;
    area += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  return { area, volume };
}

/** Width, depth and height of everything together, in millimetres. */
export function getPrintSize(meshes: PrintMesh[]): [number, number, number] {
  const box = getBox(meshes);
  return [0, 1, 2].map((k) => box.max[k] - box.min[k]) as [number, number, number];
}

function getBox(meshes: PrintMesh[]) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const { positions } of meshes) {
    for (let i = 0; i < positions.length; i++) {
      min[i % 3] = Math.min(min[i % 3], positions[i]);
      max[i % 3] = Math.max(max[i % 3], positions[i]);
    }
  }
  return { min, max };
}

/** Shift that centres everything on the origin and stands it on the print bed. */
function getShift(meshes: PrintMesh[]): [number, number, number] {
  const { min, max } = getBox(meshes);
  return [-(min[0] + max[0]) / 2, -(min[1] + max[1]) / 2, -min[2]];
}

/** Binary STL with every part in one shape. STL has no units: these numbers are millimetres. */
export function buildStl(meshes: PrintMesh[]): Uint8Array {
  const shift = getShift(meshes);
  const total = meshes.reduce((n, m) => n + m.triangles.length / 3, 0);
  const bytes = new Uint8Array(84 + total * 50);
  bytes.set(strToU8('Live Anatomy Atlas, millimetres. Z-Anatomy, CC BY-SA 4.0'));
  const view = new DataView(bytes.buffer);
  view.setUint32(80, total, true);
  let at = 84;
  const points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const normal = new THREE.Vector3();
  const side = new THREE.Vector3();
  for (const { positions, triangles } of meshes) {
    for (let i = 0; i < triangles.length; i += 3) {
      points.forEach((p, k) => {
        p.fromArray(positions, triangles[i + k] * 3);
        p.set(p.x + shift[0], p.y + shift[1], p.z + shift[2]);
      });
      normal.subVectors(points[1], points[0]).cross(side.subVectors(points[2], points[0])).normalize();
      [normal, ...points].forEach((p, k) => {
        view.setFloat32(at + k * 12, p.x, true);
        view.setFloat32(at + k * 12 + 4, p.y, true);
        view.setFloat32(at + k * 12 + 8, p.z, true);
      });
      at += 50;
    }
  }
  return bytes;
}

const escapeXml = (text: string) =>
  text.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);

/** 3MF with a named, coloured part for each structure, held together as one object so they keep their places. */
export function build3mf(meshes: PrintMesh[], title: string, credits: string): Uint8Array {
  const shift = getShift(meshes);
  const colors = [...new Set(meshes.map((m) => m.color))];
  const objects = meshes.map((mesh, i) => {
    const vertices: string[] = [];
    for (let p = 0; p < mesh.positions.length; p += 3) {
      const [x, y, z] = [0, 1, 2].map((k) => (mesh.positions[p + k] + shift[k]).toFixed(3));
      vertices.push(`<vertex x="${x}" y="${y}" z="${z}"/>`);
    }
    const faces: string[] = [];
    for (let t = 0; t < mesh.triangles.length; t += 3) {
      faces.push(`<triangle v1="${mesh.triangles[t]}" v2="${mesh.triangles[t + 1]}" v3="${mesh.triangles[t + 2]}"/>`);
    }
    return (
      `<object id="${i + 2}" type="model" name="${escapeXml(mesh.name)}" pid="1" pindex="${colors.indexOf(mesh.color)}">` +
      `<mesh><vertices>${vertices.join('')}</vertices><triangles>${faces.join('')}</triangles></mesh></object>`
    );
  });
  const whole = meshes.length + 2;
  const model =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<model unit="millimeter" xml:lang="en-GB" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">' +
    `<metadata name="Title">${escapeXml(title)}</metadata>` +
    '<metadata name="Designer">Live Anatomy Atlas, from Z-Anatomy and BodyParts3D</metadata>' +
    `<metadata name="LicenseTerms">${escapeXml(credits)}</metadata>` +
    '<resources><basematerials id="1">' +
    colors.map((c) => `<base name="${c}" displaycolor="${c}"/>`).join('') +
    `</basematerials>${objects.join('')}<object id="${whole}" type="model" name="${escapeXml(title)}"><components>` +
    meshes.map((_, i) => `<component objectid="${i + 2}"/>`).join('') +
    `</components></object></resources><build><item objectid="${whole}"/></build></model>`;
  return zipSync({
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'
    ),
    '3D/3dmodel.model': strToU8(model),
  });
}

/** Parts from the OpenEar data set, which needs its own credit. See LICENSES/CREDITS.md. */
const FROM_OPENEAR = /^(Cochlea|Vestibule|Malleus|Incus|Stapes|Tympanic membrane)$/;

export const isFromOpenEar = (name: string) => FROM_OPENEAR.test(name.replace(/\.[lr]$/, ''));

/** Parts from Brainder's "Brain for Blender" (CC BY-SA 3.0): the cortex gyri and sulci and the white matter. See LICENSES/CREDITS.md. */
const FROM_BRAINDER = new Set([
  " Posterior transverse collateral sulcus",
  "Angular gyrus",
  "Anterior occipital sulcus*",
  "Calcarine sulcus",
  "Central sulcus",
  "Cingulate gyrus (Posteroventral part*)",
  "Cingulate gyrus and sulcus (Middle anterior part)",
  "Cingulate gyrus and sulcus (Middle posterior part)",
  "Cingulate gyrus and sulcus (Posterior dorsal part)",
  "Cingulate sulcus (Marginal part*)",
  "Circular sulcus of insula",
  "Collateral sulcus",
  "Cuneus",
  "Inferior frontal sulcus",
  "Inferior occipital gyrus and sulcus*",
  "Inferior temporal gyrus",
  "Inferior temporal sulcus",
  "Insula (Subcentral gyrus and ant. and post. sulci*)",
  "Intraparietal sulcus",
  "Lat_Fis-ant-Horizont",
  "Lat_Fis-ant-Vertical",
  "Lat_Fis-post",
  "Lateral occipital gyrus (Middle occipital gyrus*)",
  "Lateral occipitotemporal gyrus",
  "Lingual gyrus",
  "Lunate sulcus",
  "Medial occipitotemporal gyrus (Parahippocampal*)",
  "Middle frontal gyrus",
  "Middle temporal gyrus",
  "Occipital pole",
  "Occipitotemporal sulcus (Lateral part*)",
  "Olfactory sulcus",
  "Opercular part of inferior frontal gyrus",
  "Orbital gyri",
  "Orbital gyri (Frontomarginal gyrus and sulcus*)",
  "Orbital part of  inferior frontal gyrus",
  "Orbital sulci (H-shaped orbital sulci*)",
  "Orbital sulci (Lateral Orbital sulcus*)",
  "Paracentral gyrus and sulcus*",
  "Paracentral sulcus",
  "Parieto-occipital sulcus",
  "Postcentral gyrus",
  "Postcentral sulcus",
  "Precentral gyrus",
  "Precentral sulcus (Superior part)*",
  "Precentral sulcus (inferior part)*",
  "Precuneus",
  "Straight gyrus (Gyrus rectus)",
  "Subparietal sulcus",
  "Sulcus interm_prim-Jensen",
  "Superior frontal gyrus",
  "Superior frontal sulcus",
  "Superior occipital gyri",
  "Superior parietal lobule",
  "Superior temporal gyrus (Lateral part)",
  "Superior temporal sulcus",
  "Supramarginal gyrus",
  "Temporal plane",
  "Temporal pole",
  "Transverse frontopolar gyrus and sulcus*",
  "Transverse occipital sulcus",
  "Transverse temporal gyri",
  "Triangular part of inferior frontal gyrus",
  "White matter of telencephalon",
]);

export const isFromBrainder = (name: string) => FROM_BRAINDER.has(name.replace(/\.[lr]$/, ''));

/** Credits for the parts of the female body that come from other sources. See public/models-female/SOURCES.md. */
function getFemaleCredits(meshes: PrintMesh[]): string[] {
  const from = (names: string[]) => meshes.some((m) => names.includes(m.name));
  return [
    'Female body: reshaped from Z-Anatomy, with parts drawn for this atlas.',
    ...(from(femaleSources.boneHub)
      ? ['Bones: BoneHub, female subject, Alavi & Asseln 2026 (https://doi.org/10.57967/hf/10464) and Andreassen et al. 2023 (https://doi.org/10.1038/s41597-022-01905-2), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), changed.']
      : []),
    ...(from(femaleSources.hra)
      ? ['Organs and other parts: Human Reference Atlas, 3D reference organs, female (https://lod.humanatlas.io/ref-organ/united-female/latest), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), changed.']
      : []),
    ...(from(femaleSources.pilsen) ? ['Pelvic floor and perineum: Pilsen pelvic model, MIT licence, changed. Its notice is at the end.'] : []),
  ];
}

export function getCreditsText(meshes: PrintMesh[], female = IS_FEMALE): string {
  const walled = meshes.filter((m) => m.isWalled).map((m) => m.name);
  return [
    'From the Live Anatomy Atlas: https://github.com/musi27/live-anatomy-atlas',
    '',
    'Anatomy: Z-Anatomy (https://www.z-anatomy.com), CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).',
    'Based on BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).',
    ...(female ? getFemaleCredits(meshes) : []),
    ...(meshes.some((m) => isFromOpenEar(m.name))
      ? ['Inner ear, ossicles and eardrum: OpenEar, Sieber et al. 2019, Scientific Data 6:180297 (https://doi.org/10.1038/sdata.2018.297), CC BY 4.0.']
      : []),
    ...(meshes.some((m) => isFromBrainder(m.name))
      ? ['Cerebral cortex and white matter: Brain for Blender, Anderson M. Winkler (https://brainder.org/research/brain-for-blender/), CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), shared here under CC BY-SA 4.0.']
      : []),
    'Changed for this file: simplified for the web, openings closed, turned upright and converted to millimetres.',
    'If you share this file or a changed version, keep these credits and use the same licence.',
    '',
    ...(walled.length > 0 ? [`Thin surfaces given a ${WALL_MM} mm wall for printing: ${walled.join(', ')}.`, ''] : []),
    `Parts: ${meshes.map((m) => m.name).join(', ')}.`,
    '',
    'For education only. Not for clinical decisions, surgical planning or medical devices.',
    ...(female && meshes.some((m) => femaleSources.pilsen.includes(m.name)) ? ['', 'Pilsen pelvic model:', femaleSources.pilsenNotice] : []),
  ].join('\n');
}

/** The file to download. STL cannot hold credits, so it comes in a zip with them. */
export function buildPrintFile(meshes: PrintMesh[], title: string, format: PrintFormat): { name: string; bytes: Uint8Array } {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'anatomy';
  const credits = getCreditsText(meshes);
  if (format === '3mf') return { name: `${slug}.3mf`, bytes: build3mf(meshes, title, credits) };
  return {
    name: `${slug}-stl.zip`,
    bytes: zipSync({ [`${slug}.stl`]: buildStl(meshes), 'CREDITS.txt': strToU8(credits) }),
  };
}
