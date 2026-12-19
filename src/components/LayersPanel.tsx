import React, { useMemo, useState } from 'react';
import { ChevronDown, Eye, EyeOff, MapPin, RotateCcw, Search, Scissors, Undo2, X } from 'lucide-react';
import { getLayerCountsForScope, searchStructures } from '../lib/anatomyGraph';
import { getLimbView, keepSide } from '../lib/limbViews';
import { LIMB_SIDES, REGION_OPTIONS, type LayerId, type ViewScope } from '../types/anatomy';

interface LayersPanelProps {
  scope: ViewScope;
  visibleLayers: Record<LayerId, boolean>;
  layerOpacity: Record<LayerId, number>;
  showAttachments: boolean;
  sliceOn: boolean;
  /** Cross-sections would give away quiz answers' positions, so they are off there */
  sliceAvailable: boolean;
  hiddenCount: number;
  isolated: boolean;
  canUndo: boolean;
  onChangeScope: (scope: ViewScope) => void;
  onToggleLayer: (layer: LayerId) => void;
  onChangeOpacity: (layer: LayerId, value: number) => void;
  onToggleAttachments: () => void;
  onToggleSlice: () => void;
  onSelectSearchResult: (kind: 'record' | 'mesh', id: string) => void;
  onUndo: () => void;
  onResetAll: () => void;
}

const LAYER_META: Array<{ id: LayerId; label: string; dotColor: string }> = [
  { id: 'bones', label: 'Bones', dotColor: '#C8BA9D' },
  { id: 'ligaments', label: 'Ligaments & joints', dotColor: '#ABA08A' },
  { id: 'cartilage', label: 'Cartilage', dotColor: '#9DBAC6' },
  { id: 'muscles', label: 'Muscles', dotColor: '#B05B5C' },
  { id: 'arteries', label: 'Arteries', dotColor: '#C53644' },
  { id: 'veins', label: 'Veins', dotColor: '#2F65AA' },
  { id: 'nerves', label: 'Nerves', dotColor: '#C98508' },
  { id: 'lymphatics', label: 'Lymphatics', dotColor: '#5C8D5A' },
  { id: 'organs', label: 'Organs', dotColor: '#A77266' },
];

