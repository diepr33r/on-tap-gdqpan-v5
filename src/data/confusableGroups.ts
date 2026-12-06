import { ALL_QUESTIONS } from './questions';
import type { Question } from '../types/quiz';
import {
  MEMORY_QUESTION_MAP,
  extractKeyBadges,
  type MemoryCategory,
  type MemoryQuestionEntry,
} from '../utils/memoryQuestions';

export type ConfusableBadge = 'Trọng tâm 31 câu' | 'Mở rộng';

export interface ConfusableGroup {
  id: string;
  title: string;
  badge: ConfusableBadge;
  tip: string;
  questionIds: number[];
}

export const CONFUSABLE_GROUPS: ConfusableGroup[] = [
  // =========================================================================
  // A. BỘ TRỌNG TÂM — 5 CỤM (ĐÚNG 31 CÂU HAY NHẦM)
  // =========================================================================
  {
    id: 'core-1',
    title: 'Cụm 1 – Luật, Nghị định GDQPAN & Văn bản hợp nhất',
    badge: 'Trọng tâm 31 câu',
    tip: 'Phân biệt 2 VBHN: 48/VBHN-VPQH (Quốc hội xác thực 17/3/2026, hợp nhất Luật 30/2013 + 35/2018 + 98/2025 + 112/2025) vs 53/VBHN-BQP (Bộ QP ký 09/9/2025, hợp nhất NĐ 13/2014 + 139/2020 ngày 27/11/2020 + 220/2025). Luật 30/2013: thông qua 19/6/2013 → hiệu lực 01/01/2014.',
    questionIds: [31, 41, 83, 94, 156, 159, 177],
  },
  {
    id: 'core-2',
    title: 'Cụm 2 – Hệ thống Thông tư GDQPAN: Ban hành vs Hiệu lực & Văn bản bị thay thế',
    badge: 'Trọng tâm 31 câu',
    tip: 'Nhớ theo cặp ban hành → hiệu lực: 10/2018/TT-BLĐTBXH (26/9/2018) · 05/2020 (ban hành 18/3/2020 → hiệu lực 04/5/2020, thay 03/2017 ngày 13/01/2017) · 19/2022 (ban hành 22/12/2022 → hiệu lực 06/02/2023, thay 01/2018 ngày 26/01/2018).',
    questionIds: [201, 215, 220, 256, 276],
  },
  {
    id: 'core-3',
    title: 'Cụm 3 – Bẫy độ tuổi & hiệu lực Luật Giáo dục 43/2019 vs Luật 123/2025',
    badge: 'Trọng tâm 31 câu',
    tip: 'Cực dễ nhầm độ tuổi: Giáo dục mầm non (43/2019) = 03 tháng tuổi – 06 tuổi, còn Phổ cập giáo dục mầm non (123/2025 sửa Điều 14) = 03 tuổi – 06 tuổi! Luật 123/2025 hiệu lực 01/01/2026 (riêng khoản 2 Điều 2 hiệu lực 01/7/2026).',
    questionIds: [340, 358, 374, 392],
  },
  {
    id: 'core-4',
    title: 'Cụm 4 – Bộ 4 Luật mới 2025 (73, 123, 124, 125/2025/QH15) & Mốc chuyển tiếp',
    badge: 'Trọng tâm 31 câu',
    tip: 'Luật Nhà giáo 73/2025 thông qua sớm hơn (16/6/2025), còn bộ ba 123, 124, 125/2025 cùng ban hành ngày 10/12/2025 (Kỳ họp 10, QH XV). Cả 4 Luật đều hiệu lực từ 01/01/2026 (một số khoản 01/7/2026). Luật GDNN 124/2025 chấm dứt tuyển trung cấp hệ THCS vào 31/12/2030.',
    questionIds: [422, 423, 445, 482, 490, 502, 576, 577],
  },
  {
    id: 'core-5',
    title: 'Cụm 5 – Bộ ba Nghị quyết đột phá GD&ĐT (71-NQ/TW → 281/NQ-CP → 248/2025/QH15)',
    badge: 'Trọng tâm 31 câu',
    tip: 'Nhớ chuỗi 3 bước nối tiếp: Bộ Chính trị 71-NQ/TW (22/8/2025, mục tiêu 2035: 100% phổ cập THPT, HDI > 0,85, ≥ 02 ĐH top 100) → Chính phủ 281/NQ-CP (15/9/2025, hạn lập kế hoạch tháng 10/2025) → Quốc hội 248/2025/QH15 (10/12/2025, hiệu lực 01/01/2026).',
    questionIds: [629, 635, 665, 667, 672, 683, 705],
  },

  // =========================================================================
  // B. BỘ MỞ RỘNG — 3 CỤM BẪY SỐ LIỆU KHÁC (29 CÂU)
  // =========================================================================
  {
    id: 'ext-6',
    title: 'Cụm 6 – Nhiệm vụ các Bộ & Tháng trình kế hoạch bồi dưỡng',
    badge: 'Mở rộng',
    tip: 'Quản lý NN: 08 nội dung · BQP: 08 nhiệm vụ · BGDĐT: 07 · BCA: 04. Trình kế hoạch bồi dưỡng: Đối tượng 1 trình tháng 7, Đối tượng 2 trình tháng 6.',
    questionIds: [133, 134, 135, 136, 161, 181],
  },
  {
    id: 'ext-7',
    title: 'Cụm 7 – Độ tuổi, Sĩ số, Số tiết & Định mức thiết bị',
    badge: 'Mở rộng',
    tip: 'Nhập ngũ 18–25 · DQTV nam 18–45, nữ 18–40 · Nuôi con dưới 36 tháng không điều động · Lý thuyết ≤ 150, thực hành ≤ 40 · Súng AK 25 khẩu, lựu đạn 50 quả · Tổng 165 tiết (77 LT / 88 TL-TH).',
    questionIds: [239, 250, 252, 253, 257, 258, 270, 329, 561, 1091],
  },
  {
    id: 'ext-8',
    title: 'Cụm 8 – Biển đảo, Biên giới & Mốc lịch sử quân sự',
    badge: 'Mở rộng',
    tip: 'Bờ biển 3.260 km vs Biên giới đất liền 4.550 km · Lãnh hải 12 hải lý · EEZ 200 hải lý · Thềm lục địa tối đa 350 hải lý · Biển chiếm ~71% Trái Đất · Trường Sa 8 cụm · Quân Thanh 29 vạn, Mông Cổ lần 1 (1258) 3 vạn, bình thường hóa Việt–Mỹ 11/7/1995.',
    questionIds: [993, 1003, 1011, 1012, 1026, 1043, 1044, 1059, 1061, 1063, 1064, 1073, 1083],
  },
];

