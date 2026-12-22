import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  cutColour,
  cutPart,
  isAirway,
  prepareForSlicing,
  type PartCut,
  type SliceablePart,
} from '../lib/crossSection';
import { SLICE_AXES } from '../lib/sliceAxes';
import type { LayerId, SliceAxis } from '../types/anatomy';

/** The plane as the scene uses it: resolved to a height inside the region being viewed. */
export interface ActiveSlice {
  axis: SliceAxis;
  height: number;
  /** +1 keeps everything above the height on that axis, -1 everything below. */
  keep: 1 | -1;
  /** How much of the kept side to show, in metres, or null for all of it. */
  depth: number | null;
  /** Shown beside a CT scan, with the controls outside the view. */
  ct: boolean;
}

export interface SliceEntry {
  mesh: THREE.Mesh;
  originalName: string;
  baseName: string;
  layer: LayerId;
  geometry: THREE.BufferGeometry;
  matrixWorld: THREE.Matrix4;
}

interface CrossSectionProps {
  slice: ActiveSlice;
  entries: SliceEntry[];
  onCentersChange: (centers: Map<string, THREE.Vector3>) => void;
  onSelectMesh: (originalName: string, baseName: string, additive: boolean) => void;
  onHoverMesh: (originalName: string | null) => void;
  onUnhoverMesh: (originalName: string) => void;
}

const PAPER = new THREE.Color('#F3EEE4');
const AIR = new THREE.Color('#2B2826');
const INK = new THREE.Color('#2A1F1A');

/** Nudges the cut surface towards the camera, so the walls ending at the cut do not speckle through it. */
function drawInFront(material: THREE.Material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n  gl_Position.z -= 1e-5 * gl_Position.w;'
    );
  };
}

export function isOnKeptSide(slice: ActiveSlice, point: THREE.Vector3): boolean {
  const offset = point.getComponent(SLICE_AXES[slice.axis].normal) - slice.height;
  const behind = offset * slice.keep;
  return behind >= -1e-4 && (slice.depth === null || behind <= slice.depth + 1e-4);
}

