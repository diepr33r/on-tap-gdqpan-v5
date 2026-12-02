import {
  AlertCircle,
  ArrowUpRight,
  BookMarked,
  ChevronDown,
  ChevronUp,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PARTS } from '../data/metadata';
import { ALL_QUESTIONS } from '../data/questions';
import type { PartId, UserProgressData } from '../types/quiz';
import { OPTION_KEYS, searchQuestions } from '../utils/text';

interface SearchViewProps {
  progress: UserProgressData;
  onToggleBookmark: (questionId: number) => void;
  onJumpToQuestion: (topicId: string, questionId: number) => void;
}

const SUGGESTIONS = ['Câu 1', 'VBHN 48', 'Luật 125', 'Nghị quyết 281', 'diễn biến hòa bình', 'khu vực phòng thủ'];

export function SearchView({
  progress,
  onToggleBookmark,
  onJumpToQuestion,
}: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [partFilter, setPartFilter] = useState<'ALL' | PartId>('ALL');
  const [expandedIds, setExpandedIds] = useState<number[]>([]);

  const results = useMemo(() => {
    const base =
      partFilter === 'ALL'
        ? ALL_QUESTIONS
        : ALL_QUESTIONS.filter((q) => q.partId === partFilter);
    return searchQuestions(base, query);
  }, [query, partFilter]);

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/50 sm:p-6">
        <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Tìm kiếm toàn văn thông minh
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Hỗ trợ gõ có dấu hoặc không dấu, tìm theo số câu (VD: <code>Câu 125</code>,{' '}
          <code>248</code>), nội dung câu hỏi, đáp án hoặc tên văn bản trích dẫn.
        </p>

        {/* Search Input */}
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập số câu, từ khóa hoặc mã văn bản (VD: VBHN 48, Luat 125, Nghi quyet 281)..."
            className="w-full rounded-xl border border-slate-300 bg-surface-light py-3 pl-11 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-army-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-army-500/20 dark:border-army-700 dark:bg-army-950 dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 dark:hover:bg-army-800"
              aria-label="Xóa từ khóa"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Part filter & Suggestions */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPartFilter('ALL')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              partFilter === 'ALL'
                ? 'bg-army-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-army-50 dark:bg-army-950 dark:text-slate-300'
            }`}
          >
            Tất cả 4 Phần
          </button>
          {PARTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPartFilter(p.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                partFilter === p.id
                  ? 'bg-army-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-army-50 dark:bg-army-950 dark:text-slate-300'
              }`}
            >
              Phần {p.id}
            </button>
          ))}
        </div>

        {!query && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-army-800">
            <span className="text-[11px] font-medium text-slate-400">Gợi ý nhanh:</span>
            {SUGGESTIONS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setQuery(chip)}
                className="rounded-lg border border-slate-200 bg-surface-light px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-army-400 hover:text-army-700 dark:border-army-800 dark:bg-army-950 dark:text-slate-300"
              >
                {chip}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Results */}
      {query.trim() && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Tìm thấy <strong className="text-army-700 dark:text-brass-300">{results.length}</strong>{' '}
            kết quả {results.length > 60 ? '(hiển thị 60 kết quả đầu tiên)' : ''}
          </p>

          {results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-army-700 dark:bg-army-900/30">
              <Search className="mx-auto h-9 w-9 text-slate-300 dark:text-army-700" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                {ALL_QUESTIONS.length === 0
                  ? 'Ngân hàng hiện chưa có dữ liệu câu hỏi được nạp.'
                  : 'Không tìm thấy câu hỏi nào khớp với từ khóa.'}
              </p>
            </div>
          ) : (
            results.slice(0, 60).map((q) => {
              const isExpanded = expandedIds.includes(q.id);
              const isBookmarked = progress.bookmarks.includes(q.id);

              return (
                <article
                  key={q.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-army-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        Câu {q.id}
                      </span>
                      <span className="rounded-md bg-army-50 px-2 py-0.5 text-xs font-semibold text-army-700 dark:bg-army-800 dark:text-army-200">
                        Chuyên đề {q.topicId}
                      </span>
                      {q.needsReview && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          <AlertCircle className="h-3 w-3" />
                          Cần đối chiếu VB mới
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(q.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-brass-50 hover:text-brass-600 dark:hover:bg-army-800"
                        title="Đánh dấu sao"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            isBookmarked ? 'fill-brass-500 text-brass-500' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpToQuestion(q.topicId, q.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-army-50 px-2.5 py-1 text-xs font-semibold text-army-700 hover:bg-army-100 dark:bg-army-800 dark:text-brass-300"
                      >
                        <span>Luyện câu này</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold leading-relaxed text-slate-900 dark:text-white sm:text-base">
                    {q.question}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-army-700 dark:text-brass-300">
                      <BookMarked className="h-3.5 w-3.5" />
                      {q.citation}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleExpand(q.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-army-700 dark:text-slate-400 dark:hover:text-brass-300"
                    >
                      <span>{isExpanded ? 'Thu gọn đáp án' : 'Xem đáp án & giải thích'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-army-800">
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {OPTION_KEYS.map((key) => (
                          <div
                            key={key}
                            className={`rounded-lg border p-2.5 text-xs ${
                              key === q.answer
                                ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100'
                                : 'border-slate-200/70 text-slate-600 dark:border-army-800 dark:text-slate-400'
                            }`}
                          >
                            <strong className="mr-1">{key}.</strong>
                            {q.options[key]}
                          </div>
                        ))}
                      </div>
                      <p className="rounded-lg bg-army-50/70 p-3 text-xs leading-relaxed text-slate-700 dark:bg-army-950/70 dark:text-slate-200">
                        <strong className="text-army-700 dark:text-brass-300">Giải thích: </strong>
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
