import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { LAYER_COLORS } from '../data/layerColors';
import { getMeshInfo } from '../lib/anatomyGraph';
import {
  CT_AXIS,
  CT_WINDOWS,
  cutCt,
  findCtLabels,
  traceOutlines,
  windowTable,
  type CtLabel,
  type CtScan,
  type CtWindow,
} from '../lib/ctScan';
import { levelCaption, levelRange } from '../lib/spineLevels';
import type { SliceAxis } from '../types/anatomy';

type OutlineMode = 'selected' | 'all' | 'none';

interface CtPaneProps {
  scan: CtScan | null;
  failed: boolean;
  onRetry: () => void;
  axis: SliceAxis;
  /** Scan slice to show; may lie beyond either end of the scan. */
  index: number;
  selectedMeshes: Set<string>;
  selectedName: string | null;
  hoveredMesh: string | null;
  onPick: (label: CtLabel, additive: boolean) => void;
  onHover: (mesh: string | null) => void;
  /** Moves both pictures to the level of a scan slice. */
  onGoTo: (index: number) => void;
  /** Scrolling over the scan, in pixels. */
  onScroll: (pixels: number) => void;
  /** Why the region is not on the scan at this level, and where to go instead. */
  missing?: string;
  goToLabel?: string;
  onGoToCovered: () => void;
  className?: string;
}

const SELECTED = '#F2A33A';
const SIDES: Record<SliceAxis, [string, string]> = { axial: ['R', 'L'], coronal: ['R', 'L'], sagittal: ['A', 'P'] };

