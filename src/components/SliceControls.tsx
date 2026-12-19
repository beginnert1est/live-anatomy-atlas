import React from 'react';
import { FlipHorizontal2, ScanLine, X } from 'lucide-react';
import { SLICE_AXES } from '../lib/crossSection';
import { BodyMap } from './BodyMap';
import type { SliceAxis, SliceState } from '../types/anatomy';

/** Extent of the region being viewed, in metres along x, y and z. */
export interface SliceExtent {
  min: [number, number, number];
  max: [number, number, number];
  /** Where a new slice starts on each axis. */
  start: [number, number, number];
}

const DIRECTIONS: Array<{ id: SliceAxis; label: string; low: string; high: string }> = [
  { id: 'axial', label: 'Axial', low: 'Lower', high: 'Upper' },
  { id: 'coronal', label: 'Coronal', low: 'Back', high: 'Front' },
  { id: 'sagittal', label: 'Sagittal', low: 'Right', high: 'Left' },
];

interface SliceControlsProps {
  slice: SliceState;
  extent: SliceExtent | null;
  onChange: (next: SliceState) => void;
  onFaceSlice: () => void;
  onClose: () => void;
}

/** Floats over the 3D view, so the cut stays in sight while it is moved, on phones too. */
export const SliceControls: React.FC<SliceControlsProps> = ({
  slice,
  extent,
  onChange,
  onFaceSlice,
  onClose,
}) => {
  const direction = DIRECTIONS.find((d) => d.id === slice.axis)!;
  const axis = SLICE_AXES[slice.axis].normal;
  const min = extent?.min[axis] ?? 0;
  const max = extent?.max[axis] ?? 1;
  const value = Math.min(max, Math.max(min, slice.position ?? extent?.start[axis] ?? min));
  const button =
    'inline-flex items-center justify-center rounded border border-atlas-border px-1.5 py-1.5 font-medium text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre';
  const moveTo = (position: number) => onChange({ ...slice, position });

  // Wide views give the map its own corner; narrow ones put it in the box (see index.css)
  return (
    <div role="group" aria-label="Cross-section" className="slice-controls text-xs">
      <div className="slice-map">
        <BodyMap axis={slice.axis} position={value} extent={extent} onMove={moveTo} className="block w-full" />
      </div>
      <div className="slice-bar">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="slice-directions inline-flex rounded-md border border-atlas-border p-0.5">
            {DIRECTIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={d.id === slice.axis}
                onClick={() => onChange({ axis: d.id, position: null, flipped: false })}
                className={`slice-direction rounded py-1 font-medium transition-colors ${
                  d.id === slice.axis
                    ? 'bg-atlas-ink text-atlas-panel'
                    : 'text-atlas-muted hover:text-atlas-ink'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onFaceSlice}
              title="Look straight at the slice"
              aria-label="Look straight at the slice"
              className={button}
            >
              <ScanLine className="slice-icon w-3.5 h-3.5" />
              <span className="slice-word leading-[14px]">Face</span>
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...slice, flipped: !slice.flipped })}
              aria-pressed={slice.flipped}
              title="Show the other half"
              aria-label="Show the other half"
              className={button}
            >
              <FlipHorizontal2 className="slice-icon w-3.5 h-3.5" />
              <span className="slice-word leading-[14px]">Flip</span>
            </button>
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
