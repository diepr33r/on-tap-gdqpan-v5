import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PARTS, TOPIC_MAP, getTopicsByPart } from '../data/metadata';
import { ALL_QUESTIONS, getQuestionsByTopic } from '../data/questions';
import type { ExamAttempt, ExamTopicBreakdown, OptionKey, Question } from '../types/quiz';
import {
  OPTION_KEYS,
  formatCountdown,
  formatDuration,
  getExamRank,
  shuffleArray,
} from '../utils/text';

interface ExamViewProps {
  onSaveAttempt: (attempt: ExamAttempt) => void;
  onRecordAnswer: (questionId: number, selectedOption: OptionKey, isCorrect: boolean) => void;
}

type ExamPhase = 'config' | 'running' | 'result';

interface ActiveExamItem {
  question: Question;
  /** Maps displayed slot ('A'|'B'|'C'|'D') -> original OptionKey */
  optionOrder: OptionKey[];
}

const QUESTION_COUNTS = [30, 50, 60, 100];
const TIME_LIMITS = [30, 45, 60, 90];

export function ExamView({ onSaveAttempt, onRecordAnswer }: ExamViewProps) {
  const [phase, setPhase] = useState<ExamPhase>('config');

  // Config state
  const [desiredCount, setDesiredCount] = useState<number>(50);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(45);
  const [scopeMode, setScopeMode] = useState<'all' | 'custom'>('all');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);

  // Active exam state
  const [items, setItems] = useState<ActiveExamItem[]>([]);
  const [answers, setAnswers] = useState<Record<number, OptionKey>>({});
  const [flagged, setFlagged] = useState<number[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false);

  // Result state
  const [lastAttempt, setLastAttempt] = useState<ExamAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('wrong');

  const availablePool = useMemo(() => {
    if (scopeMode === 'all') return ALL_QUESTIONS;
    const set = new Set(selectedTopics);
    return ALL_QUESTIONS.filter((q) => set.has(q.topicId));
  }, [scopeMode, selectedTopics]);

  const toggleTopicSelection = (topicId: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  };

  const togglePartSelection = (partId: 'I' | 'II' | 'III' | 'IV') => {
    const partTopicIds = getTopicsByPart(partId).map((t) => t.id);
    const allSelected = partTopicIds.every((id) => selectedTopics.includes(id));
    if (allSelected) {
      setSelectedTopics((prev) => prev.filter((id) => !partTopicIds.includes(id)));
    } else {
      setSelectedTopics((prev) => Array.from(new Set([...prev, ...partTopicIds])));
    }
  };

  const finishExam = useCallback(() => {
    if (phase !== 'running') return;

    const elapsedSeconds = Math.max(
      1,
      Math.min(timeLimitMinutes * 60, Math.round((Date.now() - startedAtMs) / 1000))
    );

    let correctCount = 0;
    const topicStatsMap: Record<string, { correct: number; total: number }> = {};

    items.forEach(({ question }) => {
      const chosen = answers[question.id];
      const isCorrect = chosen === question.answer;
      if (isCorrect) correctCount += 1;

      if (!topicStatsMap[question.topicId]) {
        topicStatsMap[question.topicId] = { correct: 0, total: 0 };
      }
      topicStatsMap[question.topicId].total += 1;
      if (isCorrect) topicStatsMap[question.topicId].correct += 1;

      if (chosen) {
        onRecordAnswer(question.id, chosen, isCorrect);
      }
    });

    const total = items.length;
    const score10 = total > 0 ? Math.round(((correctCount / total) * 10) * 100) / 100 : 0;
    const rank = getExamRank(score10).label;

    const topicBreakdown: ExamTopicBreakdown[] = Object.entries(topicStatsMap)
      .map(([topicId, stat]) => ({
        topicId,
        correct: stat.correct,
        total: stat.total,
      }))
      .sort((a, b) => a.topicId.localeCompare(b.topicId));

    const attempt: ExamAttempt = {
      id: `exam_${Date.now()}`,
      createdAt: new Date().toISOString(),
      durationSeconds: elapsedSeconds,
      timeLimitMinutes,
      totalQuestions: total,
      correctCount,
      score10,
      rank,
      topicIds: Array.from(new Set(items.map((i) => i.question.topicId))),
      shuffledOptions: shuffleOptions,
      questionIds: items.map((i) => i.question.id),
      answers: { ...answers },
      topicBreakdown,
    };

    onSaveAttempt(attempt);
    setLastAttempt(attempt);
    setConfirmSubmitOpen(false);
    setReviewFilter(correctCount < total ? 'wrong' : 'all');
    setPhase('result');
  }, [
    phase,
    timeLimitMinutes,
    startedAtMs,
    items,
    answers,
    shuffleOptions,
    onSaveAttempt,
    onRecordAnswer,
  ]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'running') return;
    if (secondsLeft <= 0) {
      finishExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, secondsLeft, finishExam]);

  const startExam = () => {
    if (availablePool.length === 0) return;
    const actualCount = Math.min(desiredCount, availablePool.length);
    const chosenQuestions = shuffleArray(availablePool).slice(0, actualCount);
    const activeItems: ActiveExamItem[] = chosenQuestions.map((q) => ({
      question: q,
      optionOrder: shuffleOptions ? shuffleArray(OPTION_KEYS) : [...OPTION_KEYS],
    }));

    setItems(activeItems);
    setAnswers({});
    setFlagged([]);
    setCurrentIdx(0);
    setSecondsLeft(timeLimitMinutes * 60);
    setStartedAtMs(Date.now());
    setLastAttempt(null);
    setPhase('running');
  };

  /* ---------------- CONFIG PHASE ---------------- */
  if (phase === 'config') {
    const effectiveCount = Math.min(desiredCount, availablePool.length);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-army-800 dark:bg-army-900/50">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-army-600 text-brass-300">
              <ClipboardCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Cấu hình đề Thi thử (Mock Exam)
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tùy chọn số lượng câu, phạm vi chuyên đề, thời gian đếm ngược và xáo trộn đáp án
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Number of questions */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Số lượng câu hỏi
              </label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setDesiredCount(cnt)}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                      desiredCount === cnt
                        ? 'border-army-600 bg-army-600 text-white shadow-sm'
                        : 'border-slate-200 bg-surface-light text-slate-700 hover:border-army-400 dark:border-army-800 dark:bg-army-950 dark:text-slate-200'
                    }`}
                  >
                    {cnt} câu
                  </button>
                ))}
              </div>
            </div>

            {/* Time limit */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Thời gian làm bài
              </label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {TIME_LIMITS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setTimeLimitMinutes(mins)}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                      timeLimitMinutes === mins
                        ? 'border-army-600 bg-army-600 text-white shadow-sm'
                        : 'border-slate-200 bg-surface-light text-slate-700 hover:border-army-400 dark:border-army-800 dark:bg-army-950 dark:text-slate-200'
                    }`}
                  >
                    {mins} phút
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Shuffle toggle */}
          <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-surface-light px-4 py-3 dark:border-army-800 dark:bg-army-950/60">
            <div className="flex items-center gap-2.5">
              <Shuffle className="h-4 w-4 text-army-600 dark:text-brass-400" />
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Xáo trộn thứ tự đáp án A / B / C / D
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Giúp tránh học vẹt vị trí đáp án, sát với đề thi thực tế
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={shuffleOptions}
              onClick={() => setShuffleOptions((s) => !s)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                shuffleOptions ? 'bg-army-600' : 'bg-slate-300 dark:bg-army-800'
              }`}
            >
              <span
                className={`mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  shuffleOptions ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Scope selector */}
          <div className="mt-6 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Phạm vi kiến thức
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScopeMode('all')}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                  scopeMode === 'all'
                    ? 'border-army-600 bg-army-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-army-400 dark:border-army-800 dark:bg-army-950 dark:text-slate-200'
                }`}
              >
                Toàn bộ ngân hàng ({ALL_QUESTIONS.length} câu sẵn sàng)
              </button>
              <button
                type="button"
                onClick={() => setScopeMode('custom')}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                  scopeMode === 'custom'
                    ? 'border-army-600 bg-army-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-army-400 dark:border-army-800 dark:bg-army-950 dark:text-slate-200'
                }`}
              >
                Chọn theo Phần / Chuyên đề ({selectedTopics.length} đã chọn)
              </button>
            </div>

            {scopeMode === 'custom' && (
              <div className="max-h-80 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-surface-light p-4 dark:border-army-800 dark:bg-army-950/60">
                {PARTS.map((part) => {
                  const topics = getTopicsByPart(part.id);
                  const allChecked = topics.every((t) => selectedTopics.includes(t.id));
                  return (
                    <div key={part.id} className="space-y-2">
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-army-700 dark:text-brass-300">
                        <input
                          type="checkbox"
                          checked={allChecked}
                          onChange={() => togglePartSelection(part.id)}
                          className="h-4 w-4 rounded border-slate-300 text-army-600 focus:ring-army-500"
                        />
                        <span>
                          Phần {part.id}: {part.title}
                        </span>
                      </label>
                      <div className="grid grid-cols-1 gap-1.5 pl-6 sm:grid-cols-2">
                        {topics.map((t) => {
                          const loaded = getQuestionsByTopic(t.id).length;
                          return (
                            <label
                              key={t.id}
                              className="flex cursor-pointer items-start gap-2 rounded-lg p-1.5 text-xs hover:bg-white dark:hover:bg-army-900"
                            >
                              <input
                                type="checkbox"
                                checked={selectedTopics.includes(t.id)}
                                onChange={() => toggleTopicSelection(t.id)}
                                className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-army-600"
                              />
                              <span className="flex-1 text-slate-700 dark:text-slate-300">
                                <strong>{t.id}</strong>: {t.title}{' '}
                                <span className="text-slate-400">({loaded} câu)</span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Summary & Start CTA */}
          <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-5 dark:border-army-800 sm:flex-row sm:items-center">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {availablePool.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  Chưa có câu hỏi nào trong phạm vi đã chọn. Hãy nạp dữ liệu câu hỏi trước khi thi.
                </span>
              ) : (
                <span>
                  Đề thi sẽ lấy ngẫu nhiên{' '}
                  <strong className="text-army-700 dark:text-brass-300">
                    {effectiveCount} câu
                  </strong>{' '}
                  (từ {availablePool.length} câu sẵn sàng) · Thời gian{' '}
                  <strong>{timeLimitMinutes} phút</strong>.
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={availablePool.length === 0}
              onClick={startExam}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-army-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-army-500 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Bắt đầu làm bài</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- RUNNING PHASE ---------------- */
  if (phase === 'running' && items[currentIdx]) {
    const activeItem = items[currentIdx];
    const q = activeItem.question;
    const answeredCount = Object.keys(answers).length;
    const unansweredCount = items.length - answeredCount;
    const isLowTime = secondsLeft <= 300;
    const isFlagged = flagged.includes(q.id);

    return (
      <div className="space-y-4">
        {/* Focus Header Bar */}
        <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-army-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md dark:border-army-700 dark:bg-army-900/95">
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${
                isLowTime
                  ? 'animate-pulse bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                  : 'bg-army-50 text-army-700 dark:bg-army-800 dark:text-brass-300'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatCountdown(secondsLeft)}</span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Đã chọn: <strong>{answeredCount}</strong>/{items.length}
              {unansweredCount > 0 && (
                <span className="ml-2 text-amber-600 dark:text-amber-400">
                  (Còn {unansweredCount} câu chưa chọn)
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="rounded-xl bg-brass-500 px-4 py-2 text-xs font-extrabold text-army-950 shadow-sm transition hover:bg-brass-400 sm:text-sm"
          >
            Nộp bài thi
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Question Card */}
          <div className="space-y-4 lg:col-span-8 xl:col-span-9">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/60 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-army-600 px-2.5 py-1 text-xs font-bold text-white">
                    Câu {currentIdx + 1}/{items.length}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-army-800 dark:text-slate-300">
                    Mã câu #{q.id} · {q.topicId}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setFlagged((prev) =>
                      prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    isFlagged
                      ? 'border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-600 dark:bg-amber-900/30 dark:text-amber-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-army-700 dark:text-slate-300'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{isFlagged ? 'Đã gắn cờ' : 'Xem lại sau'}</span>
                </button>
              </div>

              <h2 className="mt-4 text-base font-bold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
                {q.question}
              </h2>

              <div className="mt-5 space-y-2.5">
                {activeItem.optionOrder.map((originalKey, slotIdx) => {
                  const displayLetter = OPTION_KEYS[slotIdx];
                  const isSelected = answers[q.id] === originalKey;

                  return (
                    <button
                      key={originalKey}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: originalKey,
                        }))
                      }
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? 'border-army-600 bg-army-50/90 text-army-950 ring-1 ring-army-600 dark:border-brass-500 dark:bg-army-800/80 dark:text-white dark:ring-brass-500'
                          : 'border-slate-200 bg-white hover:border-army-400 hover:bg-slate-50 dark:border-army-800 dark:bg-army-950/40 dark:hover:border-army-600'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                          isSelected
                            ? 'bg-army-600 text-white dark:bg-brass-500 dark:text-army-950'
                            : 'bg-slate-100 text-slate-700 dark:bg-army-800 dark:text-slate-200'
                        }`}
                      >
                        {displayLetter}
                      </span>
                      <span className="flex-1 text-sm leading-relaxed sm:text-[15px]">
                        {q.options[originalKey]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>

            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40 dark:border-army-800 dark:bg-army-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Câu trước</span>
              </button>
              <button
                type="button"
                disabled={currentIdx >= items.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(items.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-army-500 disabled:opacity-40"
              >
                <span>Câu tiếp</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Exam Map */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="sticky top-36 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bảng kiểm soát bài thi
              </h3>
              <div className="mt-3 grid max-h-[55vh] grid-cols-5 gap-1.5 overflow-y-auto pr-1">
                {items.map((item, idx) => {
                  const isAnswered = Boolean(answers[item.question.id]);
                  const isFl = flagged.includes(item.question.id);
                  const isCurrent = idx === currentIdx;

                  return (
                    <button
                      key={item.question.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition ${
                        isAnswered
                          ? 'border-army-500 bg-army-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-army-400 dark:border-army-800 dark:bg-army-950 dark:text-slate-300'
                      } ${
                        isCurrent
                          ? 'ring-2 ring-brass-500 ring-offset-1 dark:ring-offset-army-950'
                          : ''
                      }`}
                    >
                      {idx + 1}
                      {isFl && (
                        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-1 ring-white dark:ring-army-950" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>

        {/* Confirm Submit Modal */}
        {confirmSubmitOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-army-700 dark:bg-army-900">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Xác nhận nộp bài thi?
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Bạn đã trả lời <strong>{answeredCount}/{items.length}</strong> câu hỏi.
                {unansweredCount > 0 && (
                  <span className="mt-1 block font-semibold text-amber-700 dark:text-amber-400">
                    Vẫn còn {unansweredCount} câu chưa chọn đáp án!
                  </span>
                )}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-army-700 dark:text-slate-200"
                >
                  Tiếp tục làm
                </button>
                <button
                  type="button"
                  onClick={finishExam}
                  className="rounded-xl bg-army-600 px-4 py-2 text-sm font-bold text-white hover:bg-army-500"
                >
                  Nộp bài &amp; Chấm điểm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- RESULT PHASE ---------------- */
  if (phase === 'result' && lastAttempt) {
    const rankInfo = getExamRank(lastAttempt.score10);
    const reviewItems = items.filter(({ question }) => {
      if (reviewFilter === 'wrong') {
        return lastAttempt.answers[question.id] !== question.answer;
      }
      return true;
    });

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Score Summary */}
        <section className="rounded-2xl border border-army-200 bg-white p-6 shadow-sm dark:border-army-800 dark:bg-army-900/60">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl bg-army-600 text-white shadow-md ring-4 ring-brass-400/30">
                <span className="text-2xl font-extrabold">{lastAttempt.score10.toFixed(2)}</span>
                <span className="text-[10px] uppercase tracking-wider text-brass-300">Thang 10</span>
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Award className="h-4 w-4 text-brass-500" />
                  <span>Kết quả bài thi thử</span>
                </div>
                <h2 className={`mt-1 text-2xl font-extrabold ${rankInfo.colorClass}`}>
                  Xếp loại: {rankInfo.label}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Đúng <strong>{lastAttempt.correctCount}/{lastAttempt.totalQuestions}</strong> câu ·
                  Thời gian làm bài: <strong>{formatDuration(lastAttempt.durationSeconds)}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPhase('config')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-army-500"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Tạo đề thi mới</span>
            </button>
          </div>

          {/* Topic Breakdown */}
          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-army-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Thống kê tỷ lệ đúng theo chuyên đề
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {lastAttempt.topicBreakdown.map((tb) => {
                const pct = Math.round((tb.correct / tb.total) * 100);
                const meta = TOPIC_MAP[tb.topicId];
                return (
                  <div
                    key={tb.topicId}
                    className="rounded-xl border border-slate-200/80 bg-surface-light p-3 dark:border-army-800 dark:bg-army-950/60"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-bold text-slate-800 dark:text-slate-100">
                        {tb.topicId} · {meta?.title ?? ''}
                      </span>
                      <span className="shrink-0 font-extrabold text-army-700 dark:text-brass-300">
                        {tb.correct}/{tb.total} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-army-800">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 80
                            ? 'bg-emerald-500'
                            : pct >= 50
                              ? 'bg-brass-500'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Review Section */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Xem lại chi tiết bài làm
            </h3>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-army-800 dark:bg-army-900">
              <button
                type="button"
                onClick={() => setReviewFilter('wrong')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  reviewFilter === 'wrong'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Chỉ câu sai ({lastAttempt.totalQuestions - lastAttempt.correctCount})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('all')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  reviewFilter === 'all'
                    ? 'bg-army-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Tất cả ({lastAttempt.totalQuestions})
              </button>
            </div>
          </div>

          {reviewItems.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
              Tuyệt vời! Bạn đã trả lời đúng 100% số câu hỏi trong đề thi này.
            </div>
          ) : (
            reviewItems.map(({ question }) => {
              const userChoice = lastAttempt.answers[question.id];
              const isCorrect = userChoice === question.answer;
              return (
                <article
                  key={question.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-army-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        Câu {question.id}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Chuyên đề {question.topicId}
                      </span>
                      {question.needsReview && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          <AlertCircle className="h-3 w-3" />
                          Cần đối chiếu VB mới
                        </span>
                      )}
                    </div>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" /> Đúng
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                        <XCircle className="h-4 w-4" />{' '}
                        {userChoice ? `Bạn chọn ${userChoice}` : 'Chưa chọn'} · Đúng: {question.answer}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm font-bold leading-relaxed text-slate-900 dark:text-white">
                    {question.question}
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {OPTION_KEYS.map((key) => {
                      const isRight = key === question.answer;
                      const isPickedWrong = key === userChoice && !isRight;
                      return (
                        <div
                          key={key}
                          className={`rounded-xl border p-2.5 text-xs leading-relaxed ${
                            isRight
                              ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100'
                              : isPickedWrong
                                ? 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-200'
                                : 'border-slate-200/70 text-slate-600 dark:border-army-800 dark:text-slate-400'
                          }`}
                        >
                          <strong className="mr-1.5">{key}.</strong>
                          {question.options[key]}
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={`mt-3 rounded-xl p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200 ${
                      isCorrect
                        ? 'bg-army-50/70 dark:bg-army-950/70'
                        : 'border border-rose-200/90 bg-rose-50/60 dark:border-rose-800/60 dark:bg-rose-950/30'
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`font-bold ${
                          isCorrect
                            ? 'text-army-700 dark:text-brass-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {isCorrect ? 'Giải thích:' : 'Vì sao sai & Giải thích chi tiết:'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-army-700 ring-1 ring-army-200 dark:bg-army-900 dark:text-army-200 dark:ring-army-700">
                        <BookMarked className="h-3 w-3 text-brass-600 dark:text-brass-400" />
                        {question.citation}
                      </span>
                    </div>

                    {!isCorrect && (
                      <div className="mb-2 rounded-lg border border-emerald-300/90 bg-emerald-50/90 px-2.5 py-1.5 text-emerald-950 dark:border-emerald-700/70 dark:bg-emerald-950/50 dark:text-emerald-100">
                        <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                          Đáp án đúng là {question.answer}:
                        </strong>{' '}
                        <span className="font-medium">{question.options[question.answer]}</span>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{question.explanation}</p>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    );
  }

  return null;
}
