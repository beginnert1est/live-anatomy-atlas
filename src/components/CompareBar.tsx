import React from 'react';
import { X } from 'lucide-react';
import { BetaTag } from './BetaTag';
import { SLICE_AXES } from '../lib/crossSection';
import { SLICE_DIRECTIONS, type SliceExtent } from './SliceControls';
import type { SliceState } from '../types/anatomy';

export type ComparePane = 'both' | 'model' | 'ct';

interface CompareBarProps {
  slice: SliceState;
  extent: SliceExtent | null;
  /** Which picture a phone shows; wider screens always show both. */
  pane: ComparePane;
  onChangePane: (pane: ComparePane) => void;
  onChange: (next: SliceState | null) => void;
}

/** One set of slice controls for the model and the scan beside it. */
export const CompareBar: React.FC<CompareBarProps> = ({ slice, extent, pane, onChangePane, onChange }) => {
  const direction = SLICE_DIRECTIONS.find((d) => d.id === slice.axis)!;
  const axis = SLICE_AXES[slice.axis].normal;
  const min = extent?.min[axis] ?? 0;
  const max = extent?.max[axis] ?? 1;
  const value = Math.min(max, Math.max(min, slice.position ?? extent?.start[axis] ?? min));
  const group = 'inline-flex shrink-0 rounded-md border border-atlas-border p-0.5';
  const choice = (isOn: boolean, onColour = 'bg-atlas-ink text-atlas-panel') =>
    `rounded px-2 py-1.5 md:py-1 font-medium transition-colors ${isOn ? onColour : 'text-atlas-muted hover:text-atlas-ink'}`;

  return (
    <div
      role="group"
      aria-label="Cross-section with CT"
      className="relative z-20 shrink-0 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-atlas-border bg-atlas-panel px-2.5 py-1.5 text-xs"
    >
      <div role="group" aria-label="View" className={group}>
        <button type="button" onClick={() => onChange({ ...slice, flat: false, ct: false })} className={choice(false)}>
          3D
        </button>
        <button type="button" onClick={() => onChange({ ...slice, ct: false })} className={choice(false)}>
          Slice
        </button>
        <button type="button" aria-pressed className={choice(true, 'bg-atlas-ochreLink text-white')}>
          CT
          <BetaTag isOn />
        </button>
      </div>
      <div role="group" aria-label="Pictures" className={`${group} md:hidden`}>
        {(
          [
            ['model', 'Model'],
            ['ct', 'Scan'],
            ['both', 'Both'],
          ] as Array<[ComparePane, string]>
        ).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={pane === id} onClick={() => onChangePane(id)} className={choice(pane === id)}>
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange(null)}
        title="Close cross-section"
        aria-label="Close cross-section"
        className="ml-auto md:order-last md:ml-0 inline-flex items-center rounded border border-atlas-border p-1.5 text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre"
      >
        <X className="w-3.5 h-3.5" />
      </button>
      <div role="group" aria-label="Direction" className={group}>
        {SLICE_DIRECTIONS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === slice.axis}
            onClick={() => d.id !== slice.axis && onChange({ ...slice, axis: d.id, position: null })}
            className={choice(d.id === slice.axis)}
          >
            {d.label}
          </button>
        ))}
      </div>
      <div className="flex min-w-[8rem] flex-1 items-center gap-2 text-atlas-muted">
        <span>{direction.low}</span>
        <input
          type="range"
          aria-label={`${direction.label} slice position`}
          min={min}
          max={max}
          step={0.001}
          value={value}
          disabled={!extent}
          onChange={(e) => onChange({ ...slice, position: Number(e.target.value) })}
          className="w-full min-w-0 h-1.5 accent-atlas-ochre cursor-pointer"
        />
        <span>{direction.high}</span>
      </div>
    </div>
  );
};
