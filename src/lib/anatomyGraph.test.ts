import { describe, expect, it } from 'vitest';
import type { ViewScope } from '../types/anatomy';
import {
  areMeshesWithin,
  getMeshesForBase,
  getScopeForRecord,
  getShownMeshes,
  getStructureById,
  getStructureForMesh,
  isMeshInScope,
  MANIFEST,
  resolveHighlights,
  SHOWN_WHEN_SELECTED,
} from './anatomyGraph';

const partsIn = (scope: ViewScope) => MANIFEST.structures.filter((m) => isMeshInScope(m.originalName, scope));

describe('region parts', () => {
  it.each([
    ['left-hand', 'right-hand', 'both-hands'],
    ['left-knee', 'right-knee', 'both-knees'],
    ['left-foot', 'right-foot', 'both-feet'],
  ] as const)('%s and %s show the same parts', (left, right, both) => {
    const names = (scope: ViewScope) => partsIn(scope).map((m) => m.baseName).sort();
    expect(names(left).length).toBeGreaterThan(0);
    expect(names(right)).toEqual(names(left));
    expect(partsIn(right).every((m) => m.side === 'right')).toBe(true);
    expect(partsIn(both)).toHaveLength(names(left).length * 2);
  });

  it.each(['Median nerve', 'Palmar branch of ulnar nerve'])('show the %s in Hand, as a part that passes through', (name) => {
    expect(isMeshInScope(`${name}.l`, 'left-hand')).toBe(true);
    expect(isMeshInScope(`${name}.r`, 'right-hand')).toBe(true);
    expect(areMeshesWithin([name], 'left-hand')).toBe(false);
  });

  it('keep the knee on show when picking a knee structure', () => {
    const acl = getStructureById('anterior-cruciate-ligament')!;
    expect(getScopeForRecord(acl, 'right-knee')).toBe('right-knee');
    expect(getScopeForRecord(acl, 'thorax')).toBe('lower-limbs');
  });
});

describe('popliteal fossa', () => {
  const fossa = getStructureById('popliteal-fossa')!;

  it('lights up its contents and borders, all of them shown in Knee', () => {
    const lit = resolveHighlights('popliteal-fossa', null);
    expect([...lit.primaryMeshBases]).toEqual(fossa.contents);
    expect([...lit.relatedMeshBases]).toEqual(fossa.borders);
    expect(getShownMeshes(fossa).every((base) => isMeshInScope(`${base}.l`, 'left-knee'))).toBe(true);
    expect(getShownMeshes(fossa).every((base) => isMeshInScope(`${base}.r`, 'right-knee'))).toBe(true);
  });

  it('leaves its parts to their own records', () => {
    expect(getStructureForMesh('Popliteal artery.l')?.id).toBe('popliteal-artery');
    expect(getStructureForMesh('Semimembranosus muscle.l')?.id).toBe('semimembranosus');
  });

  it('opens in Knee or Lower limb, not in Foot, which its borders reach', () => {
    expect(getScopeForRecord(fossa, 'right-knee')).toBe('right-knee');
    expect(getScopeForRecord(fossa, 'left-foot')).not.toBe('left-foot');
  });
});

describe('structures built for the atlas', () => {
  it.each([
    ['Recurrent laryngeal nerve.l', 'recurrent-laryngeal-nerve'],
    ['Thoracic duct', 'thoracic-duct'],
    ['Right lymphatic duct', 'right-lymphatic-duct'],
    ['Right subclavian trunk', 'right-lymph-trunks'],
    ['Anterior branch of recurrent laryngeal nerve.r', 'recurrent-laryngeal-nerve'],
    ['Vestibular fold.l', 'vestibular-folds'],
    ['Vestibular ligament.r', 'vestibular-ligament'],
    ['Cricopharyngeal ligament', 'cricopharyngeal-ligament'],
    ['Lower third molar tooth.r', 'third-molars'],
    ['A2 pulley of fingers of hand.l', 'finger-pulleys'],
    ['A2 pulley of thumb.l', 'thumb-pulleys'],
    ['Palmar aponeurosis.r', 'palmar-aponeurosis'],
    ['Thenar fascia.l', 'thenar-hypothenar-fasciae'],
    ['Hypothenar fascia.r', 'thenar-hypothenar-fasciae'],
    ['Common flexor tendon sheath.l', 'ulnar-bursa'],
    ['Superior fibular retinaculum.l', 'fibular-retinacula'],
    ['Inferior fibular retinaculum.r', 'fibular-retinacula'],
    ['Inferior extensor retinaculum of ankle.l', 'extensor-retinacula-ankle'],
    ['Tendon sheaths of toes.r', 'toe-tendon-sheaths'],
    ['Cystic duct', 'cystic-duct'],
    ['Left hepatic duct', 'hepatic-ducts'],
    ['Left hepatic artery', 'hepatic-artery'],
    ['Cystic artery', 'cystic-artery'],
    ['Bile duct', 'bile-duct'],
    ['Rectum', 'rectum'],
    ['Sigmoid colon', 'colon'],
    ['Pericardium', 'pericardium'],
    ['Anterior leaflet of left atrioventricular valve', 'mitral-valve'],
    ['Anterior leaflet of right atrioventricular valve', 'tricuspid-valve'],
    ['Conus elasticus', 'conus-elasticus'],
  ])('%s opens its own facts', (mesh, id) => {
    expect(getStructureForMesh(mesh)?.id).toBe(id);
  });

  it('hides the parts that would cover others until they are selected', () => {
    for (const base of SHOWN_WHEN_SELECTED) expect(getMeshesForBase(base).length).toBeGreaterThan(0);
    expect(SHOWN_WHEN_SELECTED).toContain('Thenar fascia');
    expect(SHOWN_WHEN_SELECTED).not.toContain('Palmar aponeurosis');
  });

  it('light the recurrent laryngeal nerve for posterior cricoarytenoid', () => {
    expect([...resolveHighlights('posterior-cricoarytenoid', null).relatedMeshBases]).toContain('Recurrent laryngeal nerve');
  });
});
