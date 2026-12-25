import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  CopyPlus,
  Crosshair,
  EyeOff,
  Focus,
  Link2,
  MapPin,
  Printer,
  RotateCcw,
} from 'lucide-react';
import {
  formatExtentLabel,
  getForwardRelations,
  getMatchingAttachmentBases,
  getMeshInfo,
  getReverseRelations,
  getShownMeshes,
  getStructureById,
  recordMatchesScope,
  SHOWN_WHEN_SELECTED,
  stripSide,
  STRUCTURE_RECORDS,
} from '../lib/anatomyGraph';
import {
  CURATED_REGIONS,
  type CuratedRegionId,
  type DetailField,
  type SelectedItem,
  type ViewScope,
} from '../types/anatomy';
import { getMrcsStarters } from '../data/mrcsStarters';
import { IS_FEMALE } from '../data/body';
import { NERVE_NOTE_SHOWN } from '../data/femaleRecords';
import femaleSources from '../data/generated/female-sources.json';
import { RichText } from './RichText';
import { rootsParts } from '../lib/rootsWording';
import { SelectionBar } from './SelectionBar';

interface FactsPanelProps {
  scope: ViewScope;
  selectedStructureId: string | null;
  selectedRawMeshName: string | null;
  selection: SelectedItem[];
  selectSeveral: boolean;
  onToggleSelectSeveral: () => void;
  onActivateSelected: (item: SelectedItem) => void;
  onRemoveSelected: (item: SelectedItem) => void;
  isolated: boolean;
  showAttachments: boolean;
  onSelectStructure: (structureId: string) => void;
  onToggleIsolate: () => void;
  onShowMuscleAttachments: () => void;
  onHideCurrent: () => void;
  onClearSelection: () => void;
  onStartQuiz: () => void;
  onPrint: () => void;
}

const FIELD_LABELS: Record<DetailField, string> = {
  attachments: 'Attachments & role',
  borders: 'Borders',
  contents: 'Contents',
  origin: 'Origin',
  insertion: 'Insertion',
  action: 'Action',
  roots: 'Roots',
  nerve_supply: 'Nerve supply',
  course: 'Course',
  branches: 'Branches',
  skin_supplied: 'Skin supplied',
  injury_deficit: 'Injury & deficit',
  territory: 'Territory',
  anastomoses: 'Anastomoses',
  blood_supply: 'Blood supply',
  clinical_tests: 'Testing',
  landmarks: 'Landmarks',
  articulations: 'Articulations',
  surgical_notes: 'In surgery',
  variants: 'Variants',
};

/** Parts that are not in Z-Anatomy. See MODEL_CHANGES.md. */
const BUILT_FOR_ATLAS = new Set([
  'Vocal fold',
  'Vocal ligament',
  'Pharyngeal tonsil (adenoid)',
  'Subcutaneous olecranon bursa',
  'Recurrent laryngeal nerve',
  'Thoracic duct',
  'Common hepatic duct',
  'Right hepatic duct',
  'Left hepatic duct',
  'Cystic duct',
  'Right hepatic artery',
  'Left hepatic artery',
  'Cystic artery',
  'Pericardium',
  'Anterior leaflet of left atrioventricular valve',
  'Superior papillary muscle of left ventricle',
  'Anterior leaflet of right atrioventricular valve',
  'Vestibular fold',
  'Vestibular ligament',
  'Cricopharyngeal ligament',
  'Right lymphatic duct',
  'Right jugular trunk',
  'Right subclavian trunk',
  'Right bronchomediastinal trunk',
  'Anterior branch of recurrent laryngeal nerve',
  'Posterior branch of recurrent laryngeal nerve',
  'Upper third molar tooth',
  'Lower third molar tooth',
  'A1 pulley of fingers of hand',
  'A2 pulley of fingers of hand',
  'A3 pulley of fingers of hand',
  'A4 pulley of fingers of hand',
  'A5 pulley of fingers of hand',
  'C1 pulley of fingers of hand',
  'C2 pulley of fingers of hand',
  'C3 pulley of fingers of hand',
  'A1 pulley of thumb',
  'Variable annular pulley of thumb',
  'Oblique pulley of thumb',
  'A2 pulley of thumb',
  'Tendon sheaths of toes',
  'Thenar fascia',
  'Hypothenar fascia',
]);

