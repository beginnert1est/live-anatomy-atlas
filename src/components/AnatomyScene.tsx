import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { BILE_COLOR, BURSA_COLOR, isBiliary, isBursa, isSheath, isTarsalPlate, isTendon, SHEATH_COLOR, TENDON_COLOR } from '../data/layerColors';
import { Html, OrbitControls, useGLTF } from '@react-three/drei';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  LocateFixed,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { PrintPart } from '../lib/printExport';
import {
  ALL_LAYERS,
  CARTILAGE_HOST_LAYERS,
  getForwardRelations,
  getMatchingAttachmentBases,
  getStructureById,
  getStructureForMesh,
  HighlightResolution,
  isMeshInScope,
  MANIFEST,
  resolveLayer,
  SHOWN_WHEN_SELECTED,
  getSide,
  stripSide,
} from '../lib/anatomyGraph';
import type { BodySide, CameraSnapshot, LayerId, SliceState, ViewScope } from '../types/anatomy';
import { getLimbView } from '../lib/limbViews';
import { getCtRegion } from '../lib/ctRegions';
import { pickLabelTarget } from '../lib/labelAnchor';
import { SLICE_AXES } from '../lib/sliceAxes';
import { withOwnColour } from '../lib/ownColour';
import { rootsParts } from '../lib/rootsWording';
import { CrossSection, isOnKeptSide, type ActiveSlice } from './CrossSection';
import type { SliceExtent } from './SliceControls';
import { SceneProgress } from './SceneStatus';
import { trackDownloads, usePercentLoaded, type NeededFile } from '../lib/loadProgress';

function resolveAssetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${path.replace(/^\/+/, '')}`;
}

const DRACO_PATH = resolveAssetUrl('draco/');

const getBatchKey = (tier: string, layer: LayerId, isDeep = false) => `${tier}:${layer}${isDeep ? ':deep' : ''}`;

/** A layer's file is also needed when it is hidden but carries visible cartilage. */
function isLayerFileNeeded(layer: LayerId, visibleLayers: Record<LayerId, boolean>): boolean {
  return visibleLayers[layer] || (visibleLayers.cartilage && CARTILAGE_HOST_LAYERS.includes(layer));
}

const ARM_LAYERS = ALL_LAYERS.filter((l) => MANIFEST.tiers['upper-limb-left'].layers[l]);

export type CameraPreset =
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'slice-facing'
  | ViewScope;

export interface QuizVisualState {
  active: boolean;
  answered: boolean;
  markedIds: Set<string>;
  correctIds: Set<string>;
  wrongMeshBase: string | null;
  highlightIds: Set<string>;
}

interface AnatomySceneProps {
  scope: ViewScope;
  visibleLayers: Record<LayerId, boolean>;
  layerOpacity: Record<LayerId, number>;
  showAttachments: boolean;
  isolated: boolean;
  hiddenMeshes: Set<string>;
  highlight: HighlightResolution;
  selectedStructureId: string | null;
  selectedRawMeshName: string | null;
  selectedSide: BodySide | undefined;
  hoveredMeshName: string | null;
  quizVisual: QuizVisualState;
  cameraPreset: { preset: CameraPreset; seq: number } | null;
  focusRequest: { structureId: string | null; rawMeshName: string | null; bases?: string[]; side?: BodySide; seq: number } | null;
  initialCamera: CameraSnapshot | null;
  cameraSnapshotRef: React.MutableRefObject<CameraSnapshot | null>;
  showCalloutLabel: boolean;
  /** Phone-friendly group mode: taps add or remove, and a stray tap on empty space clears nothing */
  selectSeveral: boolean;
  slice: SliceState | null;
  onSliceExtentChange: (extent: SliceExtent | null) => void;
  onSliceMove: (position: number) => void;
  onSelectMesh: (originalName: string, baseName: string, additive: boolean) => void;
  onHoverMesh: (originalName: string | null) => void;
  onUnhoverMesh: (originalName: string) => void;
  onHoverAttachment: (label: string | null) => void;
  onClearSelection: () => void;
  onManualCameraMove?: () => void;
  onFpsUpdate?: (fps: number) => void;
  /** Filled in with a way to read the parts that are showing, for 3D printing. */
  getShownPartsRef?: React.MutableRefObject<((names: Set<string>) => PrintPart[]) | null>;
}

interface MeshEntry {
  key: string;
  mesh: THREE.Mesh;
  originalName: string;
  baseName: string;
  layer: LayerId;
  tier: 'upper-limb-left' | 'body-rest';
  geometry: THREE.BufferGeometry;
  matrixWorld: THREE.Matrix4;
  center: THREE.Vector3;
}

interface OverlaySpec {
  key: string;
  geometry: THREE.BufferGeometry;
  matrixWorld: THREE.Matrix4;
  kind: 'rim' | 'xray';
  renderOrder: number;
}

/**
 * Bursae, tendon sheaths, tendons and the biliary tract have a colour of their own, whichever layer they sit in.
 * The tarsal plates have the colour of ligament.
 */
type Tint = LayerId | 'bursae' | 'sheaths' | 'tendons' | 'biliary';
const ALL_TINTS: Tint[] = [...ALL_LAYERS, 'bursae', 'sheaths', 'tendons', 'biliary'];

const tintOf = (layer: LayerId, baseName: string): Tint =>
  isBursa(baseName) ? 'bursae' : isSheath(baseName) ? 'sheaths' : isTendon(baseName) ? 'tendons' : isBiliary(baseName) ? 'biliary' : isTarsalPlate(baseName) ? 'ligaments' : layer;

const BASE_COLORS: Record<Tint, string> = {
  bones: '#DDD2BC',
  ligaments: '#C6BBA5',
  cartilage: '#B9CDD6',
  muscles: '#B05B5C',
  arteries: '#C53644',
  veins: '#2F65AA',
  nerves: '#C98508',
  lymphatics: '#5C8D5A',
  organs: '#A77266',
  bursae: BURSA_COLOR,
  sheaths: SHEATH_COLOR,
  tendons: TENDON_COLOR,
  biliary: BILE_COLOR,
};

const HIGHLIGHT_COLORS: Record<Tint, string> = {
  bones: '#E8DEC8',
  ligaments: '#D9CEB8',
  cartilage: '#A9CBDA',
  muscles: '#C8474B',
  arteries: '#D82E3E',
  veins: '#2962B8',
  nerves: '#E09200',
  lymphatics: '#439640',
  organs: '#BD6B5C',
  bursae: '#EE9F70',
  sheaths: '#B8A8E8',
  tendons: '#F0C6B9',
  biliary: '#A3B238',
};

/**
 * Paints the tendon part of a muscle in its own colour. The export marks tendon faces with U = 1;
 * muscles without marks have no UVs, which reads as 0. The cut surface reads the colour from userData.
 */
function paintTendons(material: THREE.MeshStandardMaterial, color: string) {
  const tendonColor = new THREE.Color(color);
  material.userData.tendonColor = tendonColor;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTendonColor = { value: tendonColor };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vTendon;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTendon = uv.x;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTendonColor;\nvarying float vTendon;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n  if (vTendon > 0.5) diffuseColor.rgb = uTendonColor;'
      );
  };
}

function useOpacityMaterial(tint: Tint, opacity: number): THREE.MeshStandardMaterial | null {
  const material = useMemo(() => {
    if (opacity >= 0.99) return null;
    const faded = new THREE.MeshStandardMaterial({
      color: new THREE.Color(BASE_COLORS[tint]),
      roughness: 0.62,
      metalness: 0.03,
      transparent: true,
      opacity: Math.max(0.06, opacity),
      depthWrite: opacity > 0.75,
    });
    if (tint === 'muscles') paintTendons(faded, BASE_COLORS.tendons);
    faded.userData.plainColour = true;
    return faded;
  }, [tint, opacity]);

  useEffect(() => {
    return () => {
      material?.dispose();
    };
  }, [material]);

  return material;
}

function createAtlasMaterials() {
  const mkStd = (color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: 0.56,
      metalness: 0.03,
      side: THREE.FrontSide,
      ...opts,
    });

  const xrayOccludedNerve = new THREE.ShaderMaterial({
    clipping: true,
    transparent: true,
    depthTest: true,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
    uniforms: {
      uColorA: { value: new THREE.Color('#D48904') },
      uColorB: { value: new THREE.Color('#6E4300') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      #include <clipping_planes_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec3 vWorldPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float stripe = sin((vWorldPos.y * 520.0) + (vWorldPos.x * 160.0));
        float isDash = step(-0.15, stripe);
        float rim = 1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir)));
        vec3 col = mix(uColorB, uColorA, 0.55 + 0.45 * rim);
        float alpha = mix(0.28, 0.88, isDash);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const primaryRimOverlay = new THREE.ShaderMaterial({
    clipping: true,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color('#8A5000') },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      #include <clipping_planes_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float fresnel = pow(1.0 - clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0), 2.2);
        gl_FragColor = vec4(uColor, fresnel * 0.65);
      }
    `,
  });

  const base = {} as Record<Tint, THREE.MeshStandardMaterial>;
  const primary = {} as Record<Tint, THREE.MeshStandardMaterial>;
  const related = {} as Record<Tint, THREE.MeshStandardMaterial>;
  const hoverDimmed = {} as Record<Tint, THREE.MeshStandardMaterial>;

  for (const l of ALL_TINTS) {
    base[l] = mkStd(BASE_COLORS[l], {
      roughness: l === 'bones' || l === 'ligaments' || l === 'cartilage' ? 0.65 : l === 'nerves' ? 0.36 : 0.52,
      emissive: l === 'nerves' ? '#3D2500' : '#000000',
      emissiveIntensity: l === 'nerves' ? 0.14 : 0,
    });
    primary[l] = mkStd(HIGHLIGHT_COLORS[l], {
      roughness: l === 'nerves' ? 0.3 : 0.46,
      emissive:
        l === 'nerves'
          ? '#7A4800'
          : l === 'muscles'
          ? '#5C1418'
          : l === 'lymphatics'
          ? '#1A4D18'
          : '#4A3818',
      emissiveIntensity: l === 'nerves' ? 0.42 : 0.22,
    });
    related[l] = mkStd(HIGHLIGHT_COLORS[l], {
      roughness: l === 'nerves' ? 0.28 : 0.52,
      emissive: l === 'nerves' ? '#875000' : l === 'muscles' ? '#521B1D' : '#263826',
      emissiveIntensity: l === 'nerves' ? 0.48 : 0.16,
    });
    hoverDimmed[l] = mkStd(BASE_COLORS[l], {
      roughness: 0.72,
      transparent: true,
      opacity: l === 'nerves' ? 0.38 : 0.32,
      depthWrite: false,
    });
  }
  // A part in its own colour, not highlighted: its cut face may take the slice's own colour
  for (const l of ALL_TINTS) base[l].userData.plainColour = hoverDimmed[l].userData.plainColour = true;
  paintTendons(base.muscles, BASE_COLORS.tendons);
  paintTendons(primary.muscles, HIGHLIGHT_COLORS.tendons);
  paintTendons(related.muscles, HIGHLIGHT_COLORS.tendons);
  paintTendons(hoverDimmed.muscles, BASE_COLORS.tendons);

  return {
    base,
    primary,
    related,
    hoverDimmed,
    // Distinct plum-violet hover highlight — unused by any anatomical system
    hovered: mkStd('#8B3FA8', { roughness: 0.42, emissive: '#4C1666', emissiveIntensity: 0.28 }),
    fadedGhost: mkStd('#C9C2B5', {
      roughness: 0.82,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
    }),
    quizNeutralBone: mkStd('#D7D1C6', { roughness: 0.72 }),
    quizNeutralMuscle: mkStd('#B6B0A4', { roughness: 0.68 }),
    quizNeutralVessel: mkStd('#9FA09B', { roughness: 0.62 }),
    quizNeutralNerve: mkStd('#B8A57E', { roughness: 0.55 }),
    quizHoverDimmed: mkStd('#BFB9AE', {
      roughness: 0.78,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    quizCorrectMuscle: mkStd('#0F766E', { roughness: 0.46, emissive: '#073B37', emissiveIntensity: 0.28 }),
    quizCorrectNerve: mkStd('#E09200', { roughness: 0.28, emissive: '#804B00', emissiveIntensity: 0.45 }),
    quizWrong: mkStd('#C53644', { roughness: 0.46, emissive: '#5E1119', emissiveIntensity: 0.25 }),
    // Muscle attachment patch materials (Origins = red, Insertions = cobalt) with polygon offset
    attachOrigin: mkStd('#C53644', {
      roughness: 0.45,
      emissive: '#6E131B',
      emissiveIntensity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    attachInsertion: mkStd('#2563EB', {
      roughness: 0.45,
      emissive: '#0F2E75',
      emissiveIntensity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    attachDimmed: mkStd('#9E9587', {
      roughness: 0.8,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    xrayOccludedNerve,
    primaryRimOverlay,
  };
}

/** Width in pixels taken by the on-screen Move / Rotate pad, including its margin. */
const NAV_PAD_WIDTH = 108;

/**
 * Height in pixels taken by the cross-section controls at the top, including their margin. Views
 * narrower than 600 px get the taller single box (the same breakpoint as in index.css).
 */
const getSliceControlsHeight = (viewWidth: number) => (viewWidth < 600 ? 138 : 136);

/** Room for the labels above and below the slice when a CT scan is shown beside it. */
const COMPARE_MARGIN = 34;

/** Body shown behind the cut by the flat view's thick option, in metres. */
const SLAB_THICKNESS = 0.005;

/** Slice movement in metres per pixel of scrolling: one notch of a mouse wheel is about 5 mm. */
const SCROLL_STEP = 0.00005;

const TURN_BUTTONS = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
const PAN_BUTTONS = { ...TURN_BUTTONS, LEFT: THREE.MOUSE.PAN };
const TURN_TOUCHES = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const PAN_TOUCHES = { ...TURN_TOUCHES, ONE: THREE.TOUCH.PAN };

/** Furthest the camera can be, in metres: enough for the whole body between the bars on a short phone. */
const MAX_CAMERA_DISTANCE = 6;

/** Height in pixels taken by the view buttons at the bottom, including their margin. */
const VIEW_BUTTONS_HEIGHT = 52;

/** Entries of the given structures to label or zoom to: in the current view, on the given side, else left arm first. */
function findEntriesToFrame(
  entries: MeshEntry[],
  bases: Set<string>,
  scope: ViewScope,
  side?: BodySide
): MeshEntry[] {
  const all = entries.filter((e) => bases.has(e.baseName));
  const inView = all.filter((e) => isMeshInScope(e.originalName, scope));
  const pool = inView.length > 0 ? inView : all;
  const sameSide = side ? pool.filter((e) => getSide(e.originalName) === side) : [];
  if (sameSide.length > 0) return sameSide;
  const leftArm = pool.filter((e) => e.tier === 'upper-limb-left');
  return leftArm.length > 0 ? leftArm : pool;
}

/** About 1200 to 2400 points of each part, in world space. */
function sampleSurface(entries: MeshEntry[]): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (const entry of entries) {
    const position = entry.geometry.getAttribute('position');
    if (!position) continue;
    const stride = Math.max(1, Math.floor(position.count / 1200));
    for (let i = 0; i < position.count; i += stride) {
      points.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(entry.matrixWorld));
    }
  }
  return points;
}

function findNearestSurfacePoint(entries: MeshEntry[]): THREE.Vector3 {
  const mean = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let sampleCount = 0;

  for (const entry of entries) {
    const posAttr = entry.geometry.getAttribute('position');
    if (!posAttr || posAttr.count === 0) continue;
    const stride = Math.max(1, Math.floor(posAttr.count / 250));
    for (let i = 0; i < posAttr.count; i += stride) {
      tmp.fromBufferAttribute(posAttr, i).applyMatrix4(entry.matrixWorld);
      mean.add(tmp);
      sampleCount++;
    }
  }

  if (sampleCount === 0) {
    const fallback = new THREE.Vector3();
    for (const e of entries) fallback.add(e.center);
    return entries.length > 0 ? fallback.divideScalar(entries.length) : fallback;
  }
  mean.divideScalar(sampleCount);

  let bestDistSq = Infinity;
  const bestPoint = new THREE.Vector3();

  for (const entry of entries) {
    const posAttr = entry.geometry.getAttribute('position');
    if (!posAttr || posAttr.count === 0) continue;
    const stride = Math.max(1, Math.floor(posAttr.count / 1200));
    for (let i = 0; i < posAttr.count; i += stride) {
      tmp.fromBufferAttribute(posAttr, i).applyMatrix4(entry.matrixWorld);
      const dSq = tmp.distanceToSquared(mean);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPoint.copy(tmp);
      }
    }
  }

  return bestPoint;
}

/** Regions holding only part of the spine. Beside a CT scan they show all of it, so levels can be compared. */
const TORSO_SCOPES = new Set<ViewScope>(['thorax', 'abdomen-pelvis', 'pelvis-perineum']);
const SPINE_PART = /^(Vertebra |Intervertebral disc |Sacrum$|Coccyx$)/;
/**
 * The trunk's regions. A slice through any of them shows the parts of all of them, as a sectional
 * atlas does: a cut at T9 crosses the liver, which belongs to the abdomen, as well as the heart.
 */
const TRUNK_SCOPES: readonly ViewScope[] = ['thorax', 'abdomen-pelvis', 'pelvis-perineum', 'back-spine'];
/**
 * Hidden around the heart unless selected, but still cut: its face stands for the heart wall in a
 * slice, as atlases draw the heart filling its sac.
 */
const CUT_WHEN_HIDDEN = new Set(['Pericardium']);

/**
 * High-performance imperative layer batch renderer:
 * Mounts an entire GLB scene via a single `<primitive>` node instead of hundreds of
 * React `<mesh>` fibers, updating material & visibility imperatively in <0.4ms.
 */
const LayerMeshBatch: React.FC<{
  tier: 'upper-limb-left' | 'body-rest';
  layer: LayerId;
  isDeep?: boolean;
  url: string;
  scope: ViewScope;
  showsWholeSpine: boolean;
  /** A slice is shown in a trunk region, so every trunk region's parts are shown. */
  slicesWholeTrunk: boolean;
  visible: boolean;
  opacity: number;
  cartilageVisible: boolean;
  cartilageOpacity: number;
  isolated: boolean;
  hiddenMeshes: Set<string>;
  highlight: HighlightResolution;
  hoveredBases: Set<string>;
  quizVisual: QuizVisualState;
  materials: ReturnType<typeof createAtlasMaterials>;
  onEntriesLoaded: (batchKey: string, entries: MeshEntry[]) => void;
  onSelectMesh: (originalName: string, baseName: string, additive: boolean) => void;
  onHoverMesh: (originalName: string | null) => void;
  onUnhoverMesh: (originalName: string) => void;
}> = ({
  tier,
  layer,
  isDeep = false,
  url,
  scope,
  showsWholeSpine,
  slicesWholeTrunk,
  visible,
  opacity,
  cartilageVisible,
  cartilageOpacity,
  isolated,
  hiddenMeshes,
  highlight,
  hoveredBases,
  quizVisual,
  materials,
  onEntriesLoaded,
  onSelectMesh,
  onHoverMesh,
  onUnhoverMesh,
}) => {
  const gltf = useGLTF(url, DRACO_PATH, true, trackDownloads);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const lastHoveredObj = useRef<string | null>(null);
  const [overlays, setOverlays] = useState<OverlaySpec[]>([]);

  const batchKey = getBatchKey(tier, layer, isDeep);

  // Prepare an isolated clone of the GLB scene graph once and extract metadata entries
  const { rootGroup, entries } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.updateMatrixWorld(true);
    const list: MeshEntry[] = [];
    let idx = 0;

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
      const orig = (obj.userData?.originalName as string | undefined) || obj.name;
      const base = (obj.userData?.baseName as string | undefined) || stripSide(orig);
      obj.userData.originalName = orig;
      obj.userData.baseName = base;
      const meshLayer = resolveLayer(base, layer);
      obj.userData.layer = meshLayer;
      obj.userData.tier = tier;

      const geom = obj.geometry;
      if (!geom.boundingBox) geom.computeBoundingBox();
      const center = new THREE.Vector3();
      if (geom.boundingBox) {
        geom.boundingBox.getCenter(center);
        center.applyMatrix4(obj.matrixWorld);
      }

      list.push({
        key: `${batchKey}-${idx++}-${orig}`,
        mesh: obj,
        originalName: orig,
        baseName: base,
        layer: meshLayer,
        tier,
        geometry: geom,
        matrixWorld: obj.matrixWorld.clone(),
        center,
      });
    });

    return { rootGroup: cloned, entries: list };
  }, [gltf.scene, layer, tier, batchKey]);

  useEffect(() => {
    onEntriesLoaded(batchKey, entries);
  }, [batchKey, entries, onEntriesLoaded]);

  // A layer that is switched off is unmounted: its parts must not linger in the cross-section
  useEffect(
    () => () => {
      for (const entry of entries) {
        entry.mesh.visible = false;
        entry.mesh.userData.cutWhenHidden = false;
      }
    },
    [entries]
  );

  const customOpacityMat = useOpacityMaterial(layer, opacity);
  const cartilageOpacityMat = useOpacityMaterial('cartilage', cartilageOpacity);
  const bursaOpacityMat = useOpacityMaterial('bursae', opacity);
  const sheathOpacityMat = useOpacityMaterial('sheaths', opacity);
  const tendonOpacityMat = useOpacityMaterial('tendons', opacity);
  const bileOpacityMat = useOpacityMaterial('biliary', opacity);

  // Imperatively sync visibility, material, renderOrder, and minimal rim/x-ray overlays
  useEffect(() => {
    const nextOverlays: OverlaySpec[] = [];
    const hasAnyHover = hoveredBases.size > 0;

    for (const entry of entries) {
      const mesh = entry.mesh;
      mesh.userData.cutWhenHidden = false;
      const layer = entry.layer;
      const isCartilage = layer === 'cartilage';
      const tint = tintOf(layer, entry.baseName);
      if (!(isCartilage ? cartilageVisible : visible)) {
        mesh.visible = false;
        continue;
      }
      if (hiddenMeshes.has(entry.originalName)) {
        mesh.visible = false;
        continue;
      }

      // Region isolation: when viewing a specific anatomical region, hide meshes outside that region
      if (
        scope !== 'whole-body' &&
        !isMeshInScope(entry.originalName, scope) &&
        !(showsWholeSpine && SPINE_PART.test(entry.originalName)) &&
        !(slicesWholeTrunk && TRUNK_SCOPES.some((trunk) => isMeshInScope(entry.originalName, trunk)))
      ) {
        mesh.visible = false;
        continue;
      }

      const isPrimary = highlight.hasFocus && highlight.primaryMeshBases.has(entry.baseName);
      const isRelated = highlight.hasFocus && highlight.relatedMeshBases.has(entry.baseName);

      if (SHOWN_WHEN_SELECTED.has(entry.baseName) && !isPrimary && !isRelated) {
        mesh.visible = false;
        if (CUT_WHEN_HIDDEN.has(entry.baseName) && !(isolated && highlight.hasFocus && !quizVisual.active)) {
          mesh.userData.cutWhenHidden = true;
          mesh.material = customOpacityMat ?? materials.base[tint];
        }
        continue;
      }

      // Isolate mode hides everything outside the active structure + its direct relationships
      if (isolated && highlight.hasFocus && !quizVisual.active && !isPrimary && !isRelated) {
        mesh.visible = false;
        continue;
      }

      mesh.visible = true;

      const isHovered = hasAnyHover && hoveredBases.has(entry.baseName);
      const rec = getStructureForMesh(entry.originalName, entry.baseName);
      const recId = rec?.id ?? null;

      const opacityMat = isCartilage
        ? cartilageOpacityMat
        : tint === 'bursae'
        ? bursaOpacityMat
        : tint === 'sheaths'
        ? sheathOpacityMat
        : tint === 'tendons'
        ? tendonOpacityMat
        : tint === 'biliary'
        ? bileOpacityMat
        : customOpacityMat;
      let material: THREE.Material = opacityMat ?? materials.base[tint];
      let renderOrder = 0;

      if (quizVisual.active) {
        if (!quizVisual.answered) {
          // Spot-test ("Name it") & "Link it" mark a specific target structure on the ghosted body
          if (quizVisual.markedIds.size > 0) {
            const isMarked = recId !== null && quizVisual.markedIds.has(recId);
            if (isMarked) {
              if (layer === 'nerves') {
                material = materials.quizCorrectNerve;
                renderOrder = 10;
                nextOverlays.push({
                  key: `xray-${entry.key}`,
                  geometry: entry.geometry,
                  matrixWorld: entry.matrixWorld,
                  kind: 'xray',
                  renderOrder: 25,
                });
              } else {
                material = materials.quizCorrectMuscle;
                renderOrder = 6;
                nextOverlays.push({
                  key: `rim-${entry.key}`,
                  geometry: entry.geometry,
                  matrixWorld: entry.matrixWorld,
                  kind: 'rim',
                  renderOrder: 7,
                });
              }
            } else {
              material = materials.fadedGhost;
              renderOrder = 1;
            }
          } else if (isHovered) {
            material = materials.hovered;
            renderOrder = 6;
          } else if (hasAnyHover) {
            material = materials.quizHoverDimmed;
            renderOrder = 1;
          } else if (layer === 'bones' || layer === 'ligaments' || isCartilage) {
            material = materials.quizNeutralBone;
          } else if (layer === 'muscles') {
            material = materials.quizNeutralMuscle;
          } else if (layer === 'nerves') {
            material = materials.quizNeutralNerve;
          } else {
            material = materials.quizNeutralVessel;
          }
        } else {
          const isQuizHighlight = recId !== null && quizVisual.highlightIds.has(recId);
          const isWrongClicked =
            quizVisual.wrongMeshBase !== null && entry.baseName === quizVisual.wrongMeshBase;
          if (isQuizHighlight) {
            if (layer === 'nerves') {
              material = materials.quizCorrectNerve;
              renderOrder = 10;
              nextOverlays.push({
                key: `xray-${entry.key}`,
                geometry: entry.geometry,
                matrixWorld: entry.matrixWorld,
                kind: 'xray',
                renderOrder: 25,
              });
            } else {
              material = materials.quizCorrectMuscle;
              renderOrder = 5;
              nextOverlays.push({
                key: `rim-${entry.key}`,
                geometry: entry.geometry,
                matrixWorld: entry.matrixWorld,
                kind: 'rim',
                renderOrder: 6,
              });
            }
          } else if (isWrongClicked) {
            material = materials.quizWrong;
            renderOrder = 6;
          } else {
            material = materials.fadedGhost;
            renderOrder = 1;
          }
        }
      } else if (highlight.hasFocus) {
        if (isPrimary) {
          material = materials.primary[tint];
          renderOrder = 8;
          if (layer !== 'nerves') {
            nextOverlays.push({
              key: `rim-${entry.key}`,
              geometry: entry.geometry,
              matrixWorld: entry.matrixWorld,
              kind: 'rim',
              renderOrder: 9,
            });
          }
        } else if (isRelated) {
          material = materials.related[tint];
          renderOrder = 7;
        } else if (isHovered) {
          material = materials.hovered;
          renderOrder = 9;
        } else {
          material = materials.fadedGhost;
          renderOrder = 1;
        }

        if (layer === 'nerves' && highlight.xrayNerveMeshBases.has(entry.baseName)) {
          renderOrder = 12;
          nextOverlays.push({
            key: `xray-${entry.key}`,
            geometry: entry.geometry,
            matrixWorld: entry.matrixWorld,
            kind: 'xray',
            renderOrder: 25,
          });
        }
      } else if (hasAnyHover) {
        if (isHovered) {
          material = materials.hovered;
          renderOrder = 6;
        } else {
          material = materials.hoverDimmed[tint];
          renderOrder = 1;
        }
      }

      mesh.material = withOwnColour(material, entry.baseName);
      mesh.renderOrder = renderOrder;
    }

    setOverlays((prev) => (prev.length === 0 && nextOverlays.length === 0 ? prev : nextOverlays));
  }, [
    rootGroup,
    entries,
    scope,
    showsWholeSpine,
    slicesWholeTrunk,
    visible,
    cartilageVisible,
    customOpacityMat,
    cartilageOpacityMat,
    bursaOpacityMat,
    sheathOpacityMat,
    tendonOpacityMat,
    bileOpacityMat,
    isolated,
    hiddenMeshes,
    highlight,
    hoveredBases,
    quizVisual,
    materials,
  ]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!(e.object instanceof THREE.Mesh) || !e.object.visible) return;
    e.stopPropagation();
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!(e.object instanceof THREE.Mesh) || !e.object.visible) return;
    e.stopPropagation();
    if (!pointerDownPos.current) return;
    const dx = e.clientX - pointerDownPos.current.x;
    const dy = e.clientY - pointerDownPos.current.y;
    pointerDownPos.current = null;
    if (Math.hypot(dx, dy) > 7) return;
    const orig = e.object.userData.originalName as string | undefined;
    const base = e.object.userData.baseName as string | undefined;
    if (orig && base) onSelectMesh(orig, base, e.nativeEvent.shiftKey);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    // A finger or held button is rotating the view, not pointing at a part
    if (e.nativeEvent.buttons) return;
    if (!(e.object instanceof THREE.Mesh) || !e.object.visible) return;
    e.stopPropagation();
    const orig = e.object.userData.originalName as string | undefined;
    if (orig && orig !== lastHoveredObj.current) {
      lastHoveredObj.current = orig;
      onHoverMesh(orig);
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = () => {
    if (lastHoveredObj.current) {
      const prev = lastHoveredObj.current;
      lastHoveredObj.current = null;
      onUnhoverMesh(prev);
      document.body.style.cursor = 'auto';
    }
  };

  return (
    <group name={`batch-${batchKey}`}>
      <primitive
        object={rootGroup}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
      />

      {overlays.map((ov) => {
        const pos = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const scl = new THREE.Vector3();
        ov.matrixWorld.decompose(pos, quat, scl);
        return (
          <mesh
            key={ov.key}
            geometry={ov.geometry}
            material={ov.kind === 'xray' ? materials.xrayOccludedNerve : materials.primaryRimOverlay}
            position={pos}
            quaternion={quat}
            scale={scl}
            renderOrder={ov.renderOrder}
          />
        );
      })}
    </group>
  );
};