export const LayersPanel: React.FC<LayersPanelProps> = ({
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
  onSelectSearchResult,
  onUndo,
  onResetAll,
}) => {
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchStructures(query), [query]);

  const layerCounts = useMemo(() => getLayerCountsForScope(scope), [scope]);
  const limbView = getLimbView(scope);
  const menuValue = limbView ? limbView.limb.scopes[limbView.limb.defaultSide] : scope;
  const getLayerCount = (id: LayerId) => layerCounts[id] ?? 0;

  const totalParts = useMemo(
    () => Object.values(layerCounts).reduce((acc, n) => acc + n, 0),
    [layerCounts]
  );

  return (
    <div className="space-y-3.5">
      {/* Region View Dropdown */}
      <div className="space-y-1.5">
        <label
          htmlFor="region-view-select"
          className="block text-xs uppercase tracking-wider font-medium text-atlas-muted"
        >
          Region view
        </label>
        <div className="relative">
          <select
            id="region-view-select"
            value={menuValue}
            onChange={(e) => onChangeScope(keepSide(e.target.value as ViewScope, scope))}
            style={{ WebkitAppearance: 'none', appearance: 'none' }}
            className="w-full appearance-none rounded-md border border-atlas-border bg-atlas-panel pl-2.5 pr-8 py-1.5 text-xs font-medium text-atlas-ink hover:border-atlas-ochre cursor-pointer transition-colors"
          >
            {REGION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-atlas-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
        {limbView && (
          <div
            role="group"
            aria-label={`${limbView.limb.label} side`}
            className="grid grid-cols-3 gap-0.5 rounded-md border border-atlas-border bg-atlas-panel p-0.5"
          >
            {LIMB_SIDES.map((side) => {
              const active = side === limbView.side;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => onChangeScope(limbView.limb.scopes[side])}
                  aria-pressed={active}
                  className={`rounded px-2 py-1.5 text-xs font-medium capitalize transition-colors ${
                    active
                      ? 'bg-atlas-ink text-atlas-panel'
                      : 'text-atlas-muted hover:text-atlas-ink'
                  }`}
                >
                  {side}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Search box */}
      <div className="relative">
        <label htmlFor="anatomy-search" className="sr-only">
          Search structures by English name, Latin name, or abbreviation
        </label>
        <Search className="w-3.5 h-3.5 text-atlas-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="anatomy-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search (e.g. biceps, PIN, scaphoid)…"
          className="w-full rounded-md border border-atlas-border bg-atlas-panel pl-8 pr-7 py-1.5 text-xs text-atlas-ink placeholder:text-atlas-muted/80"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-atlas-muted hover:text-atlas-ink"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {results.length > 0 && (
          <ul className="absolute z-30 left-0 right-0 mt-1 max-h-64 overflow-y-auto rounded-md border border-atlas-border bg-atlas-panel shadow-md divide-y divide-atlas-border/60">
            {results.map((r) => (
              <li key={`${r.kind}-${r.id}`}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSearchResult(r.kind, r.id);
                    setQuery('');
                  }}
                  className="w-full text-left px-2.5 py-2 hover:bg-atlas-panelSoft transition-colors"
                >
                  <div className="text-xs font-medium text-atlas-ink">{r.label}</div>
                  <div className="text-xs text-atlas-muted">{r.sublabel}</div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Muscle Attachment Sites toggle */}
      <button
        type="button"
        onClick={onToggleAttachments}
        aria-pressed={showAttachments}
        className={`w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
          showAttachments
            ? 'border-atlas-ochre bg-amber-50/70 text-atlas-ink'
            : 'border-atlas-border bg-atlas-panel text-atlas-ink hover:border-atlas-ochre'
        }`}
      >
        <span className="flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-atlas-ochre shrink-0" />
          <span>Bone attachments</span>
        </span>
        <span className="font-mono text-xs text-atlas-muted">
          {showAttachments ? 'ON' : 'OFF'}
        </span>
      </button>

      {sliceAvailable && (
        <button
          type="button"
          onClick={onToggleSlice}
          aria-pressed={sliceOn}
          className={`w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
            sliceOn
              ? 'border-atlas-ochre bg-amber-50/70 text-atlas-ink'
              : 'border-atlas-border bg-atlas-panel text-atlas-ink hover:border-atlas-ochre'
          }`}
        >
          <span className="flex items-center gap-2">
            <Scissors className="w-3.5 h-3.5 text-atlas-ochre shrink-0" />
            <span>Cross-section</span>
          </span>
          <span className="font-mono text-xs text-atlas-muted">{sliceOn ? 'ON' : 'OFF'}</span>
        </button>
      )}

      {/* Anatomical Layers & Opacity */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider font-medium text-atlas-muted">
            Layers
          </span>
          <span className="text-xs font-mono text-atlas-muted">
            {totalParts.toLocaleString()} parts
          </span>
        </div>

        <div className="space-y-1.5">
          {LAYER_META.map(({ id, label, dotColor }) => {
            const count = getLayerCount(id);
            if (count === 0) return null;
            const on = visibleLayers[id];
            const op = layerOpacity[id];

            return (
              <div
                key={id}
                className="rounded-md border border-atlas-border/80 bg-atlas-panel px-2.5 py-1.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleLayer(id)}
                    aria-pressed={on}
                    className="flex items-center gap-2 text-xs font-medium text-atlas-ink hover:text-atlas-ochreLink min-w-0"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: dotColor, opacity: on ? 1 : 0.3 }}
                    />
                    <span className={`truncate ${on ? '' : 'line-through text-atlas-muted'}`}>
                      {label}
                    </span>
                    <span className="text-xs font-mono text-atlas-muted shrink-0">({count})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLayer(id)}
                    aria-label={`${on ? 'Hide' : 'Show'} ${label}`}
                    className="text-atlas-muted hover:text-atlas-ink p-0.5 shrink-0"
                  >
                    {on ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {on && (
                  <div className="flex items-center gap-2">
                    <label htmlFor={`opacity-${id}`} className="sr-only">
                      {label} opacity
                    </label>
                    <input
                      id={`opacity-${id}`}
                      type="range"
                      min={15}
                      max={100}
                      value={Math.round(op * 100)}
                      onChange={(e) => onChangeOpacity(id, Number(e.target.value) / 100)}
                      className="w-full h-1.5 accent-atlas-ochre cursor-pointer"
                    />
                    <span className="text-xs font-mono text-atlas-muted w-8 text-right">
                      {Math.round(op * 100)}%
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Undo / Reset */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-atlas-border bg-atlas-panel px-2.5 py-1.5 text-xs font-medium text-atlas-ink disabled:opacity-40 hover:border-atlas-ochre"
        >
          <Undo2 className="w-3.5 h-3.5" />
          Undo
        </button>
        <button
          type="button"
          onClick={onResetAll}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-atlas-border bg-atlas-panel px-2.5 py-1.5 text-xs font-medium text-atlas-ink hover:border-atlas-ochre"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset{hiddenCount > 0 || isolated ? ' *' : ''}
        </button>
      </div>

      {/* Controls & keyboard shortcuts (below layers) */}
      <div className="rounded-md border border-atlas-border/80 bg-atlas-panel p-2.5 space-y-1.5 text-xs">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-atlas-muted">
          Controls &amp; shortcuts
        </div>
        <div className="space-y-1 text-atlas-muted">
          <div className="flex items-center justify-between gap-1.5">
            <span>Rotate 3D</span>
            <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-[11px] text-atlas-ink">
              ←↑↓→
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span>Move around</span>
            <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-[11px] text-atlas-ink">
              WASD
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span>Zoom in / out</span>
            <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-[11px] text-atlas-ink">
              Q / E
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span>Select several</span>
            <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-[11px] text-atlas-ink">
              Shift+click
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span>Hide · Undo</span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-[11px] text-atlas-ink">
                H
              </kbd>
              <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-[11px] text-atlas-ink">
                U
              </kbd>
            </span>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span>Views · Clear</span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1 py-0.5 font-mono text-[11px] text-atlas-ink">
                1–4
              </kbd>
              <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1 py-0.5 font-mono text-[11px] text-atlas-ink">
                Esc
              </kbd>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