/** Parts that Z-Anatomy has in the wrong shape or place. See MODEL_CHANGES.md. */
const MOVED_FOR_ATLAS = new Set([
  'Right gastro-omental artery',
  'Bile duct',
  'Common hepatic artery',
  'Proper hepatic artery',
  'Gastroduodenal artery',
  'Vagus nerve (X)',
  'Superior lobe of left lung',
  'Inferior lobe of left lung',
  'Superior lobe of right lung',
  'Middle lobe of right lung',
  'Inferior lobe of right lung',
  'Pleura',
  'Trachea',
  'Thoracic aorta',
  'Ascending aorta',
  'Posterior intercostal arteries',
  'Left atrium',
  'Right atrium',
  'Left ventricle',
  'Right ventricle',
  'Posterior leaflet of left atrioventricular valve',
  'Inferior leaflet of right atrioventricular valve',
  'Septal leaflet of right atrioventricular valve',
  'Non-coronary leaflet',
  'Left coronary leaflet',
  'Coronary sinus',
  'Middle cardiac vein',
  'Left inferior pulmonary vein',
  'Right inferior pulmonary vein',
  'Left lobe of thymus',
  'Right lobe of thymus',
  'Diaphragm',
  'Psoas major',
  'Superior phrenic arteries',
  'Superior diaphragmatic nodes',
  'Inferior diaphragmatic nodes',
  'Liver',
  'Posterior segment of liver (I)',
  'Left posterior lateral segment of liver (II)',
  'Left anterior lateral segment of liver (III)',
  'Left medial segment of liver (IV)',
  'Posterior lateral segment of liver (VII)',
  'Posterior medial segment of liver (VIII)',
  'Deep infrapatellar bursa',
  'Superficial part of masseter',
  'Deep part of masseter',
  'Medial pterygoid muscle',
  'Superior head of lateral pterygoid muscle',
  'Inferior head of lateral pterygoid muscle',
  'Maxilla',
  'Mandible',
  'Palatine bone',
  'Nasopharynx',
  'Flexor retinaculum of wrist',
  'Palmar aponeurosis',
  'Common flexor tendon sheath',
  'Palmaris longus muscle',
  'Median nerve',
  'Palmar branch of median nerve',
  '(Communicating branch of median nerve with ulnar nerve)',
  'Palmar branch of ulnar nerve',
  'Ulnar artery',
  'Superficial palmar arch',
  'Deep palmar arch',
  'Common palmar digital arteries',
  'Proper palmar digital arteries',
  'Dorsal carpal branch of ulnar artery',
  'Superficial venous palmar arch',
  'Palmar digital veins',
  'Superior fibular retinaculum',
  'Inferior fibular retinaculum',
  'Inferior extensor retinaculum of ankle',
  'Sural nerve',
  'Small saphenous vein',
  'Subcutaneous trochanteric bursa',
  'Subtendinous bursa of teres major muscle',
  'Subtendinous bursa of triceps brachii muscle',
  'Right gastro-omental nodes',
  'Anterior inferior pancreaticoduodenal artery',
  'Right gastro-omental vein',
  'Left gastro-omental vein',
  'Sigmoid colon',
  'Mesocolic taenia',
  'Left testicular vein',
  'Right testicular vein',
  'Right testicular artery',
  'Left testicular artery',
  'Lateral femoral cutaneous nerve',
  'Ileum',
  'Omental taenia',
  'Descending colon',
  'Free taenia',
  'Sigmoid veins',
  'Sigmoid arteries',
  'Caecum',
  'Paracolic superior mesenteric nodes',
  'Greater omentum',
  'Jejunum',
  'Sigmoid nodes',
  'Retrocaecal nodes',
  'Appendicular artery',
  'Appendicular nodes',
  'Vermiform appendix',
  'Meso-appendix',
  'Descending branch of left colic artery',
  'Ureter',
  'Precaecal nodes',
  'Ascending colon',
  'Femoral nerve',
  'Marginal artery',
  'Right colic vein',
  'Middle colic vein',
  'Spleen',
  'Colic branch of ileocolic artery',
  'Transverse colon',
  'Suprarenal gland',
  'Obturator nerve',
  'Juxta-intestinal mesenteric nodes',
  'Right colic artery',
  'Mucosa of stomach',
  'Stomach',
  'Inferior suprarenal artery',
  'Middle colic artery',
  'External iliac artery',
  'External iliac vein',
  'Superior mesenteric vein',
  'Intermediate external iliac nodes',
  'Superior mesenteric artery',
  'Descending genicular artery',
  'Superior medial genicular artery',
  'Perforating femoral arteries',
  'Perforating veins',
  'Deep femoral vein',
  'Posterior femoral cutaneous nerve',
  'Sciatic nerve',
  'Plantaris muscle',
  'Medial head of gastrocnemius',
  'Lateral circumflex femoral veins',
  'Lateral circumflex femoral artery',
  'Patellar anastomosis',
  'Adductor magnus',
  'Popliteal artery',
  'Popliteal vein',
  'Femoral artery',
  'Femoral vein',
  'Genicular veins',
  'Saphenous nerve',
  'Obturator externus',
  'Long head of biceps femoris',
  'Pectineus muscle',
  'Vastus medialis muscle',
  'Adductor brevis',
  'Semimembranosus muscle',
  'Ulnar veins',
  'Posterior circumflex humeral vein',
  'Posterior circumflex humeral artery',
  'Calcaneal branches of fibular artery',
  'Anterior tibial artery',
  'Anterior tibial veins',
  'Medial antebrachial cutaneous nerve',
  'Radial artery',
  'Brachial veins',
  'Posterior tibial artery',
  'Posterior interosseous artery',
  'Radial collateral artery',
  'Deep fibular nerve',
  'Soleus muscle',
  'Tibialis anterior muscle',
  'Anterior circumflex humeral artery',
  'Musculocutaneous nerve',
  'Anterior circumflex humeral vein',
  'Deep brachial artery',
  'Lateral head of triceps brachii',
  'Long head of triceps brachii',
  'Anterior interosseous nerve of forearm',
  'Extensor hallucis brevis',
  'Azygos vein',
  'Musculophrenic veins',
  'Superior epigastric veins',
  'Internal thoracic veins',
  'Sternocostal head of pectoralis major muscle',
  'Internal thoracic artery',
  'Intercostal nerves',
  'Left superior intercostal vein',
  'Splenic vein',
  'Splenic artery',
  'Left brachiocephalic vein',
  'Left main bronchus',
  'Temporal bone',
]);