/**
 * Muscle attachment patches (`.ol` origins in crimson, `.el` insertions in cobalt)
 * rendered cleanly on the left upper-limb bones when the Attachments toggle is enabled.
 */
const AttachmentsOverlay: React.FC<{
  selectedStructureId: string | null;
  materials: ReturnType<typeof createAtlasMaterials>;
  onHoverAttachment: (label: string | null) => void;
}> = ({ selectedStructureId, materials, onHoverAttachment }) => {
  const gltf = useGLTF(resolveAssetUrl(MANIFEST.attachments.file), DRACO_PATH);
  const matchingNames = useMemo(
    () => getMatchingAttachmentBases(selectedStructureId),
    [selectedStructureId]
  );

  const rootGroup = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.updateMatrixWorld(true);
    return cloned;
  }, [gltf.scene]);

  useEffect(() => {
    const filterToMuscle = matchingNames.size > 0;
    rootGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const orig = obj.userData?.originalName as string | undefined;
      const kind = obj.userData?.attachmentKind as 'origin' | 'insertion' | undefined;
      const isMatch = !filterToMuscle || (orig ? matchingNames.has(orig) : false);
      if (isMatch) {
        obj.material = kind === 'insertion' ? materials.attachInsertion : materials.attachOrigin;
        obj.renderOrder = 14;
      } else {
        obj.material = materials.attachDimmed;
        obj.renderOrder = 3;
      }
    });
  }, [rootGroup, matchingNames, materials]);

  return (
    <primitive
      object={rootGroup}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        if (e.nativeEvent.buttons || !(e.object instanceof THREE.Mesh)) return;
        e.stopPropagation();
        const muscle = e.object.userData?.muscleBase as string | undefined;
        const kind = e.object.userData?.attachmentKind as string | undefined;
        const bone = (e.object.userData?.boneParent as string | undefined)?.replace(/\.[lr]$/, '');
        if (muscle && kind) {
          const prefix = kind === 'origin' ? 'Origin' : 'Insertion';
          onHoverAttachment(`${prefix}: ${muscle}${bone ? ` (on ${bone})` : ''}`);
        }
      }}
      onPointerOut={() => onHoverAttachment(null)}
    />
  );
};

interface CalloutAnchorData {
  /** Where the line usually ends. */
  position: THREE.Vector3;
  /** Other places it can end, for when that one is off screen. */
  points: THREE.Vector3[];
  meshes: THREE.Mesh[];
  box: THREE.Box3;
  label: string;
  sublabel?: string;
}

interface CalloutDomRefs {
  overlay: React.RefObject<HTMLDivElement | null>;
  haloPath: React.RefObject<SVGPathElement | null>;
  linePath: React.RefObject<SVGPathElement | null>;
  dot: React.RefObject<SVGCircleElement | null>;
  labelBox: React.RefObject<HTMLDivElement | null>;
}

const CalloutProjector: React.FC<{
  anchor: CalloutAnchorData | null;
  limbBox: THREE.Box3 | null;
  refs: CalloutDomRefs;
}> = ({ anchor, limbBox, refs }) => {
  const { camera, size } = useThree();
  const movedTo = useRef<{ anchor: CalloutAnchorData | null; index: number | null }>({ anchor: null, index: null });
  const corners = useMemo(() => Array.from({ length: 8 }, () => new THREE.Vector3()), []);

  useFrame(() => {
    const overlay = refs.overlay.current;
    const halo = refs.haloPath.current;
    const line = refs.linePath.current;
    const dot = refs.dot.current;
    const labelBox = refs.labelBox.current;

    if (!overlay || !halo || !line || !dot || !labelBox) return;
    if (!anchor || size.width < 10 || size.height < 10) {
      overlay.style.opacity = '0';
      return;
    }

    const padLeft = 12;
    // Reserve breathing room on the right edge for the on-screen navigation pad
    const padRight = size.width >= 480 ? 104 : 12;
    const padTop = 48;
    const padBot = 56;

    if (movedTo.current.anchor !== anchor) movedTo.current = { anchor, index: null };
    const target = anchor.meshes.some((m) => m.visible)
      ? pickLabelTarget(
          anchor.position,
          anchor.points,
          camera,
          size,
          { top: 16, right: padRight, bottom: padBot, left: padLeft },
          movedTo.current.index
        )
      : null;
    if (!target) {
      overlay.style.opacity = '0';
      return;
    }
    movedTo.current.index = target.index;
    const { x: ax, y: ay } = target;

    const projectBoxX = (box: THREE.Box3) => {
      const { min, max } = box;
      corners[0].set(min.x, min.y, min.z);
      corners[1].set(min.x, min.y, max.z);
      corners[2].set(min.x, max.y, min.z);
      corners[3].set(min.x, max.y, max.z);
      corners[4].set(max.x, min.y, min.z);
      corners[5].set(max.x, min.y, max.z);
      corners[6].set(max.x, max.y, min.z);
      corners[7].set(max.x, max.y, max.z);
      let minX = Infinity;
      let maxX = -Infinity;
      for (const c of corners) {
        c.project(camera);
        const px = (c.x * 0.5 + 0.5) * size.width;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
      }
      return { minX, maxX };
    };

    const selSpan = target.span ?? projectBoxX(anchor.box);
    const limbSpan = limbBox ? projectBoxX(limbBox) : selSpan;

    const labelW = labelBox.offsetWidth || 150;
    const labelH = labelBox.offsetHeight || 28;

    const clearRight =
      size.width - padRight - Math.max(selSpan.maxX, Math.min(limbSpan.maxX, size.width - padRight));
    const clearLeft = Math.min(selSpan.minX, Math.max(limbSpan.minX, padLeft));

    let placeRight = true;
    if (clearRight >= labelW + 24) placeRight = true;
    else if (clearLeft >= labelW + 24) placeRight = false;
    else placeRight = size.width - padRight - ax >= ax - padLeft;

    let labelX: number;
    if (placeRight) {
      const maxX = Math.max(padLeft, size.width - labelW - padRight);
      const idealX = Math.max(selSpan.maxX + 26, Math.min(limbSpan.maxX + 18, maxX), ax + 56);
      labelX = Math.min(maxX, Math.max(padLeft, idealX));
    } else {
      const maxX = Math.max(padLeft, size.width - labelW - padRight);
      const idealRightEdge = Math.min(selSpan.minX - 26, Math.max(limbSpan.minX - 18, padLeft + labelW), ax - 56);
      labelX = Math.max(padLeft, Math.min(maxX, idealRightEdge - labelW));
    }

    const labelY = Math.max(padTop, Math.min(size.height - labelH - padBot, ay - labelH * 0.5 - 10));
    const labelCenterY = labelY + labelH * 0.5;

    const edgeX = placeRight ? labelX : labelX + labelW;
    const elbowX = placeRight ? Math.max(ax + 12, edgeX - 18) : Math.min(ax - 12, edgeX + 18);

    const dx = ax - elbowX;
    const dy = ay - labelCenterY;
    const segLen = Math.hypot(dx, dy);
    const tipX = segLen > 10 ? ax - (dx / segLen) * 4.8 : ax;
    const tipY = segLen > 10 ? ay - (dy / segLen) * 4.8 : ay;

    const d = `M ${edgeX.toFixed(1)} ${labelCenterY.toFixed(1)} L ${elbowX.toFixed(1)} ${labelCenterY.toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)}`;
    halo.setAttribute('d', d);
    line.setAttribute('d', d);
    dot.setAttribute('cx', ax.toFixed(1));
    dot.setAttribute('cy', ay.toFixed(1));
    labelBox.style.transform = `translate3d(${labelX.toFixed(1)}px, ${labelY.toFixed(1)}px, 0)`;
    overlay.style.opacity = '1';
  });

  return null;
};

