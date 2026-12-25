import React, { useMemo, useState } from 'react';
import { ChevronDown, MapPin, RotateCcw, Scissors, Undo2 } from 'lucide-react';
import { getLayerCountsForScope } from '../lib/anatomyGraph';
import { LAYER_COLORS } from '../data/layerColors';
import { getMrcsStarters } from '../data/mrcsStarters';
import { getLimbView, keepSide } from '../lib/limbViews';
import { LIMB_SIDES, REGION_OPTIONS, type LayerId, type ViewScope } from '../types/anatomy';
import { BodySwitch } from './BodySwitch';
import { LAYER_META, type LayersPanelProps } from './LayersPanel';

interface PhoneLayersPanelProps extends LayersPanelProps {
  onSelectStructure: (structureId: string) => void;
  onBrowseAll: () => void;
}

/** Names short enough for five switches to share a row on a phone. */
const SHORT_LABELS: Partial<Record<LayerId, string>> = { ligaments: 'Joints', lymphatics: 'Lymph' };

const control =
  'h-9 inline-flex items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition-colors disabled:opacity-40';
const plain = 'border-atlas-border bg-atlas-panel text-atlas-ink';
const toggle = (on: boolean) => `${control} px-2.5 ${on ? 'border-atlas-ochre bg-amber-50 text-atlas-ink' : plain}`;

