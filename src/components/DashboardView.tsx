import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Database,
  Layers,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { PARTS, TOTAL_EXPECTED_QUESTIONS, getTopicsByPart } from '../data/metadata';
import { ALL_QUESTIONS, getQuestionsByTopic } from '../data/questions';
import type { AppTab, PartId, UserProgressData } from '../types/quiz';
import { MEMORY_QUESTIONS, MEMORY_STATS } from '../utils/memoryQuestions';

interface DashboardViewProps {
  progress: UserProgressData;
  onOpenTopic: (topicId: string) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenConfusable: () => void;
}

export function DashboardView({
  progress,
  onOpenTopic,
  onNavigate,
  onOpenConfusable,
}: DashboardViewProps) {
  const [expandedParts, setExpandedParts] = useState<Record<PartId, boolean>>({
    I: true,
    II: true,
    III: true,
    IV: true,
  });

  const loadedCount = ALL_QUESTIONS.length;
  const loadedIds = new Set(ALL_QUESTIONS.map((q) => q.id));

  const answeredEntries = Object.entries(progress.answers).filter(([id]) =>
    loadedIds.has(Number(id))
  );
  const answeredCount = answeredEntries.length;
  const correctCount = answeredEntries.filter(([, item]) => item.isCorrect).length;
  const wrongCount = answeredEntries.filter(([, item]) => !item.isCorrect).length;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const bookmarkCount = progress.bookmarks.filter((id) => loadedIds.has(id)).length;

  const memoryAnswered = MEMORY_QUESTIONS.filter((e) =>
    Boolean(progress.answers[e.question.id])
  ).length;
  const memoryCorrect = MEMORY_QUESTIONS.filter(
    (e) => progress.answers[e.question.id]?.isCorrect
  ).length;
  const memoryPct =
    MEMORY_STATS.total > 0 ? Math.round((memoryAnswered / MEMORY_STATS.total) * 100) : 0;

  const togglePart = (partId: PartId) => {
    setExpandedParts((prev) => ({ ...prev, [partId]: !prev[partId] }));
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-army-700 via-army-600 to-army-500 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-brass-500/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-brass-400/40 bg-brass-500/20 px-3 py-1 text-xs font-semibold text-brass-200">
              <Award className="h-3.5 w-3.5" />
              <span>Phiên bản chốt V5 · 4 Phần · 24 Chuyên đề</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Ngân hàng 1.328 câu hỏi môn Giáo dục Quốc phòng và An ninh
            </h1>
            <p className="text-sm leading-relaxed text-army-100/90 sm:text-base">
              Hệ thống ôn tập trắc nghiệm chuẩn hóa bám sát Luật, Nghị định, Thông tư và Giáo trình
              mới nhất. Hỗ trợ luyện chuyên đề, đề cương đọc nhanh, Flashcard 3D và thi thử chấm
              điểm thang 10.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 lg:flex-col lg:items-stretch">
            <button
              type="button"
              onClick={() => onOpenTopic('I.1')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brass-500 px-5 py-3 text-sm font-bold text-army-950 shadow-sm transition hover:bg-brass-400"
            >
              <BookOpen className="h-4 w-4" />
              <span>Bắt đầu ôn tập</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onNavigate('exam')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>Thi thử</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('flashcard')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Layers className="h-4 w-4" />
                <span>Flashcard</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Dữ liệu đã nạp</span>
            <Database className="h-4 w-4 text-army-600 dark:text-army-300" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {loadedCount}
            </span>
            <span className="text-xs font-medium text-slate-400">
              / {TOTAL_EXPECTED_QUESTIONS.toLocaleString('vi-VN')}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-army-800">
            <div
              className="h-full rounded-full bg-army-600 transition-all dark:bg-army-400"
              style={{
                width: `${Math.min(100, Math.round((loadedCount / TOTAL_EXPECTED_QUESTIONS) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Số câu đã làm</span>
            <BookOpen className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {answeredCount}
            </span>
            <span className="text-xs font-medium text-slate-400">/ {loadedCount}</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {loadedCount > 0 ? Math.round((answeredCount / loadedCount) * 100) : 0}% câu sẵn có
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tỷ lệ trả lời đúng</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {accuracy}%
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {correctCount} đúng / {answeredCount} đã làm
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('notebook')}
          className="rounded-xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:border-rose-300 hover:bg-rose-50/40 dark:border-army-800 dark:bg-army-900/50 dark:hover:border-rose-800"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Cần ôn lại (Sai)</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {wrongCount}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Mở Sổ tay để luyện lại
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('notebook')}
          className="col-span-2 rounded-xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:border-brass-300 hover:bg-brass-50/40 dark:border-army-800 dark:bg-army-900/50 dark:hover:border-brass-700 sm:col-span-1"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Đánh dấu sao</span>
            <Star className="h-4 w-4 fill-brass-400 text-brass-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-brass-600 dark:text-brass-400">
            {bookmarkCount}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Câu hỏi trọng tâm đã lưu
          </p>
        </button>
      </section>

      {/* Featured Memory Drill Banner (Số liệu & Mốc chính xác) */}
      <section className="relative overflow-hidden rounded-2xl border border-brass-300/80 bg-gradient-to-r from-brass-50 via-white to-army-50/70 p-5 shadow-sm dark:border-brass-700/50 dark:from-army-900 dark:via-army-900/90 dark:to-army-800/80 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-army-600 text-brass-300 shadow-sm ring-2 ring-brass-400/40">
              <CalendarClock className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                  Ôn chuyên sâu Số liệu, Ngày tháng &amp; Mốc chính xác
                </h2>
                <span className="rounded-full bg-brass-500 px-2.5 py-0.5 text-[11px] font-extrabold text-army-950">
                  {MEMORY_STATS.total} câu bắt buộc nhớ
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                Tách riêng các câu hỏi không thể suy luận — gồm{' '}
                <strong className="text-amber-700 dark:text-amber-300">
                  {MEMORY_STATS.byCategory.date} Ngày tháng &amp; Mốc
                </strong>
                ,{' '}
                <strong className="text-sky-700 dark:text-sky-300">
                  {MEMORY_STATS.byCategory.number} Số liệu &amp; %
                </strong>{' '}
                và{' '}
                <strong className="text-army-700 dark:text-brass-300">
                  {MEMORY_STATS.byCategory.code} Điều, Chương &amp; Văn bản
                </strong>
                . Có bảng che đáp án tự dò và đề kiểm tra nhanh 40/100/188 câu.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="h-2 w-44 overflow-hidden rounded-full bg-slate-200 dark:bg-army-950">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-army-600 to-brass-500 transition-all"
                    style={{ width: `${memoryPct}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Đã ôn <strong>{memoryAnswered}/{MEMORY_STATS.total}</strong> · Đúng{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">{memoryCorrect}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenConfusable}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b91c1c] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-red-800"
            >
              <AlertTriangle className="h-4 w-4 text-amber-300" />
              <span>Ôn 31 câu hay nhầm</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('memory')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-army-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-army-500 dark:bg-brass-500 dark:text-army-950 dark:hover:bg-brass-400"
            >
              <CalendarClock className="h-4 w-4" />
              <span>Luyện số liệu ngay</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Notice if bank is currently empty */}
      {loadedCount === 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-brass-300 bg-brass-50/80 p-4 text-sm text-brass-900 dark:border-brass-700/60 dark:bg-brass-900/20 dark:text-brass-200">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-brass-600 dark:text-brass-400" />
          <div>
            <p className="font-semibold">Khung ngân hàng 26 module đã sẵn sàng nạp dữ liệu</p>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90">
              Hiện tại 26 tệp dữ liệu trong <code className="font-semibold">src/data/questions/</code>{' '}
              đang ở trạng thái chờ nạp câu hỏi. Khi bạn nạp Đợt 1 (<code>m1_1_p1.ts</code>) trở đi,
              số liệu sẵn sàng và tiến độ của từng chuyên đề sẽ tự động cập nhật ngay lập tức.
            </p>
          </div>
        </div>
      )}

      {/* 4 Parts & 24 Topics */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Danh mục 4 Phần &amp; 24 Chuyên đề ôn tập
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chọn bất kỳ chuyên đề nào để luyện trắc nghiệm hoặc xem đề cương đọc nhanh
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {PARTS.map((part) => {
            const topics = getTopicsByPart(part.id);
            const isExpanded = expandedParts[part.id];
            const partQuestions = topics.flatMap((t) => getQuestionsByTopic(t.id));
            const partLoaded = partQuestions.length;
            const partAnswered = partQuestions.filter((q) => Boolean(progress.answers[q.id])).length;

            return (
              <div
                key={part.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-army-800 dark:bg-army-900/40"
              >
                <button
                  type="button"
                  onClick={() => togglePart(part.id)}
                  className="flex w-full items-center justify-between gap-4 bg-army-50/70 px-5 py-4 text-left transition hover:bg-army-50 dark:bg-army-900/80 dark:hover:bg-army-800/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-army-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        Phần {part.id}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Câu {part.startId} – {part.endId} ({part.expectedCount} câu)
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-army-700 ring-1 ring-army-200 dark:bg-army-950 dark:text-army-300 dark:ring-army-700">
                        {partLoaded}/{part.expectedCount} sẵn sàng
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                      {part.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden text-right sm:block">
                      <div className="text-xs font-semibold text-army-700 dark:text-army-300">
                        {partAnswered}/{partLoaded} đã làm
                      </div>
                      <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-army-200/70 dark:bg-army-800">
                        <div
                          className="h-full rounded-full bg-brass-500 transition-all"
                          style={{
                            width: `${partLoaded > 0 ? Math.round((partAnswered / partLoaded) * 100) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
                    {topics.map((topic) => {
                      const topicQuestions = getQuestionsByTopic(topic.id);
                      const topicLoaded = topicQuestions.length;
                      const topicAnswered = topicQuestions.filter((q) =>
                        Boolean(progress.answers[q.id])
                      ).length;
                      const topicCorrect = topicQuestions.filter(
                        (q) => progress.answers[q.id]?.isCorrect
                      ).length;
                      const pct =
                        topicLoaded > 0 ? Math.round((topicAnswered / topicLoaded) * 100) : 0;

                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => onOpenTopic(topic.id)}
                          className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-surface-light/60 p-4 text-left transition hover:border-army-400 hover:bg-white hover:shadow-md dark:border-army-800/90 dark:bg-army-950/40 dark:hover:border-army-500 dark:hover:bg-army-900/70"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center rounded-md bg-army-100 px-2 py-0.5 text-xs font-bold text-army-700 dark:bg-army-800 dark:text-brass-300">
                                Chuyên đề {topic.id}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  topicLoaded > 0
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                    : 'bg-slate-100 text-slate-500 dark:bg-army-800/80 dark:text-slate-400'
                                }`}
                              >
                                {topicLoaded}/{topic.expectedCount} câu
                              </span>
                            </div>
                            <h4 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-slate-800 group-hover:text-army-700 dark:text-slate-100 dark:group-hover:text-brass-300">
                              {topic.title}
                            </h4>
                          </div>

                          <div className="mt-3 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                              <span>
                                Câu {topic.startId}–{topic.endId}
                              </span>
                              <span>
                                {topicLoaded > 0
                                  ? `Đã làm ${topicAnswered}/${topicLoaded} · Đúng ${topicCorrect}`
                                  : 'Chờ nạp dữ liệu'}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-army-800">
                              <div
                                className="h-full rounded-full bg-army-500 transition-all dark:bg-brass-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
