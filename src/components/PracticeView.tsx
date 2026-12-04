import {
  AlertCircle,
  BookMarked,
  BookOpenText,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  Filter,
  Grid2X2,
  Keyboard,
  RotateCcw,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TOPIC_MAP, TOPICS } from '../data/metadata';
import { ALL_QUESTIONS } from '../data/questions';
import type { OptionKey, PracticeFilter, Question, UserProgressData } from '../types/quiz';
import { OPTION_KEYS } from '../utils/text';

interface PracticeViewProps {
  selectedTopicId: string;
  initialQuestionId?: number | null;
  onSelectTopic: (topicId: string) => void;
  progress: UserProgressData;
  onRecordAnswer: (questionId: number, selectedOption: OptionKey, isCorrect: boolean) => void;
  onToggleBookmark: (questionId: number) => void;
}

const FILTER_OPTIONS: { id: PracticeFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unanswered', label: 'Chưa làm' },
  { id: 'wrong', label: 'Làm sai' },
  { id: 'bookmarked', label: 'Đánh dấu sao' },
];

export function PracticeView({
  selectedTopicId,
  initialQuestionId,
  onSelectTopic,
  progress,
  onRecordAnswer,
  onToggleBookmark,
}: PracticeViewProps) {
  const [filter, setFilter] = useState<PracticeFilter>('all');
  const [studyMode, setStudyMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionSelection, setSessionSelection] = useState<Record<number, OptionKey | null>>({});
  const [showCorrectExplanation, setShowCorrectExplanation] = useState<Record<number, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  const baseQuestions = useMemo<Question[]>(() => {
    if (selectedTopicId === 'ALL') return ALL_QUESTIONS;
    if (selectedTopicId === 'WRONG') {
      return ALL_QUESTIONS.filter((q) => {
        const rec = progress.answers[q.id];
        return rec && !rec.isCorrect;
      });
    }
    if (selectedTopicId === 'BOOKMARKED') {
      const bmSet = new Set(progress.bookmarks);
      return ALL_QUESTIONS.filter((q) => bmSet.has(q.id));
    }
    return ALL_QUESTIONS.filter((q) => q.topicId === selectedTopicId);
  }, [selectedTopicId, progress.answers, progress.bookmarks]);

  const filteredQuestions = useMemo<Question[]>(() => {
    const bmSet = new Set(progress.bookmarks);
    return baseQuestions.filter((q) => {
      const rec = progress.answers[q.id];
      if (filter === 'unanswered') return !rec;
      if (filter === 'wrong') return Boolean(rec && !rec.isCorrect);
      if (filter === 'bookmarked') return bmSet.has(q.id);
      return true;
    });
  }, [baseQuestions, filter, progress.answers, progress.bookmarks]);

  // Reset index when topic or filter changes, or jump to initialQuestionId
  useEffect(() => {
    if (initialQuestionId) {
      const idx = filteredQuestions.findIndex((q) => q.id === initialQuestionId);
      if (idx >= 0) {
        setCurrentIndex(idx);
        return;
      }
    }
    setCurrentIndex(0);
  }, [selectedTopicId, filter, initialQuestionId]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filteredQuestions.length - 1));
  const currentQuestion = filteredQuestions[safeIndex];

  const getDisplayedSelection = useCallback(
    (q: Question): OptionKey | null => {
      if (Object.prototype.hasOwnProperty.call(sessionSelection, q.id)) {
        return sessionSelection[q.id];
      }
      return progress.answers[q.id]?.selectedOption ?? null;
    },
    [sessionSelection, progress.answers]
  );

  const handleChooseOption = useCallback(
    (q: Question, option: OptionKey) => {
      const isCorrect = option === q.answer;
      setSessionSelection((prev) => ({ ...prev, [q.id]: option }));
      onRecordAnswer(q.id, option, isCorrect);
    },
    [onRecordAnswer]
  );

  const handleRetryQuestion = useCallback((questionId: number) => {
    setSessionSelection((prev) => ({ ...prev, [questionId]: null }));
    setShowCorrectExplanation((prev) => ({ ...prev, [questionId]: false }));
  }, []);

  // Keyboard shortcuts in Quiz mode
  useEffect(() => {
    if (studyMode || !currentQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toUpperCase();
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(filteredQuestions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (key === 'S') {
        e.preventDefault();
        onToggleBookmark(currentQuestion.id);
      } else if (key === 'A' || key === '1') {
        e.preventDefault();
        handleChooseOption(currentQuestion, 'A');
      } else if (key === 'B' || key === '2') {
        e.preventDefault();
        handleChooseOption(currentQuestion, 'B');
      } else if (key === 'C' || key === '3') {
        e.preventDefault();
        handleChooseOption(currentQuestion, 'C');
      } else if (key === 'D' || key === '4') {
        e.preventDefault();
        handleChooseOption(currentQuestion, 'D');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [studyMode, currentQuestion, filteredQuestions.length, handleChooseOption, onToggleBookmark]);

  const currentTopicMeta = TOPIC_MAP[selectedTopicId];
  const headerTitle =
    selectedTopicId === 'ALL'
      ? 'Toàn bộ ngân hàng câu hỏi'
      : selectedTopicId === 'WRONG'
        ? 'Bộ câu hỏi làm sai'
        : selectedTopicId === 'BOOKMARKED'
          ? 'Bộ câu hỏi đánh dấu sao'
          : currentTopicMeta
            ? `Chuyên đề ${currentTopicMeta.id}: ${currentTopicMeta.title}`
            : 'Ôn tập chuyên đề';

  const renderQuestionMap = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Lưới câu hỏi ({filteredQuestions.length})
        </h3>
        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Đúng
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Sai
          </span>
        </div>
      </div>

      <div className="grid max-h-[58vh] grid-cols-5 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-6 lg:grid-cols-5">
        {filteredQuestions.map((q, idx) => {
          const rec = progress.answers[q.id];
          const isBookmarked = progress.bookmarks.includes(q.id);
          const isCurrent = idx === safeIndex && !studyMode;

          let colorClass =
            'border-slate-200 bg-slate-50 text-slate-700 hover:border-army-400 dark:border-army-800 dark:bg-army-900/60 dark:text-slate-300';
          if (rec?.isCorrect) {
            colorClass =
              'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-900/40 dark:text-emerald-300';
          } else if (rec && !rec.isCorrect) {
            colorClass =
              'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700/70 dark:bg-rose-900/40 dark:text-rose-300';
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setCurrentIndex(idx);
                setDrawerOpen(false);
                if (studyMode) {
                  document.getElementById(`study-q-${q.id}`)?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                }
              }}
              className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition ${colorClass} ${
                isCurrent ? 'ring-2 ring-army-600 ring-offset-1 dark:ring-brass-400 dark:ring-offset-army-950' : ''
              }`}
              title={`Câu ${q.id}`}
            >
              {q.id}
              {isBookmarked && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-brass-500 ring-1 ring-white dark:ring-army-950" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="topic-select" className="sr-only">
                Chọn chuyên đề
              </label>
              <select
                id="topic-select"
                value={selectedTopicId}
                onChange={(e) => {
                  onSelectTopic(e.target.value);
                  setFilter('all');
                }}
                className="w-full max-w-xl rounded-xl border border-slate-300 bg-surface-light px-3 py-2 text-sm font-semibold text-slate-800 focus:border-army-500 focus:outline-none focus:ring-2 focus:ring-army-500/20 dark:border-army-700 dark:bg-army-950 dark:text-slate-100"
              >
                <option value="ALL">Toàn bộ ngân hàng đã nạp ({ALL_QUESTIONS.length} câu)</option>
                <option value="WRONG">Bộ câu làm sai</option>
                <option value="BOOKMARKED">Bộ câu đánh dấu sao ({progress.bookmarks.length})</option>
                <optgroup label="24 Chuyên đề V5">
                  {TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} — {t.title} (Câu {t.startId}–{t.endId})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{headerTitle}</p>
          </div>

          {/* Study Mode Toggle & Mobile Map Button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-army-800 dark:bg-army-950">
              <button
                type="button"
                onClick={() => setStudyMode(false)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  !studyMode
                    ? 'bg-army-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                <BookOpenText className="h-3.5 w-3.5" />
                <span>Trắc nghiệm</span>
              </button>
              <button
                type="button"
                onClick={() => setStudyMode(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  studyMode
                    ? 'bg-army-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Đề cương đọc nhanh</span>
              </button>
            </div>

            {filteredQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-army-700 dark:bg-army-900 dark:text-slate-200 lg:hidden"
              >
                <Grid2X2 className="h-4 w-4 text-army-600 dark:text-brass-400" />
                <span>Lưới câu</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter pills */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-army-800/80">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            Lọc:
          </span>
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filter === opt.id
                  ? 'bg-army-600 text-white dark:bg-brass-500 dark:text-army-950'
                  : 'bg-slate-100 text-slate-600 hover:bg-army-50 hover:text-army-700 dark:bg-army-950 dark:text-slate-300 dark:hover:bg-army-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <span className="ml-auto text-xs font-semibold text-army-700 dark:text-brass-300">
            Hiển thị: {filteredQuestions.length} câu
          </span>
        </div>
      </div>

      {/* Empty State */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-army-700 dark:bg-army-900/30">
          <BookMarked className="mx-auto h-10 w-10 text-army-400" />
          <h3 className="mt-3 text-base font-bold text-slate-800 dark:text-white">
            {baseQuestions.length === 0
              ? 'Chuyên đề này chưa có dữ liệu câu hỏi'
              : 'Không có câu hỏi nào khớp bộ lọc hiện tại'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {baseQuestions.length === 0 && currentTopicMeta
              ? `Chuyên đề ${currentTopicMeta.id} dự kiến gồm ${currentTopicMeta.expectedCount} câu (Câu ${currentTopicMeta.startId} – ${currentTopicMeta.endId}). Hãy nạp tệp dữ liệu tương ứng trong src/data/questions/ để bắt đầu ôn tập.`
              : 'Thử chuyển bộ lọc sang "Tất cả" hoặc chọn chuyên đề khác.'}
          </p>
          {filter !== 'all' && (
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-4 py-2 text-xs font-semibold text-white hover:bg-army-500"
            >
              Xem tất cả câu trong chuyên đề
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Main Content */}
          <div className="lg:col-span-8 xl:col-span-9">
            {!studyMode && currentQuestion ? (
              <div className="space-y-4">
                <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/50 sm:p-6">
                  {/* Question Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-army-600 px-2.5 py-1 text-xs font-bold text-white">
                        Câu {currentQuestion.id}
                      </span>
                      <span className="rounded-lg bg-army-50 px-2.5 py-1 text-xs font-semibold text-army-700 dark:bg-army-800 dark:text-army-200">
                        Chuyên đề {currentQuestion.topicId}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        ({safeIndex + 1}/{filteredQuestions.length})
                      </span>
                      {currentQuestion.needsReview && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                          title="Thuộc văn bản mới cần đối chiếu thêm bản gốc đầy đủ"
                        >
                          <AlertCircle className="h-3 w-3" />
                          Cần đối chiếu VB mới
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {getDisplayedSelection(currentQuestion) && (
                        <button
                          type="button"
                          onClick={() => handleRetryQuestion(currentQuestion.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-army-700 dark:text-slate-300 dark:hover:bg-army-800"
                          title="Làm lại câu này"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Làm lại</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(currentQuestion.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          progress.bookmarks.includes(currentQuestion.id)
                            ? 'border-brass-400 bg-brass-50 text-brass-700 dark:border-brass-600 dark:bg-brass-900/30 dark:text-brass-300'
                            : 'border-slate-200 text-slate-600 hover:border-brass-300 hover:text-brass-700 dark:border-army-700 dark:text-slate-300'
                        }`}
                        title="Đánh dấu sao (Phím S)"
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            progress.bookmarks.includes(currentQuestion.id)
                              ? 'fill-brass-500 text-brass-500'
                              : ''
                          }`}
                        />
                        <span>
                          {progress.bookmarks.includes(currentQuestion.id) ? 'Đã lưu' : 'Đánh dấu'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Question Body */}
                  <h2 className="mt-4 text-base font-bold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
                    {currentQuestion.question}
                  </h2>

                  {/* Options */}
                  <div className="mt-5 space-y-2.5">
                    {OPTION_KEYS.map((optKey) => {
                      const chosen = getDisplayedSelection(currentQuestion);
                      const isAnswered = chosen !== null;
                      const isSelected = chosen === optKey;
                      const isCorrectOption = currentQuestion.answer === optKey;

                      let btnStyle =
                        'border-slate-200 bg-white hover:border-army-400 hover:bg-army-50/40 dark:border-army-800 dark:bg-army-950/40 dark:hover:border-army-500';
                      let badgeStyle =
                        'bg-slate-100 text-slate-700 dark:bg-army-800 dark:text-slate-200';

                      if (isAnswered) {
                        if (isCorrectOption) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50/80 text-emerald-950 dark:border-emerald-500/80 dark:bg-emerald-950/40 dark:text-emerald-100';
                          badgeStyle = 'bg-emerald-600 text-white';
                        } else if (isSelected) {
                          btnStyle =
                            'border-rose-500 bg-rose-50/80 text-rose-950 dark:border-rose-500/80 dark:bg-rose-950/40 dark:text-rose-100';
                          badgeStyle = 'bg-rose-600 text-white';
                        } else {
                          btnStyle =
                            'border-slate-200/70 bg-slate-50/50 opacity-70 dark:border-army-800/60 dark:bg-army-950/20';
                        }
                      }

                      return (
                        <button
                          key={optKey}
                          type="button"
                          onClick={() => handleChooseOption(currentQuestion, optKey)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${btnStyle}`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${badgeStyle}`}
                          >
                            {optKey}
                          </span>
                          <span className="flex-1 text-sm leading-relaxed sm:text-[15px]">
                            {currentQuestion.options[optKey]}
                          </span>
                          {isAnswered && isCorrectOption && (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {isAnswered && isSelected && !isCorrectOption && (
                            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Answer Feedback & Explanation Box */}
                  {(() => {
                    const chosen = getDisplayedSelection(currentQuestion);
                    if (!chosen) return null;
                    const isCorrect = chosen === currentQuestion.answer;
                    const isExpanded = Boolean(showCorrectExplanation[currentQuestion.id]);

                    if (isCorrect) {
                      return (
                        <div className="mt-5 rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 dark:border-emerald-700/70 dark:bg-emerald-950/40">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span>Chính xác! Bạn đã chọn đúng đáp án.</span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setShowCorrectExplanation((prev) => ({
                                  ...prev,
                                  [currentQuestion.id]: !prev[currentQuestion.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100/70 dark:border-emerald-700 dark:bg-army-900 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
                            >
                              {isExpanded ? (
                                <>
                                  <span>Ẩn giải thích</span>
                                  <ChevronUp className="h-3.5 w-3.5" />
                                </>
                              ) : (
                                <>
                                  <span>Xem giải thích</span>
                                  <ChevronDown className="h-3.5 w-3.5" />
                                </>
                              )}
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="mt-3 space-y-2.5 border-t border-emerald-200/80 pt-3 dark:border-emerald-800/60">
                              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                                {currentQuestion.explanation}
                              </p>
                              <div className="flex items-start gap-1.5 text-xs font-semibold text-army-700 dark:text-army-200">
                                <BookMarked className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass-600 dark:text-brass-400" />
                                <span>Căn cứ: {currentQuestion.citation}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div className="mt-5 space-y-3.5 rounded-xl border border-rose-300 bg-rose-50/75 p-4 dark:border-rose-800/70 dark:bg-rose-950/35">
                        {/* 1. Tiêu đề cảnh báo */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-300">
                            <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                            <span>Chưa chính xác! Bạn đã chọn phương án {chosen}.</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRetryQuestion(currentQuestion.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100/70 dark:border-rose-700 dark:bg-army-900 dark:text-rose-200 dark:hover:bg-rose-900/40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Làm lại</span>
                          </button>
                        </div>

                        {/* 2. Phương án vừa chọn & Vì sao sai */}
                        <div className="space-y-2">
                          <div className="rounded-lg border border-rose-200/90 bg-rose-100/70 px-3 py-2 text-xs leading-relaxed text-rose-900 dark:border-rose-800/60 dark:bg-rose-900/30 dark:text-rose-200">
                            <strong className="font-bold">Bạn chọn ({chosen}):</strong>{' '}
                            {currentQuestion.options[chosen]}
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                              Vì sao sai &amp; Cơ sở đúng:
                            </div>
                            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                              {currentQuestion.explanation}
                            </p>
                          </div>
                        </div>

                        {/* 3. Khối Đáp án đúng nằm ngay trong khung giải thích */}
                        <div className="rounded-lg border border-emerald-300 bg-emerald-50/95 px-3.5 py-2.5 text-sm leading-relaxed text-emerald-950 dark:border-emerald-700/70 dark:bg-emerald-950/50 dark:text-emerald-100">
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <div>
                              <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                                Đáp án đúng là {currentQuestion.answer}:
                              </strong>{' '}
                              <span className="font-medium">
                                {currentQuestion.options[currentQuestion.answer]}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 4. Căn cứ pháp lý / giáo trình */}
                        <div className="flex items-start gap-1.5 border-t border-rose-200/80 pt-2.5 text-xs font-semibold text-army-800 dark:border-rose-800/50 dark:text-army-200">
                          <BookMarked className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass-600 dark:text-brass-400" />
                          <span>Căn cứ: {currentQuestion.citation}</span>
                        </div>
                      </div>
                    );
                  })()}
                </article>

                {/* Prev/Next Navigation & Keyboard Hint */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-army-800 dark:bg-army-900 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Câu trước</span>
                  </button>

                  <div className="hidden items-center gap-1.5 text-[11px] text-slate-400 md:flex">
                    <Keyboard className="h-3.5 w-3.5" />
                    <span>Phím tắt: A/B/C/D (1–4) chọn đáp án · ←/→ chuyển câu · S đánh dấu sao</span>
                  </div>

                  <button
                    type="button"
                    disabled={safeIndex >= filteredQuestions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-army-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Câu tiếp</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* Study Sheet Mode */
              <div className="space-y-4">
                {filteredQuestions.map((q) => {
                  const isBookmarked = progress.bookmarks.includes(q.id);
                  return (
                    <article
                      key={q.id}
                      id={`study-q-${q.id}`}
                      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-army-600 px-2.5 py-0.5 text-xs font-bold text-white">
                            Câu {q.id}
                          </span>
                          <span className="rounded-md bg-army-50 px-2 py-0.5 text-xs font-semibold text-army-700 dark:bg-army-800 dark:text-army-200">
                            {q.topicId}
                          </span>
                          {q.needsReview && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              <AlertCircle className="h-3 w-3" />
                              Cần đối chiếu VB mới
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(q.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-brass-50 hover:text-brass-700 dark:text-slate-400 dark:hover:bg-army-800"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              isBookmarked ? 'fill-brass-500 text-brass-500' : ''
                            }`}
                          />
                        </button>
                      </div>

                      <h3 className="mt-3 text-base font-bold leading-relaxed text-slate-900 dark:text-white">
                        {q.question}
                      </h3>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {OPTION_KEYS.map((key) => {
                          const isCorrect = key === q.answer;
                          return (
                            <div
                              key={key}
                              className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
                                isCorrect
                                  ? 'border-emerald-400 bg-emerald-50/80 font-semibold text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-100'
                                  : 'border-slate-200/70 bg-slate-50/50 text-slate-600 dark:border-army-800 dark:bg-army-950/30 dark:text-slate-400'
                              }`}
                            >
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                                  isCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-200 text-slate-600 dark:bg-army-800 dark:text-slate-300'
                                }`}
                              >
                                {key}
                              </span>
                              <span className="leading-snug">{q.options[key]}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3 rounded-xl bg-army-50/70 p-3.5 text-sm dark:bg-army-950/70">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-army-700 dark:text-brass-300">
                            Giải thích:
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-army-700 ring-1 ring-army-200 dark:bg-army-900 dark:text-army-200 dark:ring-army-700">
                            <BookMarked className="h-3 w-3 text-brass-600 dark:text-brass-400" />
                            {q.citation}
                          </span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-200">
                          {q.explanation}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop Sidebar Question Map */}
          <aside className="hidden lg:col-span-4 lg:block xl:col-span-3">
            <div className="sticky top-20 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
              {renderQuestionMap()}
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Drawer Question Map */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs lg:hidden">
          <div className="flex h-full w-80 max-w-[85vw] flex-col bg-white p-4 shadow-2xl dark:bg-army-950">
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-army-800">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Điều hướng câu hỏi
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-army-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderQuestionMap()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
