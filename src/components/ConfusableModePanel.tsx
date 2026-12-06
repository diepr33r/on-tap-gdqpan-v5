import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CONFUSABLE_GROUPS,
  CORE_CONFUSABLE_GROUPS,
  formatConfusableCleanNotes,
  resolveConfusableEntry,
  type CleanNoteGroup,
  type ConfusableBadge,
} from '../data/confusableGroups';
import { ALL_QUESTIONS } from '../data/questions';
import type { OptionKey, UserProgressData } from '../types/quiz';
import {
  MEMORY_CATEGORY_META,
  splitMemoryHighlights,
  type MemoryCategory,
  type MemoryQuestionEntry,
} from '../utils/memoryQuestions';
import { OPTION_KEYS, getExamRank, shuffleArray } from '../utils/text';

interface ConfusableModePanelProps {
  progress: UserProgressData;
  onRecordAnswer: (questionId: number, selectedOption: OptionKey, isCorrect: boolean) => void;
  onToggleBookmark: (questionId: number) => void;
}

type ConfusableScope = 'core' | 'all' | 'personal';

interface ResolvedGroup {
  id: string;
  title: string;
  badge: ConfusableBadge | 'Cá nhân';
  tip: string;
  entries: MemoryQuestionEntry[];
}

interface MasteryQuizState {
  phase: 'idle' | 'running' | 'result';
  title: string;
  round: number;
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
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${styles[category]}`}
    >
      {MEMORY_CATEGORY_META[category].shortLabel}
    </span>
  );
}

function SpacedKeyBadges({ badges, label }: { badges: string[]; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-y-1">
      <span className="mr-1.5 text-[11px] font-extrabold uppercase tracking-wider text-brass-800 dark:text-brass-300">
        {label}{' '}
      </span>
      {badges.map((badge, i) => (
        <Fragment key={`${badge}-${i}`}>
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
  );
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ConfusableModePanel({
  progress,
  onRecordAnswer,
  onToggleBookmark,
}: ConfusableModePanelProps) {
  const [scope, setScope] = useState<ConfusableScope>('core');
  const [globalHide, setGlobalHide] = useState(false);
  const [groupHideMap, setGroupHideMap] = useState<Record<string, boolean>>({});
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [quiz, setQuiz] = useState<MasteryQuizState>({
    phase: 'idle',
    title: '',
    round: 1,
    entries: [],
    optionOrders: {},
    answers: {},
    currentIdx: 0,
    reviewOnlyWrong: false,
  });
  const [navExpanded, setNavExpanded] = useState(false);
  const activePillRef = useRef<HTMLButtonElement | null>(null);

  // Dynamic personal wrong list (wrongCount >= 1 across all 1,328 questions)
  const personalWrongEntries = useMemo<MemoryQuestionEntry[]>(() => {
    const items: { entry: MemoryQuestionEntry; wrongCount: number }[] = [];
    for (const q of ALL_QUESTIONS) {
      const rec = progress.answers[q.id];
      if (rec && rec.wrongCount >= 1) {
        const resolved = resolveConfusableEntry(q.id);
        if (resolved) {
          items.push({ entry: resolved, wrongCount: rec.wrongCount });
        }
      }
    }
    items.sort((a, b) => b.wrongCount - a.wrongCount || a.entry.question.id - b.entry.question.id);
    return items.map((i) => i.entry);
  }, [progress.answers]);

  // Resolved groups for the selected scope
  const displayedGroups = useMemo<ResolvedGroup[]>(() => {
    if (scope === 'personal') {
      if (personalWrongEntries.length === 0) return [];
      return [
        {
          id: 'personal-wrong',
          title: 'Câu cá nhân hay sai (đã từng làm sai ≥ 1 lần)',
          badge: 'Cá nhân',
          tip: 'Danh sách này tự động gom tất cả các câu bạn từng chọn nhầm trong toàn bộ 1.328 câu (xếp câu sai nhiều lần nhất lên đầu). Hãy bật chế độ tự dò hoặc bấm "Thi dứt điểm" để xử lý triệt để trước khi thi!',
          entries: personalWrongEntries,
        },
      ];
    }

    const sourceGroups = scope === 'core' ? CORE_CONFUSABLE_GROUPS : CONFUSABLE_GROUPS;
    return sourceGroups.map((g) => ({
      id: g.id,
      title: g.title,
      badge: g.badge,
      tip: g.tip,
      entries: g.questionIds
        .map((id) => resolveConfusableEntry(id))
        .filter((e): e is MemoryQuestionEntry => e !== null),
    }));
  }, [scope, personalWrongEntries]);

  const allDisplayedEntries = useMemo<MemoryQuestionEntry[]>(() => {
    const seen = new Set<number>();
    const out: MemoryQuestionEntry[] = [];
    for (const g of displayedGroups) {
      for (const e of g.entries) {
        if (!seen.has(e.question.id)) {
          seen.add(e.question.id);
          out.push(e);
        }
      }
    }
    return out;
  }, [displayedGroups]);

  const startMasteryQuiz = useCallback(
    (entries: MemoryQuestionEntry[], title: string, round = 1) => {
      if (entries.length === 0) return;
      const shuffled = shuffleArray(entries);
      const orders: Record<number, OptionKey[]> = {};
      for (const entry of shuffled) {
        orders[entry.question.id] = shuffleArray([...OPTION_KEYS]);
      }
      setNavExpanded(false);
      setQuiz({
        phase: 'running',
        title,
        round,
        entries: shuffled,
        optionOrders: orders,
        answers: {},
        currentIdx: 0,
        reviewOnlyWrong: false,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleSelectQuizOption = useCallback((questionId: number, origKey: OptionKey) => {
    setQuiz((prev) => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: origKey },
    }));
  }, []);

  const handleSubmitMasteryQuiz = useCallback(() => {
    for (const entry of quiz.entries) {
      const chosen = quiz.answers[entry.question.id];
      if (chosen) {
        onRecordAnswer(entry.question.id, chosen, chosen === entry.question.answer);
      }
    }
    setQuiz((prev) => ({ ...prev, phase: 'result', reviewOnlyWrong: false }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [quiz.entries, quiz.answers, onRecordAnswer]);

  const quizSummary = useMemo(() => {
    const total = quiz.entries.length;
    if (total === 0) {
      return { total: 0, correct: 0, wrongEntries: [] as MemoryQuestionEntry[], score10: 0 };
    }
    let correct = 0;
    const wrongEntries: MemoryQuestionEntry[] = [];
    for (const entry of quiz.entries) {
      const chosen = quiz.answers[entry.question.id];
      if (chosen === entry.question.answer) correct++;
      else wrongEntries.push(entry);
    }
    const score10 = Number(((correct / total) * 10).toFixed(2));
    return { total, correct, wrongEntries, score10 };
  }, [quiz.entries, quiz.answers]);

  // Keep current navigator pill visible
  useEffect(() => {
    if (quiz.phase === 'running') {
      activePillRef.current?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [quiz.phase, quiz.currentIdx]);

  // Keyboard shortcuts during Mastery Quiz
  useEffect(() => {
    if (quiz.phase !== 'running') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const activeEntry = quiz.entries[quiz.currentIdx];
      if (!activeEntry) return;
      const order = quiz.optionOrders[activeEntry.question.id] ?? OPTION_KEYS;
      const key = e.key.toUpperCase();

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setQuiz((prev) => ({
          ...prev,
          currentIdx: Math.min(prev.entries.length - 1, prev.currentIdx + 1),
        }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setQuiz((prev) => ({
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
          handleSelectQuizOption(activeEntry.question.id, order[slotIdx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quiz.phase, quiz.entries, quiz.currentIdx, quiz.optionOrders, handleSelectQuizOption]);

  const handleCopyNotes = useCallback(async (groups: CleanNoteGroup[], tagId: string) => {
    const text = formatConfusableCleanNotes(groups);
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(tagId);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === tagId ? null : curr));
      }, 2500);
    }
  }, []);

  const isGroupHidden = (groupId: string) =>
    Object.prototype.hasOwnProperty.call(groupHideMap, groupId)
      ? groupHideMap[groupId]
      : globalHide;

  const isBookmarked = (id: number) => progress.bookmarks.includes(id);

  // =========================================================================
  // MASTERY QUIZ: RUNNING PHASE
  // =========================================================================
  if (quiz.phase === 'running' && quiz.entries[quiz.currentIdx]) {
    const activeEntry = quiz.entries[quiz.currentIdx];
    const q = activeEntry.question;
    const order = quiz.optionOrders[q.id] ?? OPTION_KEYS;
    const chosenOrig = quiz.answers[q.id] ?? null;
    const answeredCount = Object.keys(quiz.answers).length;
    const pct = quiz.entries.length > 0 ? Math.round((answeredCount / quiz.entries.length) * 100) : 0;

    return (
      <section className="space-y-4">
        {/* Top Running Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-white px-4 py-3 shadow-sm dark:border-amber-700/60 dark:bg-army-900/50">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1 text-white">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
              <span>
                {quiz.title}
                {quiz.round > 1 ? ` · Vòng ${quiz.round}` : ''}
              </span>
            </span>
            <span className="rounded-lg bg-army-600 px-2.5 py-1 text-white">
              Câu {quiz.currentIdx + 1} / {quiz.entries.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQuiz((prev) => ({ ...prev, phase: 'idle' }))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
            >
              Quay lại bảng đối chiếu
            </button>
            <button
              type="button"
              onClick={handleSubmitMasteryQuiz}
              className="rounded-lg bg-brass-500 px-4 py-1.5 text-xs font-extrabold text-army-950 shadow-sm hover:bg-brass-400"
            >
              Nộp bài &amp; Chấm điểm
            </button>
          </div>
        </div>

        {/* Navigator Pills + Progress Bar */}
        <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-army-800 dark:bg-army-900/40">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-army-800/80">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="shrink-0 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Đã làm{' '}
                <strong className="text-army-700 dark:text-brass-300">
                  {answeredCount}/{quiz.entries.length}
                </strong>{' '}
                câu
              </span>
              <div className="h-1.5 max-w-[180px] flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-army-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-army-600 to-brass-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {quiz.entries.length > 40 && (
              <button
                type="button"
                onClick={() => setNavExpanded((prev) => !prev)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:bg-army-950 dark:text-slate-300"
              >
                {navExpanded ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>Thu gọn</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>Mở rộng</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div
            className={`flex flex-wrap gap-1.5 ${
              quiz.entries.length > 40 && !navExpanded ? 'max-h-36 overflow-y-auto pr-1' : ''
            }`}
          >
            {quiz.entries.map((item, idx) => {
              const isDone = Boolean(quiz.answers[item.question.id]);
              const isCurrent = idx === quiz.currentIdx;
              return (
                <button
                  key={item.question.id}
                  ref={isCurrent ? activePillRef : undefined}
                  type="button"
                  onClick={() => setQuiz((prev) => ({ ...prev, currentIdx: idx }))}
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

        {/* Question Card (No spoilers!) */}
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
                  onClick={() => handleSelectQuizOption(q.id, origKey)}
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
              disabled={quiz.currentIdx <= 0}
              onClick={() =>
                setQuiz((prev) => ({
                  ...prev,
                  currentIdx: Math.max(0, prev.currentIdx - 1),
                }))
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-army-700 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Câu trước</span>
            </button>

            {quiz.currentIdx < quiz.entries.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setQuiz((prev) => ({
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
                onClick={handleSubmitMasteryQuiz}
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
  }

  // =========================================================================
  // MASTERY QUIZ: RESULT PHASE
  // =========================================================================
  if (quiz.phase === 'result') {
    const rank = getExamRank(quizSummary.score10);
    const wrongCount = quizSummary.wrongEntries.length;
    const isPerfect = wrongCount === 0 && quizSummary.total > 0;
    const displayedReview = quiz.reviewOnlyWrong ? quizSummary.wrongEntries : quiz.entries;

    return (
      <section className="space-y-4">
        <div
          className={`rounded-2xl border p-6 shadow-sm ${
            isPerfect
              ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-white dark:border-emerald-700/70 dark:from-emerald-950/40 dark:to-army-900/60'
              : 'border-slate-200/90 bg-white dark:border-army-800 dark:bg-army-900/50'
          }`}
        >
          <div className="flex flex-col items-center justify-between gap-5 md:flex-row">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl shadow-sm ${
                  isPerfect ? 'bg-emerald-600 text-white' : 'bg-army-600 text-brass-300'
                }`}
              >
                {isPerfect ? <Trophy className="h-8 w-8" /> : <Award className="h-8 w-8" />}
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kết quả luyện dứt điểm · {quiz.title}
                  {quiz.round > 1 ? ` (Vòng ${quiz.round})` : ''}
                </div>
                <div className="mt-0.5 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {quizSummary.score10.toFixed(2)} / 10
                  </span>
                  <span className={`text-sm font-bold ${rank.colorClass}`}>{rank.label}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {isPerfect ? (
                    <strong className="text-emerald-700 dark:text-emerald-300">
                      Xuất sắc! Bạn đã đúng tuyệt đối 100% ({quizSummary.correct}/{quizSummary.total}{' '}
                      câu) không bị sập bẫy câu nào!
                    </strong>
                  ) : (
                    <>
                      Đúng{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {quizSummary.correct}
                      </strong>
                      /{quizSummary.total} câu · Còn nhầm:{' '}
                      <strong className="text-rose-600 dark:text-rose-400">{wrongCount}</strong> câu
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {wrongCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    startMasteryQuiz(quizSummary.wrongEntries, quiz.title, quiz.round + 1)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Luyện lại {wrongCount} câu vừa nhầm cho đến khi đúng 100%</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => startMasteryQuiz(quiz.entries, quiz.title, 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brass-500 px-4 py-2.5 text-xs font-extrabold text-army-950 shadow-sm hover:bg-brass-400"
              >
                <Shuffle className="h-4 w-4" />
                <span>Thi lại toàn bộ ({quiz.entries.length} câu)</span>
              </button>
              <button
                type="button"
                onClick={() => setQuiz((prev) => ({ ...prev, phase: 'idle' }))}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-army-700 dark:text-slate-200 dark:hover:bg-army-800"
              >
                Về bảng đối chiếu
              </button>
            </div>
          </div>
        </div>

        {/* Filter toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Chi tiết đối chiếu đáp án ({displayedReview.length} câu)
          </h3>
          {wrongCount > 0 && (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setQuiz((prev) => ({ ...prev, reviewOnlyWrong: false }))}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  !quiz.reviewOnlyWrong
                    ? 'bg-army-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-army-800 dark:text-slate-300'
                }`}
              >
                Tất cả ({quizSummary.total})
              </button>
              <button
                type="button"
                onClick={() => setQuiz((prev) => ({ ...prev, reviewOnlyWrong: true }))}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  quiz.reviewOnlyWrong
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                }`}
              >
                Chỉ câu nhầm ({wrongCount})
              </button>
            </div>
          )}
        </div>

        {/* Review List */}
        <div className="space-y-3">
          {displayedReview.map((entry, idx) => {
            const q = entry.question;
            const chosen = quiz.answers[q.id];
            const ok = chosen === q.answer;
            const order = quiz.optionOrders[q.id] ?? OPTION_KEYS;
            const pickedIdx = chosen ? order.indexOf(chosen) : -1;
            const correctIdx = order.indexOf(q.answer);
            const pickedLabel = pickedIdx >= 0 ? OPTION_KEYS[pickedIdx] : chosen ?? '';
            const correctLabel = correctIdx >= 0 ? OPTION_KEYS[correctIdx] : q.answer;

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
                      {ok ? 'Đúng' : chosen ? 'Nhầm bẫy' : 'Bỏ trống'} · Câu #{q.id}
                    </span>
                    {entry.categories.map((cat) => (
                      <CategoryBadge key={cat} category={cat} />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">#{idx + 1}</span>
                </div>

                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  {q.question}
                </p>

                {!ok && chosen && (
                  <p className="mt-2 rounded-lg border border-rose-200/80 bg-rose-100/80 px-3 py-2 text-xs leading-relaxed text-rose-900 dark:border-rose-800/60 dark:bg-rose-900/30 dark:text-rose-200">
                    <strong>Bạn chọn ({pickedLabel}):</strong>{' '}
                    <HighlightedText text={q.options[chosen]} enabled />
                  </p>
                )}

                <div className="mt-2 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2.5 text-xs text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100">
                  <SpacedKeyBadges badges={entry.keyBadges} label="Chốt số chuẩn:" />
                  <p className="text-sm font-medium leading-relaxed">
                    <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                      Đáp án đúng ({correctLabel}):
                    </strong>{' '}
                    <HighlightedText text={q.options[q.answer]} enabled />
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    <HighlightedText text={q.explanation} enabled />
                  </p>
                  <p className="text-[11px] font-medium text-army-800 dark:text-army-200">
                    Căn cứ: {q.citation}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // =========================================================================
  // MAIN COMPARISON & SELF-CHECK VIEW
  // =========================================================================
  const masteryButtonLabel =
    scope === 'core'
      ? 'Thi dứt điểm toàn bộ 31 câu hay nhầm'
      : scope === 'all'
        ? `Thi dứt điểm toàn bộ ${allDisplayedEntries.length} câu hay nhầm`
        : `Thi dứt điểm ${allDisplayedEntries.length} câu cá nhân hay sai`;

  return (
    <div className="space-y-4">
      {/* Control Bar */}
      <section className="space-y-3.5 rounded-2xl border border-amber-300/80 bg-white p-4 shadow-sm dark:border-amber-700/60 dark:bg-army-900/50 sm:p-5">
        {/* Source filter tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setScope('core')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                scope === 'core'
                  ? 'bg-red-700 text-white shadow-sm'
                  : 'bg-red-50 text-red-800 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-200 dark:hover:bg-red-950/60'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Bộ trọng tâm (31 câu)</span>
            </button>

            <button
              type="button"
              onClick={() => setScope('all')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                scope === 'all'
                  ? 'bg-army-600 text-white shadow-sm dark:bg-brass-500 dark:text-army-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-army-50 hover:text-army-800 dark:bg-army-800/80 dark:text-slate-200 dark:hover:bg-army-800'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tất cả cụm bẫy (60 câu)</span>
            </button>

            <button
              type="button"
              onClick={() => setScope('personal')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                scope === 'personal'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/60'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Cá nhân hay sai ({personalWrongEntries.length})</span>
            </button>
          </div>

          <button
            type="button"
            disabled={allDisplayedEntries.length === 0}
            onClick={() =>
              startMasteryQuiz(
                allDisplayedEntries,
                scope === 'core'
                  ? 'Bộ trọng tâm 31 câu hay nhầm'
                  : scope === 'all'
                    ? 'Tất cả 60 câu hay nhầm'
                    : 'Câu cá nhân hay sai',
                1
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-brass-500 px-4 py-2.5 text-xs font-extrabold text-army-950 shadow-sm transition hover:bg-brass-400 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{masteryButtonLabel}</span>
          </button>
        </div>

        {/* Action row: Self-check toggle + Copy clean notes */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-army-800/80">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !globalHide;
                setGlobalHide(next);
                setGroupHideMap({});
                if (next) setRevealedKeys({});
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                globalHide
                  ? 'bg-brass-500 text-army-950 shadow-sm'
                  : 'border border-army-300 bg-army-50 text-army-800 hover:bg-army-100 dark:border-army-700 dark:bg-army-800 dark:text-brass-200'
              }`}
            >
              {globalHide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>
                {globalHide ? 'Đang che chốt số & đáp án (Tự dò)' : 'Che chốt số & đáp án để tự dò'}
              </span>
            </button>

            {(globalHide || Object.values(groupHideMap).some(Boolean)) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const allOpen: Record<string, boolean> = {};
                    displayedGroups.forEach((g) =>
                      g.entries.forEach((e) => {
                        allOpen[`${g.id}:${e.question.id}`] = true;
                      })
                    );
                    setRevealedKeys(allOpen);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
                >
                  Hiện tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setRevealedKeys({})}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
                >
                  Che lại tất cả
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={displayedGroups.length === 0}
            onClick={() =>
              handleCopyNotes(
                displayedGroups.map((g) => ({ title: g.title, tip: g.tip, entries: g.entries })),
                `scope:${scope}`
              )
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${
              copiedId === `scope:${scope}`
                ? 'border-emerald-500 bg-emerald-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-army-400 hover:bg-army-50 hover:text-army-800 dark:border-army-700 dark:bg-army-950 dark:text-slate-200 dark:hover:bg-army-800'
            }`}
          >
            {copiedId === `scope:${scope}` ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Đã sao chép đề cương sạch!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Sao chép đề cương sạch ({allDisplayedEntries.length} câu)</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Empty state for Personal Wrong */}
      {displayedGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-white p-10 text-center dark:border-emerald-800/70 dark:bg-army-900/40">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            Bạn chưa có câu nào từng làm sai!
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Hãy chuyển sang <strong>Bộ trọng tâm (31 câu)</strong> và làm thử bài kiểm tra dứt điểm
            để phát hiện những câu dễ sập bẫy nhất.
          </p>
          <button
            type="button"
            onClick={() => setScope('core')}
            className="mt-4 rounded-xl bg-red-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-600"
          >
            Mở Bộ trọng tâm 31 câu
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedGroups.map((group) => {
            const isCollapsed = Boolean(collapsedGroups[group.id]);
            const groupHidden = isGroupHidden(group.id);
            const isGroupCopied = copiedId === `group:${group.id}`;

            return (
              <section
                key={group.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-army-800 dark:bg-army-900/50"
              >
                {/* Group Accordion Header */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-army-800 dark:bg-army-950/60 sm:px-5">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                    }
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-army-600 text-brass-300">
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            group.badge === 'Trọng tâm 31 câu'
                              ? 'bg-red-700 text-white'
                              : group.badge === 'Mở rộng'
                                ? 'bg-army-700 text-brass-200'
                                : 'bg-amber-600 text-white'
                          }`}
                        >
                          {group.badge}
                        </span>
                        <span className="rounded-md bg-brass-100 px-2 py-0.5 text-[11px] font-bold text-brass-900 dark:bg-brass-900/40 dark:text-brass-200">
                          {group.entries.length} câu
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                        {group.title}
                      </h3>
                    </div>
                  </button>

                  {/* Per-group actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const nextHidden = !groupHidden;
                        setGroupHideMap((prev) => ({ ...prev, [group.id]: nextHidden }));
                        if (nextHidden) {
                          setRevealedKeys((prev) => {
                            const next = { ...prev };
                            group.entries.forEach((e) => {
                              delete next[`${group.id}:${e.question.id}`];
                            });
                            return next;
                          });
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        groupHidden
                          ? 'border-brass-400 bg-brass-500 text-army-950'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:bg-army-900 dark:text-slate-300'
                      }`}
                      title="Che/hiện đáp án riêng cụm này"
                    >
                      {groupHidden ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">{groupHidden ? 'Đang che' : 'Tự dò'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleCopyNotes(
                          [{ title: group.title, tip: group.tip, entries: group.entries }],
                          `group:${group.id}`
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        isGroupCopied
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-army-700 dark:bg-army-900 dark:text-slate-300'
                      }`}
                      title="Sao chép đề cương sạch cho cụm này"
                    >
                      {isGroupCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Đã copy</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Copy cụm</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => startMasteryQuiz(group.entries, group.title, 1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-army-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-army-500 dark:bg-brass-500 dark:text-army-950 dark:hover:bg-brass-400"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Luyện trắc nghiệm cụm này</span>
                    </button>
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="space-y-3 p-4 sm:p-5">
                    {/* ⚠️ Quick Differentiation Tip Box */}
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/90 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100 sm:text-sm">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div>
                        <span className="font-extrabold uppercase tracking-wide text-amber-900 dark:text-amber-300">
                          Mẹo phân biệt nhanh tránh nhầm:{' '}
                        </span>
                        <HighlightedText text={group.tip} enabled />
                      </div>
                    </div>

                    {/* Side-by-side Stacked Question Comparison Cards */}
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-army-800 dark:border-army-800">
                      {group.entries.map((entry, idx) => {
                        const q = entry.question;
                        const rowKey = `${group.id}:${q.id}`;
                        const isRowRevealed = !groupHidden || Boolean(revealedKeys[rowKey]);
                        const rec = progress.answers[q.id];

                        return (
                          <div
                            key={rowKey}
                            className="p-3.5 transition hover:bg-slate-50/60 dark:hover:bg-army-950/40 sm:p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded-md bg-army-600 px-2 py-0.5 text-[11px] font-bold text-white">
                                  {idx + 1}. Câu #{q.id}
                                </span>
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-army-800 dark:text-slate-300">
                                  Phần {q.partId} · {q.topicId}
                                </span>
                                {entry.categories.map((cat) => (
                                  <CategoryBadge key={cat} category={cat} />
                                ))}
                                {rec && rec.wrongCount >= 1 && (
                                  <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                                    Từng sai {rec.wrongCount} lần
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => onToggleBookmark(q.id)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-brass-50 hover:text-brass-600 dark:hover:bg-army-800"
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

                            {isRowRevealed ? (
                              <div className="mt-2.5 space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/55 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <SpacedKeyBadges badges={entry.keyBadges} label="Chốt số:" />
                                  {groupHidden && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedKeys((prev) => ({ ...prev, [rowKey]: false }))
                                      }
                                      className="text-[11px] font-semibold text-slate-500 underline hover:text-slate-700 dark:text-slate-400"
                                    >
                                      Che lại
                                    </button>
                                  )}
                                </div>

                                <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                                  <HighlightedText text={q.options[q.answer]} enabled />
                                </p>

                                <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  <FileText className="h-3.5 w-3.5 shrink-0 text-brass-600 dark:text-brass-400" />
                                  <span>Căn cứ: {q.citation}</span>
                                </p>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedKeys((prev) => ({ ...prev, [rowKey]: true }))
                                }
                                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brass-400/80 bg-brass-50/60 px-4 py-2.5 text-xs font-bold text-brass-900 transition hover:bg-brass-100/80 dark:border-brass-700/70 dark:bg-brass-900/20 dark:text-brass-200 dark:hover:bg-brass-900/35"
                              >
                                <Eye className="h-4 w-4" />
                                <span>Tự nhẩm rồi chạm để mở Chốt số &amp; Đáp án chuẩn</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