export const CtPane: React.FC<CtPaneProps> = ({
  scan,
  failed,
  onRetry,
  axis,
  index,
  selectedMeshes,
  selectedName,
  hoveredMesh,
  onPick,
  onHover,
  onGoTo,
  onScroll,
  missing = 'This scan runs from the top of the head to mid-thigh.',
  goToLabel = 'Go to the abdomen',
  onGoToCovered,
  className = '',
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [ctWindow, setCtWindow] = useState<CtWindow>('soft');
  const [outlineMode, setOutlineMode] = useState<OutlineMode>('selected');
  const [pointed, setPointed] = useState<{ label: number; x: number; y: number } | null>(null);
  const pressed = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const box = boxRef.current!;
    const observer = new ResizeObserver(() => setSize({ width: box.clientWidth, height: box.clientHeight }));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const scrollRef = useRef(onScroll);
  scrollRef.current = onScroll;
  useEffect(() => {
    const box = boxRef.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      scrollRef.current(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1));
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => box.removeEventListener('wheel', onWheel);
  }, []);

  const count = scan ? scan.size[CT_AXIS[axis]] : 0;
  const isInside = index >= 0 && index < count;
  const slice = useMemo(() => (scan && isInside ? cutCt(scan, axis, index) : null), [scan, axis, index, isInside]);
  const outlines = useMemo(() => (slice ? traceOutlines(slice) : null), [slice]);
  const table = useMemo(() => (scan ? windowTable(scan, CT_WINDOWS[ctWindow]) : null), [scan, ctWindow]);
  const picture = useMemo(() => {
    if (!slice || !table) return null;
    const canvas = document.createElement('canvas');
    canvas.width = slice.width;
    canvas.height = slice.height;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(slice.width, slice.height);
    for (let i = 0, j = 0; i < slice.grey.length; i++, j += 4) {
      image.data[j] = image.data[j + 1] = image.data[j + 2] = table[slice.grey[i]];
      image.data[j + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }, [slice, table]);

  const selected = useMemo(
    () => (scan && selectedMeshes.size > 0 ? findCtLabels(scan, selectedMeshes) : []),
    [scan, selectedMeshes]
  );
  const hovered = useMemo(
    () => pointed?.label ?? (scan && hoveredMesh ? findCtLabels(scan, new Set([hoveredMesh]))[0] : undefined),
    [scan, pointed?.label, hoveredMesh]
  );
  const layerColours = useMemo(
    () =>
      scan?.labels.map((l) => {
        const layer = l?.parts[0] && getMeshInfo(l.parts[0].mesh)?.layer;
        return layer ? LAYER_COLORS[layer] : '#FFFFFF';
      }) ?? [],
    [scan]
  );

  // Clear of the labels above and below, and as large as the pane allows
  const top = 40;
  const bottom = size.height < 260 ? 26 : 44;
  const fit = slice
    ? Math.min((size.width - 36) / slice.width, (size.height - top - bottom) / slice.height)
    : 1;
  const scale = Math.max(fit, 0.1);
  const left = slice ? (size.width - slice.width * scale) / 2 : 0;
  const down = slice ? top + (size.height - top - bottom - slice.height * scale) / 2 : 0;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.width * ratio);
    canvas.height = Math.round(size.height * ratio);
    const context = canvas.getContext('2d')!;
    if (!picture || !outlines) return;
    context.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, down * ratio);
    context.imageSmoothingQuality = 'high';
    context.drawImage(picture, 0, 0);
    context.lineJoin = 'round';
    const draw = (label: number, colour: string, fill: number, width: number) => {
      const outline = outlines.get(label);
      if (!outline) return;
      context.fillStyle = context.strokeStyle = colour;
      context.globalAlpha = fill;
      if (fill > 0) context.fill(outline.path, 'evenodd');
      context.globalAlpha = 1;
      context.lineWidth = width / scale;
      context.stroke(outline.path);
    };
    if (outlineMode === 'all') for (const l of outlines.keys()) draw(l, layerColours[l - 1], 0.12, 1);
    if (outlineMode !== 'none') for (const l of selected) draw(l, SELECTED, 0.38, 1.75);
    if (hovered && !(outlineMode !== 'none' && selected.includes(hovered))) draw(hovered, '#FFFFFF', 0.1, 1.5);
  }, [picture, outlines, size, scale, left, down, selected, hovered, outlineMode, layerColours]);

  const labelAt = (e: React.PointerEvent): { label: number; x: number; y: number } | null => {
    if (!slice) return null;
    const box = boxRef.current!.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const column = Math.floor((x - left) / scale);
    const row = Math.floor((y - down) / scale);
    if (column < 0 || row < 0 || column >= slice.width || row >= slice.height) return null;
    const label = slice.label[row * slice.width + column];
    return label ? { label, x, y } : null;
  };

  const point = (at: typeof pointed) => {
    setPointed(at);
    if (at?.label !== pointed?.label) onHover((at && scan?.labels[at.label - 1]?.parts[0]?.mesh) ?? null);
  };

  const shown = selected.filter((l) => outlines?.has(l));
  const main = [...shown].sort((a, b) => outlines!.get(b)!.area - outlines!.get(a)!.area)[0];
  const mainOutline = main ? outlines!.get(main)! : null;
  const note = selected.map((l) => scan!.labels[l - 1]!.note).find(Boolean);
  const pointedLabel = pointed ? scan?.labels[pointed.label - 1] : null;

  // Where to look when the selected structure is at another level in this person
  const nearest = [...selected]
    .map((l) => scan!.labels[l - 1]!)
    .sort((a, b) => Math.abs(a.best[CT_AXIS[axis]] - index) - Math.abs(b.best[CT_AXIS[axis]] - index))[0];

  // Every outline shown is only an edge of the structure, so its fullest slice is worth offering
  const isSliver =
    shown.length > 0 &&
    shown.every((l) => outlines!.get(l)!.area < 0.35 * scan!.labels[l - 1]!.area[CT_AXIS[axis]]);

  const hasMessage = isSliver || (selectedName !== null && shown.length === 0);
  // Small phone panes have room for one line below the scan
  const isSmall = size.height < 260;
  const level = (scan && axis === 'axial' && isInside && scan.level[index]) || '';
  const elsewhere =
    level && nearest ? levelRange(scan!.level[nearest.hi[2]] ?? '', scan!.level[nearest.lo[2]] ?? '', level) : '';
  const select =
    'rounded border border-white/25 bg-black/70 py-1 pl-1.5 pr-1 text-[11px] text-[#EDE7DA] hover:border-white/60';

  return (
    <section
      ref={boxRef}
      aria-label="CT scan"
      className={`relative min-h-0 min-w-0 flex-1 overflow-hidden bg-black text-xs text-[#EDE7DA] select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`CT slice${level ? ` at about ${level === 'sacrum' ? 'the sacrum' : level}` : ''}`}
        className={`absolute inset-0 h-full w-full ${pointedLabel?.parts.length ? 'cursor-pointer' : ''}`}
        onPointerDown={(e) => {
          pressed.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => e.pointerType === 'mouse' && point(labelAt(e))}
        onPointerLeave={() => point(null)}
        onPointerUp={(e) => {
          const from = pressed.current;
          pressed.current = null;
          if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 7) return;
          const label = labelAt(e)?.label;
          const picked = label ? scan?.labels[label - 1] : null;
          if (picked?.parts.length) onPick(picked, e.shiftKey);
        }}
      />

      <div className="pointer-events-none absolute left-2.5 top-2.5 font-medium">
        Real CT<span className="font-normal">{levelCaption(level)}</span>
      </div>

      {scan && (
        <div className="absolute right-2 top-1.5 flex gap-1.5">
          <select
            aria-label="Scan contrast"
            value={ctWindow}
            onChange={(e) => setCtWindow(e.target.value as CtWindow)}
            className={select}
          >
            {Object.entries(CT_WINDOWS).map(([id, w]) => (
              <option key={id} value={id}>
                {w.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Outlines"
            value={outlineMode}
            onChange={(e) => setOutlineMode(e.target.value as OutlineMode)}
            className={select}
          >
            <option value="selected">Outline selected</option>
            <option value="all">Outline all</option>
            <option value="none">No outlines</option>
          </select>
        </div>
      )}

      {slice &&
        SIDES[axis].map((letter, i) => (
          <span
            key={letter}
            data-ct-side={letter}
            className={`pointer-events-none absolute top-1/2 text-sm font-medium ${i === 0 ? 'left-1.5' : 'right-1.5'}`}
          >
            {letter}
          </span>
        ))}

      {mainOutline && selectedName && outlineMode !== 'none' && (
        <div
          data-ct-tag
          className="pointer-events-none absolute max-w-[12rem] -translate-x-1/2 truncate rounded border border-[#F2A33A] bg-atlas-panel px-1.5 py-0.5 font-medium text-atlas-ink"
          style={{
            left: Math.min(size.width - 60, Math.max(60, left + ((mainOutline.box.left + mainOutline.box.right) / 2) * scale)),
            top: Math.min(size.height - 50, down + mainOutline.box.bottom * scale + 6),
          }}
        >
          {selectedName}
        </div>
      )}

      {pointedLabel && pointed && (
        <div
          className="pointer-events-none absolute z-10 max-w-[14rem] rounded border border-white/30 bg-black/85 px-2 py-1"
          style={{
            top: Math.min(size.height - 60, pointed.y + 16),
            ...(pointed.x > size.width / 2 ? { right: size.width - pointed.x + 8 } : { left: pointed.x + 12 }),
          }}
        >
          <div className="font-medium">{pointedLabel.name}</div>
          {(pointedLabel.note || pointedLabel.parts.length === 0) && (
            <div className="text-[#C9C1B2]">{pointedLabel.note || 'Not a separate part in the atlas'}</div>
          )}
        </div>
      )}

      {!scan && (
        <div className="absolute inset-0 flex items-center justify-center gap-2" role="status">
          {failed ? (
            <>
              The scan did not load.
              <button type="button" onClick={onRetry} className="underline underline-offset-2">
                Try again
              </button>
            </>
          ) : (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Loading the scan
            </>
          )}
        </div>
      )}

      {scan && !isInside && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
          <p>{missing}</p>
          <button type="button" onClick={onGoToCovered} className="underline underline-offset-2">
            {goToLabel}
          </button>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-2.5 bottom-1.5 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        {/* With one line only, what to do next comes first, then a note on the outline, then the beta line */}
        <span className={`text-[11px] text-[#C9C1B2] ${isSmall && (hasMessage || !(main && note && outlineMode !== 'none')) ? 'hidden' : ''}`}>
          {main && note && outlineMode !== 'none' ? note : 'A different person from the model'}
        </span>
        {scan && selectedName && selected.length === 0 && (
          <span className="text-[11px] text-[#C9C1B2]">{selectedName} is not outlined on this scan</span>
        )}
        {nearest && (shown.length === 0 || isSliver) && (
          <span className="rounded bg-atlas-panel px-2 py-1 text-atlas-ink">
            {shown.length === 0 ? elsewhere ? `${selectedName} is at ${elsewhere} on this CT.` : `${selectedName} is not on this CT slice.` : `Only part of it is on this CT slice.`}{' '}
            <button
              type="button"
              onClick={() => onGoTo(nearest.best[CT_AXIS[axis]])}
              className="pointer-events-auto font-medium text-atlas-ochreLink underline underline-offset-2"
            >
              {shown.length === 0 ? 'Show it' : 'Show more'}
            </button>
          </span>
        )}
        {scan && !(isSmall && (hasMessage || (main && note && outlineMode !== 'none'))) && (
          <span data-ct-beta className="basis-full text-[11px] text-[#C9C1B2]">
            {isSmall
              ? 'Beta: a different person, and outlines may be wrong.'
              : 'Beta: outlines were drawn by software and may be wrong in places.'}
          </span>
        )}
      </div>
    </section>
  );
};
