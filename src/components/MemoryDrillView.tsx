import {
  AlertTriangle,
  Award,
  BookOpenText,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  Hash,
  Keyboard,
  ListChecks,
  Play,
  RotateCcw,
  Scale,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Table2,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfusableModePanel } from './ConfusableModePanel';
import { PARTS, TOPIC_MAP } from '../data/metadata';
import type { OptionKey, PartId, PracticeFilter, UserProgressData } from '../types/quiz';
import {
  MEMORY_CATEGORY_META,
  MEMORY_QUESTIONS,
  MEMORY_STATS,
  getShuffledOptionKeys,
  splitMemoryHighlights,
  type MemoryCategory,
  type MemoryQuestionEntry,
} from '../utils/memoryQuestions';
import { OPTION_KEYS, getExamRank, normalizeVietnamese, shuffleArray } from '../utils/text';

export type MemoryMode = 'drill' | 'table' | 'quick-test' | 'confusable';

interface MemoryDrillViewProps {
  progress: UserProgressData;
  onRecordAnswer: (questionId: number, selectedOption: OptionKey, isCorrect: boolean) => void;
  onToggleBookmark: (questionId: number) => void;
  initialMode?: MemoryMode;
  modeSignal?: number;
}
type CategoryFilter = 'all' | MemoryCategory;
type PartFilter = 'ALL' | PartId;

const STATUS_OPTIONS: { id: PracticeFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unanswered', label: 'Chưa làm' },
  { id: 'wrong', label: 'Làm sai' },
  { id: 'bookmarked', label: 'Đánh dấu sao' },
];

const QUICK_TEST_COUNTS = [40, 100, 188] as const;
type QuickTestCount = (typeof QUICK_TEST_COUNTS)[number];

interface QuickTestState {
  phase: 'setup' | 'running' | 'result';
  count: QuickTestCount;
  scope: 'all' | 'filtered';
  entries: MemoryQuestionEntry[];
  optionOrders: Record<number, OptionKey[]>;
  answers: Record<number, OptionKey>;
  currentIdx: number;
  reviewOnlyWrong: boolean;
}

function HighlightedText({ text, enabled }: { text: string; enabled: boolean }) {
  if (!enabled) return <>{text}</>;
  const segments = splitMemoryHighlights(text);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.highlight ? (
          <mark
            key={idx}
            className="rounded bg-brass-200/95 px-1 py-0.5 font-bold text-army-950 dark:bg-brass-500/30 dark:text-brass-200"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </>
  );
}

