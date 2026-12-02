import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  Download,
  History,
  Layers,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { ALL_QUESTIONS, QUESTION_MAP } from '../data/questions';
import type { UserProgressData } from '../types/quiz';
import { formatDuration, getExamRank } from '../utils/text';

interface NotebookViewProps {
  progress: UserProgressData;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; message: string };
  onResetProgress: () => void;
  onOpenPracticeSet: (setKey: 'WRONG' | 'BOOKMARKED') => void;
  onOpenFlashcardSet: (setKey: 'WRONG' | 'BOOKMARKED') => void;
  onJumpToQuestion: (topicId: string, questionId: number) => void;
}

type NotebookSubTab = 'wrong' | 'bookmarked' | 'history';

export function NotebookView({
  progress,
  onExportJson,
  onImportJson,
  onResetProgress,
  onOpenPracticeSet,
  onOpenFlashcardSet,
  onJumpToQuestion,
}: NotebookViewProps) {
  const [subTab, setSubTab] = useState<NotebookSubTab>('wrong');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const wrongQuestions = ALL_QUESTIONS.filter((q) => {
    const rec = progress.answers[q.id];
    return rec && !rec.isCorrect;
  });

  const bookmarkedQuestions = progress.bookmarks
    .map((id) => QUESTION_MAP[id])
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  const handleExport = () => {
    const data = onExportJson();
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `gdqpan-v5-tien-do-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ ok: true, text: 'Đã xuất tệp sao lưu tiến độ (.json).' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportJson(String(reader.result ?? ''));
      setToast({ ok: result.ok, text: result.message });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Backup & Sync Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-army-800 dark:bg-army-900/50">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Sổ tay ôn tập cá nhân &amp; Sao lưu tiến độ
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Tiến độ học, câu làm sai, câu đánh dấu sao và lịch sử thi thử được lưu bền vững trên
              trình duyệt. Xuất file JSON để đồng bộ sang thiết bị khác.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-army-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Xuất .json</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-army-700 dark:bg-army-950 dark:text-slate-200"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Nhập .json</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Xóa tiến độ</span>
            </button>
          </div>
        </div>

        {toast && (
          <div
            className={`mt-3 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              toast.ok
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
            }`}
          >
            {toast.text}
          </div>
        )}
      </section>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('wrong')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            subTab === 'wrong'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-army-900 dark:text-slate-200 dark:ring-army-800'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Câu làm sai ({wrongQuestions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('bookmarked')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            subTab === 'bookmarked'
              ? 'bg-brass-500 text-army-950 shadow-sm'
              : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-army-900 dark:text-slate-200 dark:ring-army-800'
          }`}
        >
          <Star className="h-4 w-4" />
          <span>Đánh dấu sao ({bookmarkedQuestions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            subTab === 'history'
              ? 'bg-army-600 text-white shadow-sm'
              : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-army-900 dark:text-slate-200 dark:ring-army-800'
          }`}
        >
          <History className="h-4 w-4" />
          <span>Lịch sử thi thử ({progress.examHistory.length})</span>
        </button>
      </div>

      {/* Wrong / Bookmarked List */}
      {(subTab === 'wrong' || subTab === 'bookmarked') && (
        <section className="space-y-3">
          {((subTab === 'wrong' && wrongQuestions.length > 0) ||
            (subTab === 'bookmarked' && bookmarkedQuestions.length > 0)) && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenPracticeSet(subTab === 'wrong' ? 'WRONG' : 'BOOKMARKED')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-army-600 px-4 py-2 text-xs font-bold text-white hover:bg-army-500"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Luyện trắc nghiệm toàn bộ danh sách này</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenFlashcardSet(subTab === 'wrong' ? 'WRONG' : 'BOOKMARKED')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-army-300 bg-white px-4 py-2 text-xs font-bold text-army-700 hover:bg-army-50 dark:border-army-700 dark:bg-army-900 dark:text-brass-300"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Ôn bằng Flashcard 3D</span>
              </button>
            </div>
          )}

          {(subTab === 'wrong' ? wrongQuestions : bookmarkedQuestions).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-army-700 dark:bg-army-900/30">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {subTab === 'wrong'
                  ? 'Chưa có câu làm sai nào cần ôn lại.'
                  : 'Bạn chưa đánh dấu sao câu hỏi nào.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {(subTab === 'wrong' ? wrongQuestions : bookmarkedQuestions).map((q) => (
                <div
                  key={q.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-army-600 px-2 py-0.5 text-xs font-bold text-white">
                        Câu {q.id}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Chuyên đề {q.topicId}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {q.question}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToQuestion(q.topicId, q.id)}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-army-50 px-3 py-1.5 text-xs font-semibold text-army-700 hover:bg-army-100 dark:bg-army-800 dark:text-brass-300 sm:self-center"
                  >
                    <span>Ôn lại</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Exam History */}
      {subTab === 'history' && (
        <section className="space-y-3">
          {progress.examHistory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-army-700 dark:bg-army-900/30">
              <ClipboardCheck className="mx-auto h-9 w-9 text-slate-300 dark:text-army-700" />
              <p className="mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                Chưa có lịch sử bài thi thử nào.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {progress.examHistory.map((attempt) => {
                const rank = getExamRank(attempt.score10);
                const date = new Date(attempt.createdAt).toLocaleString('vi-VN');
                return (
                  <div
                    key={attempt.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-army-800 dark:bg-army-900/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">{date}</span>
                      <span className={`text-xs font-extrabold ${rank.colorClass}`}>
                        {attempt.rank}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-army-700 dark:text-brass-300">
                          {attempt.score10.toFixed(2)}
                        </span>
                        <span className="text-xs text-slate-400">/ 10 điểm</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Đúng {attempt.correctCount}/{attempt.totalQuestions} câu
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Thời gian: {formatDuration(attempt.durationSeconds)} · Phạm vi:{' '}
                      {attempt.topicIds.length} chuyên đề
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Confirm Reset Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-army-700 dark:bg-army-900">
            <h3 className="text-lg font-bold text-rose-700 dark:text-rose-400">
              Xác nhận xóa toàn bộ tiến độ?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Hành động này sẽ xóa toàn bộ lịch sử trả lời, danh sách câu sai, câu đánh dấu sao,
              trạng thái Flashcard và lịch sử thi thử trên thiết bị này. Hãy xuất tệp{' '}
              <code>.json</code> trước nếu bạn muốn giữ bản sao lưu.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-army-700 dark:text-slate-200"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmResetOpen(false);
                  setToast({ ok: true, text: 'Đã xóa toàn bộ tiến độ học tập.' });
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-500"
              >
                Xóa vĩnh viễn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