/** Parts whose Z-Anatomy models may not be used commercially, so we replaced them. See LICENSES/CREDITS.md. */
const REPLACED_FOR_ATLAS = new Set([
  'Kidney',
  'Renal pelvis',
  'Intrarenal arteries of left kidney',
  'Intrarenal veins of left kidney',
  'Intrarenal arteries of right kidney',
  'Intrarenal veins of right kidney',
  'Cochlea',
  'Vestibule',
  'Cochlear nerve',
  'Vestibular nerve',
  'Malleus',
  'Incus',
  'Stapes',
  'Tympanic membrane',
]);

/** Parts that hold several muscles, of which Z-Anatomy has only one on each side. See MODEL_CHANGES.md. */
const COMPLETED_FOR_ATLAS = new Set(['Palmar interossei muscles', 'Lumbrical muscles of foot']);

const femaleNames = (names: string[]) => new Set(names.map(stripSide));
const FEMALE_DRAWN = femaleNames(femaleSources.drawn);
const FEMALE_FROM_ELSEWHERE = femaleNames([...femaleSources.hra, ...femaleSources.pilsen]);

/** On the female body: where parts come from when they are not the male atlas parts reshaped, or null. */
function femaleOriginNote(meshes: string[]): string | null {
  if (!IS_FEMALE) return null;
  const drawn = meshes.filter((m) => FEMALE_DRAWN.has(m));
  if (drawn.length > 0) {
    return drawn.length === meshes.length
      ? 'We drew this structure for the female model, so its shape is simplified.'
      : 'We drew part of this structure for the female model, so its shape is simplified.';
  }
  return meshes.some((m) => FEMALE_FROM_ELSEWHERE.has(m))
    ? 'This structure does not come from Z-Anatomy. We reshaped it to fit the female model (see Credits).'
    : null;
}

/** Says which of a record's parts we built or changed, and that nobody has checked them. */
function originNote(meshes: string[]): string {
  const built = meshes.filter((m) => BUILT_FOR_ATLAS.has(m));
  const moved = meshes.filter((m) => MOVED_FOR_ATLAS.has(m));
  const replaced = meshes.filter((m) => REPLACED_FOR_ATLAS.has(m));
  if (meshes.some((m) => COMPLETED_FOR_ATLAS.has(m))) {
    return 'We built all but one of these muscles on each side, because Z-Anatomy does not have them. Their shapes have not been checked by an anatomist.';
  }
  if (built.length === meshes.length) {
    return 'We built this structure for the atlas, because Z-Anatomy does not have it. Its shape has not been checked by an anatomist.';
  }
  if (replaced.length === meshes.length) {
    return 'We replaced this structure, because the model in Z-Anatomy may not be used commercially (see Credits). The new one is fitted to the parts around it and has not been checked by an anatomist.';
  }
  if (moved.length === meshes.length) {
    return 'We changed this structure, because Z-Anatomy has it in the wrong shape or place. The change has not been checked by an anatomist.';
  }
  const list = (names: string[]) => names.map((m) => m[0].toLowerCase() + m.slice(1)).join(', ').replace(/, ([^,]*)$/, ' and $1');
  return [
    built.length > 0 && `We built part of this structure for the atlas, because Z-Anatomy does not have it: ${list(built)}.`,
    moved.length > 0 && `We changed part of it, because Z-Anatomy has it in the wrong shape or place: ${list(moved)}.`,
    replaced.length > 0 && `We replaced part of it, because the model in Z-Anatomy may not be used commercially: ${list(replaced)}.`,
    'An anatomist has not checked this.',
  ]
    .filter(Boolean)
    .join(' ');
}

