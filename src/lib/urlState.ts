import { ALL_LAYERS } from './anatomyGraph';
import { REGION_OPTIONS, type CameraSnapshot, type LayerId, type ViewScope } from '../types/anatomy';

const VALID_SCOPES = new Set<string>(REGION_OPTIONS.map((r) => r.id));

export interface ParsedUrlState {
  selectedStructureId?: string;
  selectedRawMeshName?: string;
  scope?: ViewScope;
  visibleLayers?: Record<LayerId, boolean>;
  showAttachments?: boolean;
  isolated?: boolean;
  camera?: CameraSnapshot;
}

export function parseViewFromUrl(search: string): ParsedUrlState {
  const params = new URLSearchParams(search);
  const out: ParsedUrlState = {};

  const s = params.get('s');
  if (s) out.selectedStructureId = s;

  const m = params.get('m');
  if (m && !s) out.selectedRawMeshName = m;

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
  if (iso === '1') out.isolated = true;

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
  selectedStructureId: string | null;
  selectedRawMeshName: string | null;
  scope: ViewScope;
  visibleLayers: Record<LayerId, boolean>;
  showAttachments: boolean;
  isolated: boolean;
  camera: CameraSnapshot | null;
}): string {
  const params = new URLSearchParams();
  if (opts.selectedStructureId) params.set('s', opts.selectedStructureId);
  else if (opts.selectedRawMeshName) params.set('m', opts.selectedRawMeshName);

  params.set('scope', opts.scope);

  const activeLayers = ALL_LAYERS.filter((l) => l !== 'cartilage' && opts.visibleLayers[l]);
  params.set('layers', activeLayers.join(','));
  params.set('cart', opts.visibleLayers.cartilage ? '1' : '0');

  if (opts.showAttachments) params.set('att', '1');
  if (opts.isolated) params.set('iso', '1');

  if (opts.camera) {
    const fmt = (n: number) => Number(n.toFixed(3));
    const vals = [...opts.camera.pos.map(fmt), ...opts.camera.target.map(fmt)];
    params.set('cam', vals.join(','));
  }

  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?${params.toString()}`;
}
