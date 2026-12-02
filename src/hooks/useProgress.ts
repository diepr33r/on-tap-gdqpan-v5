import { useCallback, useEffect, useState } from 'react';
import type { ExamAttempt, OptionKey, UserProgressData } from '../types/quiz';

const STORAGE_KEY = 'gdqpan_v5_progress_v1';

const EMPTY_PROGRESS: UserProgressData = {
  version: 1,
  updatedAt: new Date().toISOString(),
  answers: {},
  bookmarks: [],
  flashcardMastered: [],
  examHistory: [],
};

function loadInitialProgress(): UserProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgressData>;
    return {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      flashcardMastered: Array.isArray(parsed.flashcardMastered) ? parsed.flashcardMastered : [],
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<UserProgressData>(loadInitialProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [progress]);

  const recordAnswer = useCallback(
    (questionId: number, selectedOption: OptionKey, isCorrect: boolean) => {
      setProgress((prev) => {
        const existing = prev.answers[questionId];
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          answers: {
            ...prev.answers,
            [questionId]: {
              selectedOption,
              isCorrect,
              attempts: (existing?.attempts ?? 0) + 1,
              wrongCount: (existing?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
              lastAnsweredAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const toggleBookmark = useCallback((questionId: number) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(questionId);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== questionId)
          : [...prev.bookmarks, questionId].sort((a, b) => a - b),
      };
    });
  }, []);

  const setFlashcardMastered = useCallback((questionId: number, mastered: boolean) => {
    setProgress((prev) => {
      const exists = prev.flashcardMastered.includes(questionId);
      if (mastered && !exists) {
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          flashcardMastered: [...prev.flashcardMastered, questionId].sort((a, b) => a - b),
        };
      }
      if (!mastered && exists) {
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          flashcardMastered: prev.flashcardMastered.filter((id) => id !== questionId),
        };
      }
      return prev;
    });
  }, []);

  const addExamAttempt = useCallback((attempt: ExamAttempt) => {
    setProgress((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      examHistory: [attempt, ...prev.examHistory].slice(0, 50),
    }));
  }, []);

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(progress, null, 2);
  }, [progress]);

  const importProgressJson = useCallback((rawText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawText) as Partial<UserProgressData>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, message: 'Tệp JSON không hợp lệ.' };
      }
      if (
        typeof parsed.answers !== 'object' &&
        !Array.isArray(parsed.bookmarks) &&
        !Array.isArray(parsed.examHistory)
      ) {
        return { ok: false, message: 'Tệp không đúng định dạng sao lưu GDQPAN V5.' };
      }

      const next: UserProgressData = {
        version: 1,
        updatedAt: new Date().toISOString(),
        answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
        bookmarks: Array.isArray(parsed.bookmarks)
          ? parsed.bookmarks.filter((n): n is number => typeof n === 'number')
          : [],
        flashcardMastered: Array.isArray(parsed.flashcardMastered)
          ? parsed.flashcardMastered.filter((n): n is number => typeof n === 'number')
          : [],
        examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      };

      setProgress(next);
      return { ok: true, message: 'Khôi phục tiến độ ôn tập thành công!' };
    } catch {
      return { ok: false, message: 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại.' };
    }
  }, []);

  const resetProgress = useCallback(() => {
    setProgress({
      ...EMPTY_PROGRESS,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  return {
    progress,
    recordAnswer,
    toggleBookmark,
    setFlashcardMastered,
    addExamAttempt,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