const REGION_LABELS = new Map(CURATED_REGIONS.map((r) => [r.id, r.label]));

export const FactsPanel: React.FC<FactsPanelProps> = ({
  scope,
  selectedStructureId,
  selectedRawMeshName,
  selection,
  selectSeveral,
  onToggleSelectSeveral,
  onActivateSelected,
  onRemoveSelected,
  isolated,
  showAttachments,
  onSelectStructure,
  onToggleIsolate,
  onShowMuscleAttachments,
  onHideCurrent,
  onClearSelection,
  onStartQuiz,
  onPrint,
}) => {
  const [showSources, setShowSources] = useState(false);
  const [directoryRegion, setDirectoryRegion] = useState<'all' | CuratedRegionId>('all');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const filteredDirectoryRecords = useMemo(
    () =>
      directoryRegion === 'all'
        ? STRUCTURE_RECORDS
        : STRUCTURE_RECORDS.filter((r) => recordMatchesScope(r, directoryRegion)),
    [directoryRegion]
  );

  const categories = useMemo(
    () =>
      [
        {
          key: 'muscle',
          label: 'Muscles',
          dotColor: '#B05B5C',
          items: filteredDirectoryRecords.filter((r) => r.type === 'muscle'),
        },
        {
          key: 'nerve',
          label: 'Nerves',
          dotColor: '#C98508',
          items: filteredDirectoryRecords.filter((r) => r.type === 'nerve'),
        },
        {
          key: 'vessel',
          label: 'Arteries & veins',
          dotColor: '#C53644',
          items: filteredDirectoryRecords.filter(
            (r) => r.type === 'artery' || r.type === 'vein'
          ),
        },
        {
          key: 'bone',
          label: 'Bones',
          dotColor: '#C8BA9D',
          items: filteredDirectoryRecords.filter((r) => r.type === 'bone'),
        },
        {
          key: 'ligament',
          label: 'Ligaments, tendons & bursae',
          dotColor: '#ABA08A',
          items: filteredDirectoryRecords.filter((r) => ['ligament', 'tendon', 'bursa'].includes(r.type)),
        },
        {
          key: 'cartilage',
          label: 'Cartilage',
          dotColor: '#9DBAC6',
          items: filteredDirectoryRecords.filter((r) => r.type === 'cartilage'),
        },
        {
          key: 'organ',
          label: 'Organs',
          dotColor: '#A96D73',
          items: filteredDirectoryRecords.filter((r) => r.type === 'organ'),
        },
        {
          key: 'lymph',
          label: 'Lymph nodes & spleen',
          dotColor: '#5C8D5A',
          items: filteredDirectoryRecords.filter((r) => r.type === 'lymph'),
        },
        {
          key: 'space',
          label: 'Spaces',
          dotColor: '#D8CDB8',
          items: filteredDirectoryRecords.filter((r) => r.type === 'space'),
        },
      ].filter((c) => c.items.length > 0),
    [filteredDirectoryRecords]
  );

  const record = getStructureById(selectedStructureId);

  if (!record && !selectedRawMeshName) {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider font-medium text-atlas-muted">
            Whole body · All 5 MRCS regions
          </p>
          <h2 className="text-xl font-serif font-semibold text-atlas-ink leading-snug">
            Select any structure on the body
          </h2>
          <p className="text-sm text-atlas-muted leading-relaxed">
            Click or tap any muscle, nerve, vessel, bone, organ, or lymph group to inspect its clinical relationships. Selecting a muscle highlights its innervating nerve through overlying tissue; selecting a nerve lights up every muscle it supplies.
          </p>
        </div>

        <div className="rounded-lg border border-atlas-border bg-atlas-panelSoft/70 p-3.5 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-atlas-muted">
            High-yield MRCS starting points
          </div>
          <div className="flex flex-wrap gap-1.5">
            {getMrcsStarters(scope).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectStructure(id)}
                className="rounded-md border border-atlas-border bg-atlas-panel px-2.5 py-1 text-xs font-medium text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Whole-body MRCS curated directory */}
        <div className="rounded-lg border border-atlas-border bg-atlas-panel p-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between font-medium text-atlas-ink">
            <span>Curated MRCS directory</span>
            <span className="font-mono text-atlas-muted">
              {filteredDirectoryRecords.length} structures
            </span>
          </div>

          {/* Region selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="facts-region-filter" className="text-atlas-muted shrink-0">
              Region:
            </label>
            <div className="relative flex-1">
              <select
                id="facts-region-filter"
                value={directoryRegion}
                onChange={(e) => setDirectoryRegion(e.target.value as 'all' | CuratedRegionId)}
                style={{ WebkitAppearance: 'none', appearance: 'none' }}
                className="w-full rounded-md border border-atlas-border bg-atlas-panelSoft/60 pl-2.5 pr-7 py-1 text-xs font-medium text-atlas-ink focus:border-atlas-ochre focus:outline-none cursor-pointer"
              >
                <option value="all">All regions ({STRUCTURE_RECORDS.length})</option>
                {CURATED_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-atlas-muted"
                aria-hidden="true"
              />
            </div>
          </div>

          <ul className="divide-y divide-atlas-border/60 border-t border-atlas-border/60">
            {categories.map((cat) => {
              const isOpen = expandedCategory === cat.key;
              return (
                <li key={cat.key}>
                  <button
                    type="button"
                    onClick={() => setExpandedCategory(isOpen ? null : cat.key)}
                    aria-expanded={isOpen}
                    className="w-full py-1.5 flex items-center justify-between gap-2 text-left hover:text-atlas-ochreLink transition-colors"
                  >
                    <span className="flex items-center gap-2 text-atlas-ink font-medium">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.dotColor }}
                      />
                      <span>{cat.label}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-atlas-muted">
                      <span>{cat.items.length}</span>
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="pb-2 pl-4 pr-1 max-h-44 overflow-y-auto atlas-scroll flex flex-wrap gap-1">
                      {cat.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectStructure(item.id)}
                          className="rounded border border-atlas-border bg-atlas-panelSoft/70 px-2 py-0.5 text-xs text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink transition-colors"
                        >
                          {item.name}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pt-2 border-t border-atlas-border flex items-center justify-between gap-2 text-xs text-atlas-muted">
          <span>Ready to test yourself?</span>
          <button
            type="button"
            onClick={onStartQuiz}
            className="font-medium text-atlas-teal underline underline-offset-2 hover:text-atlas-ink"
          >
            Start MRCS quiz
          </button>
        </div>
      </div>
    );
  }

  const groupSize = selection.length;
  // With one structure the bar holds only its button, which phones show as an icon beside the name instead
  const barIsOnlyButton = groupSize <= 1 && !selectSeveral;
  const selectionBar = (
    <div className={barIsOnlyButton ? 'hidden md:block' : undefined}>
      <SelectionBar
        selection={selection}
        selectSeveral={selectSeveral}
        onToggleSelectSeveral={onToggleSelectSeveral}
        onActivate={onActivateSelected}
        onRemove={onRemoveSelected}
        onPrint={onPrint}
      />
    </div>
  );
  const phoneSelectSeveral = barIsOnlyButton && (
    <button
      type="button"
      onClick={onToggleSelectSeveral}
      title="Select several"
      aria-label="Select several"
      className="md:hidden p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
    >
      <CopyPlus className="w-3.5 h-3.5" />
    </button>
  );
  const phonePrint = barIsOnlyButton && (
    <button
      type="button"
      onClick={onPrint}
      title="Export for 3D printing"
      aria-label="Export for 3D printing"
      className="md:hidden p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
    >
      <Printer className="w-3.5 h-3.5" />
    </button>
  );

  // Fallback for additional Z-Anatomy meshes outside the 261 curated MRCS records
  if (!record && selectedRawMeshName) {
    const info = getMeshInfo(selectedRawMeshName);
    const displayName = stripSide(selectedRawMeshName);
    return (
      <div className="flex flex-col gap-4">
        {selectionBar}
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block text-xs uppercase tracking-wider font-medium text-atlas-muted">
              {info?.layer ?? 'Structure'} · {info?.side ?? 'body'} · 3D mesh
            </span>
            <h2 className="text-xl font-serif font-semibold text-atlas-ink leading-snug mt-0.5">
              {displayName}
            </h2>
            <p className="text-xs font-mono text-atlas-muted mt-0.5">{selectedRawMeshName}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {phoneSelectSeveral}
            {phonePrint}
            <button
              type="button"
              onClick={onToggleIsolate}
              aria-pressed={isolated}
              className={`p-1.5 rounded border text-xs ${
                isolated
                  ? 'border-atlas-ochre bg-amber-50 text-atlas-ochreLink'
                  : 'border-atlas-border text-atlas-muted hover:text-atlas-ink'
              }`}
              title={isolated ? 'Exit isolate' : groupSize > 1 ? `Isolate ${groupSize} structures` : 'Isolate structure'}
              aria-label={isolated ? 'Exit isolate' : groupSize > 1 ? `Isolate ${groupSize} structures` : 'Isolate structure'}
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onHideCurrent}
              className="p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
              title={groupSize > 1 ? `Hide ${groupSize} structures (H)` : 'Hide structure (H)'}
              aria-label={groupSize > 1 ? `Hide ${groupSize} structures` : 'Hide structure'}
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
              title="Clear selection"
              aria-label="Clear selection"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-atlas-border bg-atlas-panelSoft/70 p-3.5 text-xs text-atlas-muted leading-relaxed">
          {femaleOriginNote([displayName]) ?? (BUILT_FOR_ATLAS.has(displayName)
            ? 'We built this structure for the atlas, because Z-Anatomy does not have it. It is fitted to the parts around it and has not been checked by an anatomist.'
            : MOVED_FOR_ATLAS.has(displayName)
              ? 'We changed this structure, because Z-Anatomy has it in the wrong shape or place. It is fitted to the parts around it and has not been checked by an anatomist.'
              : REPLACED_FOR_ATLAS.has(displayName)
                ? 'We replaced this structure, because the model in Z-Anatomy may not be used commercially (see Credits). The new one is fitted to the parts around it and has not been checked by an anatomist.'
                : IS_FEMALE
                  ? 'This structure is part of the Z-Anatomy 3D body model, reshaped to fit the female model.'
                  : 'This structure is part of the full Z-Anatomy 3D body model.')}{' '}
          Detailed surgical revision notes are curated for the{' '}
          <strong className="text-atlas-ink">{STRUCTURE_RECORDS.length}</strong> highest-yield MRCS structures across all 5 body regions.
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onClearSelection}
            className="rounded-md border border-atlas-border bg-atlas-panel px-2.5 py-1.5 text-xs font-medium text-atlas-ochreLink hover:text-atlas-ink"
          >
            Browse curated directory
          </button>
        </div>
      </div>
    );
  }

  // Full curated MRCS structure record
  const rec = record!;
  const innervatedBy = getForwardRelations(rec.id, 'innervated_by');
  const suppliedBy = getForwardRelations(rec.id, 'supplied_by');
  const drainsTo = getForwardRelations(rec.id, 'drains_to');
  const continuationOf = getForwardRelations(rec.id, 'continuation_of');

  const musclesSupplied = rec.type === 'nerve' ? getReverseRelations(rec.id, 'innervated_by') : [];
  const musclesFedByArtery = rec.type === 'artery' ? getReverseRelations(rec.id, 'supplied_by') : [];
  const arteryBranches = rec.type === 'artery' ? getReverseRelations(rec.id, 'continuation_of') : [];
  const tributaries =
    rec.type === 'vein' || rec.type === 'lymph' ? getReverseRelations(rec.id, 'drains_to') : [];
  const nervesAtRiskOnBone = rec.type === 'bone' ? getReverseRelations(rec.id, 'at_risk_in_fracture_of') : [];
  const bonesAtRiskForNerve = rec.type === 'nerve' ? getForwardRelations(rec.id, 'at_risk_in_fracture_of') : [];

  const matchingAttachments = rec.type === 'muscle' ? getMatchingAttachmentBases(rec.id) : new Set<string>();

  const sameNervePeers =
    rec.type === 'muscle'
      ? innervatedBy.flatMap(({ targetRecord }) =>
          getReverseRelations(targetRecord.id, 'innervated_by')
            .map((e) => e.sourceRecord)
            .filter((peer) => peer.id !== rec.id)
        )
      : [];
  const uniqueSameNervePeers = Array.from(new Map(sameNervePeers.map((p) => [p.id, p])).values());

  const uniqueSources = Array.from(
    new Set([...rec.facts.map((f) => f.source), ...rec.details.map((d) => d.source)])
  );

  const regionName = REGION_LABELS.get(rec.region) ?? rec.region;

  return (
    <div className="flex flex-col gap-4">
      {selectionBar}
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider font-medium text-atlas-muted">
              {rec.type} · {regionName}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {phoneSelectSeveral}
            {phonePrint}
            <button
              type="button"
              onClick={onToggleIsolate}
              aria-pressed={isolated}
              className={`p-1.5 rounded border transition-colors ${
                isolated
                  ? 'border-atlas-ochre bg-amber-50 text-atlas-ochreLink'
                  : 'border-atlas-border text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre'
              }`}
              title={
                isolated
                  ? 'Exit isolate view'
                  : `Isolate ${groupSize > 1 ? `${groupSize} structures` : rec.name} and linked structures`
              }
              aria-label={
                isolated
                  ? 'Exit isolate view'
                  : `Isolate ${groupSize > 1 ? `${groupSize} structures` : rec.name}`
              }
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onHideCurrent}
              className="p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre"
              title={`Hide ${groupSize > 1 ? `${groupSize} structures` : rec.name} (H)`}
              aria-label={`Hide ${groupSize > 1 ? `${groupSize} structures` : rec.name}`}
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre"
              title="Clear selection"
              aria-label="Clear selection"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <h2 className="text-2xl font-serif font-semibold text-atlas-ink leading-tight">{rec.name}</h2>
        {rec.latinName && <div className="text-xs italic text-atlas-muted">{rec.latinName}</div>}
        {(femaleOriginNote(rec.meshes) || rec.meshes.some((m) => BUILT_FOR_ATLAS.has(m) || MOVED_FOR_ATLAS.has(m) || REPLACED_FOR_ATLAS.has(m) || COMPLETED_FOR_ATLAS.has(m))) && (
          <p className="text-xs text-atlas-muted leading-relaxed">{femaleOriginNote(rec.meshes) ?? originNote(rec.meshes)}</p>
        )}

        {rec.meshes.some((m) => SHOWN_WHEN_SELECTED.has(m)) && (
          <p className="text-xs text-atlas-muted leading-relaxed">
            It would hide the parts it covers, so it shows only while it is selected.
          </p>
        )}

        {/* Primary nerve subtitle for muscles */}
        {innervatedBy.length > 0 && (
          <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {innervatedBy.map(({ targetRecord, fact }) => (
              <span
                key={`${targetRecord.id}-${fact.extent ?? 'full'}`}
                className="inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5"
              >
                {IS_FEMALE && fact.lead && <span className="basis-full text-atlas-muted">{fact.lead}</span>}
                <button
                  type="button"
                  onClick={() => onSelectStructure(targetRecord.id)}
                  className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/70 underline-offset-2 hover:text-atlas-ink whitespace-nowrap"
                >
                  {targetRecord.name}
                </button>
                {(() => {
                  const roots = rootsParts(targetRecord, fact.roots);
                  return (
                    <>
                      {roots.nerve && (
                        <span className="font-mono text-atlas-muted whitespace-nowrap">
                          ({roots.nerve}){roots.muscle ? ',' : ''}
                        </span>
                      )}
                      {roots.muscle && (
                        <span className="font-mono text-atlas-muted whitespace-nowrap">{roots.muscle} to this muscle</span>
                      )}
                    </>
                  );
                })()}
                {innervatedBy.length > 1 && (
                  <span className="rounded bg-atlas-panelSoft border border-atlas-border px-1.5 py-0.5 text-xs text-atlas-muted">
                    {formatExtentLabel(fact.extent)}
                  </span>
                )}
                {IS_FEMALE && NERVE_NOTE_SHOWN.has(rec.id) && fact.note && (
                  <span className="basis-full text-atlas-muted">{fact.note}.</span>
                )}
              </span>
            ))}
          </div>
        )}

        {/* Quick bone attachment reveal for muscles that have exported .ol/.el patches */}
        {rec.type === 'muscle' && matchingAttachments.size > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onShowMuscleAttachments}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                showAttachments
                  ? 'border-atlas-ochre bg-amber-50 text-atlas-ink'
                  : 'border-atlas-border bg-atlas-panelSoft text-atlas-ink hover:border-atlas-ochre'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-atlas-ochre" />
              <span>
                {showAttachments
                  ? `Showing ${matchingAttachments.size} bone attachment(s)`
                  : `Show attachment sites on bone (${matchingAttachments.size})`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Derived bidirectional muscles supplied callout for nerves */}
      {rec.type === 'nerve' && musclesSupplied.length > 0 && (
        <div className="rounded-lg border border-atlas-ochre/35 bg-atlas-panelSoft/80 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-atlas-ink">
            <Focus className="w-3.5 h-3.5 text-atlas-ochre" />
            Muscles supplied ({musclesSupplied.length}, highlighted on body)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {musclesSupplied.map(({ sourceRecord, fact }) => (
              <button
                key={sourceRecord.id}
                type="button"
                onClick={() => onSelectStructure(sourceRecord.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-atlas-border bg-atlas-panel px-2 py-1 text-xs font-medium text-atlas-ink hover:border-atlas-ochre hover:text-atlas-ochreLink transition-colors"
              >
                <span>{sourceRecord.name}</span>
                {fact.extent && fact.extent !== 'full' && (
                  <span className="text-atlas-muted font-normal">({fact.extent})</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Structured clinical table */}
      <dl className="divide-y divide-atlas-border border-t border-b border-atlas-border text-xs">
        {continuationOf.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">Origin</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed space-y-1">
              {continuationOf.map(({ targetRecord, fact }) => (
                <div key={targetRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(targetRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {targetRecord.name}
                  </button>
                  {fact.note ? <span className="text-atlas-muted"> — {fact.note}</span> : null}
                </div>
              ))}
            </dd>
          </div>
        )}

        {arteryBranches.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">Continuations</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed flex flex-wrap gap-x-2 gap-y-1">
              {arteryBranches.map(({ sourceRecord }, idx) => (
                <React.Fragment key={sourceRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(sourceRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {sourceRecord.name}
                  </button>
                  {idx < arteryBranches.length - 1 ? <span className="text-atlas-muted">·</span> : null}
                </React.Fragment>
              ))}
            </dd>
          </div>
        )}

        {drainsTo.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">
              {rec.type === 'lymph' ? 'Next nodes' : 'Drains into'}
            </dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed space-y-1">
              {drainsTo.map(({ targetRecord, fact }) => (
                <div key={targetRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(targetRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {targetRecord.name}
                  </button>
                  {fact.note ? <span className="text-atlas-muted"> — {fact.note}</span> : null}
                </div>
              ))}
            </dd>
          </div>
        )}

        {tributaries.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">
              {rec.type === 'lymph' ? 'Receives from' : 'Tributaries'}
            </dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed flex flex-wrap gap-x-2 gap-y-1">
              {tributaries.map(({ sourceRecord }, idx) => (
                <React.Fragment key={sourceRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(sourceRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {sourceRecord.name}
                  </button>
                  {idx < tributaries.length - 1 ? <span className="text-atlas-muted">·</span> : null}
                </React.Fragment>
              ))}
            </dd>
          </div>
        )}

        {suppliedBy.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">Blood supply</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed space-y-1">
              {suppliedBy.map(({ targetRecord, fact }) => (
                <div key={targetRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(targetRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {targetRecord.name}
                  </button>
                  {fact.note ? <span className="text-atlas-muted"> — {fact.note}</span> : null}
                </div>
              ))}
            </dd>
          </div>
        )}

        {uniqueSameNervePeers.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">Same nerve</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed flex flex-wrap gap-x-2 gap-y-1">
              {uniqueSameNervePeers.map((peer, idx) => (
                <React.Fragment key={peer.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(peer.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {peer.name}
                  </button>
                  {idx < uniqueSameNervePeers.length - 1 ? (
                    <span className="text-atlas-muted">·</span>
                  ) : null}
                </React.Fragment>
              ))}
            </dd>
          </div>
        )}

        {musclesFedByArtery.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">Supplies</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed flex flex-wrap gap-x-2 gap-y-1">
              {musclesFedByArtery.map(({ sourceRecord }, idx) => (
                <React.Fragment key={sourceRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(sourceRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {sourceRecord.name}
                  </button>
                  {idx < musclesFedByArtery.length - 1 ? (
                    <span className="text-atlas-muted">·</span>
                  ) : null}
                </React.Fragment>
              ))}
            </dd>
          </div>
        )}

        {nervesAtRiskOnBone.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">Nerves at risk</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed space-y-1">
              {nervesAtRiskOnBone.map(({ sourceRecord, fact }) => (
                <div key={sourceRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(sourceRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {sourceRecord.name}
                  </button>
                  {fact.note ? <span className="text-atlas-muted"> — {fact.note}</span> : null}
                </div>
              ))}
            </dd>
          </div>
        )}

        {bonesAtRiskForNerve.length > 0 && (
          <div className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">Fracture risk</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed space-y-1">
              {bonesAtRiskForNerve.map(({ targetRecord, fact }) => (
                <div key={targetRecord.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(targetRecord.id)}
                    className="font-medium text-atlas-ochreLink underline decoration-atlas-ochre/60 underline-offset-2 hover:text-atlas-ink"
                  >
                    {targetRecord.name}
                  </button>
                  {fact.note ? <span className="text-atlas-muted"> — {fact.note}</span> : null}
                </div>
              ))}
            </dd>
          </div>
        )}

        {rec.details.map((detail) => (
          <div key={detail.field} className="grid grid-cols-12 gap-2 py-2.5">
            <dt className="col-span-4 font-medium text-atlas-muted">{FIELD_LABELS[detail.field]}</dt>
            <dd className="col-span-8 text-atlas-ink leading-relaxed">
              <RichText text={detail.text} onSelectStructure={onSelectStructure} />
            </dd>
          </div>
        ))}
      </dl>

      {/* Meshes grouped into this record */}
      <div className="text-xs text-atlas-muted flex items-center gap-1.5 flex-wrap">
        <Link2 className="w-3.5 h-3.5 shrink-0" />
        <span>{rec.type === 'space' ? 'Highlighted parts:' : 'Model parts:'}</span>
        {getShownMeshes(rec).map((m) => (
          <span key={m} className="rounded bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-atlas-ink">
            {m}
          </span>
        ))}
      </div>

      {/* Sources */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center text-xs">
          <button
            type="button"
            onClick={() => setShowSources((v) => !v)}
            className="inline-flex items-center gap-1.5 font-medium text-atlas-muted hover:text-atlas-ink"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {showSources ? 'Hide sources' : `Sources (${uniqueSources.length})`}
          </button>
        </div>

        {showSources && (
          <ul className="rounded-lg border border-atlas-border bg-atlas-panelSoft/70 p-2.5 space-y-1 text-xs text-atlas-muted list-disc pl-5">
            {uniqueSources.map((src) => (
              <li key={src}>{src}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