export const CORE_CONFUSABLE_GROUPS = CONFUSABLE_GROUPS.filter(
  (g) => g.badge === 'Trọng tâm 31 câu'
);

export const EXTENDED_CONFUSABLE_GROUPS = CONFUSABLE_GROUPS.filter(
  (g) => g.badge === 'Mở rộng'
);

export const CORE_CONFUSABLE_IDS: number[] = CORE_CONFUSABLE_GROUPS.flatMap((g) => g.questionIds);
export const ALL_CONFUSABLE_IDS: number[] = CONFUSABLE_GROUPS.flatMap((g) => g.questionIds);

const ALL_QUESTIONS_BY_ID: Record<number, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

/**
 * Tra cứu đối tượng MemoryQuestionEntry cho bất kỳ câu hỏi nào (kể cả câu mở rộng như #1012
 * hoặc câu cá nhân hay sai bất kỳ trong toàn bộ 1.328 câu).
 */
export function resolveConfusableEntry(questionId: number): MemoryQuestionEntry | null {
  const existing = MEMORY_QUESTION_MAP[questionId];
  if (existing) return existing;

  const q = ALL_QUESTIONS_BY_ID[questionId];
  if (!q) return null;

  const categories: MemoryCategory[] =
    /\b(?:năm|ngày|tháng|1\d{3}|20\d{2})\b/i.test(q.question) ? ['date'] : ['number'];

  return {
    question: q,
    categories,
    keyBadges: extractKeyBadges(q, categories),
  };
}

export interface CleanNoteGroup {
  title: string;
  tip?: string;
  entries: MemoryQuestionEntry[];
}

/**
 * Xuất văn bản đề cương sạch (không dính chữ giữa các badge Chốt số) để dán sang Word/PDF in học.
 */
export function formatConfusableCleanNotes(groups: CleanNoteGroup[]): string {
  const blocks: string[] = [];
  let runningOrder = 1;

  for (const grp of groups) {
    if (grp.entries.length === 0) continue;
    const lines: string[] = [];
    lines.push(`=== ${grp.title} (${grp.entries.length} câu) ===`);
    if (grp.tip) {
      lines.push(`Mẹo phân biệt nhanh: ${grp.tip}`);
    }
    lines.push('');

    for (const entry of grp.entries) {
      const q = entry.question;
      const keyLine = entry.keyBadges.join(' | ');
      lines.push(`${runningOrder}. [Câu ${q.id}] ${q.question}`);
      lines.push(`   Chốt số: ${keyLine}`);
      lines.push(`   Đáp án đầy đủ: ${q.options[q.answer]}`);
      lines.push(`   Căn cứ: ${q.citation}`);
      lines.push('');
      runningOrder++;
    }

    blocks.push(lines.join('\n').trimEnd());
  }

  return blocks.join('\n\n----------------------------------------\n\n');
}
