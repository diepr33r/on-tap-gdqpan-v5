import type { OptionKey, Question } from '../types/quiz';

export const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

/**
 * Chuẩn hóa chuỗi tiếng Việt: bỏ dấu, chuyển đ/Đ -> d, lowercase, gộp khoảng trắng.
 */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tìm kiếm thông minh: hỗ trợ số câu ("Câu 125", "125", "#125"),
 * từ khóa có dấu hoặc không dấu trong câu hỏi, đáp án A/B/C/D, giải thích và trích dẫn.
 */
export function searchQuestions(questions: Question[], rawQuery: string): Question[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const normalized = normalizeVietnamese(trimmed);

  // Kiểm tra tìm chính xác theo số câu: "125", "cau 125", "#125"
  const idMatch = normalized.match(/^(?:cau\s*|#)?(\d{1,4})$/);
  if (idMatch) {
    const targetId = Number(idMatch[1]);
    const exact = questions.filter((q) => q.id === targetId);
    const others = questions.filter(
      (q) =>
        q.id !== targetId &&
        (normalizeVietnamese(q.question).includes(normalized) ||
          normalizeVietnamese(q.citation).includes(normalized) ||
          normalizeVietnamese(q.explanation).includes(normalized) ||
          OPTION_KEYS.some((k) => normalizeVietnamese(q.options[k]).includes(normalized)))
    );
    return [...exact, ...others];
  }

  const tokens = normalized.split(' ').filter(Boolean);

  return questions.filter((q) => {
    const haystack = normalizeVietnamese(
      `cau ${q.id} ${q.topicId} ${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.citation} ${q.explanation}`
    );
    return tokens.every((token) => haystack.includes(token));
  });
}

export function getExamRank(score10: number): {
  label: string;
  colorClass: string;
} {
  if (score10 >= 9.0) {
    return { label: 'Xuất sắc', colorClass: 'text-emerald-700 dark:text-emerald-300' };
  }
  if (score10 >= 8.0) {
    return { label: 'Giỏi', colorClass: 'text-army-600 dark:text-army-300' };
  }
  if (score10 >= 7.0) {
    return { label: 'Khá', colorClass: 'text-sky-700 dark:text-sky-300' };
  }
  if (score10 >= 5.0) {
    return { label: 'Trung bình', colorClass: 'text-amber-700 dark:text-amber-300' };
  }
  return { label: 'Cần ôn tập thêm', colorClass: 'text-rose-700 dark:text-rose-300' };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} giây`;
  return `${mins} phút ${secs} giây`;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