/** Cuts the model with a plane and fills in the cut surfaces. */
export const CrossSection: React.FC<CrossSectionProps> = ({
  slice,
  entries,
  onCentersChange,
  onSelectMesh,
  onHoverMesh,
  onUnhoverMesh,
}) => {
  const { gl, setEvents } = useThree();
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const hoveredName = useRef<string | null>(null);

  const plane = useMemo(() => new THREE.Plane(), []);
  const backPlane = useMemo(() => new THREE.Plane(), []);
  const hasBack = slice.depth !== null;
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const sliceRef = useRef(slice);
  sliceRef.current = slice;

  const { fill, depth, outline } = useMemo(() => {
    const fillMaterial = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      // Painted in order, so a vessel inside a muscle lands on top. The depth pass below then hides
      // what is behind the cut.
      depthWrite: false,
    });
    drawInFront(fillMaterial);
    const depthMaterial = fillMaterial.clone();
    drawInFront(depthMaterial);
    depthMaterial.colorWrite = false;
    depthMaterial.depthWrite = true;
    const fillMesh = new THREE.Mesh(new THREE.BufferGeometry(), fillMaterial);
    const depthMesh = new THREE.Mesh(fillMesh.geometry, depthMaterial);
    const lineMaterial = new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false, depthWrite: false });
    drawInFront(lineMaterial);
    const lineMesh = new THREE.LineSegments(new THREE.BufferGeometry(), lineMaterial);
    fillMesh.name = 'cross-section-fill';
    fillMesh.renderOrder = 20;
    lineMesh.renderOrder = 21;
    depthMesh.renderOrder = 22;
    depthMesh.raycast = () => {};
    lineMesh.raycast = () => {};
    for (const object of [fillMesh, depthMesh, lineMesh]) object.frustumCulled = false;
    return { fill: fillMesh, depth: depthMesh, outline: lineMesh };
  }, []);

  useEffect(
    () => () => {
      fill.geometry.dispose();
      outline.geometry.dispose();
      for (const m of [fill.material, depth.material, outline.material]) (m as THREE.Material).dispose();
    },
    [fill, depth, outline]
  );

  useEffect(() => {
    gl.clippingPlanes = hasBack ? [plane, backPlane] : [plane];
    // Clicks must not land on the half that has been cut away
    setEvents({
      filter: (hits) =>
        hits.filter((hit) => hit.object === fill || isOnKeptSide(sliceRef.current, hit.point)),
    });
    return () => {
      gl.clippingPlanes = [];
      setEvents({ filter: undefined });
      if (hoveredName.current) onUnhoverMesh(hoveredName.current);
      document.body.style.cursor = 'auto';
    };
  }, [gl, plane, backPlane, hasBack, fill, setEvents, onUnhoverMesh]);

  const boxes = useMemo(() => {
    const out = new Float32Array(entries.length * 6);
    const box = new THREE.Box3();
    entries.forEach((entry, i) => {
      if (!entry.geometry.boundingBox) entry.geometry.computeBoundingBox();
      box.copy(entry.geometry.boundingBox!).applyMatrix4(entry.matrixWorld);
      out.set([...box.min.toArray(), ...box.max.toArray()], i * 6);
    });
    return out;
  }, [entries]);

  const prepared = useRef(new WeakMap<THREE.Mesh, SliceablePart>());
  const cuts = useRef<{ key: string; byMesh: Map<THREE.Mesh, PartCut | null> }>({ key: '', byMesh: new Map() });
  const lastLook = useRef<unknown[]>([]);
  const lastCenters = useRef('');
  const facePart = useRef<{ ends: number[]; entries: SliceEntry[] }>({ ends: [], entries: [] });

  // Runs before drawing. Follows each part's live visibility and colour, so layers, highlights,
  // hiding and isolating all apply to the cut surface too.
  useFrame(() => {
    const { axis, height, keep, depth: shown } = sliceRef.current;
    const { normal, u, v } = SLICE_AXES[axis];
    plane.normal.set(0, 0, 0).setComponent(normal, keep);
    plane.constant = -keep * height;
    // Never less than the gap the cut surface is drawn at, or it would be clipped away too
    backPlane.normal.copy(plane.normal).negate();
    backPlane.constant = keep * height + Math.max(shown ?? 0, 5e-5);

    const key = `${axis}:${height}`;
    if (cuts.current.key !== key) cuts.current = { key, byMesh: new Map() };

    const crossing: SliceEntry[] = [];
    const look: unknown[] = [key, keep];
    for (let i = 0; i < entries.length; i++) {
      if (boxes[i * 6 + normal] > height || boxes[i * 6 + 3 + normal] < height) continue;
      const { mesh } = entries[i];
      if (!mesh.visible && !mesh.userData.cutWhenHidden) continue;
      crossing.push(entries[i]);
      look.push(mesh, mesh.material);
    }
    const previous = lastLook.current;
    if (look.length === previous.length && look.every((x, i) => x === previous[i])) return;
    lastLook.current = look;

    const parts: Array<{ entry: SliceEntry; cut: PartCut }> = [];
    for (const entry of crossing) {
      let cut = cuts.current.byMesh.get(entry.mesh);
      if (cut === undefined) {
        let part = prepared.current.get(entry.mesh);
        if (!part) {
          part = prepareForSlicing(entry.geometry, entry.matrixWorld, entry.layer, entry.baseName);
          prepared.current.set(entry.mesh, part);
        }
        cut = cutPart(part, axis, height);
        cuts.current.byMesh.set(entry.mesh, cut);
      }
      if (cut) parts.push({ entry, cut });
    }
    // Largest first: whatever lies inside a bigger part is painted over it
    parts.sort((a, b) => b.cut.area - a.cut.area);

    const fillCount = parts.reduce((n, p) => n + p.cut.fill.length / 2, 0);
    const lineCount = parts.reduce((n, p) => n + p.cut.lines.length / 2, 0);
    const positions = new Float32Array(fillCount * 3);
    const colors = new Float32Array(fillCount * 3);
    const linePositions = new Float32Array(lineCount * 3);
    const lineColors = new Float32Array(lineCount * 3);
    const level = height + keep * 2e-5;
    const color = new THREE.Color();
    const tendonColor = new THREE.Color();
    const ends: number[] = [];
    const owners: SliceEntry[] = [];
    const centers = new Map<string, THREE.Vector3>();
    let f = 0;
    let l = 0;

    for (const { entry, cut } of parts) {
      const material = entry.mesh.material as THREE.MeshStandardMaterial;
      const strength = material.transparent ? material.opacity : 1;
      const own = material.userData.plainColour ? cutColour(entry.baseName) : null;
      if (isAirway(entry.baseName)) color.copy(AIR);
      else if (own) color.set(own);
      else color.copy(material.color);
      color.lerp(PAPER, 1 - strength);
      tendonColor.copy(material.userData.tendonColor ?? material.color).lerp(PAPER, 1 - strength);
      for (let i = 0; i < cut.fill.length; i += 2, f++) {
        positions[f * 3 + normal] = level;
        positions[f * 3 + u] = cut.fill[i];
        positions[f * 3 + v] = cut.fill[i + 1];
        (cut.fillIsTendon[Math.floor(i / 6)] ? tendonColor : color).toArray(colors, f * 3);
      }
      if (cut.fill.length > 0) {
        ends.push(f / 3);
        owners.push(entry);
        color.lerp(INK, 0.55 * strength);
        tendonColor.lerp(INK, 0.55 * strength);
      }
      for (let i = 0; i < cut.lines.length; i += 2, l++) {
        linePositions[l * 3 + normal] = level;
        linePositions[l * 3 + u] = cut.lines[i];
        linePositions[l * 3 + v] = cut.lines[i + 1];
        (cut.lineIsTendon[Math.floor(i / 4)] ? tendonColor : color).toArray(lineColors, l * 3);
      }
      const center = new THREE.Vector3().setComponent(normal, level);
      center.setComponent(u, cut.center[0]).setComponent(v, cut.center[1]);
      centers.set(entry.originalName, center);
    }
    facePart.current = { ends, entries: owners };

    const fillGeometry = new THREE.BufferGeometry();
    fillGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    fillGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
    fill.geometry.dispose();
    outline.geometry.dispose();
    fill.geometry = fillGeometry;
    depth.geometry = fillGeometry;
    outline.geometry = lineGeometry;
    fill.userData.parts = parts;

    const centersKey = `${key}|${parts.map((p) => p.entry.originalName).join()}`;
    if (centersKey !== lastCenters.current) {
      lastCenters.current = centersKey;
      onCentersChange(centers);
    }
  }, -1);

  const partAt = (e: ThreeEvent<PointerEvent>): SliceEntry | null => {
    const { ends, entries: owners } = facePart.current;
    // Parts overlap where one lies inside another: the last one painted is the one on show.
    // The event itself only carries the first face it hit, so look up all of them.
    raycaster.set(e.ray.origin, e.ray.direction);
    const faces = raycaster.intersectObject(fill, false).map((hit) => hit.faceIndex ?? 0);
    if (faces.length === 0) return null;
    const face = Math.max(...faces);
    return owners[ends.findIndex((end) => face < end)] ?? null;
  };

  return (
    <>
      <primitive
        object={fill}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          pointerDownPos.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const down = pointerDownPos.current;
          pointerDownPos.current = null;
          if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return;
          const part = partAt(e);
          if (part) onSelectMesh(part.originalName, part.baseName, e.nativeEvent.shiftKey);
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          if (e.nativeEvent.buttons) return;
          e.stopPropagation();
          const name = partAt(e)?.originalName ?? null;
          if (!name || name === hoveredName.current) return;
          hoveredName.current = name;
          onHoverMesh(name);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          if (!hoveredName.current) return;
          onUnhoverMesh(hoveredName.current);
          hoveredName.current = null;
          document.body.style.cursor = 'auto';
        }}
      />
      <primitive object={outline} />
      <primitive object={depth} />
    </>
  );
};
