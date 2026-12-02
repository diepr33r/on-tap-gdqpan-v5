import type { PartId, Question } from '../../types/quiz';
import { m1_1_p1 } from './m1_1_p1';
import { m1_1_p2 } from './m1_1_p2';
import { m1_2 } from './m1_2';
import { m1_3 } from './m1_3';
import { m1_4 } from './m1_4';
import { m1_5 } from './m1_5';
import { m1_6 } from './m1_6';
import { m1_7 } from './m1_7';
import { m1_8 } from './m1_8';
import { m1_9_p1 } from './m1_9_p1';
import { m1_9_p2 } from './m1_9_p2';
import { m2_1 } from './m2_1';
import { m2_2 } from './m2_2';
import { m2_3 } from './m2_3';
import { m2_4 } from './m2_4';
import { m2_5 } from './m2_5';
import { m2_6 } from './m2_6';
import { m2_7 } from './m2_7';
import { m2_8 } from './m2_8';
import { m2_9 } from './m2_9';
import { m3_1 } from './m3_1';
import { m3_2 } from './m3_2';
import { m3_3 } from './m3_3';
import { m3_4 } from './m3_4';
import { m4_1 } from './m4_1';
import { m4_2 } from './m4_2';

export const ALL_QUESTIONS: Question[] = [
  ...m1_1_p1,
  ...m1_1_p2,
  ...m1_2,
  ...m1_3,
  ...m1_4,
  ...m1_5,
  ...m1_6,
  ...m1_7,
  ...m1_8,
  ...m1_9_p1,
  ...m1_9_p2,
  ...m2_1,
  ...m2_2,
  ...m2_3,
  ...m2_4,
  ...m2_5,
  ...m2_6,
  ...m2_7,
  ...m2_8,
  ...m2_9,
  ...m3_1,
  ...m3_2,
  ...m3_3,
  ...m3_4,
  ...m4_1,
  ...m4_2,
].sort((a, b) => a.id - b.id);

export const QUESTION_MAP: Record<number, Question> = ALL_QUESTIONS.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<number, Question>
);

export function getQuestionsByTopic(topicId: string): Question[] {
  return ALL_QUESTIONS.filter((q) => q.topicId === topicId);
}

export function getQuestionsByPart(partId: PartId): Question[] {
  return ALL_QUESTIONS.filter((q) => q.partId === partId);
}
