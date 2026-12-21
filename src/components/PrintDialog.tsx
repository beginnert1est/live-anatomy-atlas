import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { getMeshInfo } from '../lib/anatomyGraph';
import {
  buildPrintFile,
  getPrintSize,
  isNonCommercial,
  preparePart,
  type PrintFormat,
  type PrintPart,
} from '../lib/printExport';
import type { LimbSide } from '../types/anatomy';

interface PrintDialogProps {
  /** Selected parts that are showing in 3D. */
  parts: PrintPart[];
  title: string;
  onClose: () => void;
}

const FORMATS: Array<{ id: PrintFormat; label: string; note: string }> = [
  { id: '3mf', label: '3MF', note: 'Each structure is a separate, named and coloured part. Best for Bambu Studio, PrusaSlicer, OrcaSlicer and Cura.' },
  { id: 'stl', label: 'STL', note: 'One plain shape that any slicer opens. It has no units, so choose millimetres if asked.' },
];
const SIDES: Array<{ id: LimbSide; label: string }> = [
  { id: 'left', label: 'Left' },
  { id: 'both', label: 'Both' },
  { id: 'right', label: 'Right' },
];

const plainName = (name: string) => name.replace(/\.l$/, ' (left)').replace(/\.r$/, ' (right)');
const listNames = (names: string[]) =>
  names.length > 3 ? `${names.slice(0, 3).map(plainName).join(', ')} and ${names.length - 3} more` : names.map(plainName).join(', ');

export const PrintDialog: React.FC<PrintDialogProps> = ({ parts, title, onClose }) => {
  const [format, setFormat] = useState<PrintFormat>('3mf');
  const sideOf = (part: PrintPart) => getMeshInfo(part.name)?.side ?? 'midline';
  const hasBothSides = parts.some((p) => sideOf(p) === 'left') && parts.some((p) => sideOf(p) === 'right');
  const [side, setSide] = useState<LimbSide>('left');
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    // Capture, so that shortcuts for the scene behind do nothing while this is open
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      opener?.focus?.();
    };
  }, [onClose]);

  const prepared = useMemo(() => parts.map((p) => ({ side: sideOf(p), mesh: preparePart(p) })), [parts]);
  const meshes = useMemo(
    () => prepared.filter((p) => !hasBothSides || side === 'both' || p.side === side || p.side === 'midline').map((p) => p.mesh),
    [prepared, hasBothSides, side]
  );
  const size = meshes.length > 0 ? getPrintSize(meshes) : null;
  const thin = meshes.filter((m) => m.isThin).map((m) => m.name);
  const walled = meshes.filter((m) => m.isWalled).map((m) => m.name);
  const open = meshes.filter((m) => m.needsRepair).map((m) => m.name);
  const restricted = meshes.filter((m) => isNonCommercial(m.name)).map((m) => m.name);

  const download = () => {
    const file = buildPrintFile(meshes, hasBothSides && side !== 'both' ? `${title} ${side}` : title, format);
    const url = URL.createObjectURL(new Blob([file.bytes as BlobPart], { type: format === '3mf' ? 'model/3mf' : 'application/zip' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const choice = (isOn: boolean) =>
    `rounded px-3 py-1.5 font-medium transition-colors ${isOn ? 'bg-atlas-ink text-atlas-panel' : 'text-atlas-muted hover:text-atlas-ink'}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md max-h-[85vh] overflow-y-auto atlas-scroll rounded-xl border border-atlas-border bg-atlas-panel p-5 shadow-xl space-y-4 text-xs text-atlas-ink">
        <div className="flex items-start justify-between gap-2 border-b border-atlas-border pb-3">
          <div className="min-w-0">
            <h2 id="print-title" className="text-lg font-serif font-semibold">
              Export for 3D printing
            </h2>
            <p className="truncate text-atlas-muted">{title}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close export"
            className="p-1 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {size === null ? (
          <p className="leading-relaxed">
            Nothing selected is showing in 3D. Turn its layer back on, then try again.
          </p>
        ) : (
          <>
            {hasBothSides && (
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">Side</span>
                <div role="group" aria-label="Side" className="inline-flex rounded-md border border-atlas-border p-0.5">
                  {SIDES.map((s) => (
                    <button key={s.id} type="button" aria-pressed={side === s.id} onClick={() => setSide(s.id)} className={choice(side === s.id)}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">Format</span>
                <div role="group" aria-label="Format" className="inline-flex rounded-md border border-atlas-border p-0.5">
                  {FORMATS.map((f) => (
                    <button key={f.id} type="button" aria-pressed={format === f.id} onClick={() => setFormat(f.id)} className={choice(format === f.id)}>
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-atlas-muted leading-relaxed">{FORMATS.find((f) => f.id === format)!.note}</p>
            </div>

            <dl className="flex items-center justify-between gap-3">
              <dt className="font-medium">Life size</dt>
              <dd data-print-size>
                {size.map((n) => Math.max(1, Math.round(n))).join(' × ')} mm · {meshes.length} {meshes.length === 1 ? 'part' : 'parts'}
              </dd>
            </dl>

            {(meshes.length > 1 || thin.length > 0 || walled.length > 0 || open.length > 0 || restricted.length > 0) && (
              <ul className="rounded-md border border-atlas-border bg-atlas-panelSoft/70 p-2.5 pl-6 space-y-1.5 list-disc leading-relaxed text-atlas-muted">
                {meshes.length > 1 && <li>Parts that do not touch will print as loose pieces.</li>}
                {thin.length > 0 && <li>Under about 1 mm across, so may not print at life size: {listNames(thin)}.</li>}
                {walled.length > 0 && <li>A surface with no thickness in the model, so it gets a 1 mm wall to print: {listNames(walled)}.</li>}
                {open.length > 0 && <li>Has gaps your slicer may need to repair: {listNames(open)}.</li>}
                {restricted.length > 0 && <li>Non-commercial use only: {listNames(restricted)}.</li>}
              </ul>
            )}

            <button
              type="button"
              onClick={download}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-atlas-ink px-3 py-2.5 text-sm font-medium text-atlas-panel hover:opacity-90"
            >
              <Download className="w-4 h-4" />
              Download {format.toUpperCase()}
            </button>
            <p className="text-atlas-muted leading-relaxed">
              Credits are included in the file. Licence: CC BY-SA 4.0{restricted.length > 0 ? ', except the non-commercial parts above' : ''}. For education only, not for medical devices or surgical planning.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