interface RegionBound {
  center: THREE.Vector3;
  fitDistance: number;
  box: THREE.Box3;
}

const CameraRigAndPerf: React.FC<{
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  scope: ViewScope;
  regionBounds: Partial<Record<ViewScope, RegionBound>>;
  preset: { preset: CameraPreset; seq: number } | null;
  focusTarget: { center: THREE.Vector3; distance: number; from: 'back' | null; seq: number } | null;
  slice: ActiveSlice | null;
  sliceExtent: SliceExtent | null;
  initialCamera: CameraSnapshot | null;
  cameraSnapshotRef: React.MutableRefObject<CameraSnapshot | null>;
  virtualKeysRef: React.MutableRefObject<Set<string>>;
  onManualCameraMove?: () => void;
  onFpsUpdate?: (fps: number) => void;
}> = ({
  controlsRef,
  scope,
  regionBounds,
  preset,
  focusTarget,
  slice,
  sliceExtent,
  initialCamera,
  cameraSnapshotRef,
  virtualKeysRef,
  onManualCameraMove,
  onFpsUpdate,
}) => {
  const { camera, size } = useThree();
  const desiredPos = useRef<THREE.Vector3 | null>(null);
  const desiredTarget = useRef<THREE.Vector3 | null>(null);
  /** Swing around the body instead of moving in a straight line, so the view ends level. */
  const swings = useRef(false);
  const initialized = useRef(false);
  const initialScopeFitted = useRef(false);
  const appliedPresetSeq = useRef(-1);
  /** Camera position set for a link that opens on a slice; kept up to date while the region loads. */
  const openingSlice = useRef<{ pending: boolean; position: THREE.Vector3 | null }>({
    pending: preset?.preset === 'slice-facing',
    position: null,
  });
  const pressedKeys = useRef<Set<string>>(new Set());
  /** Where the camera pointed in the last frame, or null when it was placed rather than turned. */
  const lastTurn = useRef<THREE.Quaternion | null>(null);
  const turn = useMemo(() => new THREE.Quaternion(), []);
  const pivotArm = useMemo(() => new THREE.Vector3(), []);
  const turnedArm = useMemo(() => new THREE.Vector3(), []);

  const offsetVec = useMemo(() => new THREE.Vector3(), []);
  const spherical = useMemo(() => new THREE.Spherical(), []);
  const goal = useMemo(() => new THREE.Spherical(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(), []);
  const panDelta = useMemo(() => new THREE.Vector3(), []);

  const frameCount = useRef(0);
  const lastReport = useRef(performance.now());

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  /**
   * Distance and sideways shift that frame a region. Both arms, hands, knees or feet are wide, so
   * they are fitted to the width left of the on-screen Move / Rotate pad.
   */
  const getFraming = (bounds: RegionBound, framedScope: ViewScope | null) => {
    const isPair =
      framedScope === 'both-upper-limbs' ||
      framedScope === 'both-hands' ||
      framedScope === 'both-knees' ||
      framedScope === 'both-feet';
    if (!isPair || !(camera instanceof THREE.PerspectiveCamera)) {
      return { distance: bounds.fitDistance, shift: 0 };
    }
    const padWidth = window.matchMedia('(min-width: 640px)').matches ? NAV_PAD_WIDTH : 0;
    const width = bounds.box.max.x - bounds.box.min.x;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const usableAspect = Math.max(size.width - padWidth, 1) / size.height;
    const distance = Math.max(
      bounds.fitDistance,
      ((width * 0.5) / (tanHalfFov * usableAspect)) * 1.14
    );
    const worldPerPixel = (2 * distance * tanHalfFov) / size.height;
    return { distance, shift: padWidth * 0.5 * worldPerPixel };
  };

  const moveCameraTo = (position: THREE.Vector3, target: THREE.Vector3, swing = false) => {
    swings.current = swing;
    if (prefersReducedMotion()) {
      lastTurn.current = null;
      camera.position.copy(position);
      if (controlsRef.current) {
        controlsRef.current.target.copy(target);
        controlsRef.current.update();
      }
      desiredPos.current = null;
      desiredTarget.current = null;
    } else {
      desiredTarget.current = target;
      desiredPos.current = position;
    }
  };

  /** Straight on, slices read like a scan: axial from the feet, so the patient's right is on the left. */
  const getSliceView = (cut: ActiveSlice, extent: SliceExtent) => {
    const { normal, u, v } = SLICE_AXES[cut.axis];
    const target = new THREE.Vector3()
      .addVectors(new THREE.Vector3(...extent.min), new THREE.Vector3(...extent.max))
      .multiplyScalar(0.5)
      .setComponent(normal, cut.height);
    const width = extent.max[u] - extent.min[u];
    const height = extent.max[v] - extent.min[v];
    const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 36;
    const isNarrow = size.width < 600;
    const top = cut.ct ? COMPARE_MARGIN : getSliceControlsHeight(size.width);
    // In wide views the slice stays centred; small ones use all the room between the two bars
    const bottom = isNarrow && !cut.ct ? VIEW_BUTTONS_HEIGHT : top;
    const usableWidth = (cut.ct ? size.width - 48 : getUsableWidth()) / Math.max(size.height, 1);
    const usableHeight = Math.max(1 - (top + bottom) / Math.max(size.height, 1), 0.3);
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
    const distance = Math.min(
      MAX_CAMERA_DISTANCE,
      Math.max(0.3, (Math.max(width / usableWidth, height / usableHeight, 0.12) * 0.5 * 1.06) / tanHalfFov)
    );
    const direction = new THREE.Vector3().setComponent(normal, -cut.keep);
    if (cut.axis === 'axial') direction.z = 0.002;
    direction.normalize();
    shiftBelowBar(target, direction, distance, tanHalfFov, top - bottom);
    return { target, position: target.clone().addScaledVector(direction, distance) };
  };

  /** Width in pixels clear of the Move / Rotate pad (which phones do not show) on both sides. */
  const getUsableWidth = () => {
    const hasPad = window.matchMedia('(min-width: 640px)').matches;
    return hasPad ? Math.max(size.width - NAV_PAD_WIDTH * 2, size.width * 0.5) : size.width * 0.94;
  };

  /** Moves the aim up the screen, so what is looked at sits midway between the top and bottom bars. */
  const shiftBelowBar = (
    target: THREE.Vector3,
    direction: THREE.Vector3,
    distance: number,
    tanHalfFov: number,
    difference: number
  ) => {
    const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
    const screenUp = direction.clone().cross(right);
    const worldPerPixel = (2 * distance * tanHalfFov) / Math.max(size.height, 1);
    target.addScaledVector(screenUp, (difference / 2) * worldPerPixel);
  };

  /** Front, Back, Lateral or Medial while cutting: frames the half that is left, clear of the bar. */
  const getCutBodyView = (cut: ActiveSlice, extent: SliceExtent, offset: THREE.Vector3) => {
    const { normal } = SLICE_AXES[cut.axis];
    const box = new THREE.Box3(new THREE.Vector3(...extent.min), new THREE.Vector3(...extent.max));
    (cut.keep === 1 ? box.min : box.max).setComponent(normal, cut.height);
    const target = box.getCenter(new THREE.Vector3());
    const extentSize = box.getSize(new THREE.Vector3());
    const direction = offset.clone().normalize();
    const isSideOn = Math.abs(direction.x) > Math.abs(direction.z);
    const width = isSideOn ? extentSize.z : extentSize.x;
    const depth = isSideOn ? extentSize.x : extentSize.z;
    const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 36;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
    const top = getSliceControlsHeight(size.width);
    const usableWidth = getUsableWidth() / Math.max(size.height, 1);
    const usableHeight = Math.max(1 - (top + VIEW_BUTTONS_HEIGHT) / Math.max(size.height, 1), 0.3);
    const distance = Math.min(
      MAX_CAMERA_DISTANCE,
      Math.max(0.3, (Math.max(width / usableWidth, extentSize.y / usableHeight, 0.12) * 0.5 * 1.06) / tanHalfFov + depth / 2)
    );
    shiftBelowBar(target, direction, distance, tanHalfFov, top - VIEW_BUTTONS_HEIGHT);
    return { target, position: target.clone().addScaledVector(direction, distance) };
  };

  const activeBounds =
    regionBounds[scope] ?? regionBounds['whole-body'] ?? regionBounds['upper-limb'] ?? null;

  // Keyboard listeners: Arrows orbit 3D perspective; WASD pans across anatomy; Q/E/+/- zooms (always enabled)
  useEffect(() => {
    const handledCodes = new Set([
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'KeyQ',
      'KeyE',
      'Equal',
      'Minus',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      // Arrow keys belong to a slider that has the focus; the letter keys still move the camera
      const onSlider =
        e.target instanceof HTMLInputElement && e.target.type === 'range' && !e.code.startsWith('Arrow');
      if ((tag === 'INPUT' && !onSlider) || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!handledCodes.has(e.code)) return;
      if (e.code.startsWith('Arrow')) e.preventDefault();
      pressedKeys.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => pressedKeys.current.delete(e.code);
    const onBlur = () => pressedKeys.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      pressedKeys.current.clear();
    };
  }, []);

  // Initial framing: restore shareable URL camera, or fit the selected initial region once ready
  useEffect(() => {
    if (initialCamera) {
      if (initialized.current) return;
      initialized.current = true;
      initialScopeFitted.current = true;
      lastTurn.current = null;
      camera.position.set(...initialCamera.pos);
      if (controlsRef.current) {
        controlsRef.current.target.set(...initialCamera.target);
        controlsRef.current.update();
      }
      return;
    }

    // Already opened on a slice: the region must not be framed over it
    if (openingSlice.current.position) return;

    const exactBounds = regionBounds[scope];
    if (exactBounds && !initialScopeFitted.current && !focusTarget) {
      initialScopeFitted.current = true;
      initialized.current = true;
      const target = exactBounds.center.clone();
      const { distance: d, shift } = getFraming(exactBounds, scope);
      target.x += shift;
      const pos = target.clone().add(new THREE.Vector3(d * 0.04, d * 0.02, d));
      camera.position.copy(pos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(target);
        controlsRef.current.update();
      }
      desiredPos.current = null;
      desiredTarget.current = null;
      return;
    }

    if (initialized.current || !activeBounds) return;
    initialized.current = true;
    const target = activeBounds.center.clone();
    const d = activeBounds.fitDistance;
    const pos = target.clone().add(new THREE.Vector3(d * 0.06, d * 0.04, d));
    camera.position.copy(pos);
    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    }
  }, [activeBounds, regionBounds, scope, initialCamera, focusTarget, camera, controlsRef]);

  // The view changes shape when the scan opens, closes or takes the whole phone screen
  const isBesideScan = Boolean(slice?.ct);
  const fitted = useRef({ width: size.width, height: size.height, isBesideScan });
  useEffect(() => {
    const before = fitted.current;
    if (before.width === size.width && before.height === size.height) {
      // The scan closes before the view widens, so remember that this size was fitted beside it
      before.isBesideScan ||= isBesideScan;
      return;
    }
    if (size.width === 0 || size.height === 0) return;
    fitted.current = { width: size.width, height: size.height, isBesideScan };
    if (!slice || !sliceExtent || !(isBesideScan || before.isBesideScan)) return;
    const view = getSliceView(slice, sliceExtent);
    desiredPos.current = null;
    desiredTarget.current = null;
    camera.position.copy(view.position);
    if (controlsRef.current) {
      controlsRef.current.target.copy(view.target);
      controlsRef.current.update();
    }
    if (openingSlice.current.position) openingSlice.current.position = camera.position.clone();
  }, [size.width, size.height, isBesideScan, slice, sliceExtent]);

  // Camera presets (Front/Back/Lateral/Medial or jumping to any anatomical region)
  useEffect(() => {
    if (!preset) return;
    const opening = openingSlice.current;
    if (preset.seq === appliedPresetSeq.current) {
      // The region grows while it loads, so keep the opening view fitted until the camera is moved
      const moved = !opening.position || desiredPos.current || camera.position.distanceTo(opening.position) > 1e-3;
      if (!opening.pending || moved) return;
    }
    if (preset.preset === 'slice-facing') {
      if (!slice || !sliceExtent) return;
      const isOpening = opening.pending && (appliedPresetSeq.current === -1 || preset.seq === appliedPresetSeq.current);
      appliedPresetSeq.current = preset.seq;
      if (isOpening) {
        const view = getSliceView(slice, sliceExtent);
        lastTurn.current = null;
        camera.position.copy(view.position);
        if (controlsRef.current) {
          controlsRef.current.target.copy(view.target);
          controlsRef.current.update();
        }
        opening.position = camera.position.clone();
        return;
      }
      opening.pending = false;
      const view = getSliceView(slice, sliceExtent);
      moveCameraTo(view.position, view.target, true);
      return;
    }
    const isCardinal =
      preset.preset === 'front' ||
      preset.preset === 'back' ||
      preset.preset === 'left' ||
      preset.preset === 'right';
    const isSideOn = preset.preset === 'left' || preset.preset === 'right';
    // The outer side of a right limb faces the other way, so Lateral and Medial swap
    const lateral = getLimbView(scope)?.side === 'right' ? -1 : 1;
    const bounds = isCardinal ? activeBounds : regionBounds[preset.preset as ViewScope] ?? null;
    // If switching to a region whose meshes are still streaming in, wait until its exact bounds arrive
    if (!bounds) return;

    appliedPresetSeq.current = preset.seq;
    opening.pending = false;
    const t = bounds.center.clone();
    const { distance: d, shift } = getFraming(bounds, isSideOn ? null : scope);
    t.x += preset.preset === 'back' ? -shift : shift;
    let offset = new THREE.Vector3(d * 0.05, d * 0.03, d);
    if (preset.preset === 'back') offset = new THREE.Vector3(d * 0.04, d * 0.03, -d);
    else if (preset.preset === 'left') offset = new THREE.Vector3(d * lateral, d * 0.03, d * 0.08);
    else if (preset.preset === 'right') offset = new THREE.Vector3(-d * lateral, d * 0.03, d * 0.08);
    else if (preset.preset === 'back-spine') offset = new THREE.Vector3(d * 0.14, d * 0.04, -d);
    else if (preset.preset === 'brain') offset = new THREE.Vector3(d * 0.55, d * 0.15, d * 0.82);
    else if (preset.preset === 'left-knee') offset = new THREE.Vector3(d * 0.42, d * 0.14, d * 0.9);
    else if (preset.preset === 'right-knee') offset = new THREE.Vector3(-d * 0.42, d * 0.14, d * 0.9);
    else if (preset.preset === 'both-knees') offset = new THREE.Vector3(0, d * 0.12, d * 0.98);
    else if (preset.preset === 'left-foot') offset = new THREE.Vector3(d * 0.5, d * 0.38, d * 0.82);
    else if (preset.preset === 'right-foot') offset = new THREE.Vector3(-d * 0.5, d * 0.38, d * 0.82);
    else if (preset.preset === 'both-feet') offset = new THREE.Vector3(0, d * 0.45, d * 0.9);

    if (isCardinal && slice && sliceExtent) {
      const view = getCutBodyView(slice, sliceExtent, offset);
      moveCameraTo(view.position, view.target);
      return;
    }
    moveCameraTo(t.clone().add(offset), t);
  }, [preset, scope, slice, sliceExtent, activeBounds, regionBounds, camera, controlsRef]);

  // Focus on selected structure smoothly
  useEffect(() => {
    if (!focusTarget) return;
    const ctrl = controlsRef.current;
    const dir = new THREE.Vector3();
    if (ctrl) dir.subVectors(camera.position, ctrl.target);
    if (dir.lengthSq() < 0.0001) dir.set(0.08, 0.05, 1);
    if (focusTarget.from === 'back') dir.set(0.04, 0.05, -1);
    dir.normalize();
    // Turning to another side goes round the body, not through it
    swings.current = focusTarget.from !== null;
    const nextPos = focusTarget.center.clone().addScaledVector(dir, focusTarget.distance);

    if (prefersReducedMotion()) {
      lastTurn.current = null;
      camera.position.copy(nextPos);
      if (ctrl) {
        ctrl.target.copy(focusTarget.center);
        ctrl.update();
      }
      desiredPos.current = null;
      desiredTarget.current = null;
    } else {
      desiredTarget.current = focusTarget.center.clone();
      desiredPos.current = nextPos;
    }
  }, [focusTarget, camera, controlsRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    frameCount.current += 1;
    const now = performance.now();
    if (now - lastReport.current >= 1000) {
      const fps = Math.round((frameCount.current * 1000) / (now - lastReport.current));
      onFpsUpdate?.(fps);
      (window as unknown as { __ATLAS_FPS__?: number }).__ATLAS_FPS__ = fps;
      frameCount.current = 0;
      lastReport.current = now;
    }

    const ctrl = controlsRef.current;
    if (ctrl) {
      cameraSnapshotRef.current = {
        pos: [camera.position.x, camera.position.y, camera.position.z],
        target: [ctrl.target.x, ctrl.target.y, ctrl.target.z],
      };
    }

    const keys = pressedKeys.current;
    const vKeys = virtualKeysRef.current;
    const hasKey = (code: string) => keys.has(code) || vKeys.has(code);

    if (ctrl && (keys.size > 0 || vKeys.size > 0)) {
      // A flat slice is always seen straight on
      const canTurn = slice?.depth == null;
      const orbitYaw = canTurn ? (hasKey('ArrowRight') ? 1 : 0) - (hasKey('ArrowLeft') ? 1 : 0) : 0;
      const orbitPitch = canTurn ? (hasKey('ArrowDown') ? 1 : 0) - (hasKey('ArrowUp') ? 1 : 0) : 0;
      const panX = (hasKey('KeyD') ? 1 : 0) - (hasKey('KeyA') ? 1 : 0);
      const panY = (hasKey('KeyW') ? 1 : 0) - (hasKey('KeyS') ? 1 : 0);
      const zoomDir =
        (hasKey('KeyQ') || hasKey('Minus') ? 1 : 0) -
        (hasKey('KeyE') || hasKey('Equal') ? 1 : 0);

      if (orbitYaw !== 0 || orbitPitch !== 0 || panX !== 0 || panY !== 0 || zoomDir !== 0) {
        desiredPos.current = null;
        desiredTarget.current = null;
        if (orbitYaw !== 0 || orbitPitch !== 0) {
          onManualCameraMove?.();
        }

        if (orbitYaw !== 0 || orbitPitch !== 0 || zoomDir !== 0) {
          offsetVec.subVectors(camera.position, ctrl.target);
          spherical.setFromVector3(offsetVec);

          const orbitSpeed = 1.65;
          spherical.theta += orbitYaw * orbitSpeed * dt;
          spherical.phi = THREE.MathUtils.clamp(
            spherical.phi + orbitPitch * orbitSpeed * dt,
            0.14,
            Math.PI - 0.14
          );

          if (zoomDir !== 0) {
            spherical.radius = THREE.MathUtils.clamp(
              spherical.radius * Math.exp(zoomDir * 1.15 * dt),
              0.2,
              MAX_CAMERA_DISTANCE
            );
          }

          offsetVec.setFromSpherical(spherical);
          camera.position.copy(ctrl.target).add(offsetVec);
        }

        if (panX !== 0 || panY !== 0) {
          const dist = camera.position.distanceTo(ctrl.target);
          const panSpeed = Math.max(0.12, dist * 0.45) * dt;
          camera.updateMatrixWorld();
          rightVec.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
          upVec.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
          panDelta
            .set(0, 0, 0)
            .addScaledVector(rightVec, panX * panSpeed)
            .addScaledVector(upVec, panY * panSpeed);
          camera.position.add(panDelta);
          ctrl.target.add(panDelta);
        }

        ctrl.update();
      }
    }

    if (slice && slice.depth !== null && ctrl) {
      // Scrolling through a flat slice carries the camera along, so it keeps its size and place
      const { normal } = SLICE_AXES[slice.axis];
      const aim = desiredTarget.current ?? ctrl.target;
      const eye = desiredPos.current ?? camera.position;
      const step = slice.height - aim.getComponent(normal);
      aim.setComponent(normal, slice.height);
      eye.setComponent(normal, eye.getComponent(normal) + step);
      // The cut also shifts as parts load. That is not the user moving the camera, so the opening view
      // must still count as untouched, or it would stop being fitted to the growing body.
      const opened = openingSlice.current.position;
      if (opened && !desiredPos.current) opened.setComponent(normal, opened.getComponent(normal) + step);
    }

    const isMoving = Boolean(desiredPos.current);
    if (desiredPos.current && desiredTarget.current && ctrl) {
      const t = 1 - Math.exp(-7 * dt);
      let hasArrived: boolean;
      if (swings.current) {
        // Seen from straight below or above, the last few millimetres decide which way is up, so
        // turn by angles and finish exactly on the goal
        spherical.setFromVector3(offsetVec.subVectors(camera.position, ctrl.target));
        goal.setFromVector3(offsetVec.subVectors(desiredPos.current, desiredTarget.current));
        const theta = THREE.MathUtils.euclideanModulo(goal.theta - spherical.theta + Math.PI, 2 * Math.PI) - Math.PI;
        const phi = goal.phi - spherical.phi;
        const radius = goal.radius - spherical.radius;
        ctrl.target.lerp(desiredTarget.current, t);
        spherical.set(spherical.radius + radius * t, spherical.phi + phi * t, spherical.theta + theta * t);
        camera.position.copy(ctrl.target).add(offsetVec.setFromSpherical(spherical));
        hasArrived =
          Math.max(Math.abs(theta), Math.abs(phi), Math.abs(radius)) < 0.002 &&
          ctrl.target.distanceTo(desiredTarget.current) < 0.002;
        if (hasArrived) {
          camera.position.copy(desiredPos.current);
          ctrl.target.copy(desiredTarget.current);
        }
      } else {
        camera.position.lerp(desiredPos.current, t);
        ctrl.target.lerp(desiredTarget.current, t);
        hasArrived =
          camera.position.distanceTo(desiredPos.current) < 0.004 &&
          ctrl.target.distanceTo(desiredTarget.current) < 0.004;
      }
      ctrl.update();

      if (hasArrived) {
        desiredPos.current = null;
        desiredTarget.current = null;
      }
    }

    // The controls turn around the point the camera aims at. While cutting in 3D, turn around the
    // middle of the cut instead, by moving the camera and its aim the rest of the way.
    if (ctrl && slice && sliceExtent && slice.depth === null && !isMoving && lastTurn.current) {
      turn.copy(camera.quaternion).multiply(lastTurn.current.invert());
      if (Math.abs(turn.w) < 1 - 1e-12) {
        pivotArm
          .set(
            (sliceExtent.min[0] + sliceExtent.max[0]) / 2,
            (sliceExtent.min[1] + sliceExtent.max[1]) / 2,
            (sliceExtent.min[2] + sliceExtent.max[2]) / 2
          )
          .setComponent(SLICE_AXES[slice.axis].normal, slice.height)
          .sub(ctrl.target);
        turnedArm.copy(pivotArm).applyQuaternion(turn);
        pivotArm.sub(turnedArm);
        camera.position.add(pivotArm);
        ctrl.target.add(pivotArm);
      }
    }
    lastTurn.current = (lastTurn.current ?? new THREE.Quaternion()).copy(camera.quaternion);
  });

  return null;
};

/** Letters naming the sides of a flat slice, beside the body or at the edge when zoomed in. */
const SliceSides: React.FC<{ slice: ActiveSlice; extent: SliceExtent }> = ({ slice, extent }) => {
  const isSideOn = slice.axis === 'sagittal';
  const across = isSideOn ? 2 : 0;
  const centre = new THREE.Vector3(
    (extent.min[0] + extent.max[0]) / 2,
    (extent.min[1] + extent.max[1]) / 2,
    (extent.min[2] + extent.max[2]) / 2
  ).setComponent(SLICE_AXES[slice.axis].normal, slice.height);
  // Seen as on a scan: from the feet, the front, or the left
  const sides = isSideOn
    ? [
        { letter: 'A', name: 'Anterior', at: extent.max[across], isLeft: true },
        { letter: 'P', name: 'Posterior', at: extent.min[across], isLeft: false },
      ]
    : [
        { letter: 'R', name: "Patient's right", at: extent.min[across], isLeft: true },
        { letter: 'L', name: "Patient's left", at: extent.max[across], isLeft: false },
      ];
  return (
    <>
      {sides.map(({ letter, name, at, isLeft }) => (
        <Html
          key={letter}
          center
          position={centre.clone().setComponent(across, at)}
          zIndexRange={[5, 5]}
          style={{ pointerEvents: 'none' }}
          calculatePosition={(object, camera, size) => {
            const point = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld).project(camera);
            const padWidth = !slice.ct && window.matchMedia('(min-width: 640px)').matches ? NAV_PAD_WIDTH : 0;
            const top = (slice.ct ? COMPARE_MARGIN : getSliceControlsHeight(size.width)) + 16;
            const x = ((point.x + 1) / 2) * size.width + (isLeft ? -18 : 18);
            const y = ((1 - point.y) / 2) * size.height;
            return [
              Math.min(size.width - padWidth - 16, Math.max(16, x)),
              Math.min(size.height - VIEW_BUTTONS_HEIGHT - 12, Math.max(top, y)),
            ];
          }}
        >
          <span data-slice-side={letter} title={name} className="text-base font-medium text-atlas-muted">
            {letter}
          </span>
        </Html>
      ))}
    </>
  );
};

