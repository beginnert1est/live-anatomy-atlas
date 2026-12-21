import React from 'react';
import { X } from 'lucide-react';
import { SLICE_AXES } from '../lib/sliceAxes';
import { BetaTag } from './BetaTag';
import { BodyMap } from './BodyMap';
import type { SliceAxis, SliceState } from '../types/anatomy';

/** Extent of the region being viewed, in metres along x, y and z. */
export interface SliceExtent {
  min: [number, number, number];
  max: [number, number, number];
  /** Where a new slice starts on each axis. */
  start: [number, number, number];
}

export const SLICE_DIRECTIONS: Array<{ id: SliceAxis; label: string; low: string; high: string }> = [
  { id: 'axial', label: 'Axial', low: 'Lower', high: 'Upper' },
  { id: 'coronal', label: 'Coronal', low: 'Back', high: 'Front' },
  { id: 'sagittal', label: 'Sagittal', low: 'Right', high: 'Left' },
];

interface SliceControlsProps {
  slice: SliceState;
  extent: SliceExtent | null;
  /** Vertebra the slice passes through, or null where that means nothing, such as in a hand. */
  level: string | null;
  onChange: (next: SliceState) => void;
  onFaceSlice: () => void;
  onClose: () => void;
}

/** Floats over the 3D view, so the cut stays in sight while it is moved, on phones too. */
export const SliceControls: React.FC<SliceControlsProps> = ({
  slice,
  extent,
  level,
  onChange,
  onFaceSlice,
  onClose,
}) => {
  const direction = SLICE_DIRECTIONS.find((d) => d.id === slice.axis)!;
  const axis = SLICE_AXES[slice.axis].normal;
  const min = extent?.min[axis] ?? 0;
  const max = extent?.max[axis] ?? 1;
  const value = Math.min(max, Math.max(min, slice.position ?? extent?.start[axis] ?? min));
  const button =
    'slice-button inline-flex items-center justify-center whitespace-nowrap rounded border border-atlas-border px-1.5 py-1.5 font-medium text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre';
  const choice = (isOn: boolean, onColour = 'bg-atlas-ink text-atlas-panel') =>
    `slice-direction rounded py-1 font-medium transition-colors ${
      isOn ? onColour : 'text-atlas-muted hover:text-atlas-ink'
    }`;
  const moveTo = (position: number) => onChange({ ...slice, position });

  // Wide views give the map its own corner; narrow ones put it in the box (see index.css)
  return (
    <div role="group" aria-label="Cross-section" className="slice-controls text-xs">
      <div className="slice-map">
        <BodyMap axis={slice.axis} position={value} extent={extent} onMove={moveTo} className="block w-full" />
        {level !== null && (
          <div data-slice-level className="mt-0.5 h-4 whitespace-nowrap text-center text-[11px] leading-4 font-medium capitalize">
            {level}
          </div>
        )}
      </div>
      <div className="slice-bar">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div role="group" aria-label="View" className="inline-flex rounded-md border border-atlas-border p-0.5">
            {[false, true].map((flat) => (
              <button
                key={String(flat)}
                type="button"
                aria-pressed={slice.flat === flat}
                title={flat ? 'Show only the slice, as on a scan' : 'Show the slice in the body'}
                onClick={() => slice.flat !== flat && onChange({ ...slice, flat, flipped: false })}
                className={choice(slice.flat === flat, 'bg-atlas-ochreLink text-white')}
              >
                {flat ? 'Slice' : '3D'}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={false}
              title="Compare with a real CT scan"
              onClick={() => onChange({ ...slice, flat: true, thick: false, flipped: false, ct: true })}
              className={choice(false)}
            >
              CT
              <BetaTag />
            </button>
          </div>
          <div className="flex items-center gap-1">
            {slice.flat ? (
              <div role="group" aria-label="Thickness" className="inline-flex rounded-md border border-atlas-border p-0.5">
                {[false, true].map((thick) => (
                  <button
                    key={String(thick)}
                    type="button"
                    aria-pressed={slice.thick === thick}
                    title={thick ? 'Show 5 mm of the body' : 'Show a single cut'}
                    onClick={() => onChange({ ...slice, thick })}
                    className={choice(slice.thick === thick)}
                  >
                    {thick ? '5 mm' : 'Flat'}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onFaceSlice}
                  title="Look straight at the slice"
                  className={button}
                >
                  Re-orient
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...slice, flipped: !slice.flipped })}
                  aria-pressed={slice.flipped}
                  title="Show the other half, from the other side"
                  className={button}
                >
                  Flip
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Close cross-section"
              aria-label="Close cross-section"
              className={button}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div role="group" aria-label="Direction" className="slice-directions inline-flex rounded-md border border-atlas-border p-0.5">
          {SLICE_DIRECTIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === slice.axis}
              onClick={() => onChange({ ...slice, axis: d.id, position: null, flipped: false })}
              className={choice(d.id === slice.axis)}
            >
              {d.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-atlas-muted">
          <span>{direction.low}</span>
          <input
            type="range"
            aria-label={`${direction.label} slice position`}
            min={min}
            max={max}
            step={0.001}
            value={value}
            disabled={!extent}
            onChange={(e) => moveTo(Number(e.target.value))}
            className="w-full min-w-0 h-1.5 accent-atlas-ochre cursor-pointer"
          />
          <span>{direction.high}</span>
        </div>
      </div>
    </div>
  );
};