function CategoryBadge({ category }: { category: MemoryCategory }) {
  const styles: Record<MemoryCategory, string> = {
    date: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    number: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
    code: 'bg-army-100 text-army-800 dark:bg-army-800 dark:text-army-200',
  };
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${styles[category]}`}>
      {MEMORY_CATEGORY_META[category].shortLabel}
    </span>
  );
}

export function MemoryDrillView({
  progress,
  onRecordAnswer,
  onToggleBookmark,
  initialMode = 'drill',
  modeSignal = 0,
}: MemoryDrillViewProps) {
  const [mode, setMode] = useState<MemoryMode>(initialMode);

  useEffect(() => {
    if (modeSignal > 0) {
      setMode(initialMode);
    }
  }, [initialMode, modeSignal]);

  // Shared filters (Mode 1 & Mode 2)
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [partFilter, setPartFilter] = useState<PartFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<PracticeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Mode 1: Drill state
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [customOrderIds, setCustomOrderIds] = useState<number[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionSelection, setSessionSelection] = useState<Record<number, OptionKey | null>>({});
  const [showCorrectExplain, setShowCorrectExplain] = useState<Record<number, boolean>>({});
  const [quickReviewExpanded, setQuickReviewExpanded] = useState<Record<number, boolean>>({});

  // Mode 2: Table cheat-sheet state
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  // Mode 3: Quick test state
  const [quickTest, setQuickTest] = useState<QuickTestState>({
    phase: 'setup',
    count: 40,
    scope: 'all',
    entries: [],
    optionOrders: {},
    answers: {},
    currentIdx: 0,
    reviewOnlyWrong: false,
  });
  const [navExpanded, setNavExpanded] = useState(false);
  const activePillRef = useRef<HTMLButtonElement | null>(null);

  // Overall progress on memory bank
  const memoryProgressStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    for (const entry of MEMORY_QUESTIONS) {
      const rec = progress.answers[entry.question.id];
      if (rec) {
        answered++;
        if (rec.isCorrect) correct++;
        else wrong++;
      }
    }
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    return { answered, correct, wrong, accuracy };
  }, [progress.answers]);

  // Apply combined filters
  const filteredEntries = useMemo<MemoryQuestionEntry[]>(() => {
    const bmSet = new Set(progress.bookmarks);
    const trimmed = searchQuery.trim();
    const normQuery = normalizeVietnamese(trimmed);
    const tokens = normQuery ? normQuery.split(' ').filter(Boolean) : [];
    const exactIdMatch = normQuery.match(/^(?:cau\s*|#)?(\d{1,4})$/);
    const targetId = exactIdMatch ? Number(exactIdMatch[1]) : null;

    const list = MEMORY_QUESTIONS.filter((entry) => {
      const q = entry.question;
      if (categoryFilter !== 'all' && !entry.categories.includes(categoryFilter)) return false;
      if (partFilter !== 'ALL' && q.partId !== partFilter) return false;

      const rec = progress.answers[q.id];
      if (statusFilter === 'unanswered' && rec) return false;
      if (statusFilter === 'wrong' && !(rec && !rec.isCorrect)) return false;
      if (statusFilter === 'bookmarked' && !bmSet.has(q.id)) return false;

      if (tokens.length > 0) {
        if (targetId !== null && q.id === targetId) return true;
        const haystack = normalizeVietnamese(
          `cau ${q.id} ${q.topicId} ${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.citation} ${q.explanation} ${entry.keyBadges.join(' ')}`
        );
        return tokens.every((tok) => haystack.includes(tok));
      }
      return true;
    });

    if (!customOrderIds) return list;
    const rankMap = new Map<number, number>();
    customOrderIds.forEach((id, idx) => rankMap.set(id, idx));
    return [...list].sort(
      (a, b) => (rankMap.get(a.question.id) ?? 99999) - (rankMap.get(b.question.id) ?? 99999)
    );
  }, [
    categoryFilter,
    partFilter,
    statusFilter,
    searchQuery,
    progress.answers,
    progress.bookmarks,
    customOrderIds,
  ]);

  useEffect(() => {
    setCurrentIndex(0);
  }, [categoryFilter, partFilter, statusFilter, searchQuery]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filteredEntries.length - 1));
  const currentEntry = filteredEntries[safeIndex];

  const currentOptionOrder = useMemo<OptionKey[]>(() => {
    if (!currentEntry) return [...OPTION_KEYS];
    return getShuffledOptionKeys(currentEntry.question.id, shuffleSeed, shuffleOptions);
  }, [currentEntry, shuffleSeed, shuffleOptions]);

  const getDisplayedSelection = useCallback(
    (questionId: number): OptionKey | null => {
      if (Object.prototype.hasOwnProperty.call(sessionSelection, questionId)) {
        return sessionSelection[questionId];
      }
      return progress.answers[questionId]?.selectedOption ?? null;
    },
    [sessionSelection, progress.answers]
  );

  const handleChooseDrillOption = useCallback(
    (entry: MemoryQuestionEntry, originalKey: OptionKey) => {
      const q = entry.question;
      const isCorrect = originalKey === q.answer;
      setSessionSelection((prev) => ({ ...prev, [q.id]: originalKey }));
      onRecordAnswer(q.id, originalKey, isCorrect);
    },
    [onRecordAnswer]
  );

  const handleShuffleQuestions = useCallback(() => {
    const shuffled = shuffleArray(MEMORY_QUESTIONS.map((e) => e.question.id));
    setCustomOrderIds(shuffled);
    setShuffleSeed((s) => s + 1);
    setCurrentIndex(0);
  }, []);

  const handleResetOrder = useCallback(() => {
    setCustomOrderIds(null);
    setCurrentIndex(0);
  }, []);

  // =====================================================================
  // MODE 3: QUICK TEST HELPERS
  // =====================================================================
  const activePool = useMemo<MemoryQuestionEntry[]>(
    () =>
      quickTest.scope === 'filtered' && filteredEntries.length > 0
        ? filteredEntries
        : MEMORY_QUESTIONS,
    [quickTest.scope, filteredEntries]
  );

  const actualTestCount =
    quickTest.scope === 'all' && quickTest.count >= MEMORY_STATS.total
      ? activePool.length
      : Math.min(quickTest.count, activePool.length);

  const startQuickTest = useCallback(
    (
      pool: MemoryQuestionEntry[],
      desiredCount: number,
      scope: 'all' | 'filtered',
      configuredCount?: QuickTestCount
    ) => {
      if (pool.length === 0) return;
      const takeCount =
        scope === 'all' && desiredCount >= MEMORY_QUESTIONS.length
          ? pool.length
          : Math.min(desiredCount, pool.length);
      const picked = shuffleArray(pool).slice(0, takeCount);
      const orders: Record<number, OptionKey[]> = {};
      for (const entry of picked) {
        orders[entry.question.id] = shuffleArray([...OPTION_KEYS]);
      }
      setNavExpanded(false);
      setQuickReviewExpanded({});
      setQuickTest((prev) => ({
        phase: 'running',
        count: configuredCount ?? prev.count,
        scope,
        entries: picked,
        optionOrders: orders,
        answers: {},
        currentIdx: 0,
        reviewOnlyWrong: false,
      }));
    },
    []
  );

  useEffect(() => {
    if (mode === 'quick-test' && quickTest.phase === 'running') {
      activePillRef.current?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [mode, quickTest.phase, quickTest.currentIdx]);

  const handleSelectQuickAnswer = useCallback((questionId: number, originalKey: OptionKey) => {
    setQuickTest((prev) => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: originalKey },
    }));
  }, []);

  const handleSubmitQuickTest = useCallback(() => {
    for (const entry of quickTest.entries) {
      const chosen = quickTest.answers[entry.question.id];
      if (chosen) {
        onRecordAnswer(entry.question.id, chosen, chosen === entry.question.answer);
      }
    }
    setQuickTest((prev) => ({ ...prev, phase: 'result', reviewOnlyWrong: false }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [quickTest.entries, quickTest.answers, onRecordAnswer]);

  const quickTestSummary = useMemo(() => {
    const total = quickTest.entries.length;
    if (total === 0) {
      return { total: 0, correct: 0, wrongEntries: [] as MemoryQuestionEntry[], score10: 0 };
    }
    let correct = 0;
    const wrongEntries: MemoryQuestionEntry[] = [];
    for (const entry of quickTest.entries) {
      const chosen = quickTest.answers[entry.question.id];
      if (chosen === entry.question.answer) {
        correct++;
      } else {
        wrongEntries.push(entry);
      }
    }
    const score10 = Number(((correct / total) * 10).toFixed(2));
    return { total, correct, wrongEntries, score10 };
  }, [quickTest.entries, quickTest.answers]);

  // Keyboard shortcuts for Mode 1 (drill) and Mode 3 (quick-test running)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toUpperCase();

      if (mode === 'drill' && currentEntry) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setCurrentIndex((i) => Math.min(filteredEntries.length - 1, i + 1));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setCurrentIndex((i) => Math.max(0, i - 1));
        } else if (key === 'S') {
          e.preventDefault();
          onToggleBookmark(currentEntry.question.id);
        } else {
          const slotIdx =
            key === 'A' || key === '1'
              ? 0
              : key === 'B' || key === '2'
                ? 1
                : key === 'C' || key === '3'
                  ? 2
                  : key === 'D' || key === '4'
                    ? 3
                    : -1;
          if (slotIdx >= 0 && currentOptionOrder[slotIdx]) {
            e.preventDefault();
            handleChooseDrillOption(currentEntry, currentOptionOrder[slotIdx]);
          }
        }
      } else if (mode === 'quick-test' && quickTest.phase === 'running') {
        const activeEntry = quickTest.entries[quickTest.currentIdx];
        if (!activeEntry) return;
        const order = quickTest.optionOrders[activeEntry.question.id] ?? OPTION_KEYS;

        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setQuickTest((prev) => ({
            ...prev,
            currentIdx: Math.min(prev.entries.length - 1, prev.currentIdx + 1),
          }));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setQuickTest((prev) => ({
            ...prev,
            currentIdx: Math.max(0, prev.currentIdx - 1),
          }));
        } else {
          const slotIdx =
            key === 'A' || key === '1'
              ? 0
              : key === 'B' || key === '2'
                ? 1
                : key === 'C' || key === '3'
                  ? 2
                  : key === 'D' || key === '4'
                    ? 3
                    : -1;
          if (slotIdx >= 0 && order[slotIdx]) {
            e.preventDefault();
            handleSelectQuickAnswer(activeEntry.question.id, order[slotIdx]);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    currentEntry,
    filteredEntries.length,
    currentOptionOrder,
    handleChooseDrillOption,
    onToggleBookmark,
    quickTest.phase,
    quickTest.entries,
    quickTest.currentIdx,
    quickTest.optionOrders,
    handleSelectQuickAnswer,
  ]);

  const isBookmarked = (id: number) => progress.bookmarks.includes(id);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-army-500/30 bg-gradient-to-br from-army-800 via-army-700 to-army-600 p-5 text-white shadow-md sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-brass-400/15 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brass-400/40 bg-brass-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brass-200">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Ôn chuyên sâu bắt buộc nhớ chính xác</span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Số liệu, Ngày tháng &amp; Mốc chính xác ({MEMORY_STATS.total} câu chọn lọc)
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-army-100/90 sm:text-sm">
              Lọc chuẩn các câu hỏi bắt buộc nhớ đúng con số, tỷ lệ %, mốc ban hành/hiệu lực,
              độ tuổi, khoảng cách, định mức và số hiệu Điều/Chương/Văn bản từ ngân hàng 1.328 câu V5.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:min-w-[300px]">
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-center backdrop-blur-sm">
              <div className="text-lg font-extrabold text-brass-300">
                {memoryProgressStats.answered}/{MEMORY_STATS.total}
              </div>
              <div className="text-[11px] text-army-100">Đã ôn</div>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-center backdrop-blur-sm">
              <div className="text-lg font-extrabold text-emerald-300">
                {memoryProgressStats.accuracy}%
              </div>
              <div className="text-[11px] text-army-100">Chính xác</div>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-center backdrop-blur-sm">
              <div className="text-lg font-extrabold text-rose-300">
                {memoryProgressStats.wrong}
              </div>
              <div className="text-[11px] text-army-100">Đang nhầm</div>
            </div>
          </div>
        </div>

        {/* 4 Mode Switcher Tabs */}
        <div className="relative mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setMode('drill')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === 'drill'
                ? 'bg-brass-500 text-army-950 shadow-sm'
                : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Target className="h-4 w-4 shrink-0" />
            <span>1. Luyện trắc nghiệm số liệu</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('table')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === 'table'
                ? 'bg-brass-500 text-army-950 shadow-sm'
                : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Table2 className="h-4 w-4 shrink-0" />
            <span>2. Bảng học thuộc &amp; Tự dò</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('quick-test')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === 'quick-test'
                ? 'bg-brass-500 text-army-950 shadow-sm'
                : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <ListChecks className="h-4 w-4 shrink-0" />
            <span>3. Kiểm tra nhanh ({quickTest.count} câu số liệu)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('confusable')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === 'confusable'
                ? 'bg-brass-500 text-army-950 shadow-sm ring-2 ring-amber-200/80'
                : 'border border-amber-300/45 bg-red-700/85 text-white hover:bg-red-700'
            }`}
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>4. Câu hay nhầm (31+)</span>
          </button>
        </div>
      </section>

      {/* Shared Filter Bar (for Mode 1 & Mode 2) */}
      {(mode === 'drill' || mode === 'table') && (
        <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
          {/* Row 1: Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                categoryFilter === 'all'
                  ? 'bg-army-600 text-white shadow-sm dark:bg-army-500'
                  : 'bg-slate-100 text-slate-700 hover:bg-army-50 hover:text-army-700 dark:bg-army-800/80 dark:text-slate-300 dark:hover:bg-army-800'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tất cả</span>
              <span className="rounded bg-black/15 px-1.5 py-0.5 text-[10px]">
                {MEMORY_STATS.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCategoryFilter('date')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                categoryFilter === 'date'
                  ? 'bg-brass-500 text-army-950 shadow-sm'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-900/50'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Ngày tháng</span>
              <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px]">
                {MEMORY_STATS.byCategory.date}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCategoryFilter('number')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                categoryFilter === 'number'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-sky-50 text-sky-900 hover:bg-sky-100 dark:bg-sky-900/30 dark:text-sky-200 dark:hover:bg-sky-900/50'
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
              <span>Số liệu &amp; %</span>
              <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px]">
                {MEMORY_STATS.byCategory.number}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCategoryFilter('code')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                categoryFilter === 'code'
                  ? 'bg-army-700 text-brass-200 shadow-sm dark:bg-brass-600 dark:text-army-950'
                  : 'bg-army-50 text-army-800 hover:bg-army-100 dark:bg-army-800/80 dark:text-army-200 dark:hover:bg-army-800'
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>Điều &amp; Văn bản</span>
              <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px]">
                {MEMORY_STATS.byCategory.code}
              </span>
            </button>
          </div>

          {/* Row 2: Part + Status + Search */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
            <div className="md:col-span-3">
              <select
                value={partFilter}
                onChange={(e) => setPartFilter(e.target.value as PartFilter)}
                aria-label="Lọc theo Phần"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-army-500 focus:outline-none dark:border-army-700 dark:bg-army-950 dark:text-slate-200"
              >
                <option value="ALL">Tất cả 4 Phần ({MEMORY_STATS.total} câu)</option>
                {PARTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    Phần {p.id} ({MEMORY_STATS.byPart[p.id]} câu)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1 md:col-span-4">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    statusFilter === opt.id
                      ? 'bg-army-600 text-white dark:bg-brass-500 dark:text-army-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-army-800/70 dark:text-slate-300 dark:hover:bg-army-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nhanh: 2026, 70%, hai ly, dieu 9, #94..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-army-500 focus:bg-white focus:outline-none dark:border-army-700 dark:bg-army-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Xóa từ khóa"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Row 3: Mode-specific toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-army-800/80">
            <div className="font-medium text-slate-600 dark:text-slate-300">
              Đang lọc: <strong className="text-army-700 dark:text-brass-300">{filteredEntries.length}</strong> câu hỏi số liệu
            </div>

            {mode === 'drill' ? (
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-700 dark:border-army-700 dark:bg-army-950 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={shuffleOptions}
                    onChange={(e) => setShuffleOptions(e.target.checked)}
                    className="h-3.5 w-3.5 accent-army-600"
                  />
                  <span>Đảo A/B/C/D</span>
                </label>

                <button
                  type="button"
                  onClick={handleShuffleQuestions}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brass-300 bg-brass-50 px-2.5 py-1.5 font-semibold text-brass-900 transition hover:bg-brass-100 dark:border-brass-700/60 dark:bg-brass-900/30 dark:text-brass-200"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Xáo trộn câu</span>
                </button>

                {customOrderIds && (
                  <button
                    type="button"
                    onClick={handleResetOrder}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Thứ tự gốc</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !hideAnswers;
                    setHideAnswers(next);
                    if (next) setRevealedIds({});
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                    hideAnswers
                      ? 'bg-brass-500 text-army-950 shadow-sm'
                      : 'border border-army-300 bg-army-50 text-army-800 hover:bg-army-100 dark:border-army-700 dark:bg-army-800 dark:text-brass-200'
                  }`}
                >
                  {hideAnswers ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{hideAnswers ? 'Đang che đáp án (Tự dò)' : 'Che đáp án để tự dò'}</span>
                </button>

                {hideAnswers && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const allMap: Record<number, boolean> = {};
                        filteredEntries.forEach((e) => {
                          allMap[e.question.id] = true;
                        });
                        setRevealedIds(allMap);
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
                    >
                      Hiện tất cả
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevealedIds({})}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
                    >
                      Che lại tất cả
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* =================================================================
          MODE 1: LUYỆN TRẮC NGHIỆM SỐ LIỆU
         ================================================================= */}
      {mode === 'drill' && (
        <>
          {!currentEntry ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-army-700 dark:bg-army-900/40">
              <CalendarClock className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                Không có câu hỏi số liệu nào khớp bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setPartFilter('ALL');
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 rounded-lg bg-army-600 px-4 py-2 text-xs font-bold text-white hover:bg-army-500"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            (() => {
              const q = currentEntry.question;
              const selectedOrig = getDisplayedSelection(q.id);
              const answered = selectedOrig !== null;
              const isCorrect = answered && selectedOrig === q.answer;
              const topicMeta = TOPIC_MAP[q.topicId];

              return (
                <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/50 sm:p-6">
                  {/* Card Top Meta */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-army-800">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-army-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        Câu {q.id}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-army-800 dark:text-slate-300">
                        Phần {q.partId} · CĐ {q.topicId}
                      </span>
                      {currentEntry.categories.map((cat) => (
                        <CategoryBadge key={cat} category={cat} />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {safeIndex + 1} / {filteredEntries.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(q.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          isBookmarked(q.id)
                            ? 'border-brass-400 bg-brass-50 text-brass-800 dark:border-brass-600 dark:bg-brass-900/40 dark:text-brass-200'
                            : 'border-slate-200 text-slate-500 hover:border-brass-300 hover:text-brass-700 dark:border-army-700 dark:text-slate-400'
                        }`}
                        title="Đánh dấu sao (Phím S)"
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            isBookmarked(q.id) ? 'fill-brass-400 text-brass-500' : ''
                          }`}
                        />
                        <span className="hidden sm:inline">
                          {isBookmarked(q.id) ? 'Đã lưu' : 'Lưu sao'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {topicMeta && (
                    <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Chuyên đề {topicMeta.id}: {topicMeta.title}
                    </p>
                  )}

                  {/* Question Stem */}
                  <h2 className="mt-2 text-base font-bold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
                    {q.question}
                  </h2>

                  {/* 4 Options (NO highlight before answering to avoid spoilers!) */}
                  <div className="mt-5 space-y-2.5">
                    {currentOptionOrder.map((origKey, idx) => {
                      const displayLabel = OPTION_KEYS[idx];
                      const optionText = q.options[origKey];
                      const isPicked = selectedOrig === origKey;
                      const isRightOpt = origKey === q.answer;

                      let btnStyle =
                        'border-slate-200 bg-slate-50/70 hover:border-army-400 hover:bg-army-50/60 dark:border-army-800 dark:bg-army-950/60 dark:hover:border-army-500';
                      let badgeStyle =
                        'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-army-900 dark:text-slate-200 dark:ring-army-700';

                      if (answered) {
                        if (isRightOpt) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50/90 dark:border-emerald-500/70 dark:bg-emerald-950/50';
                          badgeStyle = 'bg-emerald-600 text-white';
                        } else if (isPicked && !isRightOpt) {
                          btnStyle =
                            'border-rose-500 bg-rose-50/90 dark:border-rose-500/70 dark:bg-rose-950/50';
                          badgeStyle = 'bg-rose-600 text-white';
                        } else {
                          btnStyle =
                            'border-slate-200/70 bg-slate-50/40 opacity-75 dark:border-army-800/60 dark:bg-army-950/30';
                        }
                      }

                      return (
                        <button
                          key={origKey}
                          type="button"
                          onClick={() => handleChooseDrillOption(currentEntry, origKey)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${btnStyle}`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${badgeStyle}`}
                          >
                            {displayLabel}
                          </span>
                          <span className="flex-1 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                            <HighlightedText text={optionText} enabled={answered} />
                          </span>
                          {answered && isRightOpt && (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {answered && isPicked && !isRightOpt && (
                            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Answer Feedback + Key Badges + Explanation + Citation (ONLY AFTER ANSWERING) */}
                  {answered &&
                    (() => {
                      const pickedIdx = currentOptionOrder.indexOf(selectedOrig);
                      const correctIdx = currentOptionOrder.indexOf(q.answer);
                      const pickedDisplayLabel =
                        pickedIdx >= 0 ? OPTION_KEYS[pickedIdx] : selectedOrig;
                      const correctDisplayLabel =
                        correctIdx >= 0 ? OPTION_KEYS[correctIdx] : q.answer;
                      const isExplainOpen = Boolean(showCorrectExplain[q.id]);

                      const handleRetry = () => {
                        setSessionSelection((prev) => ({ ...prev, [q.id]: null }));
                        setShowCorrectExplain((prev) => ({ ...prev, [q.id]: false }));
                      };

                      if (isCorrect) {
                        return (
                          <div className="mt-5 space-y-3 rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 dark:border-emerald-700/70 dark:bg-emerald-950/40">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                <span>Chính xác! Bạn đã nhớ chuẩn số liệu.</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowCorrectExplain((prev) => ({
                                      ...prev,
                                      [q.id]: !prev[q.id],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100/70 dark:border-emerald-700 dark:bg-army-900 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
                                >
                                  {isExplainOpen ? (
                                    <>
                                      <span>Ẩn giải thích</span>
                                      <ChevronUp className="h-3.5 w-3.5" />
                                    </>
                                  ) : (
                                    <>
                                      <span>Xem giải thích &amp; căn cứ</span>
                                      <ChevronDown className="h-3.5 w-3.5" />
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={handleRetry}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-army-700 dark:bg-army-900 dark:text-slate-200"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Làm lại</span>
                                </button>
                              </div>
                            </div>

                            {/* Chốt số cần nhớ gọn trên 1 hàng */}
                            <div className="flex flex-wrap items-center gap-y-1 rounded-lg border border-brass-300/80 bg-brass-50/90 px-3 py-1.5 dark:border-brass-700/60 dark:bg-brass-900/25">
                              <span className="mr-1.5 text-[11px] font-extrabold uppercase tracking-wider text-brass-900 dark:text-brass-300">
                                Chốt số cần nhớ:{' '}
                              </span>
                              {currentEntry.keyBadges.map((badge, i) => (
                                <Fragment key={i}>
                                  {i > 0 && (
                                    <span className="mx-1 text-[11px] font-bold text-brass-700/70 dark:text-brass-300/70">
                                      {' · '}
                                    </span>
                                  )}
                                  <span className="rounded-md bg-brass-500 px-2 py-0.5 text-xs font-extrabold text-army-950 shadow-sm">
                                    {badge}
                                  </span>
                                </Fragment>
                              ))}
                            </div>

                            {isExplainOpen && (
                              <div className="space-y-2.5 border-t border-emerald-200/80 pt-3 dark:border-emerald-800/60">
                                <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                                  <BookOpenText className="mt-0.5 h-4 w-4 shrink-0 text-army-600 dark:text-brass-400" />
                                  <p>
                                    <HighlightedText text={q.explanation} enabled />
                                  </p>
                                </div>
                                <div className="flex items-start gap-2 text-xs font-medium text-army-800 dark:text-army-200">
                                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brass-600 dark:text-brass-400" />
                                  <span>Căn cứ: {q.citation}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div className="mt-5 space-y-3 rounded-xl border border-rose-300 bg-rose-50/75 p-4 dark:border-rose-800/70 dark:bg-rose-950/35">
                          {/* 1. Dòng cảnh báo */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-300">
                              <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                              <span>Chưa chính xác — Đã lưu vào Sổ tay câu sai để ôn lại.</span>
                            </div>

                            <button
                              type="button"
                              onClick={handleRetry}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100/70 dark:border-rose-700 dark:bg-army-900 dark:text-rose-200 dark:hover:bg-rose-900/40"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Làm lại</span>
                            </button>
                          </div>

                          {/* 2. Đối chiếu nhanh phương án vừa chọn */}
                          <div className="rounded-lg border border-rose-200/90 bg-rose-100/75 px-3 py-2 text-xs leading-relaxed text-rose-900 dark:border-rose-800/60 dark:bg-rose-900/30 dark:text-rose-200">
                            <strong className="font-bold">Bạn chọn ({pickedDisplayLabel}):</strong>{' '}
                            <HighlightedText text={q.options[selectedOrig]} enabled />
                          </div>

                          {/* 3. Đáp án đúng ngay trong phần giải thích + Chốt số cần nhớ */}
                          <div className="space-y-2 rounded-lg border border-emerald-300 bg-emerald-50/95 px-3.5 py-2.5 text-sm leading-relaxed text-emerald-950 dark:border-emerald-700/70 dark:bg-emerald-950/50 dark:text-emerald-100">
                            <div className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <div>
                                <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                                  Đáp án đúng là {correctDisplayLabel}:
                                </strong>{' '}
                                <span className="font-medium">
                                  <HighlightedText text={q.options[q.answer]} enabled />
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-y-1 border-t border-emerald-200/80 pt-2 dark:border-emerald-800/60">
                              <span className="mr-1.5 text-[11px] font-extrabold uppercase tracking-wider text-brass-900 dark:text-brass-300">
                                Chốt số cần nhớ:{' '}
                              </span>
                              {currentEntry.keyBadges.map((badge, i) => (
                                <Fragment key={i}>
                                  {i > 0 && (
                                    <span className="mx-1 text-[11px] font-bold text-brass-700/70 dark:text-brass-300/70">
                                      {' · '}
                                    </span>
                                  )}
                                  <span className="rounded-md bg-brass-500 px-2 py-0.5 text-xs font-extrabold text-army-950 shadow-sm">
                                    {badge}
                                  </span>
                                </Fragment>
                              ))}
                            </div>
                          </div>

                          {/* 4. Vì sao sai & Giải thích chi tiết + Căn cứ */}
                          <div className="space-y-2">
                            <div className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                              Vì sao sai / Giải thích chi tiết:
                            </div>
                            <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-800 dark:text-slate-100 sm:text-sm">
                              <BookOpenText className="mt-0.5 h-4 w-4 shrink-0 text-army-600 dark:text-brass-400" />
                              <p>
                                <HighlightedText text={q.explanation} enabled />
                              </p>
                            </div>
                            <div className="flex items-start gap-2 border-t border-rose-200/80 pt-2.5 text-xs font-medium text-army-800 dark:border-rose-800/50 dark:text-army-200">
                              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brass-600 dark:text-brass-400" />
                              <span>Căn cứ: {q.citation}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                  {/* Footer Navigation & Shortcut Hint */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-army-800">
                    <button
                      type="button"
                      disabled={safeIndex <= 0}
                      onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-army-700 dark:text-slate-200 dark:hover:bg-army-800"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Câu trước</span>
                    </button>

                    <div className="hidden items-center gap-1.5 text-[11px] text-slate-400 md:flex">
                      <Keyboard className="h-3.5 w-3.5" />
                      <span>Phím tắt: A/B/C/D (hoặc 1–4) · ← / → chuyển câu · S lưu sao</span>
                    </div>

                    <button
                      type="button"
                      disabled={safeIndex >= filteredEntries.length - 1}
                      onClick={() =>
                        setCurrentIndex((i) => Math.min(filteredEntries.length - 1, i + 1))
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-army-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span>Câu tiếp theo</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })()
          )}
        </>
      )}

      {/* =================================================================
          MODE 2: BẢNG HỌC THUỘC NHANH & CHE ĐÁP ÁN TỰ DÒ
         ================================================================= */}
      {mode === 'table' && (
        <section className="space-y-3">
          {filteredEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-army-700 dark:bg-army-900/40">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Không có dòng dữ liệu nào phù hợp bộ lọc.
              </p>
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const q = entry.question;
              const isRevealed = !hideAnswers || Boolean(revealedIds[q.id]);
              const ansText = q.options[q.answer];

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-army-300 dark:border-army-800 dark:bg-army-900/50 dark:hover:border-army-600"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-army-600 px-2 py-0.5 text-[11px] font-bold text-white">
                        Câu {q.id}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-army-800 dark:text-slate-300">
                        Phần {q.partId} · {q.topicId}
                      </span>
                      {entry.categories.map((cat) => (
                        <CategoryBadge key={cat} category={cat} />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-brass-50 hover:text-brass-600 dark:hover:bg-army-800"
                      title="Đánh dấu sao"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          isBookmarked(q.id) ? 'fill-brass-400 text-brass-500' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <p className="mt-2 text-sm font-bold leading-snug text-slate-900 dark:text-white">
                    {q.question}
                  </p>

                  {isRevealed ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                      <div className="flex flex-wrap items-center gap-y-1">
                        <span className="mr-1.5 text-[11px] font-extrabold uppercase tracking-wider text-brass-800 dark:text-brass-300">
                          Chốt số:{' '}
                        </span>
                        {entry.keyBadges.map((badge, i) => (
                          <Fragment key={i}>
                            {i > 0 && (
                              <span className="mx-1 text-[11px] font-bold text-brass-700/70 dark:text-brass-300/70">
                                {' · '}
                              </span>
                            )}
                            <span className="rounded-md bg-brass-500 px-2 py-0.5 text-xs font-extrabold text-army-950">
                              {badge}
                            </span>
                          </Fragment>
                        ))}
                        {hideAnswers && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [q.id]: false }))
                            }
                            className="ml-auto text-[11px] font-semibold text-slate-500 underline hover:text-slate-700 dark:text-slate-400"
                          >
                            Che lại
                          </button>
                        )}
                      </div>

                      <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                        <HighlightedText text={ansText} enabled />
                      </p>

                      <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-brass-600 dark:text-brass-400" />
                        <span>{q.citation}</span>
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRevealedIds((prev) => ({ ...prev, [q.id]: true }))}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brass-400/80 bg-brass-50/60 px-4 py-3 text-xs font-bold text-brass-900 transition hover:bg-brass-100/80 dark:border-brass-700/70 dark:bg-brass-900/20 dark:text-brass-200 dark:hover:bg-brass-900/35"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Tự nhẩm con số rồi nhấn để kiểm tra đáp án &amp; Chốt số</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </section>
      )}

      {/* =================================================================
          MODE 3: KIỂM TRA NHANH SỐ LIỆU (40 / 100 / 188 CÂU NGẪU NHIÊN)
         ================================================================= */}
      {mode === 'quick-test' && (
        <>
          {quickTest.phase === 'setup' && (
            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-army-800 dark:bg-army-900/50">
              <div className="mx-auto max-w-xl space-y-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brass-100 text-brass-700 dark:bg-brass-900/40 dark:text-brass-300">
                  <ListChecks className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Kiểm tra nhanh trí nhớ Số liệu &amp; Mốc
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                    Bốc ngẫu nhiên câu hỏi từ bộ Số liệu &amp; Mốc, đảo 4 phương án A/B/C/D, làm liền
                    mạch không lộ đáp án trước và chấm điểm thang 10 kèm chế độ thi lại các câu nhầm.
                  </p>
                </div>

                {/* Scope Selection */}
                <div className="space-y-2 text-left">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Nguồn bốc đề
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setQuickTest((prev) => ({ ...prev, scope: 'all' }))}
                      className={`rounded-xl border p-3 text-left transition ${
                        quickTest.scope === 'all'
                          ? 'border-army-500 bg-army-50 dark:border-brass-500 dark:bg-army-800/80'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-army-800 dark:hover:bg-army-900'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Toàn bộ Số liệu &amp; Mốc
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {MEMORY_STATS.total} câu (Ngày tháng + Số liệu &amp; % + Điều &amp; Văn bản)
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={filteredEntries.length === 0}
                      onClick={() => setQuickTest((prev) => ({ ...prev, scope: 'filtered' }))}
                      className={`rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        quickTest.scope === 'filtered'
                          ? 'border-army-500 bg-army-50 dark:border-brass-500 dark:bg-army-800/80'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-army-800 dark:hover:bg-army-900'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Theo bộ lọc đang chọn
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {filteredEntries.length} câu đang khớp bộ lọc ở tab Luyện tập
                      </div>
                    </button>
                  </div>
                </div>

                {/* Question Count */}
                <div className="space-y-2 text-left">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Số lượng câu hỏi
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {QUICK_TEST_COUNTS.map((cnt) => {
                      const isFullBank =
                        quickTest.scope === 'all' && cnt >= MEMORY_STATS.total;
                      return (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setQuickTest((prev) => ({ ...prev, count: cnt }))}
                          className={`rounded-xl border py-3 text-center transition ${
                            quickTest.count === cnt
                              ? 'border-army-600 bg-army-600 text-white shadow-sm dark:border-brass-500 dark:bg-brass-500 dark:text-army-950'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-army-300 dark:border-army-700 dark:bg-army-950 dark:text-slate-200'
                          }`}
                        >
                          <div className="text-lg font-extrabold sm:text-xl">
                            {isFullBank ? `${MEMORY_QUESTIONS.length} câu` : `${cnt} câu`}
                          </div>
                          <div className="text-[11px] opacity-85">
                            {isFullBank ? '(Tất cả)' : 'ngẫu nhiên'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      startQuickTest(activePool, actualTestCount, quickTest.scope, quickTest.count)
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brass-500 px-6 py-3.5 text-sm font-extrabold text-army-950 shadow-sm transition hover:bg-brass-400"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Bắt đầu kiểm tra ({actualTestCount} câu)</span>
                  </button>
                  {activePool.length < quickTest.count && (
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Nguồn đang chọn hiện có{' '}
                      <strong className="text-army-700 dark:text-brass-300">
                        {activePool.length}
                      </strong>{' '}
                      câu — hệ thống sẽ bốc toàn bộ{' '}
                      <strong className="text-army-700 dark:text-brass-300">
                        {actualTestCount}
                      </strong>{' '}
                      câu ngẫu nhiên.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {quickTest.phase === 'running' && quickTest.entries[quickTest.currentIdx] && (
            (() => {
              const activeEntry = quickTest.entries[quickTest.currentIdx];
              const q = activeEntry.question;
              const order = quickTest.optionOrders[q.id] ?? OPTION_KEYS;
              const chosenOrig = quickTest.answers[q.id] ?? null;
              const answeredCount = Object.keys(quickTest.answers).length;

              return (
                <section className="space-y-4">
                  {/* Running Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm dark:border-army-800 dark:bg-army-900/50">
                    <div className="flex items-center gap-3 text-xs font-bold text-slate-700 dark:text-slate-200">
                      <span className="rounded-lg bg-army-600 px-2.5 py-1 text-white">
                        Câu {quickTest.currentIdx + 1} / {quickTest.entries.length}
                      </span>
                      <span>
                        Đã chọn: <strong className="text-army-700 dark:text-brass-300">{answeredCount}</strong>/{quickTest.entries.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuickTest((prev) => ({ ...prev, phase: 'setup' }))}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
                      >
                        Hủy bài
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitQuickTest}
                        className="rounded-lg bg-brass-500 px-4 py-1.5 text-xs font-extrabold text-army-950 shadow-sm hover:bg-brass-400"
                      >
                        Nộp bài &amp; Chấm điểm
                      </button>
                    </div>
                  </div>

                  {/* Question Navigator Pills + Mini Progress Bar */}
                  <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-army-800 dark:bg-army-900/40">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-army-800/80">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="shrink-0 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          Đã làm{' '}
                          <strong className="text-army-700 dark:text-brass-300">
                            {answeredCount}/{quickTest.entries.length}
                          </strong>{' '}
                          câu
                        </span>
                        <div className="h-1.5 max-w-[180px] flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-army-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-army-600 to-brass-500 transition-all duration-300"
                            style={{
                              width: `${
                                quickTest.entries.length > 0
                                  ? Math.round((answeredCount / quickTest.entries.length) * 100)
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      {quickTest.entries.length > 40 && (
                        <button
                          type="button"
                          onClick={() => setNavExpanded((prev) => !prev)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 dark:border-army-700 dark:bg-army-950 dark:text-slate-300 dark:hover:bg-army-800"
                        >
                          {navExpanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              <span>Thu gọn bảng câu hỏi</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              <span>Mở rộng bảng câu hỏi</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <div
                      className={`flex flex-wrap gap-1.5 ${
                        quickTest.entries.length > 40 && !navExpanded
                          ? 'max-h-36 overflow-y-auto pr-1'
                          : ''
                      }`}
                    >
                      {quickTest.entries.map((item, idx) => {
                        const isDone = Boolean(quickTest.answers[item.question.id]);
                        const isCurrent = idx === quickTest.currentIdx;
                        return (
                          <button
                            key={item.question.id}
                            ref={isCurrent ? activePillRef : undefined}
                            type="button"
                            onClick={() => setQuickTest((prev) => ({ ...prev, currentIdx: idx }))}
                            className={`flex h-7 min-w-[2.1rem] shrink-0 items-center justify-center rounded-lg px-1 text-[11px] font-bold tabular-nums transition ${
                              isCurrent
                                ? 'bg-brass-500 text-army-950 ring-2 ring-brass-300'
                                : isDone
                                  ? 'bg-army-600 text-white dark:bg-army-500'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-army-800 dark:text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Question Card (No spoilers during test!) */}
                  <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/50 sm:p-6">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-army-800 dark:text-slate-300">
                        Ngân hàng Câu #{q.id} · Phần {q.partId}
                      </span>
                      {activeEntry.categories.map((cat) => (
                        <CategoryBadge key={cat} category={cat} />
                      ))}
                    </div>

                    <h2 className="mt-3 text-base font-bold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
                      {q.question}
                    </h2>

                    <div className="mt-5 space-y-2.5">
                      {order.map((origKey, idx) => {
                        const displayLabel = OPTION_KEYS[idx];
                        const isPicked = chosenOrig === origKey;
                        return (
                          <button
                            key={origKey}
                            type="button"
                            onClick={() => handleSelectQuickAnswer(q.id, origKey)}
                            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                              isPicked
                                ? 'border-army-600 bg-army-50 ring-1 ring-army-500 dark:border-brass-400 dark:bg-army-800/80 dark:ring-brass-400/50'
                                : 'border-slate-200 bg-slate-50/70 hover:border-army-400 hover:bg-army-50/40 dark:border-army-800 dark:bg-army-950/60 dark:hover:border-army-500'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                                isPicked
                                  ? 'bg-army-600 text-white dark:bg-brass-500 dark:text-army-950'
                                  : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-army-900 dark:text-slate-200 dark:ring-army-700'
                              }`}
                            >
                              {displayLabel}
                            </span>
                            <span className="flex-1 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                              {q.options[origKey]}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-army-800">
                      <button
                        type="button"
                        disabled={quickTest.currentIdx <= 0}
                        onClick={() =>
                          setQuickTest((prev) => ({
                            ...prev,
                            currentIdx: Math.max(0, prev.currentIdx - 1),
                          }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-army-700 dark:text-slate-200"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Câu trước</span>
                      </button>

                      {quickTest.currentIdx < quickTest.entries.length - 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setQuickTest((prev) => ({
                              ...prev,
                              currentIdx: Math.min(prev.entries.length - 1, prev.currentIdx + 1),
                            }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-4 py-2 text-xs font-bold text-white hover:bg-army-500"
                        >
                          <span>Câu tiếp theo</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSubmitQuickTest}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brass-500 px-5 py-2 text-xs font-extrabold text-army-950 hover:bg-brass-400"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Nộp bài ngay</span>
                        </button>
                      )}
                    </div>
                  </article>
                </section>
              );
            })()
          )}

          {quickTest.phase === 'result' && (
            (() => {
              const rank = getExamRank(quickTestSummary.score10);
              const wrongCount = quickTestSummary.wrongEntries.length;
              const displayedReview = quickTest.reviewOnlyWrong
                ? quickTestSummary.wrongEntries
                : quickTest.entries;

              return (
                <section className="space-y-4">
                  {/* Scoreboard Card */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-army-800 dark:bg-army-900/50">
                    <div className="flex flex-col items-center justify-between gap-5 md:flex-row">
                      <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-army-600 text-brass-300 shadow-sm">
                          <Award className="h-8 w-8" />
                        </div>
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Kết quả kiểm tra nhanh Số liệu
                          </div>
                          <div className="mt-0.5 flex items-baseline gap-2.5">
                            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                              {quickTestSummary.score10.toFixed(2)} / 10
                            </span>
                            <span className={`text-sm font-bold ${rank.colorClass}`}>
                              {rank.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Đúng <strong className="text-emerald-600 dark:text-emerald-400">{quickTestSummary.correct}</strong>/{quickTestSummary.total} câu · Nhầm số liệu:{' '}
                            <strong className="text-rose-600 dark:text-rose-400">{wrongCount}</strong> câu
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {wrongCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              startQuickTest(
                                quickTestSummary.wrongEntries,
                                quickTestSummary.wrongEntries.length,
                                quickTest.scope,
                                quickTest.count
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-500"
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span>Thi lại {wrongCount} câu vừa nhầm</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            startQuickTest(
                              activePool,
                              actualTestCount,
                              quickTest.scope,
                              quickTest.count
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brass-500 px-4 py-2.5 text-xs font-extrabold text-army-950 shadow-sm hover:bg-brass-400"
                        >
                          <Shuffle className="h-4 w-4" />
                          <span>Đề mới ({actualTestCount} câu)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickTest((prev) => ({ ...prev, phase: 'setup' }))}
                          className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-army-700 dark:text-slate-200 dark:hover:bg-army-800"
                        >
                          Cấu hình lại
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Review Filter Toggle */}
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Chi tiết đáp án &amp; Số liệu chuẩn ({displayedReview.length} câu)
                    </h3>
                    {wrongCount > 0 && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setQuickTest((prev) => ({ ...prev, reviewOnlyWrong: false }))
                          }
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                            !quickTest.reviewOnlyWrong
                              ? 'bg-army-600 text-white'
                              : 'bg-slate-100 text-slate-600 dark:bg-army-800 dark:text-slate-300'
                          }`}
                        >
                          Tất cả ({quickTestSummary.total})
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setQuickTest((prev) => ({ ...prev, reviewOnlyWrong: true }))
                          }
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                            quickTest.reviewOnlyWrong
                              ? 'bg-rose-600 text-white'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                          }`}
                        >
                          Chỉ câu nhầm ({wrongCount})
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Detailed Review List */}
                  <div className="space-y-3">
                    {displayedReview.map((entry, idx) => {
                      const q = entry.question;
                      const chosen = quickTest.answers[q.id];
                      const ok = chosen === q.answer;
                      const order = quickTest.optionOrders[q.id] ?? OPTION_KEYS;
                      const pickedIdx = chosen ? order.indexOf(chosen) : -1;
                      const correctIdx = order.indexOf(q.answer);
                      const pickedLabel =
                        pickedIdx >= 0 ? OPTION_KEYS[pickedIdx] : chosen ?? '';
                      const correctLabel =
                        correctIdx >= 0 ? OPTION_KEYS[correctIdx] : q.answer;
                      const isCorrectExpanded = Boolean(quickReviewExpanded[q.id]);

                      return (
                        <div
                          key={q.id}
                          className={`rounded-2xl border p-4 shadow-sm ${
                            ok
                              ? 'border-emerald-200 bg-white dark:border-emerald-800/50 dark:bg-army-900/50'
                              : 'border-rose-300 bg-rose-50/40 dark:border-rose-800/60 dark:bg-rose-950/20'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-bold text-white ${
                                  ok ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              >
                                {ok ? 'Đúng' : chosen ? 'Nhầm số liệu' : 'Bỏ trống'} · Câu #{q.id}
                              </span>
                              {entry.categories.map((cat) => (
                                <CategoryBadge key={cat} category={cat} />
                              ))}
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              #{idx + 1}
                            </span>
                          </div>

                          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                            {q.question}
                          </p>

                          {!ok ? (
                            <div className="mt-2.5 space-y-2">
                              {chosen && (
                                <p className="rounded-lg border border-rose-200/80 bg-rose-100/80 px-3 py-2 text-xs leading-relaxed text-rose-900 dark:border-rose-800/60 dark:bg-rose-900/30 dark:text-rose-200">
                                  <strong>Bạn chọn ({pickedLabel}):</strong>{' '}
                                  <HighlightedText text={q.options[chosen]} enabled />
                                </p>
                              )}

                              <div className="space-y-2 rounded-lg border border-emerald-300 bg-emerald-50/90 px-3 py-2.5 text-xs text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100">
                                <div className="flex flex-wrap items-center gap-y-1">
                                  <span className="mr-1.5 font-extrabold uppercase text-brass-800 dark:text-brass-300">
                                    Chốt số chuẩn:{' '}
                                  </span>
                                  {entry.keyBadges.map((b, i) => (
                                    <Fragment key={i}>
                                      {i > 0 && (
                                        <span className="mx-1 text-[11px] font-bold text-brass-700/70 dark:text-brass-300/70">
                                          {' · '}
                                        </span>
                                      )}
                                      <span className="rounded bg-brass-500 px-1.5 py-0.5 text-[11px] font-extrabold text-army-950">
                                        {b}
                                      </span>
                                    </Fragment>
                                  ))}
                                </div>

                                <p className="text-sm font-medium leading-relaxed">
                                  <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                                    Đáp án đúng là {correctLabel}:
                                  </strong>{' '}
                                  <HighlightedText text={q.options[q.answer]} enabled />
                                </p>

                                <div className="space-y-1 border-t border-emerald-200/80 pt-2 dark:border-emerald-800/60">
                                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                    Vì sao sai &amp; Giải thích chi tiết:
                                  </div>
                                  <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-100 sm:text-sm">
                                    <HighlightedText text={q.explanation} enabled />
                                  </p>
                                  <p className="pt-1 text-[11px] font-medium text-army-800 dark:text-army-200">
                                    Căn cứ: {q.citation}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-2.5 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs text-emerald-950 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-100">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-y-1">
                                  <span className="mr-1.5 font-extrabold uppercase text-brass-800 dark:text-brass-300">
                                    Chốt số chuẩn:{' '}
                                  </span>
                                  {entry.keyBadges.map((b, i) => (
                                    <Fragment key={i}>
                                      {i > 0 && (
                                        <span className="mx-1 text-[11px] font-bold text-brass-700/70 dark:text-brass-300/70">
                                          {' · '}
                                        </span>
                                      )}
                                      <span className="rounded bg-brass-500 px-1.5 py-0.5 text-[11px] font-extrabold text-army-950">
                                        {b}
                                      </span>
                                    </Fragment>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuickReviewExpanded((prev) => ({
                                      ...prev,
                                      [q.id]: !prev[q.id],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100/70 dark:border-emerald-700 dark:bg-army-900 dark:text-emerald-300"
                                >
                                  {isCorrectExpanded ? (
                                    <>
                                      <span>Ẩn giải thích</span>
                                      <ChevronUp className="h-3 w-3" />
                                    </>
                                  ) : (
                                    <>
                                      <span>Xem giải thích</span>
                                      <ChevronDown className="h-3 w-3" />
                                    </>
                                  )}
                                </button>
                              </div>

                              <p className="text-sm font-medium leading-relaxed">
                                <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                                  Đáp án đúng ({correctLabel}):
                                </strong>{' '}
                                <HighlightedText text={q.options[q.answer]} enabled />
                              </p>

                              {isCorrectExpanded && (
                                <div className="space-y-1.5 border-t border-emerald-200/80 pt-2 dark:border-emerald-800/60">
                                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                                    <HighlightedText text={q.explanation} enabled />
                                  </p>
                                  <p className="text-[11px] font-medium text-army-800 dark:text-army-200">
                                    Căn cứ: {q.citation}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()
          )}
        </>
      )}
      {/* =================================================================
          MODE 4: ÔN CÂU HAY NHẦM (31 CÂU TRỌNG TÂM + 29 MỞ RỘNG + CÁ NHÂN)
         ================================================================= */}
      {mode === 'confusable' && (
        <ConfusableModePanel
          progress={progress}
          onRecordAnswer={onRecordAnswer}
          onToggleBookmark={onToggleBookmark}
        />
      )}
    </div>
  );
}

