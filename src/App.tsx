import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Share2,
  Tag,
} from 'lucide-react';
import type { PrintPart } from './lib/printExport';
import type { CameraPreset, QuizVisualState } from './components/AnatomyScene';
import { BodyMap } from './components/BodyMap';
import { SceneBoundary, SceneLoading } from './components/SceneStatus';
import { CompareBar, type ComparePane } from './components/CompareBar';
import { CreditsModal } from './components/CreditsModal';
import { CtPane } from './components/CtPane';
import { FactsPanel } from './components/FactsPanel';
import { SliceControls, type SliceExtent } from './components/SliceControls';
import { LayersPanel, type LayersPanelProps } from './components/LayersPanel';
import { PhoneLayersPanel } from './components/PhoneLayersPanel';
import { PhoneSearch, TopBarSearch } from './components/StructureSearch';
import { NerveMapPanel } from './components/NerveMapPanel';
import { QuizPanel } from './components/QuizPanel';
import {
  getNerveMapRegionMeta,
  getRegionalLesionById,
  mapStructureToRegionalLesion,
  resolveRegionalLesionHighlights,
} from './data/regionalNerveMaps';
import {
  getMeshesForBase,
  getMeshInfo,
  matchInThisBody,
  getSelectionLabel,
  getSelectionMeshes,
  getShownMeshes,
  getStructureById,
  getSelectedSide,
  getSide,
  getStructureForMesh,
  getScopeForRecord,
  isSameSelection,
  stripSide,
  resolveSelectionHighlights,
} from './lib/anatomyGraph';
import { SLICE_AXES } from './lib/sliceAxes';
import { loadCtScan, getCtView, fromCtSlice, nearestCut, partCentre, partReaches, toCtSlice, findCtLabels, type CtLabel, type CtScan } from './lib/ctScan';
import { getSpineLevel, levelCaption, levelRange } from './lib/spineLevels';
import { useMediaQuery } from './lib/useMediaQuery';
import { useRegionView } from './lib/useRegionView';
import { buildAllQuizQuestions, filterQuizQuestions } from './lib/quizEngine';
import { getLimbView, isSameLimb, keepSide } from './lib/limbViews';
import { getCtRegion, isOnCt } from './lib/ctRegions';
import { getScopeForMeshes, type SearchResult } from './lib/search';
import { CARRIED, IS_FEMALE, carryAcross } from './data/body';
import { buildShareableUrl, parseViewFromUrl } from './lib/urlState';
import {
  type CameraSnapshot,
  type CuratedRegionId,
  type LayerId,
  type QuizCategoryFilter,
  type QuizModeFilter,
  type QuizRegionFilter,
  type BodySide,
  type SelectedItem,
  type SliceState,
  type ViewScope,
} from './types/anatomy';

// The 3D engine is most of the JavaScript, so the page shows first and the 3D view follows.
const sceneModule = import('./components/AnatomyScene');
// A failure is reported when the scene renders, by SceneBoundary
sceneModule.catch(() => {});
const PrintDialog = lazy(() => import('./components/PrintDialog').then((m) => ({ default: m.PrintDialog })));
const AnatomyScene = lazy(() => sceneModule.then((m) => ({ default: m.AnatomyScene })));

type SidebarTab = 'facts' | 'nerve-map' | 'quiz';
type MobileSheetSnap = 'peek' | 'half' | 'full';
type PhoneTab = 'layers' | SidebarTab;

/** Tabs of the phone's bottom panel: id, label and colours when open. */
const PHONE_TABS: Array<[PhoneTab, string, string]> = [
  ['layers', 'Layers', 'bg-atlas-ink text-atlas-panel'],
  ['facts', 'Facts', 'bg-atlas-ink text-atlas-panel'],
  ['nerve-map', 'Nerve map', 'bg-atlas-ochre text-white'],
  ['quiz', 'Quiz', 'bg-atlas-teal text-white'],
];

const DEFAULT_OPACITY: Record<LayerId, number> = {
  bones: 1,
  ligaments: 1,
  cartilage: 1,
  muscles: 1,
  arteries: 1,
  veins: 1,
  nerves: 1,
  lymphatics: 1,
  organs: 1,
};

/** One each: the two quizzes differ in length, so a saved place in one is another question in the other. */
const STORAGE_KEY = IS_FEMALE ? 'anatomy_atlas_progress_v3_female' : 'anatomy_atlas_progress_v3';

interface QuizAttemptState {
  correct: boolean;
  submittedLabel: string;
  wrongMeshBase: string | null;
}

interface SavedProgress {
  quizIndex: number;
  quizAnswers: Record<string, boolean>;
  quizAttempt: QuizAttemptState | null;
  quizRegionFilter: QuizRegionFilter;
  quizModeFilter: QuizModeFilter;
  quizCategoryFilter: QuizCategoryFilter;
}

