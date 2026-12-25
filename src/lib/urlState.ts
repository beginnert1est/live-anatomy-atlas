import { IS_FEMALE } from '../data/body';
import { ALL_LAYERS, getMeshInfo, isInThisBody, getStructureById, isSameSelection } from './anatomyGraph';
import { LIMB_REGIONS, REGION_OPTIONS, type CameraSnapshot, type LayerId, type SelectedItem, type SliceAxis, type SliceState, type ViewScope } from '../types/anatomy';

const VALID_SCOPES = new Set<string>([
  ...REGION_OPTIONS.map((r) => r.id),
  ...LIMB_REGIONS.flatMap((l) => Object.values(l.scopes)),
]);

export interface ParsedUrlState {
  /** Selected structures in click order; the last one is the active one. */
  selection?: SelectedItem[];
  scope?: ViewScope;
  visibleLayers?: Record<LayerId, boolean>;
  showAttachments?: boolean;
  isolated?: boolean;
  slice?: SliceState;
  camera?: CameraSnapshot;
}

function isItemInThisBody(item: SelectedItem): boolean {
  return item.kind === 'mesh' ? Boolean(getMeshInfo(item.name)) : isInThisBody(item.id);
}

export function parseViewFromUrl(search: string): ParsedUrlState {
  const params = new URLSearchParams(search);
  const out: ParsedUrlState = {};

  // `s` or `m` is the active structure; repeated `also` entries are the rest of a group
  const s = params.get('s');
  const m = params.get('m');
  const side = params.get('side');
  const active: SelectedItem | null = s
    ? { kind: 'structure', id: s, ...(side === 'l' || side === 'r' ? { side } : {}) }
    : m
    ? { kind: 'mesh', name: m }
    : null;
  if (active) {
    const selection: SelectedItem[] = [];
    for (const entry of params.getAll('also')) {
      const value = entry.slice(2);
      const item: SelectedItem | null =
        entry.startsWith('s:') && getStructureById(value)
          ? { kind: 'structure', id: value }
          : entry.startsWith('m:') && getMeshInfo(value)
          ? { kind: 'mesh', name: value }
          : null;
      if (item && ![...selection, active].some((x) => isSameSelection(x, item))) selection.push(item);
    }
    // The other body lacks some parts, such as the prostate or the uterus
    const shown = [...selection, active].filter(isItemInThisBody);
    if (shown.length > 0) out.selection = shown;
  }

  const scope = params.get('scope');
  if (scope && VALID_SCOPES.has(scope)) {
    out.scope = scope as ViewScope;
  }

  const layersParam = params.get('layers');
  if (layersParam !== null) {
    const enabled = new Set(layersParam.split(',').filter(Boolean));
    const map = {} as Record<LayerId, boolean>;
    for (const l of ALL_LAYERS) {
      map[l] = enabled.has(l);
    }
    // Links made before the cartilage layer existed have no `cart`: cartilage followed bones and ligaments
    const cart = params.get('cart');
    map.cartilage = cart === null ? map.bones || map.ligaments : cart === '1';
    out.visibleLayers = map;
  }

  const att = params.get('att');
  if (att === '1') out.showAttachments = true;
  else if (att === '0') out.showAttachments = false;

  const iso = params.get('iso');
  if (iso === '1' && (!active || out.selection)) out.isolated = true;

  const cut = params.get('cut');
  if (cut) {
    const [axis, position, side, view] = cut.split(',');
    if (axis === 'axial' || axis === 'coronal' || axis === 'sagittal') {
      const height = position ? Number(position) : NaN;
      // Links made before the flat view existed have no `view` and open in 3D
      const flat = view === 'flat' || view === '5mm' || view === 'ct';
      out.slice = {
        axis: axis as SliceAxis,
        position: Number.isFinite(height) ? height : null,
        flipped: side === '1' && !flat,
        flat,
        thick: view === '5mm',
        ct: view === 'ct',
      };
    }
  }

  const cam = params.get('cam');
  if (cam) {
    const nums = cam.split(',').map(Number);
    if (nums.length === 6 && nums.every((n) => Number.isFinite(n))) {
      out.camera = {
        pos: [nums[0], nums[1], nums[2]],
        target: [nums[3], nums[4], nums[5]],
      };
    }
  }

  return out;
}

export function buildShareableUrl(opts: {
  selection: SelectedItem[];
  scope: ViewScope;
  visibleLayers: Record<LayerId, boolean>;
  showAttachments: boolean;
  isolated: boolean;
  slice: SliceState | null;
  /** The body to link to, if not the one shown. */
  female?: boolean;
  camera: CameraSnapshot | null;
}): string {
  const params = new URLSearchParams();
  const active = opts.selection[opts.selection.length - 1];
  if (active?.kind === 'structure') {
    params.set('s', active.id);
    if (active.side) params.set('side', active.side);
  }
  if (active?.kind === 'mesh') params.set('m', active.name);
  for (const item of opts.selection.slice(0, -1)) {
    params.append('also', item.kind === 'structure' ? `s:${item.id}` : `m:${item.name}`);
  }

  if (opts.female ?? IS_FEMALE) params.set('body', 'female');
  params.set('scope', opts.scope);

  const activeLayers = ALL_LAYERS.filter((l) => l !== 'cartilage' && opts.visibleLayers[l]);
  params.set('layers', activeLayers.join(','));
  params.set('cart', opts.visibleLayers.cartilage ? '1' : '0');

  if (opts.showAttachments) params.set('att', '1');
  if (opts.isolated) params.set('iso', '1');

  if (opts.slice) {
    const { axis, position, flipped, flat, thick, ct } = opts.slice;
    const view = ct ? ',ct' : flat ? (thick ? ',5mm' : ',flat') : '';
    params.set('cut', `${axis},${position === null ? '' : position.toFixed(4)},${flipped ? 1 : 0}${view}`);
  }

  if (opts.camera) {
    const fmt = (n: number) => Number(n.toFixed(3));
    const vals = [...opts.camera.pos.map(fmt), ...opts.camera.target.map(fmt)];
    params.set('cam', vals.join(','));
  }

  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?${params.toString()}`;
}
