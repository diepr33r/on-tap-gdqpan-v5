import type { PartId, PartMeta, TopicMeta } from '../types/quiz';

export const TOTAL_EXPECTED_QUESTIONS = 1328;

export const PARTS: PartMeta[] = [
  {
    id: 'I',
    title: 'Pháp luật về Giáo dục, Quốc phòng và An ninh',
    startId: 1,
    endId: 744,
    expectedCount: 744,
  },
  {
    id: 'II',
    title: 'Đường lối Quốc phòng và An ninh của Đảng CSVN',
    startId: 745,
    endId: 1163,
    expectedCount: 419,
  },
  {
    id: 'III',
    title: 'Công tác Quốc phòng và An ninh',
    startId: 1164,
    endId: 1300,
    expectedCount: 137,
  },
  {
    id: 'IV',
    title: 'Quân sự chung, Bản đồ và Phương pháp giảng dạy',
    startId: 1301,
    endId: 1328,
    expectedCount: 28,
  },
];

export const TOPICS: TopicMeta[] = [
  // Phần I
  {
    id: 'I.1',
    partId: 'I',
    title: 'Luật Giáo dục quốc phòng và an ninh (Luật 30/2013 & VBHN 48/VBHN-VPQH năm 2026)',
    startId: 1,
    endId: 155,
    expectedCount: 155,
  },
  {
    id: 'I.2',
    partId: 'I',
    title: 'Nghị định quy định chi tiết Luật GDQPAN (NĐ 13/2014 & VBHN 53/VBHN-BQP năm 2025)',
    startId: 156,
    endId: 200,
    expectedCount: 45,
  },
  {
    id: 'I.3',
    partId: 'I',
    title: 'Hệ thống Thông tư chuyên ngành GDQPAN (TT 05/2020, TT 19/2022, TTLT 18/2015, TT 10/2018, TT 19/2025, TT 39/2026)',
    startId: 201,
    endId: 286,
    expectedCount: 86,
  },
  {
    id: 'I.4',
    partId: 'I',
    title: 'Hiến pháp 2013 & Pháp luật về Quốc phòng – Quản lý nhà nước',
    startId: 287,
    endId: 337,
    expectedCount: 51,
  },
  {
    id: 'I.5',
    partId: 'I',
    title: 'Luật Giáo dục (Luật 43/2019 & Luật sửa đổi 123/2025)',
    startId: 338,
    endId: 420,
    expectedCount: 83,
  },
  {
    id: 'I.6',
    partId: 'I',
    title: 'Luật Giáo dục đại học (Luật 125/2025 & Nghị định 91/2026)',
    startId: 421,
    endId: 479,
    expectedCount: 59,
  },
  {
    id: 'I.7',
    partId: 'I',
    title: 'Luật Giáo dục nghề nghiệp (Luật 124/2025)',
    startId: 480,
    endId: 543,
    expectedCount: 64,
  },
  {
    id: 'I.8',
    partId: 'I',
    title: 'Luật Nhà giáo & Chuẩn đạo đức nhà giáo (Luật 73/2025, NĐ 66/2026, QĐ 16/2008)',
    startId: 544,
    endId: 622,
    expectedCount: 79,
  },
  {
    id: 'I.9',
    partId: 'I',
    title: 'Các Nghị quyết đột phá phát triển Giáo dục & KHCN (NQ 71-NQ/TW, NQ 57-NQ/TW, NQ 281/NQ-CP, NQ 248/2025/QH15)',
    startId: 623,
    endId: 744,
    expectedCount: 122,
  },

  // Phần II
  {
    id: 'II.1',
    partId: 'II',
    title: 'Quan điểm Mác–Lênin, tư tưởng Hồ Chí Minh về chiến tranh, quân đội và bảo vệ Tổ quốc (Bài 2)',
    startId: 745,
    endId: 811,
    expectedCount: 67,
  },
  {
    id: 'II.2',
    partId: 'II',
    title: 'Xây dựng nền quốc phòng toàn dân, an ninh nhân dân & khu vực phòng thủ (Bài 3)',
    startId: 812,
    endId: 863,
    expectedCount: 52,
  },
  {
    id: 'II.3',
    partId: 'II',
    title: 'Chiến tranh nhân dân bảo vệ Tổ quốc (Bài 4)',
    startId: 864,
    endId: 900,
    expectedCount: 37,
  },
  {
    id: 'II.4',
    partId: 'II',
    title: 'Xây dựng lực lượng vũ trang nhân dân & chống "phi chính trị hóa" (Bài 5)',
    startId: 901,
    endId: 939,
    expectedCount: 39,
  },
  {
    id: 'II.5',
    partId: 'II',
    title: 'Kết hợp phát triển kinh tế – xã hội với tăng cường quốc phòng, an ninh và đối ngoại (Bài 6)',
    startId: 940,
    endId: 978,
    expectedCount: 39,
  },
  {
    id: 'II.6',
    partId: 'II',
    title: 'Lịch sử nghệ thuật quân sự Việt Nam (Bài 7)',
    startId: 979,
    endId: 1045,
    expectedCount: 67,
  },
  {
    id: 'II.7',
    partId: 'II',
    title: 'Chủ quyền lãnh thổ, biên giới quốc gia, biển, đảo Việt Nam (Bài 8)',
    startId: 1046,
    endId: 1084,
    expectedCount: 39,
  },
  {
    id: 'II.8',
    partId: 'II',
    title: 'Dân quân tự vệ, lực lượng dự bị động viên & động viên công nghiệp quốc phòng (Bài 9)',
    startId: 1085,
    endId: 1116,
    expectedCount: 32,
  },
  {
    id: 'II.9',
    partId: 'II',
    title: 'Chiến lược, quan điểm bảo vệ Tổ quốc trong tình hình mới (Đại hội XIV, NQ 44, NQ 33, NQ 36, NQ 22, NQ 24, Sách trắng QP 2019)',
    startId: 1117,
    endId: 1163,
    expectedCount: 47,
  },

  // Phần III
  {
    id: 'III.1',
    partId: 'III',
    title: 'Phòng, chống chiến lược "Diễn biến hòa bình", bạo loạn lật đổ',
    startId: 1164,
    endId: 1214,
    expectedCount: 51,
  },
  {
    id: 'III.2',
    partId: 'III',
    title: 'Vấn đề dân tộc, tôn giáo và đấu tranh phòng, chống địch lợi dụng',
    startId: 1215,
    endId: 1267,
    expectedCount: 53,
  },
  {
    id: 'III.3',
    partId: 'III',
    title: 'An ninh phi truyền thống, an ninh mạng, an toàn thông tin & bảo vệ chủ quyền trên không gian mạng',
    startId: 1268,
    endId: 1293,
    expectedCount: 26,
  },
  {
    id: 'III.4',
    partId: 'III',
    title: 'Phòng, chống tội phạm, tệ nạn xã hội và các vi phạm pháp luật khác',
    startId: 1294,
    endId: 1300,
    expectedCount: 7,
  },

  // Phần IV
  {
    id: 'IV.1',
    partId: 'IV',
    title: 'Điều lệnh đội ngũ, kỹ thuật cấp cứu chuyển thương, phòng thủ dân sự & bài tập bản đồ địa hình quân sự',
    startId: 1301,
    endId: 1312,
    expectedCount: 12,
  },
  {
    id: 'IV.2',
    partId: 'IV',
    title: 'Phương pháp giảng dạy, bảo đảm an toàn huấn luyện và kiểm tra đánh giá môn GDQPAN',
    startId: 1313,
    endId: 1328,
    expectedCount: 16,
  },
];

export const PART_MAP: Record<PartId, PartMeta> = PARTS.reduce(
  (acc, part) => {
    acc[part.id] = part;
    return acc;
  },
  {} as Record<PartId, PartMeta>
);

export const TOPIC_MAP: Record<string, TopicMeta> = TOPICS.reduce(
  (acc, topic) => {
    acc[topic.id] = topic;
    return acc;
  },
  {} as Record<string, TopicMeta>
);

export function getTopicsByPart(partId: PartId): TopicMeta[] {
  return TOPICS.filter((t) => t.partId === partId);
}
