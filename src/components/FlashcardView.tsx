import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  RotateCw,
  Shuffle,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TOPICS } from '../data/metadata';
import { ALL_QUESTIONS } from '../data/questions';
import type { Question, UserProgressData } from '../types/quiz';
import { shuffleArray } from '../utils/text';

interface FlashcardViewProps {
  initialDeck?: string;
  progress: UserProgressData;
  onSetMastered: (questionId: number, mastered: boolean) => void;
  onToggleBookmark: (questionId: number) => void;
}

export function FlashcardView({
  initialDeck = 'ALL',
  progress,
  onSetMastered,
  onToggleBookmark,
}: FlashcardViewProps) {
  const [deckKey, setDeckKey] = useState(initialDeck);
  const [deckOrder, setDeckOrder] = useState<number[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setDeckKey(initialDeck);
  }, [initialDeck]);

  const rawDeck = useMemo<Question[]>(() => {
    if (deckKey === 'ALL') return ALL_QUESTIONS;
    if (deckKey === 'WRONG') {
      return ALL_QUESTIONS.filter((q) => {
        const rec = progress.answers[q.id];
        return rec && !rec.isCorrect;
      });
    }
    if (deckKey === 'BOOKMARKED') {
      const bm = new Set(progress.bookmarks);
      return ALL_QUESTIONS.filter((q) => bm.has(q.id));
    }
    if (deckKey === 'UNMASTERED') {
      const mastered = new Set(progress.flashcardMastered);
      return ALL_QUESTIONS.filter((q) => !mastered.has(q.id));
    }
    return ALL_QUESTIONS.filter((q) => q.topicId === deckKey);
  }, [deckKey, progress.answers, progress.bookmarks, progress.flashcardMastered]);

  const deck = useMemo<Question[]>(() => {
    if (!deckOrder) return rawDeck;
    const map = new Map(rawDeck.map((q) => [q.id, q]));
    return deckOrder.map((id) => map.get(id)).filter((q): q is Question => Boolean(q));
  }, [rawDeck, deckOrder]);

  useEffect(() => {
    setDeckOrder(null);
    setIndex(0);
    setFlipped(false);
    setShowHint(false);
  }, [deckKey]);

  const safeIndex = Math.min(index, Math.max(0, deck.length - 1));
  const card = deck[safeIndex];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (!card) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFlipped(false);
        setShowHint(false);
        setIndex((i) => Math.min(deck.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFlipped(false);
        setShowHint(false);
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, deck.length]);

  const handleShuffle = () => {
    setDeckOrder(shuffleArray(rawDeck.map((q) => q.id)));
    setIndex(0);
    setFlipped(false);
    setShowHint(false);
  };

  const handleNext = () => {
    setFlipped(false);
    setShowHint(false);
    setIndex((i) => Math.min(deck.length - 1, i + 1));
  };

  const handlePrev = () => {
    setFlipped(false);
    setShowHint(false);
    setIndex((i) => Math.max(0, i - 1));
  };

  const masteredSet = new Set(progress.flashcardMastered);
  const masteredInDeck = deck.filter((q) => masteredSet.has(q.id)).length;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Deck Controls */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <label
              htmlFor="flashcard-deck"
              className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              Chọn bộ thẻ ghi nhớ (Flashcard 3D)
            </label>
            <select
              id="flashcard-deck"
              value={deckKey}
              onChange={(e) => setDeckKey(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-surface-light px-3 py-2 text-sm font-semibold text-slate-800 focus:border-army-500 focus:outline-none dark:border-army-700 dark:bg-army-950 dark:text-slate-100"
            >
              <option value="ALL">Toàn bộ câu đã nạp ({ALL_QUESTIONS.length})</option>
              <option value="WRONG">Bộ câu làm sai</option>
              <option value="BOOKMARKED">Bộ câu đánh dấu sao ({progress.bookmarks.length})</option>
              <option value="UNMASTERED">Bộ câu chưa thuộc</option>
              <optgroup label="Theo 24 Chuyên đề">
                {TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} — {t.title}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            disabled={deck.length < 2}
            className="inline-flex items-center justify-center gap-1.5 self-end rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-army-50 hover:text-army-700 disabled:opacity-40 dark:border-army-700 dark:bg-army-950 dark:text-slate-200"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Xáo trộn thẻ</span>
          </button>
        </div>

        {deck.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                Thẻ <strong className="text-slate-800 dark:text-white">{safeIndex + 1}</strong> /{' '}
                {deck.length}
              </span>
              <span>
                Đã thuộc:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {masteredInDeck}/{deck.length}
                </strong>
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-army-800">
              <div
                className="h-full rounded-full bg-army-600 transition-all dark:bg-brass-500"
                style={{ width: `${Math.round(((safeIndex + 1) / deck.length) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {!card ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-army-700 dark:bg-army-900/30">
          <Layers className="mx-auto h-10 w-10 text-army-400" />
          <h3 className="mt-3 text-base font-bold text-slate-800 dark:text-white">
            Chưa có thẻ nào trong bộ này
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Hãy chọn chuyên đề đã nạp dữ liệu hoặc nạp thêm câu hỏi vào ngân hàng V5.
          </p>
        </div>
      ) : (
        <>
          {/* 3D Flip Card */}
          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setFlipped((f) => !f);
              }}
              className={`transform-style-3d relative min-h-[360px] w-full cursor-pointer transition-transform duration-500 sm:min-h-[390px] ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Face */}
              <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border-2 border-army-200 bg-white p-6 shadow-md dark:border-army-700 dark:bg-army-900/80">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-army-600 px-2.5 py-1 text-xs font-bold text-white">
                      Câu {card.id}
                    </span>
                    <span className="rounded-lg bg-army-50 px-2.5 py-1 text-xs font-semibold text-army-700 dark:bg-army-800 dark:text-army-200">
                      Chuyên đề {card.topicId}
                    </span>
                    {masteredSet.has(card.id) && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        Đã thuộc
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(card.id);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-brass-50 hover:text-brass-600 dark:hover:bg-army-800"
                    aria-label="Đánh dấu sao"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        progress.bookmarks.includes(card.id)
                          ? 'fill-brass-500 text-brass-500'
                          : ''
                      }`}
                    />
                  </button>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-xs font-semibold uppercase tracking-widest text-brass-600 dark:text-brass-400">
                    Mặt trước · Câu hỏi
                  </p>
                  <h2 className="mt-3 text-lg font-bold leading-relaxed text-slate-900 dark:text-white sm:text-xl">
                    {card.question}
                  </h2>

                  {showHint && (
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brass-50 px-3 py-1 text-xs font-semibold text-brass-800 ring-1 ring-brass-300 dark:bg-brass-900/30 dark:text-brass-200 dark:ring-brass-700">
                      <BookMarked className="h-3.5 w-3.5" />
                      <span>Gợi ý: {card.citation}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-army-800">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowHint((h) => !h);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-army-700 hover:bg-army-50 dark:text-brass-300 dark:hover:bg-army-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{showHint ? 'Ẩn gợi ý' : 'Xem gợi ý trích dẫn'}</span>
                  </button>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <RotateCw className="h-3.5 w-3.5" />
                    Bấm thẻ hoặc Space để lật
                  </span>
                </div>
              </div>

              {/* Back Face */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-2xl border-2 border-brass-400 bg-gradient-to-b from-army-50/80 to-white p-6 shadow-md dark:border-brass-600/70 dark:from-army-900 dark:to-army-950">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                    Mặt sau · Đáp án đúng ({card.answer})
                  </span>
                  {card.needsReview && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      <AlertCircle className="h-3 w-3" />
                      Cần đối chiếu VB mới
                    </span>
                  )}
                </div>

                <div className="my-auto space-y-3 py-3">
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50/90 p-3.5 dark:border-emerald-700 dark:bg-emerald-950/50">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-extrabold text-white">
                        {card.answer}
                      </span>
                      <p className="text-sm font-bold leading-relaxed text-emerald-950 dark:text-emerald-100 sm:text-base">
                        {card.options[card.answer]}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white/90 p-3.5 dark:border-army-800 dark:bg-army-900/70">
                    <p className="text-xs font-bold uppercase tracking-wider text-army-700 dark:text-brass-300">
                      Giải thích chi tiết
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {card.explanation}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-army-800">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-army-700 ring-1 ring-army-200 dark:bg-army-900 dark:text-army-200 dark:ring-army-700">
                    <BookMarked className="h-3 w-3 text-brass-600 dark:text-brass-400" />
                    {card.citation}
                  </span>
                  <span className="text-xs text-slate-400">Bấm thẻ để lật lại</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={handlePrev}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-army-800 dark:bg-army-900 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Trước</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSetMastered(card.id, false);
                  if (safeIndex < deck.length - 1) handleNext();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
              >
                <RotateCw className="h-4 w-4" />
                <span>Cần ôn lại</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetMastered(card.id, true);
                  if (safeIndex < deck.length - 1) handleNext();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Đã thuộc</span>
              </button>
            </div>

            <button
              type="button"
              disabled={safeIndex >= deck.length - 1}
              onClick={handleNext}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-army-800 dark:bg-army-900 dark:text-slate-200"
            >
              <span>Tiếp</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