export const AnatomyScene: React.FC<AnatomySceneProps> = ({
  scope,
  visibleLayers,
  layerOpacity,
  showAttachments,
  isolated,
  hiddenMeshes,
  highlight,
  selectedStructureId,
  selectedRawMeshName,
  selectedSide,
  hoveredMeshName,
  quizVisual,
  cameraPreset,
  focusRequest,
  initialCamera,
  cameraSnapshotRef,
  showCalloutLabel,
  selectSeveral,
  slice,
  onSliceExtentChange,
  onSliceMove,
  onSelectMesh,
  onHoverMesh,
  onUnhoverMesh,
  onHoverAttachment,
  onClearSelection,
  onManualCameraMove,
  onFpsUpdate,
  getShownPartsRef,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const virtualKeysRef = useRef<Set<string>>(new Set());
  const pressTimestampsRef = useRef<Map<string, number>>(new Map());
  const [localPreset, setLocalPreset] = useState<{ preset: CameraPreset; seq: number } | null>(null);
  const calloutOverlayRef = useRef<HTMLDivElement | null>(null);
  const calloutHaloRef = useRef<SVGPathElement | null>(null);
  const calloutLineRef = useRef<SVGPathElement | null>(null);
  const calloutDotRef = useRef<SVGCircleElement | null>(null);
  const calloutLabelRef = useRef<HTMLDivElement | null>(null);

  const calloutRefs = useMemo<CalloutDomRefs>(
    () => ({
      overlay: calloutOverlayRef,
      haloPath: calloutHaloRef,
      linePath: calloutLineRef,
      dot: calloutDotRef,
      labelBox: calloutLabelRef,
    }),
    []
  );

  const materials = useMemo(() => createAtlasMaterials(), []);
  const [entriesByBatch, setEntriesByBatch] = useState<Record<string, MeshEntry[]>>({});

  useEffect(() => {
    return () => {
      Object.values(materials.base).forEach((m) => m.dispose());
      Object.values(materials.primary).forEach((m) => m.dispose());
      Object.values(materials.related).forEach((m) => m.dispose());
      Object.values(materials.hoverDimmed).forEach((m) => m.dispose());
      materials.hovered.dispose();
      materials.fadedGhost.dispose();
      materials.quizNeutralBone.dispose();
      materials.quizNeutralMuscle.dispose();
      materials.quizNeutralVessel.dispose();
      materials.quizNeutralNerve.dispose();
      materials.quizHoverDimmed.dispose();
      materials.quizCorrectMuscle.dispose();
      materials.quizCorrectNerve.dispose();
      materials.quizWrong.dispose();
      materials.attachOrigin.dispose();
      materials.attachInsertion.dispose();
      materials.attachDimmed.dispose();
      materials.xrayOccludedNerve.dispose();
      materials.primaryRimOverlay.dispose();
    };
  }, [materials]);

  const handleEntriesLoaded = useMemo(
    () => (batchKey: string, entries: MeshEntry[]) => {
      setEntriesByBatch((prev) => (prev[batchKey] === entries ? prev : { ...prev, [batchKey]: entries }));
    },
    []
  );

  // Track progressive whole-body streaming status (whenever not in isolated left upper-limb scope)
  const needsWholeBody = scope !== 'upper-limb';
  const activeBodyRestLayers = useMemo(() => {
    if (!needsWholeBody) return [];
    return ALL_LAYERS.filter((l) => isLayerFileNeeded(l, visibleLayers) && MANIFEST.tiers['body-rest'].layers[l]);
  }, [needsWholeBody, visibleLayers]);

  const toNeededFile = (tier: keyof typeof MANIFEST.tiers, layer: LayerId, isDeep = false): NeededFile => {
    const entry = MANIFEST.tiers[tier].layers[layer]!;
    return {
      url: resolveAssetUrl(isDeep ? entry.deepFile! : entry.file),
      bytes: isDeep ? entry.deepBytes! : entry.bytes,
      isReady: Boolean(entriesByBatch[getBatchKey(tier, layer, isDeep)]),
    };
  };
  const firstFiles = [
    ...ARM_LAYERS.map((l) => toNeededFile('upper-limb-left', l)),
    ...activeBodyRestLayers.map((l) => toNeededFile('body-rest', l)),
  ];
  const isFirstReady = firstFiles.every((f) => f.isReady);

  // The whole body seen from outside needs only its outer parts. Anything that can show or name a deep part
  // needs them all, and once asked for they stay.
  const showsOnlyOutside =
    scope === 'whole-body' &&
    !slice &&
    !highlight.hasFocus &&
    !quizVisual.active &&
    hiddenMeshes.size === 0 &&
    ALL_LAYERS.every((l) => visibleLayers[l] && layerOpacity[l] >= 0.99);
  const [wantsDeep, setWantsDeep] = useState(!showsOnlyOutside);
  useEffect(() => {
    if (needsWholeBody && (isFirstReady || !showsOnlyOutside)) setWantsDeep(true);
  }, [needsWholeBody, isFirstReady, showsOnlyOutside]);
  const deepFiles = wantsDeep ? activeBodyRestLayers.map((l) => toNeededFile('body-rest', l, true)) : [];
  const isInBackground = isFirstReady && showsOnlyOutside;
  const percent = usePercentLoaded(isInBackground ? deepFiles : [...firstFiles, ...deepFiles]);

  const allEntries = useMemo(() => {
    const out: MeshEntry[] = [];
    for (const [key, arr] of Object.entries(entriesByBatch)) {
      if (scope === 'upper-limb' && key.startsWith('body-rest:')) continue;
      out.push(...arr);
    }
    return out;
  }, [entriesByBatch, scope]);

  useEffect(() => {
    if (!getShownPartsRef) return;
    getShownPartsRef.current = (names) => {
      const shown = new Map<string, PrintPart>();
      for (const e of allEntries) {
        if (!names.has(e.originalName) || !e.mesh.visible || shown.has(e.originalName)) continue;
        shown.set(e.originalName, {
          name: e.originalName,
          color: BASE_COLORS[tintOf(e.layer, e.baseName)],
          geometry: e.geometry,
          matrixWorld: e.matrixWorld,
        });
      }
      return [...shown.values()];
    };
    return () => {
      getShownPartsRef.current = null;
    };
  }, [allEntries, getShownPartsRef]);

  const computeBoundsFromBox = (box: THREE.Box3, padding = 1.18): RegionBound => {
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const fovRad = THREE.MathUtils.degToRad(36);
    const heightDist = (size.y * 0.5) / Math.tan(fovRad * 0.5);
    const widthDist = (size.x * 0.5) / Math.tan(fovRad * 0.5);
    const fitDistance = Math.max(heightDist, widthDist, 0.25) * padding;
    return { center, fitDistance, box };
  };

  const computeBounds = (list: MeshEntry[], padding = 1.2): RegionBound | null => {
    if (list.length === 0) return null;
    const box = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    for (const e of list) {
      if (!e.geometry.boundingBox) e.geometry.computeBoundingBox();
      if (e.geometry.boundingBox) {
        const b = e.geometry.boundingBox.clone().applyMatrix4(e.matrixWorld);
        b.getSize(tmpSize);
        // Guard against stray Z-Anatomy curve outliers (e.g. Ciliary body-curve.l spanning >3m)
        if (tmpSize.x > 1.5 || tmpSize.y > 1.85 || tmpSize.z > 1.5) continue;
        if (b.min.y < -0.2 || b.max.y > 2.0) continue;
        box.union(b);
      }
    }
    if (box.isEmpty()) return null;
    return computeBoundsFromBox(box, padding);
  };

  const sliceExtent = useMemo<SliceExtent | null>(() => {
    if (!slice) return null;
    const total = new THREE.Box3();
    const box = new THREE.Box3();
    for (const e of allEntries) {
      if (!isMeshInScope(e.originalName, scope) || !e.geometry.boundingBox) continue;
      box.copy(e.geometry.boundingBox).applyMatrix4(e.matrixWorld);
      // Same guard as the region framing: ignore stray curves that leave the body
      if (box.max.x - box.min.x > 1.5 || box.max.y - box.min.y > 1.85 || box.max.z - box.min.z > 1.5) continue;
      if (box.min.y < -0.2 || box.max.y > 2.0) continue;
      if (Math.abs(box.min.x) > 1 || Math.abs(box.max.x) > 1 || Math.abs(box.min.z) > 1 || Math.abs(box.max.z) > 1) continue;
      total.union(box);
    }
    if (total.isEmpty()) return null;
    const start = total.getCenter(new THREE.Vector3());
    // Halfway between two arms or legs there is nothing to cut, so start on the left one
    if (getLimbView(scope)?.side === 'both') start.x = (start.x + total.max.x) / 2;
    // Beside a scan, start where the scan shows this region
    const ctStart = slice.ct ? getCtRegion(scope, 'axial')?.start : undefined;
    if (ctStart !== undefined) start.y = ctStart;
    return {
      min: total.min.toArray() as [number, number, number],
      max: total.max.toArray() as [number, number, number],
      start: start.toArray() as [number, number, number],
    };
  }, [Boolean(slice), Boolean(slice?.ct), allEntries, scope]);

  useEffect(() => onSliceExtentChange(sliceExtent), [sliceExtent, onSliceExtentChange]);

  const activeSlice = useMemo<ActiveSlice | null>(() => {
    if (!slice || !sliceExtent) return null;
    const axis = SLICE_AXES[slice.axis].normal;
    const min = sliceExtent.min[axis];
    const max = sliceExtent.max[axis];
    const height = Math.min(max, Math.max(min, slice.position ?? sliceExtent.start[axis]));
    const scanSide = slice.axis === 'axial' ? 1 : -1;
    return {
      axis: slice.axis,
      height,
      keep: (slice.flipped ? -scanSide : scanSide) as 1 | -1,
      depth: slice.flat ? (slice.thick ? SLAB_THICKNESS : 0) : null,
      ct: Boolean(slice.ct),
    };
  }, [slice, sliceExtent]);

  // Scrolling moves through a flat slice; with Ctrl or Cmd, and when pinching a trackpad, it zooms
  const viewRef = useRef<HTMLDivElement | null>(null);
  const isFlat = Boolean(slice?.flat && activeSlice);
  const scrollHeight = useRef(0);
  if (activeSlice) scrollHeight.current = activeSlice.height;
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !isFlat || !slice || !sliceExtent) return;
    const axis = SLICE_AXES[slice.axis].normal;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      const pixels = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      const next = scrollHeight.current - pixels * SCROLL_STEP;
      scrollHeight.current = Math.min(sliceExtent.max[axis], Math.max(sliceExtent.min[axis], next));
      onSliceMove(scrollHeight.current);
    };
    view.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => view.removeEventListener('wheel', onWheel, { capture: true });
  }, [isFlat, slice?.axis, sliceExtent, onSliceMove]);

  const [sliceCenters, setSliceCenters] = useState<Map<string, THREE.Vector3> | null>(null);

  const regionBounds = useMemo<Partial<Record<ViewScope, RegionBound>>>(() => {
    const out: Partial<Record<ViewScope, RegionBound>> = {};
    const lulBones = entriesByBatch['upper-limb-left:bones'] ?? [];
    const getBodyEntries = (layer: LayerId) => [
      ...(entriesByBatch[getBatchKey('body-rest', layer)] ?? []),
      ...(entriesByBatch[getBatchKey('body-rest', layer, true)] ?? []),
    ];
    const restBones = getBodyEntries('bones');
    const restLigaments = getBodyEntries('ligaments');
    const allBones = [...lulBones, ...restBones];
    const allStructural = [
      ...allBones,
      ...(entriesByBatch['upper-limb-left:muscles'] ?? []),
      ...getBodyEntries('muscles'),
      ...getBodyEntries('organs'),
      ...getBodyEntries('nerves'),
    ];

    const lul = computeBounds(lulBones, 1.22);
    if (lul) out['upper-limb'] = lul;

    const handBones = lulBones.filter((e) => isMeshInScope(e.originalName, 'left-hand'));
    const handB = computeBounds(handBones, 1.42);
    if (handB) out['left-hand'] = handB;

    // The outer bones give the body its outline. If the deep ones arrive first, framing on them
    // alone would zoom in on small inner bones such as those of the feet.
    const hasOuterBones = Boolean(entriesByBatch[getBatchKey('body-rest', 'bones')]);
    if (hasOuterBones) {
      const full = computeBounds(allBones, 1.16);
      if (full) out['whole-body'] = full;
    }

    // Regions are framed on all their bones, so wait for both the outer and the deep ones
    if (hasOuterBones && entriesByBatch[getBatchKey('body-rest', 'bones', true)]) {
      const scopes: ViewScope[] = [
        'right-upper-limb',
        'both-upper-limbs',
        'right-hand',
        'both-hands',
        'head-neck',
        'brain',
        'thorax',
        'abdomen-pelvis',
        'pelvis-perineum',
        'back-spine',
        'lower-limbs',
        'left-lower-limb',
        'right-lower-limb',
        'left-knee',
        'right-knee',
        'both-knees',
        'left-foot',
        'right-foot',
        'both-feet',
      ];
      for (const s of scopes) {
        let bonesInScope = allBones.filter((e) => isMeshInScope(e.originalName, s));
        // Keep Head & neck framing tightly centred on skull + cervical spine (ignore long thoracic-descending strands)
        if (s === 'head-neck') {
          const headBones = bonesInScope.filter((e) => e.center.y >= 1.38);
          if (headBones.length >= 3) bonesInScope = headBones;
        }
        const isKnee = s === 'left-knee' || s === 'right-knee' || s === 'both-knees';
        let pool: MeshEntry[];
        if (s === 'brain') {
          const hasDeepNerves = Boolean(entriesByBatch[getBatchKey('body-rest', 'nerves', true)]);
          pool = hasDeepNerves ? getBodyEntries('nerves').filter((e) => isMeshInScope(e.originalName, 'brain')) : [];
        } else if (isKnee) {
          // Frame on the knee joint line (patella, menisci, cruciate/collateral ligaments, capsule)
          // rather than full-length femur/tibia/fibula shafts that span from hip to ankle.
          const kneeLigaments = restLigaments.filter((e) => isMeshInScope(e.originalName, s));
          const jointParts = [...bonesInScope, ...kneeLigaments].filter((e) => {
            if (!e.geometry.boundingBox) e.geometry.computeBoundingBox();
            if (!e.geometry.boundingBox) return false;
            const b = e.geometry.boundingBox.clone().applyMatrix4(e.matrixWorld);
            return b.max.y - b.min.y < 0.2;
          });
          pool =
            jointParts.length > 0
              ? jointParts
              : bonesInScope.length >= 3
              ? bonesInScope
              : allStructural.filter((e) => isMeshInScope(e.originalName, s));
        } else {
          pool =
            bonesInScope.length >= 3
              ? bonesInScope
              : allStructural.filter((e) => isMeshInScope(e.originalName, s));
        }
        const pad =
          s === 'thorax'
            ? 1.48
            : s === 'abdomen-pelvis' || s === 'pelvis-perineum'
            ? 1.42
            : s === 'brain'
            ? 1.48
            : s === 'right-hand' || s === 'both-hands'
            ? 1.42
            : s === 'left-knee' || s === 'right-knee'
            ? 1.85
            : s === 'both-knees'
            ? 1.5
            : s === 'left-foot' || s === 'right-foot' || s === 'both-feet'
            ? 1.46
            : s === 'back-spine'
            ? 1.26
            : s === 'lower-limbs' ||
              s === 'left-lower-limb' ||
              s === 'right-lower-limb' ||
              s === 'head-neck'
            ? 1.32
            : 1.24;
        const b = computeBounds(pool, pad);
        if (b) out[s] = b;
      }
    }

    return out;
  }, [entriesByBatch]);

  const selectedAnchor = useMemo<CalloutAnchorData | null>(() => {
    if (!showCalloutLabel || quizVisual.active) return null;
    if (!selectedStructureId && !selectedRawMeshName) return null;

    const targetBases = new Set<string>();
    let label = '';
    let sublabel: string | undefined;
    if (selectedStructureId) {
      const rec = getStructureById(selectedStructureId);
      if (!rec) return null;
      label = rec.name;
      (rec.view?.focus ?? rec.meshes).forEach((m) => targetBases.add(m));
      if (rec.type === 'muscle') {
        const nerves = getForwardRelations(rec.id, 'innervated_by');
        if (nerves.length > 0) {
          const roots = rootsParts(nerves[0].targetRecord, nerves[0].fact.roots);
          sublabel = nerves[0].targetRecord.name + (roots.nerve ? ` (${roots.nerve})` : '');
          if (roots.muscle) sublabel += `\n${roots.muscle} to this muscle`;
        }
      } else {
        sublabel = rec.type.charAt(0).toUpperCase() + rec.type.slice(1);
      }
    } else if (selectedRawMeshName) {
      label = stripSide(selectedRawMeshName);
      targetBases.add(label);
    }

    const matching = findEntriesToFrame(allEntries, targetBases, scope, selectedSide);
    if (matching.length === 0) return null;

    const box = new THREE.Box3();
    for (const m of matching) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) {
        box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
      }
    }
    let surfacePoint = findNearestSurfacePoint(matching);
    let points = sampleSurface(matching);
    if (activeSlice) {
      // Point at the cut surface, and never at a part that has been cut away
      const cut = matching.find((m) => sliceCenters?.has(m.originalName));
      if (cut) surfacePoint = sliceCenters!.get(cut.originalName)!;
      else if (!isOnKeptSide(activeSlice, surfacePoint)) return null;
      points = points.filter((p) => isOnKeptSide(activeSlice, p));
    }
    return { position: surfacePoint, points, meshes: matching.map((m) => m.mesh), box, label, sublabel };
  }, [activeSlice, sliceCenters, allEntries, scope, selectedStructureId, selectedRawMeshName, selectedSide, showCalloutLabel, quizVisual.active]);

  const hoveredBases = useMemo(() => {
    const set = new Set<string>();
    if (!hoveredMeshName) return set;
    const rec = getStructureForMesh(hoveredMeshName);
    if (rec) rec.meshes.forEach((m) => set.add(m));
    else set.add(stripSide(hoveredMeshName));
    return set;
  }, [hoveredMeshName]);

  const focusTarget = useMemo(() => {
    if (!focusRequest || allEntries.length === 0) return null;
    const view = getStructureById(focusRequest.structureId)?.view;
    const bases = new Set<string>(view?.focus ?? focusRequest.bases);
    if (view || focusRequest.bases) {
      // The request says exactly which parts to frame
    } else if (focusRequest.structureId) {
      const rec = getStructureById(focusRequest.structureId);
      rec?.meshes.forEach((m) => bases.add(m));
    } else if (focusRequest.rawMeshName) {
      bases.add(stripSide(focusRequest.rawMeshName));
    }
    const matching = findEntriesToFrame(allEntries, bases, scope, focusRequest.side);
    if (matching.length === 0) return null;

    const box = new THREE.Box3();
    for (const m of matching) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) {
        box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
      }
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.16);
    // A named group such as the vocal cords can be tiny, so go closer than for a single part
    const distance = Math.max(focusRequest.bases ? 0.4 : 0.82, maxDim * 2.65);
    return { center, distance, from: view?.from ?? null, seq: focusRequest.seq };
  }, [focusRequest, allEntries, scope]);

  // Opening a structure from search or a link brings the cut to it, so it is never in the removed half
  const slicedFocus = useRef<typeof focusRequest>(null);
  useEffect(() => {
    if (!focusTarget || !focusRequest || !slice || slicedFocus.current === focusRequest) return;
    slicedFocus.current = focusRequest;
    // A structure can be several parts: aim for the one its name mentions first, so the plane meets it
    const record = focusRequest.structureId ? getStructureById(focusRequest.structureId) : null;
    const bases = new Set(record?.view?.focus ?? focusRequest.bases ?? record?.meshes ?? [stripSide(focusRequest.rawMeshName ?? '')]);
    const parts = findEntriesToFrame(allEntries, bases, scope, focusRequest.side);
    const name = record?.name.toLowerCase() ?? '';
    const mention = (e: MeshEntry) => name.indexOf(e.baseName.toLowerCase());
    const part =
      parts.filter((e) => mention(e) >= 0).sort((a, b) => mention(a) - mention(b))[0] ??
      [...parts].sort(
        (a, b) => a.center.distanceToSquared(focusTarget.center) - b.center.distanceToSquared(focusTarget.center)
      )[0];
    onSliceMove((part?.center ?? focusTarget.center).getComponent(SLICE_AXES[slice.axis].normal));
  }, [focusTarget, focusRequest, slice, allEntries, scope, onSliceMove]);

  const startVirtualKey = (code: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    virtualKeysRef.current.add(code);
    pressTimestampsRef.current.set(code, performance.now());
  };

  const stopVirtualKey = (code: string) => () => {
    const started = pressTimestampsRef.current.get(code);
    if (started === undefined) {
      virtualKeysRef.current.delete(code);
      return;
    }
    pressTimestampsRef.current.delete(code);
    const elapsed = performance.now() - started;
    const minPulse = 140;
    if (elapsed < minPulse) {
      window.setTimeout(() => {
        if (!pressTimestampsRef.current.has(code)) {
          virtualKeysRef.current.delete(code);
        }
      }, minPulse - elapsed);
    } else {
      virtualKeysRef.current.delete(code);
    }
  };

  const effectivePreset = useMemo(() => {
    if (!cameraPreset) return localPreset;
    if (!localPreset) return cameraPreset;
    return cameraPreset.seq >= localPreset.seq ? cameraPreset : localPreset;
  }, [cameraPreset, localPreset]);


  return (
    <div ref={viewRef} className="w-full h-full relative atlas-canvas-bg touch-none select-none overflow-hidden">
      <SceneProgress percent={percent} isEmpty={allEntries.length === 0} isInBackground={isInBackground} />
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 36, near: 0.02, far: 30, position: [0.1, 1.15, 2.7] }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
        onPointerMissed={(e) => {
          if (!quizVisual.active && !selectSeveral && !e.shiftKey) onClearSelection();
        }}
      >
        <hemisphereLight args={['#FFFDF8', '#D8CDBE', 1.15]} />
        <directionalLight position={[2.2, 3.0, 2.6]} intensity={1.35} color="#FFF9EE" />
        <directionalLight position={[-1.8, 1.6, -1.8]} intensity={0.65} color="#E6EEF8" />
        <directionalLight position={[0.4, -1.2, 1.5]} intensity={0.3} color="#F2E4CC" />

        {/* Tier 1: Left Upper Limb — loads immediately first */}
        <React.Suspense fallback={null}>
          {ARM_LAYERS.map((layer) => (
            <LayerMeshBatch
              key={`lul-${layer}`}
              tier="upper-limb-left"
              layer={layer}
              url={resolveAssetUrl(MANIFEST.tiers['upper-limb-left'].layers[layer]!.file)}
              scope={scope}
              showsWholeSpine={Boolean(slice?.ct) && TORSO_SCOPES.has(scope)}
              slicesWholeTrunk={Boolean(slice) && TRUNK_SCOPES.includes(scope)}
              visible={visibleLayers[layer]}
              opacity={layerOpacity[layer]}
              cartilageVisible={visibleLayers.cartilage}
              cartilageOpacity={layerOpacity.cartilage}
              isolated={isolated}
              hiddenMeshes={hiddenMeshes}
              highlight={highlight}
              hoveredBases={hoveredBases}
              quizVisual={quizVisual}
              materials={materials}
              onEntriesLoaded={handleEntriesLoaded}
              onSelectMesh={onSelectMesh}
              onHoverMesh={onHoverMesh}
              onUnhoverMesh={onUnhoverMesh}
            />
          ))}
        </React.Suspense>

        {/* Muscle Attachment Sites (.ol / .el) — lazy-loaded when toggled on (left upper limb) */}
        {showAttachments && !quizVisual.active && (scope === 'whole-body' || scope === 'upper-limb' || scope === 'both-upper-limbs') && (
          <React.Suspense fallback={null}>
            <AttachmentsOverlay
              selectedStructureId={selectedStructureId}
              materials={materials}
              onHoverAttachment={onHoverAttachment}
            />
          </React.Suspense>
        )}

        {/* Tier 2: Whole Body Rest — streams progressively per visible layer so upper limb renders first */}
        {needsWholeBody &&
          activeBodyRestLayers.flatMap((layer) =>
            (wantsDeep ? [false, true] : [false]).map((isDeep) => (
              <React.Suspense key={getBatchKey('body-rest', layer, isDeep)} fallback={null}>
                <LayerMeshBatch
                  tier="body-rest"
                  layer={layer}
                  isDeep={isDeep}
                  url={toNeededFile('body-rest', layer, isDeep).url}
                  scope={scope}
                  showsWholeSpine={Boolean(slice?.ct) && TORSO_SCOPES.has(scope)}
                  slicesWholeTrunk={Boolean(slice) && TRUNK_SCOPES.includes(scope)}
                  visible={visibleLayers[layer]}
                  opacity={layerOpacity[layer]}
                  cartilageVisible={visibleLayers.cartilage}
                  cartilageOpacity={layerOpacity.cartilage}
                  isolated={isolated}
                  hiddenMeshes={hiddenMeshes}
                  highlight={highlight}
                  hoveredBases={hoveredBases}
                  quizVisual={quizVisual}
                  materials={materials}
                  onEntriesLoaded={handleEntriesLoaded}
                  onSelectMesh={onSelectMesh}
                  onHoverMesh={onHoverMesh}
                  onUnhoverMesh={onUnhoverMesh}
                />
              </React.Suspense>
            ))
          )}

        {activeSlice && (
          <CrossSection
            slice={activeSlice}
            entries={allEntries}
            onCentersChange={setSliceCenters}
            onSelectMesh={onSelectMesh}
            onHoverMesh={onHoverMesh}
            onUnhoverMesh={onUnhoverMesh}
          />
        )}

        {isFlat && activeSlice && sliceExtent && <SliceSides slice={activeSlice} extent={sliceExtent} />}

        <CalloutProjector
          anchor={selectedAnchor}
          limbBox={(regionBounds[scope]?.box ?? regionBounds['upper-limb']?.box ?? regionBounds['whole-body']?.box) ?? null}
          refs={calloutRefs}
        />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.85}
          zoomSpeed={0.9}
          panSpeed={0.8}
          minDistance={0.2}
          maxDistance={MAX_CAMERA_DISTANCE}
          enableRotate={!isFlat}
          mouseButtons={isFlat ? PAN_BUTTONS : TURN_BUTTONS}
          touches={isFlat ? PAN_TOUCHES : TURN_TOUCHES}
          onStart={() => onManualCameraMove?.()}
        />

        <CameraRigAndPerf
          controlsRef={controlsRef}
          scope={scope}
          regionBounds={regionBounds}
          preset={effectivePreset}
          // Beside a scan the slice moves to the structure, but both pictures keep their size
          focusTarget={slice?.ct ? null : focusTarget}
          slice={activeSlice}
          sliceExtent={sliceExtent}
          initialCamera={initialCamera}
          cameraSnapshotRef={cameraSnapshotRef}
          virtualKeysRef={virtualKeysRef}
          onManualCameraMove={onManualCameraMove}
          onFpsUpdate={onFpsUpdate}
        />
      </Canvas>

      {/* On-screen clickable/holdable mouse navigation pad on the right side of the 3D viewport (desktop/tablet) */}
      <div
        className={`hidden ${slice?.ct ? '' : 'sm:flex'} absolute right-3 top-1/2 -translate-y-1/2 z-10 flex-col items-center gap-2 select-none`}
        aria-label="On-screen navigation controls"
      >
        {/* Move (WASD equivalent) D-Pad */}
        <div className="rounded-lg border border-atlas-border bg-atlas-panel/95 p-1.5 shadow-sm">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-atlas-muted text-center mb-1">
            Move
          </div>
          <div className="grid grid-cols-3 gap-0.5 w-[78px]">
            <div />
            <button
              type="button"
              onPointerDown={startVirtualKey('KeyW')}
              onPointerUp={stopVirtualKey('KeyW')}
              onPointerLeave={stopVirtualKey('KeyW')}
              onPointerCancel={stopVirtualKey('KeyW')}
              title="Move up (W)"
              aria-label="Move up"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <div />

            <button
              type="button"
              onPointerDown={startVirtualKey('KeyA')}
              onPointerUp={stopVirtualKey('KeyA')}
              onPointerLeave={stopVirtualKey('KeyA')}
              onPointerCancel={stopVirtualKey('KeyA')}
              title="Move left (A)"
              aria-label="Move left"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setLocalPreset((prev) => ({
                  preset: isFlat ? 'slice-facing' : scope,
                  seq: Math.max(prev?.seq ?? 0, cameraPreset?.seq ?? 0) + 1,
                }))
              }
              title="Re-centre active region"
              aria-label="Re-centre view"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panel text-atlas-muted hover:border-atlas-ochre hover:text-atlas-ink transition-colors"
            >
              <LocateFixed className="w-3 h-3" />
            </button>
            <button
              type="button"
              onPointerDown={startVirtualKey('KeyD')}
              onPointerUp={stopVirtualKey('KeyD')}
              onPointerLeave={stopVirtualKey('KeyD')}
              onPointerCancel={stopVirtualKey('KeyD')}
              title="Move right (D)"
              aria-label="Move right"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div />
            <button
              type="button"
              onPointerDown={startVirtualKey('KeyS')}
              onPointerUp={stopVirtualKey('KeyS')}
              onPointerLeave={stopVirtualKey('KeyS')}
              onPointerCancel={stopVirtualKey('KeyS')}
              title="Move down (S)"
              aria-label="Move down"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <div />
          </div>
        </div>

        {/* Zoom (+ / -) */}
        <div className="rounded-lg border border-atlas-border bg-atlas-panel/95 p-1 shadow-sm flex items-center gap-1">
          <button
            type="button"
            onPointerDown={startVirtualKey('KeyE')}
            onPointerUp={stopVirtualKey('KeyE')}
            onPointerLeave={stopVirtualKey('KeyE')}
            onPointerCancel={stopVirtualKey('KeyE')}
            title="Zoom in (E)"
            aria-label="Zoom in"
            className="h-7 w-7 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onPointerDown={startVirtualKey('KeyQ')}
            onPointerUp={stopVirtualKey('KeyQ')}
            onPointerLeave={stopVirtualKey('KeyQ')}
            onPointerCancel={stopVirtualKey('KeyQ')}
            title="Zoom out (Q)"
            aria-label="Zoom out"
            className="h-7 w-7 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Rotate 3D (Arrow keys equivalent) */}
        {!isFlat && <div className="rounded-lg border border-atlas-border bg-atlas-panel/95 p-1.5 shadow-sm">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-atlas-muted text-center mb-1">
            Rotate
          </div>
          <div className="grid grid-cols-3 gap-0.5 w-[78px]">
            <div />
            <button
              type="button"
              onPointerDown={startVirtualKey('ArrowUp')}
              onPointerUp={stopVirtualKey('ArrowUp')}
              onPointerLeave={stopVirtualKey('ArrowUp')}
              onPointerCancel={stopVirtualKey('ArrowUp')}
              title="Tilt camera up (↑)"
              aria-label="Rotate up"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <div />

            <button
              type="button"
              onPointerDown={startVirtualKey('ArrowLeft')}
              onPointerUp={stopVirtualKey('ArrowLeft')}
              onPointerLeave={stopVirtualKey('ArrowLeft')}
              onPointerCancel={stopVirtualKey('ArrowLeft')}
              title="Rotate left (←)"
              aria-label="Rotate left"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={startVirtualKey('ArrowRight')}
              onPointerUp={stopVirtualKey('ArrowRight')}
              onPointerLeave={stopVirtualKey('ArrowRight')}
              onPointerCancel={stopVirtualKey('ArrowRight')}
              title="Rotate right (→)"
              aria-label="Rotate right"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <RotateCw className="w-3 h-3" />
            </button>

            <div />
            <button
              type="button"
              onPointerDown={startVirtualKey('ArrowDown')}
              onPointerUp={stopVirtualKey('ArrowDown')}
              onPointerLeave={stopVirtualKey('ArrowDown')}
              onPointerCancel={stopVirtualKey('ArrowDown')}
              title="Tilt camera down (↓)"
              aria-label="Rotate down"
              className="h-6 w-6 flex items-center justify-center rounded border border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink active:bg-atlas-ink active:text-atlas-panel transition-colors"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <div />
          </div>
        </div>}
      </div>

      {/* Surgical Atlas lateral leader-line + arrowhead overlay */}
      <div
        ref={calloutOverlayRef}
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-150"
        style={{ opacity: 0 }}
        aria-hidden="true"
      >
        <svg className="w-full h-full">
          <defs>
            <marker
              id="atlas-leader-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#9C5E05" />
            </marker>
          </defs>
          <path
            ref={calloutHaloRef}
            fill="none"
            stroke="#FBF9F4"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.82"
          />
          <path
            ref={calloutLineRef}
            fill="none"
            stroke="#9C5E05"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd="url(#atlas-leader-arrow)"
          />
          <circle
            ref={calloutDotRef}
            r="2.8"
            fill="#FBF9F4"
            stroke="#9C5E05"
            strokeWidth="1.6"
          />
        </svg>

        <div
          ref={calloutLabelRef}
          className="absolute top-0 left-0 max-w-[240px] rounded-md border border-atlas-ochre/65 bg-atlas-panel/95 px-2.5 py-1.5 shadow-sm"
        >
          {selectedAnchor && (
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-serif font-semibold text-atlas-ink leading-tight">
                <span className="h-1.5 w-1.5 rounded-full bg-atlas-ochre shrink-0" />
                <span className="truncate">{selectedAnchor.label}</span>
              </div>
              {selectedAnchor.sublabel &&
                selectedAnchor.sublabel.split('\n').map((line) => (
                  <div key={line} className="text-[11px] leading-tight text-atlas-muted truncate pl-3">
                    {line}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Preload Tier 1 (Left Upper Limb core layers) immediately so upper limb renders first
(['bones', 'muscles', 'arteries', 'veins', 'nerves'] as LayerId[]).forEach((layer) => {
  const entry = MANIFEST.tiers['upper-limb-left'].layers[layer];
  if (entry) useGLTF.preload(resolveAssetUrl(entry.file), DRACO_PATH, true, trackDownloads);
});