/** The layer controls in the phone's bottom panel, small enough to use without scrolling. */
export const PhoneLayersPanel: React.FC<PhoneLayersPanelProps> = ({
  scope,
  visibleLayers,
  layerOpacity,
  showAttachments,
  sliceOn,
  sliceAvailable,
  hiddenCount,
  isolated,
  canUndo,
  onChangeScope,
  onToggleLayer,
  onChangeOpacity,
  onToggleAttachments,
  onToggleSlice,
  onUndo,
  onResetAll,
  onSwitchBody,
  onSelectStructure,
  onBrowseAll,
}) => {
  const [lastTouched, setLastTouched] = useState<LayerId>('muscles');
  const layers = useMemo(() => {
    const counts = getLayerCountsForScope(scope);
    return LAYER_META.filter(({ id }) => (counts[id] ?? 0) > 0);
  }, [scope]);
  const limbView = getLimbView(scope);
  const perRow = layers.length > 5 ? Math.ceil(layers.length / 2) : layers.length;
  const rows = [layers.slice(0, perRow), layers.slice(perRow)].filter((row) => row.length > 0);
  // One slider serves every layer: the one last touched, if this region has it
  const current = layers.find(({ id }) => id === lastTouched) ?? layers[0];
  const percent = current ? Math.round(layerOpacity[current.id] * 100) : 100;

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5">
        <BodySwitch disabled={!sliceAvailable} onSwitch={onSwitchBody} icons className="shrink-0" />
        <div className="relative flex-1 min-w-0">
          <select
            aria-label="Region view"
            value={limbView ? limbView.limb.scopes[limbView.limb.defaultSide] : scope}
            onChange={(e) => onChangeScope(keepSide(e.target.value as ViewScope, scope))}
            className="w-full h-9 truncate rounded-md border border-atlas-border bg-atlas-panel pl-2 pr-6 text-xs font-medium text-atlas-ink"
          >
            {REGION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-atlas-muted pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2" />
        </div>
        {sliceAvailable && (
          <button type="button" onClick={onToggleSlice} aria-pressed={sliceOn} aria-label="Cross-section" className={toggle(sliceOn)}>
            <Scissors className="hidden max-[374px]:block w-3.5 h-3.5 text-atlas-ochre" />
            <span className="max-[374px]:hidden">Slice</span>
          </button>
        )}
        <button
          type="button"
          onClick={onToggleAttachments}
          aria-pressed={showAttachments}
          aria-label="Bone attachments"
          className={toggle(showAttachments)}
        >
          <MapPin className="hidden max-[424px]:block w-3.5 h-3.5 text-atlas-ochre" />
          <span className="max-[424px]:hidden">Attachments</span>
        </button>
      </div>

      {limbView && (
        <div
          role="group"
          aria-label={`${limbView.limb.label} side`}
          className="grid grid-cols-3 gap-0.5 rounded-md border border-atlas-border p-0.5"
        >
          {LIMB_SIDES.map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => onChangeScope(limbView.limb.scopes[side])}
              aria-pressed={side === limbView.side}
              className={`rounded py-1.5 text-xs font-medium capitalize ${
                side === limbView.side ? 'bg-atlas-ink text-atlas-panel' : 'text-atlas-muted'
              }`}
            >
              {side}
            </button>
          ))}
        </div>
      )}

      <div role="group" aria-label="Layers" className="space-y-1">
        {rows.map((row) => (
          <div key={row[0].id} className="flex flex-wrap gap-1">
            {row.map(({ id, label }) => {
              const on = visibleLayers[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onToggleLayer(id);
                    setLastTouched(id);
                  }}
                  aria-pressed={on}
                  aria-label={label}
                  className={`flex-auto h-9 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-1 text-[clamp(10px,3.1vw,12px)] font-medium ${
                    on ? plain : 'border-atlas-border/60 bg-atlas-panelSoft text-atlas-muted line-through'
                  }`}
                >
                  <span
                    className="w-2 h-2 shrink-0 rounded-full"
                    style={{ backgroundColor: LAYER_COLORS[id], opacity: on ? 1 : 0.3 }}
                  />
                  {SHORT_LABELS[id] ?? label}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {current && (
        <div className="flex items-center gap-2 text-xs text-atlas-muted">
          <div className="relative shrink-0">
            <select
              aria-label="Layer to fade"
              value={current.id}
              onChange={(e) => setLastTouched(e.target.value as LayerId)}
              className="h-9 bg-transparent pr-4 font-medium text-atlas-ink"
            >
              {layers.map(({ id, label }) => (
                <option key={id} value={id}>
                  {SHORT_LABELS[id] ?? label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 pointer-events-none absolute right-0 top-1/2 -translate-y-1/2" />
          </div>
          <input
            type="range"
            aria-label={`${current.label} opacity`}
            min={15}
            max={100}
            value={percent}
            disabled={!visibleLayers[current.id]}
            onChange={(e) => onChangeOpacity(current.id, Number(e.target.value) / 100)}
            className="flex-1 min-w-0 h-1.5 accent-atlas-ochre disabled:opacity-40"
          />
          <span className="w-9 text-right font-mono">{percent}%</span>
          <button type="button" onClick={onUndo} disabled={!canUndo} aria-label="Undo hide" className={`${control} ${plain} w-9`}>
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onResetAll} aria-label="Reset view" className={`${control} ${plain} relative w-9`}>
            <RotateCcw className="w-3.5 h-3.5" />
            {(hiddenCount > 0 || isolated) && (
              <span className="absolute right-1 top-1 w-1.5 h-1.5 rounded-full bg-atlas-ochre" />
            )}
          </button>
        </div>
      )}

      <div role="group" aria-label="MRCS starting points" className="flex items-center gap-2">
        <span className="shrink-0 text-xs font-semibold text-atlas-ochreLink">MRCS</span>
        <div key={scope} className="phone-chip-row -mr-3.5 flex min-w-0 gap-1.5 overflow-x-auto pr-3.5">
          {getMrcsStarters(scope).map(([id, label]) => (
            <button key={id} type="button" onClick={() => onSelectStructure(id)} className={`${control} ${plain} shrink-0 px-2.5`}>
              {label}
            </button>
          ))}
          <button type="button" onClick={onBrowseAll} className={`${control} shrink-0 border-atlas-border px-2.5 text-atlas-ochreLink`}>
            Browse all
          </button>
        </div>
      </div>
    </div>
  );
};