const EMPTY_PROGRESS: SavedProgress = {
  quizIndex: 0,
  quizAnswers: {},
  quizAttempt: null,
  quizRegionFilter: 'all',
  quizModeFilter: 'all',
  quizCategoryFilter: 'all',
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      quizIndex: typeof parsed.quizIndex === 'number' && parsed.quizIndex >= 0 ? parsed.quizIndex : 0,
      quizAnswers:
        parsed.quizAnswers && typeof parsed.quizAnswers === 'object' ? parsed.quizAnswers : {},
      quizAttempt: parsed.quizAttempt ?? null,
      quizRegionFilter: parsed.quizRegionFilter ?? 'all',
      quizModeFilter: parsed.quizModeFilter ?? 'all',
      quizCategoryFilter: parsed.quizCategoryFilter ?? 'all',
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export default function App() {
  const initialUrlState = useMemo(
    () => (typeof window !== 'undefined' ? parseViewFromUrl(window.location.search) : {}),
    []
  );

  const initialScope: ViewScope = initialUrlState.scope ?? 'whole-body';
  const { scope, visibleLayers, setVisibleLayers, moveToScope, openRegion, resetLayers } = useRegionView(
    initialScope,
    initialUrlState.visibleLayers
  );
  const [layerOpacity, setLayerOpacity] = useState<Record<LayerId, number>>({ ...DEFAULT_OPACITY, ...CARRIED.opacity });
  const [showAttachments, setShowAttachments] = useState<boolean>(
    initialUrlState.showAttachments ?? false
  );
  const [isolated, setIsolated] = useState<boolean>(initialUrlState.isolated ?? false);
  const [hiddenMeshes, setHiddenMeshes] = useState<Set<string>>(() => new Set(matchInThisBody(CARRIED.hidden ?? [])));
  const [hiddenHistory, setHiddenHistory] = useState<string[][]>(() =>
    (CARRIED.history ?? []).map(matchInThisBody).filter((step) => step.length > 0)
  );

  // Selected structures in click order. The last one is active: it drives the facts, label and camera.
  const [selection, setSelection] = useState<SelectedItem[]>(initialUrlState.selection ?? []);
  const [selectSeveral, setSelectSeveral] = useState(false);
  const activeItem = selection[selection.length - 1];
  const selectedStructureId = activeItem?.kind === 'structure' ? activeItem.id : null;
  const selectedRawMeshName = activeItem?.kind === 'mesh' ? activeItem.name : null;
  const selectedSide = getSelectedSide(activeItem);
  const [hoveredMeshName, setHoveredMeshName] = useState<string | null>(null);
  const [hoveredAttachmentLabel, setHoveredAttachmentLabel] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<SidebarTab>('facts');
  const [desktopLayersOpen, setDesktopLayersOpen] = useState(true);
  /** On phones Layers and Facts share the 'facts' tab, so the rest of the app treats them alike */
  const [phoneLayersTab, setPhoneLayersTab] = useState(() => selection.length === 0);
  const phoneDragStart = useRef<number | null>(null);
  const hadSelection = useRef(selection.length > 0);
  useEffect(() => {
    // Selecting opens the facts; clearing goes back to Layers
    if (selection.length > 0 || hadSelection.current) setPhoneLayersTab(selection.length === 0);
    hadSelection.current = selection.length > 0;
  }, [selection]);
  const [mobileSheetSnap, setMobileSheetSnap] = useState<MobileSheetSnap>('half');
  const [showCalloutLabel, setShowCalloutLabel] = useState(true);
  const [slice, setSlice] = useState<SliceState | null>(initialUrlState.slice ?? null);
  /** The flat slice is always seen straight on, so there is nothing to turn. */
  const showsFlatSlice = Boolean(slice?.flat) && activeTab !== 'quiz';
  const [sliceExtent, setSliceExtent] = useState<SliceExtent | null>(null);
  /** The scan sits beside the flat slice, with one set of controls for both. */
  const comparesCt = Boolean(slice?.ct) && activeTab !== 'quiz';
  const [comparePane, setComparePane] = useState<ComparePane>('both');
  // On tablets the two pictures need the width, so beside a CT the layers open over them instead
  const isTabletWide = useMediaQuery('(max-width: 1279px)');
  const tucksLayers = comparesCt && isTabletWide;
  const [tuckedLayersOpen, setTuckedLayersOpen] = useState(false);
  const layersOpen = tucksLayers ? tuckedLayersOpen : desktopLayersOpen;
  useEffect(() => {
    if (!tucksLayers) setTuckedLayersOpen(false);
  }, [tucksLayers]);
  const [wholeCtScan, setCtScan] = useState<CtScan | null>(null);
  const ctScan = useMemo(() => wholeCtScan && getCtView(wholeCtScan, scope), [wholeCtScan, scope]);
  const [ctFailed, setCtFailed] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const cameraSnapshotRef = useRef<CameraSnapshot | null>(null);
  const getShownPartsRef = useRef<((names: Set<string>) => PrintPart[]) | null>(null);
  const [printJob, setPrintJob] = useState<{ parts: PrintPart[]; title: string } | null>(null);
  const closePrint = useCallback(() => setPrintJob(null), []);
  // A link with a cut but no saved camera opens looking straight at the slice
  const opensOnSlice = Boolean(initialUrlState.slice && !initialUrlState.camera);
  const [activeViewPreset, setActiveViewPreset] = useState<'front' | 'back' | 'left' | 'right' | null>(
    initialUrlState.camera || opensOnSlice ? null : 'front'
  );
  const [cameraPreset, setCameraPreset] = useState<{ preset: CameraPreset; seq: number } | null>(
    opensOnSlice ? { preset: 'slice-facing', seq: 1 } : null
  );
  const [focusRequest, setFocusRequest] = useState<{
    structureId: string | null;
    rawMeshName: string | null;
    /** Zoom to exactly these parts, e.g. one tendon of a muscle */
    bases?: string[];
    side?: BodySide;
    seq: number;
  } | null>(null);

  // Multi-region Nerve Map state (all 5 body regions)
  const [nerveMapRegion, setNerveMapRegion] = useState<CuratedRegionId>('upper-limb');
  const [selectedLesionId, setSelectedLesionId] = useState<string>('musculocutaneous-nerve');

  // Multi-region Quiz state (all 5 regions + 4 modes + structure-type filters)
  const initialProgress = useMemo(() => loadProgress(), []);
  const [quizRegionFilter, setQuizRegionFilter] = useState<QuizRegionFilter>(
    initialProgress.quizRegionFilter
  );
  const [quizModeFilter, setQuizModeFilter] = useState<QuizModeFilter>(
    initialProgress.quizModeFilter
  );
  const [quizCategoryFilter, setQuizCategoryFilter] = useState<QuizCategoryFilter>(
    initialProgress.quizCategoryFilter
  );
  const [quizIndex, setQuizIndex] = useState(initialProgress.quizIndex);
  const [quizAttempt, setQuizAttempt] = useState<QuizAttemptState | null>(
    initialProgress.quizAttempt
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<string, boolean>>(
    initialProgress.quizAnswers
  );

  useEffect(() => {
    try {
      const payload: SavedProgress = {
        quizIndex,
        quizAnswers,
        quizAttempt,
        quizRegionFilter,
        quizModeFilter,
        quizCategoryFilter,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [quizIndex, quizAnswers, quizAttempt, quizRegionFilter, quizModeFilter, quizCategoryFilter]);

  const allQuizQuestions = useMemo(() => buildAllQuizQuestions(), []);

  const quizQuestions = useMemo(
    () => filterQuizQuestions(allQuizQuestions, quizRegionFilter, quizModeFilter, quizCategoryFilter),
    [allQuizQuestions, quizRegionFilter, quizModeFilter, quizCategoryFilter]
  );

  const safeQuizIndex = quizQuestions.length > 0 ? Math.min(quizIndex, quizQuestions.length - 1) : 0;
  const currentQuestion = quizQuestions[safeQuizIndex] ?? null;

  const quizScore = useMemo(() => {
    let correct = 0;
    let total = 0;
    for (const q of quizQuestions) {
      if (q.id in quizAnswers) {
        total += 1;
        if (quizAnswers[q.id]) correct += 1;
      }
    }
    return { correct, total };
  }, [quizQuestions, quizAnswers]);

  const highlight = useMemo(() => {
    if (activeTab === 'nerve-map') {
      return resolveRegionalLesionHighlights(selectedLesionId);
    }
    return resolveSelectionHighlights(selection);
  }, [activeTab, selectedLesionId, selection]);

  const quizVisual = useMemo<QuizVisualState>(() => {
    if (activeTab !== 'quiz' || !currentQuestion) {
      return {
        active: false,
        answered: false,
        markedIds: new Set(),
        correctIds: new Set(),
        wrongMeshBase: null,
        highlightIds: new Set(),
      };
    }
    return {
      active: true,
      answered: quizAttempt !== null,
      markedIds: new Set(currentQuestion.markedIds ?? []),
      correctIds: new Set(currentQuestion.targetIds),
      wrongMeshBase: quizAttempt?.wrongMeshBase ?? null,
      highlightIds: new Set(currentQuestion.highlightIds),
    };
  }, [activeTab, currentQuestion, quizAttempt]);

  const triggerPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }));
    if (preset === 'front' || preset === 'back' || preset === 'left' || preset === 'right') {
      setActiveViewPreset(preset);
    } else if (preset === 'slice-facing') {
      setActiveViewPreset(null);
    } else if (preset === 'back-spine') {
      setActiveViewPreset('back');
    } else {
      setActiveViewPreset('front');
    }
  }, []);

  /** Show a whole region. An earlier zoom to a structure must not override its framing. */
  const frameRegion = useCallback(
    (next: ViewScope) => {
      setFocusRequest(null);
      triggerPreset(next);
    },
    [triggerPreset]
  );

  const handleManualCameraMove = useCallback(() => {
    setActiveViewPreset((prev) => (prev === null ? prev : null));
  }, []);

  const handleChangeScope = useCallback(
    (next: ViewScope) => {
      openRegion(next);
      // Switching side shows the same structures, so keep them selected
      if (!isSameLimb(next, scope)) {
        setIsolated(false);
        // Clear selection when jumping into a different isolated region so stale panels don't linger
        if (next !== 'whole-body' && next !== 'upper-limb') {
          setSelection([]);
          setSelectSeveral(false);
        }
      }
      // An earlier zoom to a structure must not override the new region's framing
      setFocusRequest(null);
      // Heights belong to the old region, so start from the middle of the new one
      setSlice((prev) => prev && { ...prev, position: null });
      triggerPreset(slice ? 'slice-facing' : next);
    },
    [scope, slice, openRegion, triggerPreset]
  );

  const handleChangeSlice = useCallback(
    (next: SliceState | null) => {
      setSlice(next);
      // Going back to 3D keeps the view, so the body appears around the slice being looked at
      const turned =
        next?.ct !== slice?.ct || next?.axis !== slice?.axis || next?.flipped !== slice?.flipped || (next?.flat && !slice?.flat);
      if (turned) {
        setFocusRequest(null);
        triggerPreset(next ? 'slice-facing' : scope);
      }
    },
    [slice, scope, triggerPreset]
  );

  const handleMoveSlice = useCallback((position: number) => {
    setSlice((prev) => prev && { ...prev, position });
  }, []);

  const handleToggleSlice = useCallback(() => {
    handleChangeSlice(slice ? null : { axis: 'axial', position: null, flipped: false, flat: false, thick: false });
  }, [slice, handleChangeSlice]);

  const selectStructureById = useCallback(
    (structureId: string, shouldFocus = true) => {
      setActiveTab('facts');
      // Following a link from a right muscle to its nerve stays on the right
      setSelection([{ kind: 'structure', id: structureId, side: selectedSide }]);
      const rec = getStructureById(structureId);
      if (rec) {
        moveToScope(getScopeForRecord(rec, scope));
        const layerMap: Record<string, LayerId> = {
          bone: 'bones',
          ligament: 'ligaments',
          tendon: 'ligaments',
          bursa: 'ligaments',
          cartilage: 'cartilage',
          muscle: 'muscles',
          artery: 'arteries',
          vein: 'veins',
          nerve: 'nerves',
          lymph: 'lymphatics',
          organ: 'organs',
        };
        const isCartilage = rec.meshes.some((base) =>
          getMeshesForBase(base).some((name) => getMeshInfo(name)?.layer === 'cartilage')
        );
        const targetLayer = isCartilage ? 'cartilage' : layerMap[rec.type];
        if (rec.type === 'space') {
          const layers = getShownMeshes(rec).flatMap(getMeshesForBase).map((name) => getMeshInfo(name)?.layer);
          setVisibleLayers((prev) => layers.reduce((all, l) => (l ? { ...all, [l]: true } : all), prev));
        }
        if (rec.view) setActiveViewPreset(rec.view.from);
        if (targetLayer) {
          setVisibleLayers((prev) => (prev[targetLayer] ? prev : { ...prev, [targetLayer]: true }));
        }
        if (rec.type === 'muscle') {
          setVisibleLayers((prev) => (prev.nerves ? prev : { ...prev, nerves: true }));
        }
        if (rec.type === 'nerve') {
          setVisibleLayers((prev) => (prev.muscles ? prev : { ...prev, muscles: true }));
        }
      }
      if (shouldFocus) {
        setFocusRequest((prev) => ({ structureId, rawMeshName: null, side: selectedSide, seq: (prev?.seq ?? 0) + 1 }));
      }
    },
    [scope, moveToScope, selectedSide]
  );

  // A plain link to a space opens like a search for it: seen from its side, with its layers on
  useEffect(() => {
    if (initialUrlState.camera || initialUrlState.slice) return;
    if (selectedStructureId && getStructureById(selectedStructureId)?.view) selectStructureById(selectedStructureId);
    // Only for the link the app opened with
  }, []);

  const handleSubmitQuizAnswer = useCallback(
    (correct: boolean, submittedLabel: string, wrongMeshBase: string | null = null) => {
      if (!currentQuestion || quizAttempt !== null) return;
      setQuizAttempt({ correct, submittedLabel, wrongMeshBase });
      setQuizAnswers((prev) =>
        currentQuestion.id in prev ? prev : { ...prev, [currentQuestion.id]: correct }
      );
    },
    [currentQuestion, quizAttempt]
  );

  const handleResetQuiz = useCallback(() => {
    setQuizAttempt(null);
    setQuizAnswers({});
    setQuizIndex(0);
  }, []);

  const handleNextQuizQuestion = useCallback(() => {
    setQuizAttempt(null);
    if (safeQuizIndex + 1 < quizQuestions.length) {
      setQuizIndex(safeQuizIndex + 1);
    } else {
      setQuizAnswers({});
      setQuizIndex(0);
    }
  }, [safeQuizIndex, quizQuestions.length]);

  const handleChangeQuizRegion = useCallback((r: QuizRegionFilter) => {
    setQuizRegionFilter(r);
    setQuizIndex(0);
    setQuizAttempt(null);
    setQuizAnswers({});
  }, []);

  const handleChangeQuizMode = useCallback((m: QuizModeFilter) => {
    setQuizModeFilter(m);
    setQuizIndex(0);
    setQuizAttempt(null);
    setQuizAnswers({});
  }, []);

  const handleChangeQuizCategory = useCallback((c: QuizCategoryFilter) => {
    setQuizCategoryFilter(c);
    setQuizIndex(0);
    setQuizAttempt(null);
    setQuizAnswers({});
  }, []);

  useEffect(() => {
    if (!comparesCt || wholeCtScan || ctFailed) return;
    let wanted = true;
    loadCtScan().then(
      (scan) => wanted && setCtScan(scan),
      () => wanted && setCtFailed(true)
    );
    return () => {
      wanted = false;
    };
  }, [comparesCt, wholeCtScan, ctFailed]);

  const sliceAxis = slice?.axis ?? 'axial';
  const sliceNormal = SLICE_AXES[sliceAxis].normal;
  const slicePosition = sliceExtent
    ? Math.min(
        sliceExtent.max[sliceNormal],
        Math.max(sliceExtent.min[sliceNormal], slice?.position ?? sliceExtent.start[sliceNormal])
      )
    : null;
  /** Null where naming a vertebra means nothing: other slice directions, the limbs and the brain. */
  const spineLevel =
    sliceAxis === 'axial' && slicePosition !== null && scope !== 'brain' && !getLimbView(scope)
      ? getSpineLevel(slicePosition)
      : null;
  const ctRegion = getCtRegion(scope, sliceAxis);
  const ctIndex =
    ctScan && slicePosition !== null && isOnCt(scope)
      ? Math.round(toCtSlice(ctScan, sliceAxis, slicePosition))
      : -1;
  const selectedMeshes = useMemo(() => new Set(selection.flatMap(getSelectionMeshes)), [selection]);
  const handlePrint = () =>
    setPrintJob({
      parts: getShownPartsRef.current?.(selectedMeshes) ?? [],
      title: selection.length > 3 ? `${selection.length} structures` : selection.map(getSelectionLabel).join(', '),
    });
  const selectedLabel = selection.length === 1 ? getSelectionLabel(selection[0]) : null;
  const [ctGroupName, setCtGroupName] = useState<{ name: string; selection: SelectedItem[] } | null>(null);
  const selectedName =
    selectedLabel ??
    (ctGroupName?.selection === selection
      ? ctGroupName.name
      : selection.length > 0
      ? `${selection.length} structures`
      : null);

  /** Nearest cut through the selection on the model when the current slice misses it, otherwise null. */
  const missedOnModel = useMemo(() => {
    if (!comparesCt || !ctScan || slicePosition === null) return null;
    const parts = findCtLabels(ctScan, selectedMeshes)
      .flatMap((l) => ctScan.labels[l - 1]!.parts)
      .filter((p) => selectedMeshes.has(p.mesh));
    if (parts.length === 0 || parts.some((p) => partReaches(p, sliceAxis, slicePosition))) return null;
    const cuts = parts.map((part) => ({ part, cut: nearestCut(part, sliceAxis, slicePosition) }));
    return cuts.sort((a, b) => Math.abs(a.cut - slicePosition) - Math.abs(b.cut - slicePosition))[0];
  }, [comparesCt, ctScan, slicePosition, selectedMeshes, sliceAxis]);

  const elsewhereOnModel =
    spineLevel && missedOnModel
      ? levelRange(getSpineLevel(missedOnModel.part.hi[1]), getSpineLevel(missedOnModel.part.lo[1]), spineLevel)
      : '';

  /** The model and the scan always stay at the same level. */
  const moveBothTo = (next: number) => {
    if (!sliceExtent) return;
    const position = Math.min(sliceExtent.max[sliceNormal], Math.max(sliceExtent.min[sliceNormal], next));
    setSlice((prev) => prev && { ...prev, position });
  };
  const goToCtSlice = (index: number) => ctScan && moveBothTo(fromCtSlice(ctScan, sliceAxis, index));

  const handleScrollCt = (pixels: number) => {
    if (slicePosition !== null) moveBothTo(slicePosition - pixels * 0.00005);
  };

  const handleClearSelection = useCallback(() => {
    setSelection([]);
    setSelectSeveral(false);
    setIsolated(false);
  }, []);

  const handleRemoveFromSelection = useCallback(
    (item: SelectedItem) => {
      const rest = selection.filter((x) => !isSameSelection(x, item));
      if (rest.length === 0) handleClearSelection();
      else setSelection(rest);
    },
    [selection, handleClearSelection]
  );

  const handleActivateSelected = useCallback((item: SelectedItem) => {
    setSelection((prev) => [...prev.filter((x) => !isSameSelection(x, item)), item]);
  }, []);

  const handleSelectMesh = useCallback(
    (originalName: string, baseName: string, additive: boolean) => {
      const rec = getStructureForMesh(originalName, baseName);

      if (activeTab === 'quiz' && currentQuestion) {
        if (currentQuestion.kind !== 'find_it' || quizAttempt !== null) return;
        const isCorrect = rec !== null && currentQuestion.targetIds.includes(rec.id);
        handleSubmitQuizAnswer(
          isCorrect,
          rec ? rec.name : originalName,
          isCorrect ? null : baseName
        );
        return;
      }

      // Two-way 3D -> Multi-region Nerve Map sync
      if (activeTab === 'nerve-map' && rec) {
        const mapped = mapStructureToRegionalLesion(rec.id);
        if (mapped) {
          setNerveMapRegion(mapped.region);
          setSelectedLesionId(mapped.lesionId);
          return;
        }
      }

      const item: SelectedItem = rec
        ? { kind: 'structure', id: rec.id, side: getSide(originalName) }
        : { kind: 'mesh', name: originalName };
      if (activeTab === 'facts' && (additive || selectSeveral)) {
        if (selection.some((x) => isSameSelection(x, item))) {
          handleRemoveFromSelection(item);
          return;
        }
        setSelection([...selection, item]);
      } else {
        setSelection([item]);
      }

      if (rec) {
        if (rec.type === 'muscle') {
          setVisibleLayers((prev) => (prev.nerves ? prev : { ...prev, nerves: true }));
        } else if (rec.type === 'nerve') {
          setVisibleLayers((prev) => (prev.muscles ? prev : { ...prev, muscles: true }));
        }
      }
    },
    [
      activeTab,
      currentQuestion,
      quizAttempt,
      handleSubmitQuizAnswer,
      selection,
      selectSeveral,
      handleRemoveFromSelection,
    ]
  );

  const handleHideCurrent = useCallback(() => {
    // Both sides are highlighted together, so hide both. A group is one undo step.
    const toHide = selection.flatMap(getSelectionMeshes);
    if (toHide.length === 0) return;

    setHiddenMeshes((prev) => {
      const next = new Set(prev);
      toHide.forEach((n) => next.add(n));
      return next;
    });
    setHiddenHistory((prev) => [...prev, toHide]);
    handleClearSelection();
  }, [selection, handleClearSelection]);

  const handleUndo = useCallback(() => {
    setHiddenHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setHiddenMeshes((curr) => {
        const next = new Set(curr);
        last.forEach((n) => next.delete(n));
        return next;
      });
      return prev.slice(0, -1);
    });
  }, []);

  const handleResetAll = useCallback(() => {
    resetLayers();
    setLayerOpacity(DEFAULT_OPACITY);
    setShowAttachments(false);
    setIsolated(false);
    setHiddenMeshes(new Set());
    setHiddenHistory([]);
    setSlice(null);
    handleClearSelection();
    triggerPreset(scope);
  }, [handleClearSelection, triggerPreset, scope]);

  const handleShowMuscleAttachments = useCallback(() => {
    setShowAttachments((prev) => {
      const next = !prev;
      if (next) {
        setVisibleLayers((v) => ({ ...v, bones: true }));
        setLayerOpacity((op) => ({ ...op, muscles: Math.min(op.muscles, 0.45) }));
      } else {
        setLayerOpacity((op) => ({ ...op, muscles: 1 }));
      }
      return next;
    });
  }, []);

  const handleShareView = useCallback(async () => {
    const url = buildShareableUrl({
      selection,
      scope,
      visibleLayers,
      showAttachments,
      isolated,
      slice,
      camera: cameraSnapshotRef.current,
    });
    window.history.replaceState(null, '', url);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback: URL is already placed in browser address bar
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 2000);
  }, [selection, scope, visibleLayers, showAttachments, isolated, slice]);

  /** Reloads with the other body, in the same view. */
  const handleSwitchBody = () => {
    const view = {
      selection,
      scope,
      visibleLayers,
      showAttachments,
      isolated,
      slice,
      camera: cameraSnapshotRef.current ?? initialUrlState.camera ?? null,
    };
    carryAcross({ opacity: layerOpacity, hidden: [...hiddenMeshes], history: hiddenHistory });
    // So the Back button returns to this view
    window.history.replaceState(null, '', buildShareableUrl(view));
    window.location.assign(buildShareableUrl({ ...view, female: !IS_FEMALE }));
  };

  /** Tapping the scan selects the same structure in the atlas. */
  const handlePickCt = (label: CtLabel, additive: boolean) => {
    let { parts } = label;
    if (label.byLevel && slicePosition !== null) {
      const distance = (p: CtLabel['parts'][number]) =>
        partReaches(p, sliceAxis, slicePosition) ? 0 : Math.abs(partCentre(p, sliceAxis) - slicePosition);
      parts = [[...parts].sort((a, b) => distance(a) - distance(b))[0]];
    }
    if (parts.length === 1) {
      handleSelectMesh(parts[0].mesh, stripSide(parts[0].mesh), additive);
      return;
    }
    const items: SelectedItem[] = [];
    for (const { mesh } of parts) {
      const rec = getStructureForMesh(mesh);
      const item: SelectedItem = rec
        ? { kind: 'structure', id: rec.id, side: getSide(mesh) }
        : { kind: 'mesh', name: mesh };
      if (!items.some((x) => isSameSelection(x, item))) items.push(item);
    }
    setActiveTab('facts');
    setSelection(items);
    setCtGroupName({ name: label.name.replace(/^(Left|Right) (.)/, (_, _side, c: string) => c.toUpperCase()), selection: items });
  };

  const handleSearchSelect = useCallback(
    (result: SearchResult) => {
      setMobileSheetSnap((snap) => (snap === 'full' ? 'half' : snap));
      if (result.region) {
        handleChangeScope(keepSide(result.region, scope));
        return;
      }
      const meshes = result.items.flatMap(getSelectionMeshes);
      setActiveTab('facts');
      setSelectSeveral(false);
      setIsolated(false);
      // The facts panel shows the last item, so put a group's main structure there
      setSelection([...result.items.slice(1), result.items[0]]);

      const single = result.items.length === 1 ? result.items[0] : null;
      const record = single?.kind === 'structure' ? getStructureById(single.id) : null;
      moveToScope(record ? getScopeForRecord(record, scope) : getScopeForMeshes(meshes, scope));

      // Whatever was searched for must be visible: turn its layers on and bring back hidden parts
      setVisibleLayers((prev) => {
        const next = { ...prev };
        for (const name of meshes) {
          const layer = getMeshInfo(name)?.layer;
          if (layer) next[layer] = true;
        }
        if (record?.type === 'muscle') next.nerves = true;
        if (record?.type === 'nerve') next.muscles = true;
        return next;
      });
      setHiddenMeshes((prev) => {
        if (!meshes.some((name) => prev.has(name))) return prev;
        const next = new Set(prev);
        meshes.forEach((name) => next.delete(name));
        return next;
      });
      if (record?.view) setActiveViewPreset(record.view.from);
      setFocusRequest((prev) => ({
        structureId: record?.id ?? null,
        rawMeshName: null,
        bases: result.focus ?? meshes.map((name) => getMeshInfo(name)?.baseName ?? name),
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    [scope, moveToScope, handleChangeScope]
  );

  // Switch to the active nerve map's body region when opening or switching Nerve Map
  const handleChangeNerveMapRegion = useCallback(
    (nextRegion: CuratedRegionId) => {
      const meta = getNerveMapRegionMeta(nextRegion);
      setNerveMapRegion(nextRegion);
      setSelectedLesionId(meta.defaultLesionId);
      setIsolated(false);
      const nextScope = keepSide(nextRegion, scope);
      moveToScope(nextScope);
      setVisibleLayers((prev) => ({
        ...prev,
        bones: true,
        muscles: true,
        nerves: true,
        organs: nextRegion === 'thorax' || nextRegion === 'abdomen-pelvis' ? true : prev.organs,
      }));
      frameRegion(nextScope);
    },
    [scope, moveToScope, frameRegion]
  );

  const handleEnterNerveMap = useCallback(() => {
    setActiveTab('nerve-map');
    setIsolated(false);
    let targetRegion: CuratedRegionId = nerveMapRegion;
    // Treat every side of a limb like its main view
    const limbView = getLimbView(scope);
    const region = limbView ? limbView.limb.scopes[limbView.limb.defaultSide] : scope;
    if (selectedStructureId) {
      const mapped = mapStructureToRegionalLesion(selectedStructureId);
      if (mapped) {
        targetRegion = mapped.region;
        setNerveMapRegion(mapped.region);
        setSelectedLesionId(mapped.lesionId);
      }
    } else if (
      region === 'upper-limb' ||
      region === 'lower-limbs' ||
      region === 'head-neck' ||
      region === 'thorax' ||
      region === 'abdomen-pelvis' ||
      region === 'back-spine'
    ) {
      targetRegion = region;
      const meta = getNerveMapRegionMeta(region);
      setNerveMapRegion(region);
      setSelectedLesionId(meta.defaultLesionId);
    } else if (region === 'brain') {
      targetRegion = 'head-neck';
      const meta = getNerveMapRegionMeta('head-neck');
      setNerveMapRegion('head-neck');
      setSelectedLesionId(meta.defaultLesionId);
    } else if (region === 'pelvis-perineum') {
      targetRegion = 'abdomen-pelvis';
      setNerveMapRegion('abdomen-pelvis');
      setSelectedLesionId('pudendal-nerve');
    } else if (region === 'left-hand') {
      targetRegion = 'upper-limb';
      setNerveMapRegion('upper-limb');
      setSelectedLesionId('ulnar-nerve');
    } else if (region === 'left-knee') {
      targetRegion = 'lower-limbs';
      setNerveMapRegion('lower-limbs');
      setSelectedLesionId('common-fibular-nerve');
    } else if (region === 'left-foot') {
      targetRegion = 'lower-limbs';
      setNerveMapRegion('lower-limbs');
      setSelectedLesionId('tibial-nerve');
    }
    const nextScope = keepSide(targetRegion, scope);
    moveToScope(nextScope);
    setVisibleLayers((prev) => ({ ...prev, bones: true, muscles: true, nerves: true }));
    frameRegion(nextScope);
  }, [nerveMapRegion, scope, selectedStructureId, moveToScope, frameRegion]);

  const handleSelectLesion = useCallback(
    (lesionId: string) => {
      const node = getRegionalLesionById(lesionId);
      const targetRegion = node?.region ?? nerveMapRegion;
      setNerveMapRegion(targetRegion);
      setSelectedLesionId(lesionId);
      const nextScope = keepSide(targetRegion, scope);
      if (scope !== nextScope) {
        moveToScope(nextScope);
        frameRegion(nextScope);
      }
      setVisibleLayers((prev) => ({ ...prev, bones: true, muscles: true, nerves: true }));
    },
    [nerveMapRegion, scope, moveToScope, frameRegion]
  );

  // Enter Quiz and automatically frame the active question's body region
  const handleEnterQuiz = useCallback(() => {
    setActiveTab('quiz');
    setIsolated(false);
    const targetScope = keepSide(currentQuestion?.region ?? 'upper-limb', scope);
    moveToScope(targetScope);
    setVisibleLayers((prev) => ({
      ...prev,
      bones: true,
      ligaments: true,
      cartilage: true,
      muscles: true,
      arteries: true,
      veins: true,
      nerves: true,
      lymphatics: true,
      organs: true,
    }));
    frameRegion(targetScope);
  }, [currentQuestion?.region, scope, moveToScope, frameRegion]);

  // Keep the 3D scene framed on the active Quiz question's body region & auto-focus Name-It/Link-It targets
  useEffect(() => {
    if (activeTab !== 'quiz' || !currentQuestion) return;
    const desiredScope = keepSide(
      quizRegionFilter !== 'all' ? quizRegionFilter : currentQuestion.region,
      scope
    );
    if (scope !== desiredScope) {
      moveToScope(desiredScope);
      frameRegion(desiredScope);
    }
    if (currentQuestion.markedIds && currentQuestion.markedIds.length > 0 && !quizAttempt) {
      setFocusRequest((prev) => ({
        structureId: currentQuestion.markedIds![0],
        rawMeshName: null,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
  }, [activeTab, currentQuestion, quizAttempt, quizRegionFilter, scope, moveToScope, frameRegion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      // Sliders keep the focus after a drag, but nothing is typed into them
      const onSlider = e.target instanceof HTMLInputElement && e.target.type === 'range';
      if ((tag === 'INPUT' && !onSlider) || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') handleClearSelection();
      else if (e.key === '1') triggerPreset('front');
      else if (e.key === '2') triggerPreset('back');
      else if (e.key === '3') triggerPreset('left');
      else if (e.key === '4') triggerPreset('right');
      else if (e.repeat || creditsOpen) return;
      else if (e.key.toLowerCase() === 'h' && activeTab === 'facts') handleHideCurrent();
      else if (e.key.toLowerCase() === 'u' && activeTab !== 'quiz') handleUndo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, creditsOpen, handleClearSelection, handleHideCurrent, handleUndo, triggerPreset]);

  const hoveredLabel = useMemo(() => {
    if (!hoveredMeshName) return null;
    const rec = getStructureForMesh(hoveredMeshName);
    return rec ? rec.name : hoveredMeshName.replace(/\.[lr]$/, '');
  }, [hoveredMeshName]);

  const xrayActive =
    (!quizVisual.active && highlight.xrayNerveMeshBases.size > 0) ||
    (quizVisual.active && quizVisual.answered);

  const layersProps: LayersPanelProps = {
    scope,
    visibleLayers,
    layerOpacity,
    showAttachments,
    sliceOn: slice !== null,
    sliceAvailable: activeTab !== 'quiz',
    hiddenCount: hiddenMeshes.size,
    isolated,
    canUndo: hiddenHistory.length > 0,
    onChangeScope: handleChangeScope,
    onToggleLayer: (layer) => setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] })),
    onChangeOpacity: (layer, value) => setLayerOpacity((prev) => ({ ...prev, [layer]: value })),
    onToggleAttachments: () => setShowAttachments((v) => !v),
    onToggleSlice: handleToggleSlice,
    onUndo: handleUndo,
    onResetAll: handleResetAll,
    onSwitchBody: handleSwitchBody,
  };

  const showsPhoneLayers = activeTab === 'facts' && phoneLayersTab;
  const phoneTab: PhoneTab = showsPhoneLayers ? 'layers' : activeTab;
  // Layers fits its contents, so it opens no further than half
  const phoneSnap = showsPhoneLayers && mobileSheetSnap === 'full' ? 'half' : mobileSheetSnap;

  const openPhoneTab = (tab: PhoneTab) => {
    if (tab === 'nerve-map') handleEnterNerveMap();
    else if (tab === 'quiz') handleEnterQuiz();
    else {
      setActiveTab('facts');
      setPhoneLayersTab(tab === 'layers');
    }
    if (mobileSheetSnap === 'peek') setMobileSheetSnap('half');
  };

  const resizePhonePanel = (direction: 'up' | 'down') => {
    const snaps: MobileSheetSnap[] = showsPhoneLayers ? ['peek', 'half'] : ['peek', 'half', 'full'];
    const next = snaps[snaps.indexOf(phoneSnap) + (direction === 'up' ? 1 : -1)];
    if (next) setMobileSheetSnap(next);
  };
  const phonePanelOpensFurther = phoneSnap === 'peek' || (phoneSnap === 'half' && !showsPhoneLayers);

  const mobileSheetHeightClass = showsPhoneLayers
    ? 'max-h-[50%]'
    : phoneSnap === 'peek'
    ? 'h-[118px]'
    : phoneSnap === 'full'
    ? 'h-[80%]'
    : activeTab === 'facts'
    ? 'h-[max(38%,min(290px,50%))]'
    : 'h-[46%]';

  return (
    <div className="h-screen supports-[height:100dvh]:h-dvh w-screen flex flex-col overflow-hidden bg-atlas-paper text-atlas-ink">
      {/* Top Header */}
      <header className="relative h-12 shrink-0 border-b border-atlas-border bg-atlas-panel px-3 sm:px-4 flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => (tucksLayers ? setTuckedLayersOpen : setDesktopLayersOpen)((v) => !v)}
            className="hidden md:inline-flex items-center justify-center p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre"
            title={layersOpen ? 'Hide layers panel' : 'Show layers panel'}
            aria-label={layersOpen ? 'Hide layers panel' : 'Show layers panel'}
          >
            {layersOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>

          <h1 className="font-serif text-base sm:text-lg font-semibold tracking-tight truncate">
            Live Anatomy Atlas
          </h1>
        </div>

        {/* Hidden in the quiz, where it would give answers away */}
        {activeTab !== 'quiz' && <TopBarSearch onSelect={handleSearchSelect} />}

        {/* Top-Right Tools */}
        <div className="flex items-center gap-1.5 shrink-0">
          {activeTab !== 'quiz' && <PhoneSearch onSelect={handleSearchSelect} />}
          <button
            type="button"
            onClick={handleShareView}
            title="Copy shareable link restoring selection, layers, and camera"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs transition-colors ${
              shareCopied
                ? 'border-atlas-teal bg-teal-50 text-atlas-teal'
                : 'border-atlas-border text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre'
            }`}
          >
            {shareCopied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{shareCopied ? 'Copied' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCalloutLabel((v) => !v)}
            aria-pressed={showCalloutLabel}
            title="Toggle lateral leader-line label"
            className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded border text-xs transition-colors ${
              showCalloutLabel
                ? 'border-atlas-ochre/60 bg-atlas-panelSoft text-atlas-ink'
                : 'border-atlas-border text-atlas-muted hover:text-atlas-ink'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Label</span>
          </button>

          <button
            type="button"
            onClick={() => setCreditsOpen(true)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-atlas-border text-xs text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre"
          >
            <Info className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Credits</span>
          </button>

          <a
            href="https://musi.live/"
            target="_blank"
            rel="noopener"
            className="hidden sm:inline-flex items-center gap-2 ml-2 text-base font-semibold tracking-tight whitespace-nowrap text-atlas-ink"
          >
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#C26B4A]" />
            musi.live
          </a>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Desktop Left Rail: Scope + Attachments + 8 Layers */}
        {layersOpen && (
          <aside
            aria-label="Layers"
            className={`hidden md:flex md:flex-col w-64 shrink-0 border-r border-atlas-border p-3.5 overflow-y-auto atlas-scroll justify-between gap-4 ${
              tucksLayers ? 'absolute inset-y-0 left-0 z-30 bg-atlas-panelSoft shadow-lg' : 'bg-atlas-panelSoft/55'
            }`}
          >
            <LayersPanel {...layersProps} />
            <div className="pt-3 border-t border-atlas-border text-xs text-atlas-muted leading-relaxed">
              {IS_FEMALE
                ? 'Model: Z-Anatomy, BodyParts3D, BoneHub, Human Reference Atlas and Pilsen pelvic model (see Credits). CC BY-SA 4.0.'
                : 'Model: Z-Anatomy (CC BY-SA 4.0) & BodyParts3D.'}
            </div>
          </aside>
        )}

        {/* Center 3D Viewport */}
        <main className="flex-1 min-w-0 relative flex flex-col">
          {comparesCt && slice && (
            <CompareBar
              slice={slice}
              extent={sliceExtent}
              pane={comparePane}
              onChangePane={setComparePane}
              onChange={handleChangeSlice}
            />
          )}
          <div className={comparesCt ? 'flex-1 min-h-0 flex flex-col lg:flex-row' : 'contents'}>
          <div
            className={`scene-area flex-1 relative min-h-0 ${
              comparesCt ? `min-w-0 ${comparePane === 'ct' ? 'max-md:hidden' : ''}` : ''
            }`}
          >
            <SceneBoundary>
              <Suspense fallback={<SceneLoading />}>
                <AnatomyScene
                  scope={scope}
                  visibleLayers={visibleLayers}
                  layerOpacity={layerOpacity}
                  showAttachments={showAttachments}
                  isolated={isolated}
                  hiddenMeshes={hiddenMeshes}
                  highlight={highlight}
                  selectedStructureId={selectedStructureId}
                  selectedRawMeshName={selectedRawMeshName}
                  selectedSide={selectedSide}
                  hoveredMeshName={hoveredMeshName}
                  quizVisual={quizVisual}
                  cameraPreset={cameraPreset}
                  focusRequest={focusRequest}
                  initialCamera={initialUrlState.camera ?? null}
                  cameraSnapshotRef={cameraSnapshotRef}
                  getShownPartsRef={getShownPartsRef}
                  showCalloutLabel={
                    showCalloutLabel && activeTab === 'facts' && !creditsOpen
                  }
                  selectSeveral={selectSeveral && activeTab === 'facts'}
                  slice={activeTab === 'quiz' ? null : slice}
                  onSliceExtentChange={setSliceExtent}
                  onSliceMove={handleMoveSlice}
                  onSelectMesh={handleSelectMesh}
                  onHoverMesh={setHoveredMeshName}
                  onUnhoverMesh={(name) => setHoveredMeshName((prev) => (prev === name ? null : prev))}
                  onHoverAttachment={setHoveredAttachmentLabel}
                  onClearSelection={handleClearSelection}
                  onManualCameraMove={handleManualCameraMove}
                />
              </Suspense>
            </SceneBoundary>

            {comparesCt && (
              <>
                <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 text-xs font-medium">
                  Atlas model
                  {spineLevel && <span className="font-normal">{levelCaption(spineLevel)}</span>}
                </div>
                {slicePosition !== null && (
                  <div
                    className={`absolute left-2.5 top-8 z-10 w-16 rounded-md border border-atlas-border bg-atlas-panel/95 p-1.5 ${
                      comparePane === 'both' ? 'max-md:hidden' : ''
                    }`}
                  >
                    <BodyMap
                      axis={sliceAxis}
                      position={slicePosition}
                      extent={sliceExtent}
                      onMove={handleMoveSlice}
                      className="block w-full"
                    />
                  </div>
                )}
                {missedOnModel !== null && selectedName && (
                  <div className="absolute bottom-2 left-2.5 right-2.5 z-20 text-xs">
                    <span className="inline-block rounded border border-atlas-border bg-atlas-panel px-2 py-1 shadow-sm">
                      {elsewhereOnModel
                        ? `${selectedName} is at ${elsewhereOnModel} on the model.`
                        : `${selectedName} is not on this model slice.`}{' '}
                      <button
                        type="button"
                        onClick={() => moveBothTo(missedOnModel.cut)}
                        className="font-medium text-atlas-ochreLink underline underline-offset-2"
                      >
                        Show it
                      </button>
                    </span>
                  </div>
                )}
              </>
            )}

            {slice && !comparesCt && activeTab !== 'quiz' && (
              <div className="pointer-events-none absolute top-3 inset-x-3 z-20">
                <SliceControls
                  slice={slice}
                  extent={sliceExtent}
                  level={spineLevel}
                  onChange={handleChangeSlice}
                  onFaceSlice={() => triggerPreset('slice-facing')}
                  onClose={() => handleChangeSlice(null)}
                />
              </div>
            )}

            {/* Hover Name Pill (hidden while answering Quiz so hovering never spoils Find-It / Name-It) */}
            {(hoveredAttachmentLabel || hoveredLabel) && !(activeTab === 'quiz' && !quizAttempt) && (
              <div
                className={`pointer-events-none absolute ${slice && !comparesCt && activeTab !== 'quiz' ? 'below-slice-bar' : 'top-3'} left-1/2 -translate-x-1/2 z-10 rounded-full border bg-atlas-panel/95 px-3 py-1 text-xs font-medium text-atlas-ink shadow-sm flex items-center gap-1.5 ${
                  hoveredAttachmentLabel ? 'border-atlas-ochre/60' : 'border-[#8B3FA8]/40'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    hoveredAttachmentLabel ? 'bg-atlas-ochre' : 'bg-[#8B3FA8]'
                  }`}
                />
                <span>{hoveredAttachmentLabel ?? hoveredLabel}</span>
              </div>
            )}

            {/* Isolate Mode Active Banner */}
            {isolated && highlight.hasFocus && !quizVisual.active && (
              <div className={`absolute ${comparesCt ? 'top-9 max-md:left-3 md:left-[5.5rem]' : slice && activeTab !== 'quiz' ? 'below-slice-map' : 'top-3'} left-3 z-10 inline-flex items-center gap-2 rounded-md border border-atlas-ochre/60 bg-atlas-panel/95 px-2.5 py-1 text-xs text-atlas-ink shadow-sm`}>
                <Crosshair className="w-3.5 h-3.5 text-atlas-ochre" />
                <span className="font-medium">Isolated</span>
                <button
                  type="button"
                  onClick={() => setIsolated(false)}
                  className="text-atlas-ochreLink underline underline-offset-2 hover:text-atlas-ink"
                >
                  Restore all
                </button>
              </div>
            )}

            {/* Quiz Mode Prompt Pill over Canvas */}
            {activeTab === 'quiz' && currentQuestion && !quizAttempt && (
              <div className="pointer-events-none absolute top-3 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-10 max-w-md rounded-lg border border-atlas-teal/40 bg-atlas-panel/95 px-3.5 py-2 text-xs text-atlas-ink shadow-sm flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-atlas-teal shrink-0" />
                <span className="font-medium">{currentQuestion.prompt}</span>
              </div>
            )}

            {/* Bottom HUD strip */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-end justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {xrayActive && (
                  <div className="rounded-md border border-atlas-border bg-atlas-panel/92 px-2 py-1 sm:px-2.5 sm:py-1.5 text-xs text-atlas-muted shadow-sm flex items-center gap-1.5 sm:gap-2">
                    <svg width="20" height="8" aria-hidden="true" className="shrink-0">
                      <line
                        x1="1"
                        y1="4"
                        x2="19"
                        y2="4"
                        stroke="#C98508"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                      />
                    </svg>
                    <span className="sm:hidden">Dashed = deep nerve</span>
                    <span className="hidden sm:inline">Dashed gold = nerve behind muscle</span>
                  </div>
                )}

                {showAttachments && !quizVisual.active && (
                  <div className="rounded-md border border-atlas-border bg-atlas-panel/92 px-2.5 py-1 text-xs text-atlas-muted shadow-sm flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-atlas-artery" />
                      <span>Origin</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                      <span>Insertion</span>
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
                {/* Camera view presets (Front, Back, Lateral, Medial) right next to key hints */}
                {!showsFlatSlice && <div
                  className={`${slice && activeTab !== 'quiz' ? '' : 'camera-views'} pointer-events-auto rounded-md border border-atlas-border bg-atlas-panel p-0.5 text-xs shadow-sm ${
                    mobileSheetSnap === 'full' && !showsPhoneLayers ? 'hidden md:inline-flex' : 'inline-flex'
                  }`}
                  role="group"
                  aria-label="Camera views"
                >
                  {(
                    [
                      ['front', 'Front'],
                      ['back', 'Back'],
                      ['left', 'Lateral'],
                      ['right', 'Medial'],
                    ] as Array<['front' | 'back' | 'left' | 'right', string]>
                  ).map(([preset, label]) => {
                    const isActive = activeViewPreset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => triggerPreset(preset)}
                        className={`px-2 py-2 md:py-1 rounded transition-colors font-medium ${
                          isActive
                            ? 'bg-atlas-ink text-atlas-panel shadow-xs'
                            : 'text-atlas-ink/85 hover:bg-atlas-panelSoft hover:text-atlas-ink'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>}

                {/* Desktop / tablet keyboard navigation hint */}
                <div className={`hidden ${comparesCt ? '' : 'sm:flex'} items-center gap-2 rounded-md border border-atlas-border bg-atlas-panel px-2.5 py-1 text-xs text-atlas-muted shadow-sm`}>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1 py-0.5 font-mono text-[11px] leading-none text-atlas-ink">
                      {showsFlatSlice ? 'Scroll' : '←↑↓→'}
                    </kbd>
                    <span>{showsFlatSlice ? 'Change slice' : 'Rotate 3D'}</span>
                  </span>
                  <span aria-hidden="true" className="text-atlas-border">
                    |
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1 py-0.5 font-mono text-[11px] leading-none text-atlas-ink">
                      WASD
                    </kbd>
                    <span>Move</span>
                  </span>
                  <span aria-hidden="true" className="text-atlas-border">
                    |
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-atlas-border bg-atlas-panelSoft px-1 py-0.5 font-mono text-[11px] leading-none text-atlas-ink">
                      Q/E
                    </kbd>
                    <span>Zoom</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {comparesCt && (
            <CtPane
              scan={ctScan}
              failed={ctFailed}
              onRetry={() => setCtFailed(false)}
              axis={sliceAxis}
              index={ctIndex}
              selectedMeshes={selectedMeshes}
              selectedName={selectedName}
              hoveredMesh={hoveredMeshName}
              onPick={handlePickCt}
              onHover={setHoveredMeshName}
              onGoTo={goToCtSlice}
              onScroll={handleScrollCt}
              missing={ctRegion?.missing}
              goToLabel={ctRegion?.goTo}
              onGoToCovered={() =>
                ctRegion?.start !== undefined ? moveBothTo(ctRegion.start) : handleChangeScope('abdomen-pelvis')
              }
              className={comparePane === 'model' ? 'max-md:hidden' : ''}
            />
          )}
          </div>

          {/* Mobile Bottom Sheet */}
          <section
            aria-label="Anatomy details and quiz"
            className={`md:hidden shrink-0 border-t border-atlas-border bg-atlas-panel flex flex-col pb-[env(safe-area-inset-bottom)] transition-all duration-200 ${mobileSheetHeightClass}`}
          >
            <div
              className="shrink-0 touch-none px-3 py-1.5 border-b border-atlas-border flex items-center justify-between gap-2"
              onPointerDown={(e) => {
                phoneDragStart.current = e.clientY;
              }}
              onPointerUp={(e) => {
                const moved = phoneDragStart.current === null ? 0 : e.clientY - phoneDragStart.current;
                phoneDragStart.current = null;
                if (Math.abs(moved) > 24) resizePhonePanel(moved < 0 ? 'up' : 'down');
              }}
              onPointerCancel={() => {
                phoneDragStart.current = null;
              }}
            >
              <div className="flex items-center gap-1" role="tablist">
                {PHONE_TABS.map(([tab, label, activeClass]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={phoneTab === tab}
                    onClick={() => openPhoneTab(tab)}
                    className={`h-9 px-2.5 rounded-md text-xs font-medium whitespace-nowrap ${
                      phoneTab === tab ? activeClass : 'text-atlas-muted bg-atlas-panelSoft'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => (phonePanelOpensFurther ? resizePhonePanel('up') : setMobileSheetSnap('peek'))}
                aria-label={phonePanelOpensFurther ? 'Expand panel' : 'Minimise panel'}
                className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded border border-atlas-border text-atlas-muted"
              >
                {phonePanelOpensFurther ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            <div
              className={`flex-1 min-h-0 overflow-y-auto atlas-scroll ${
                showsPhoneLayers ? (phoneSnap === 'peek' ? 'hidden' : 'px-3.5 py-2.5') : 'p-3.5'
              }`}
            >
              {showsPhoneLayers ? (
                <PhoneLayersPanel
                  {...layersProps}
                  onSelectStructure={(id) => selectStructureById(id, true)}
                  onBrowseAll={() => setPhoneLayersTab(false)}
                />
              ) : activeTab === 'facts' ? (
                <FactsPanel
                  scope={scope}
                  selectedStructureId={selectedStructureId}
                  selectedRawMeshName={selectedRawMeshName}
                  selection={selection}
                  selectSeveral={selectSeveral}
                  onToggleSelectSeveral={() => setSelectSeveral((v) => !v)}
                  onActivateSelected={handleActivateSelected}
                  onRemoveSelected={handleRemoveFromSelection}
                  isolated={isolated}
                  showAttachments={showAttachments}
                  onSelectStructure={(id) => selectStructureById(id, true)}
                  onToggleIsolate={() => setIsolated((v) => !v)}
                  onShowMuscleAttachments={handleShowMuscleAttachments}
                  onHideCurrent={handleHideCurrent}
                  onClearSelection={handleClearSelection}
                  onStartQuiz={handleEnterQuiz}
                onPrint={handlePrint}
                />
              ) : activeTab === 'nerve-map' ? (
                <NerveMapPanel
                  region={nerveMapRegion}
                  selectedLesionId={selectedLesionId}
                  onChangeRegion={handleChangeNerveMapRegion}
                  onSelectLesion={handleSelectLesion}
                  onInspectStructure={(id) => selectStructureById(id, true)}
                />
              ) : (
                <QuizPanel
                  questions={quizQuestions}
                  currentIndex={safeQuizIndex}
                  regionFilter={quizRegionFilter}
                  modeFilter={quizModeFilter}
                  categoryFilter={quizCategoryFilter}
                  onChangeRegionFilter={handleChangeQuizRegion}
                  onChangeModeFilter={handleChangeQuizMode}
                  onChangeCategoryFilter={handleChangeQuizCategory}
                  attempt={quizAttempt}
                  score={quizScore}
                  onSubmitAnswer={(ok, lbl) => handleSubmitQuizAnswer(ok, lbl, null)}
                  onNextQuestion={handleNextQuizQuestion}
                  onResetQuiz={handleResetQuiz}
                  onInspectStructure={(id) => selectStructureById(id, true)}
                />
              )}
            </div>
          </section>
        </main>

        {/* Desktop Right Sidebar: Facts | Nerve map | Quiz */}
        <aside
          aria-label="Facts, Nerve map, and Quiz sidebar"
          className={`hidden md:flex md:flex-col shrink-0 border-l border-atlas-border bg-atlas-panel transition-all duration-200 ${
            activeTab === 'nerve-map' ? 'w-[450px] lg:w-[510px]' : 'w-96'
          }`}
        >
          <div className="shrink-0 px-4 pt-3 pb-2.5 border-b border-atlas-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-4" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'facts'}
                onClick={() => setActiveTab('facts')}
                className={`pb-1 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'facts'
                    ? 'border-atlas-ochre text-atlas-ink'
                    : 'border-transparent text-atlas-muted hover:text-atlas-ink'
                }`}
              >
                Facts
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'nerve-map'}
                onClick={handleEnterNerveMap}
                className={`pb-1 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'nerve-map'
                    ? 'border-atlas-ochre text-atlas-ink'
                    : 'border-transparent text-atlas-muted hover:text-atlas-ink'
                }`}
              >
                Nerve map
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'quiz'}
                onClick={handleEnterQuiz}
                className={`pb-1 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'quiz'
                    ? 'border-atlas-teal text-atlas-ink'
                    : 'border-transparent text-atlas-muted hover:text-atlas-ink'
                }`}
              >
                Quiz
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 atlas-scroll">
            {activeTab === 'facts' ? (
              <FactsPanel
                scope={scope}
                selectedStructureId={selectedStructureId}
                selectedRawMeshName={selectedRawMeshName}
                selection={selection}
                selectSeveral={selectSeveral}
                onToggleSelectSeveral={() => setSelectSeveral((v) => !v)}
                onActivateSelected={handleActivateSelected}
                onRemoveSelected={handleRemoveFromSelection}
                isolated={isolated}
                showAttachments={showAttachments}
                onSelectStructure={(id) => selectStructureById(id, true)}
                onToggleIsolate={() => setIsolated((v) => !v)}
                onShowMuscleAttachments={handleShowMuscleAttachments}
                onHideCurrent={handleHideCurrent}
                onClearSelection={handleClearSelection}
                onStartQuiz={handleEnterQuiz}
                onPrint={handlePrint}
              />
            ) : activeTab === 'nerve-map' ? (
              <NerveMapPanel
                region={nerveMapRegion}
                selectedLesionId={selectedLesionId}
                onChangeRegion={handleChangeNerveMapRegion}
                onSelectLesion={handleSelectLesion}
                onInspectStructure={(id) => selectStructureById(id, true)}
              />
            ) : (
              <QuizPanel
                questions={quizQuestions}
                currentIndex={safeQuizIndex}
                regionFilter={quizRegionFilter}
                modeFilter={quizModeFilter}
                categoryFilter={quizCategoryFilter}
                onChangeRegionFilter={handleChangeQuizRegion}
                onChangeModeFilter={handleChangeQuizMode}
                onChangeCategoryFilter={handleChangeQuizCategory}
                attempt={quizAttempt}
                score={quizScore}
                onSubmitAnswer={(ok, lbl) => handleSubmitQuizAnswer(ok, lbl, null)}
                onNextQuestion={handleNextQuizQuestion}
                onResetQuiz={handleResetQuiz}
                onInspectStructure={(id) => selectStructureById(id, true)}
              />
            )}
          </div>
        </aside>
      </div>

      {printJob && (
        <Suspense fallback={null}>
          <PrintDialog parts={printJob.parts} title={printJob.title} onClose={closePrint} />
        </Suspense>
      )}

      <CreditsModal open={creditsOpen} onClose={() => setCreditsOpen(false)} />
    </div>
  );
}
