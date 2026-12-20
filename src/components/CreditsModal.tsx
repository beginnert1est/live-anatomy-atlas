import React from 'react';
import { X } from 'lucide-react';
import { getReviewStats, MANIFEST } from '../lib/anatomyGraph';

interface CreditsModalProps {
  open: boolean;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  const stats = getReviewStats();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
    >
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto atlas-scroll rounded-xl border border-atlas-border bg-atlas-panel p-5 shadow-xl space-y-4 text-xs text-atlas-ink">
        <div className="flex items-center justify-between gap-2 border-b border-atlas-border pb-3">
          <h2 id="credits-title" className="text-lg font-serif font-semibold">
            Credits, Licence &amp; Data Audit
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits"
            className="p-1 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 leading-relaxed">
          <p className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-amber-950 font-medium">
            Educational use only — this atlas is designed for educational purposes only and must not be used for clinical decision-making.
          </p>

          <div>
            <div className="font-semibold">3D Model Attribution &amp; Licence</div>
            <p className="text-atlas-muted mt-0.5">
              Built with <strong>Z-Anatomy</strong> (commit{' '}
              <code className="font-mono text-atlas-ink">{MANIFEST.source.commit.slice(0, 10)}</code>,{' '}
              {MANIFEST.source.licence}) and <strong>BodyParts3D</strong>, © The Database Center for Life Science (DBCLS).
            </p>
          </div>

          <div>
            <div className="font-semibold">CT Scan</div>
            <p className="text-atlas-muted mt-0.5">
              Scan s0739 from the <strong>TotalSegmentator dataset v3</strong> (Jakob Wasserthal, University Hospital
              Basel), CC BY 4.0, via{' '}
              <a href="https://zenodo.org/records/22688904" target="_blank" rel="noreferrer" className="underline">
                Zenodo
              </a>
              . Compressed for the web, with outlines renamed and linked to the atlas, and the stomach and duodenum
              outlines corrected. An anonymised 37-year-old man with no disease recorded. The outlines were not drawn for teaching and can be wrong at the edges.
            </p>
          </div>

          <div>
            <div className="font-semibold">MRCS Curated Dataset</div>
            <p className="text-atlas-muted mt-0.5">
              <strong>{stats.totalRecords}</strong> curated structures across all body regions containing{' '}
              <strong>{stats.totalFacts}</strong> referenced anatomical facts, nerve lesion maps, and interactive quiz questions.
            </p>
          </div>

          <div>
            <div className="font-semibold">Open Source</div>
            <p className="text-atlas-muted mt-0.5">
              Application source code and repeatable export scripts are published openly in compliance with Z-Anatomy&apos;s share-alike licence terms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
