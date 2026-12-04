export type PartId = 'I' | 'II' | 'III' | 'IV';
export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface Question {
  id: number; // 1 đến 1328
  partId: PartId;
  topicId: string; // 'I.1' đến 'IV.2'
  question: string; // Nguyên văn câu hỏi V5
  options: Record<OptionKey, string>;
  answer: OptionKey;
  explanation: string; // Giải thích chi tiết, bám sát văn bản/giáo trình
  citation: string; // Trích dẫn chính xác: Điều/Khoản/Luật hoặc Bài/Mục giáo trình
  needsReview?: boolean; // true nếu thuộc văn bản mới chưa có file gốc đầy đủ
}

export interface TopicMeta {
  id: string;
  partId: PartId;
  title: string;
  startId: number;
  endId: number;
  expectedCount: number;
}

export interface PartMeta {
  id: PartId;
  title: string;
  startId: number;
  endId: number;
  expectedCount: number;
}

export type AnswerStatus = 'correct' | 'wrong';

export interface QuestionProgress {
  selectedOption: OptionKey;
  isCorrect: boolean;
  attempts: number;
  wrongCount: number;
  lastAnsweredAt: string;
}

export interface ExamTopicBreakdown {
  topicId: string;
  correct: number;
  total: number;
}

export interface ExamAttempt {
  id: string;
  createdAt: string;
  durationSeconds: number;
  timeLimitMinutes: number;
  totalQuestions: number;
  correctCount: number;
  score10: number;
  rank: string;
  topicIds: string[];
  shuffledOptions: boolean;
  questionIds: number[];
  answers: Record<number, OptionKey>;
  topicBreakdown: ExamTopicBreakdown[];
}

export interface UserProgressData {
  version: number;
  updatedAt: string;
  answers: Record<number, QuestionProgress>;
  bookmarks: number[];
  flashcardMastered: number[];
  examHistory: ExamAttempt[];
}

export type PracticeFilter = 'all' | 'unanswered' | 'wrong' | 'bookmarked';

export type AppTab =
  | 'dashboard'
  | 'practice'
  | 'memory'
  | 'flashcard'
  | 'exam'
  | 'search'
  | 'notebook';
