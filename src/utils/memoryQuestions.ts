import { ALL_QUESTIONS } from '../data/questions';
import type { OptionKey, PartId, Question } from '../types/quiz';
import { OPTION_KEYS, normalizeVietnamese } from './text';

export type MemoryCategory = 'date' | 'number' | 'code';

export interface MemoryCategoryMeta {
  id: MemoryCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const MEMORY_CATEGORY_META: Record<MemoryCategory, MemoryCategoryMeta> = {
  date: {
    id: 'date',
    label: 'Ngày tháng & Mốc thời gian',
    shortLabel: 'Ngày tháng',
    description: 'Ngày ban hành, hiệu lực văn bản, mốc lịch sử, tháng trình kế hoạch, thời hạn.',
  },
  number: {
    id: 'number',
    label: 'Số liệu, Tỷ lệ % & Định mức',
    shortLabel: 'Số liệu & %',
    description: 'Tỷ lệ %, độ tuổi, sĩ số, định mức, khoảng cách, tỷ lệ bản đồ, số lượng.',
  },
  code: {
    id: 'code',
    label: 'Điều, Chương, Văn bản & Đại hội',
    shortLabel: 'Điều & Văn bản',
    description: 'Số Điều, Khoản, Chương, Học phần, số hiệu Luật/Nghị định/Thông tư, Đại hội, Quốc hội khóa.',
  },
};

export interface MemoryQuestionEntry {
  question: Question;
  categories: MemoryCategory[];
  keyBadges: string[];
}

export interface HighlightSegment {
  text: string;
  highlight: boolean;
}

/**
 * Loại bỏ các ghi chú giải thích đặt trong dấu ngoặc đơn khi đánh giá nội dung lõi của phương án,
 * tránh lọc nhầm câu lý luận thuần túy chỉ vô tình ghi chú "(theo Điều 33...)" hoặc "(năm 938)".
 */
function stripParentheticalNotes(input: string): string {
  return input.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

// =====================================================================
// CÁC BIỂU THỨC CHÍNH QUY CHẠY TRÊN CHUỖI TIẾNG VIỆT KHÔNG DẤU (ASCII)
// Đảm bảo \b hoạt động chính xác 100%, không bị lỗi biên từ Unicode.
// =====================================================================

const DATE_NORM_RE =
  /(?:\b\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}\b|\bngay\s+\d{1,2}(?:\s+thang\s+\d{1,2}(?:\s+nam\s+\d{4})?|\s*\/\s*\d{1,2}(?:\s*\/\s*\d{2,4})?)|\bthang\s+\d{1,2}(?:\s*\/\s*\d{4}|\s+nam\s+\d{4})?\b|\bnam\s+\d{2,4}(?:\s*(?:tcn|scn))?\b|\b\d{2,4}\s*(?:tcn|scn)\b|\b(?:1[0-9]{3}|20[0-3]\d)\b|\b\d+(?:[.,]\d+)?\s*(?:(?:[-–]|den)\s*\d+(?:[.,]\d+)?\s*)?(?:nam|thang|ngay|tuan|gio|phut|giay|the ky|hoc ky)\b|\bthe ky\s+(?:xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|\d+)\b|\bquy\s+(?:iv|iii|ii|i|\d+)\b)/i;

const NUMBER_UNITS_NORM =
  '(?:tuoi|nguoi|khau|qua|bo|tiet|km2|km|met|ha|cm|mm|m|hai ly|van|trieu|ty|nghin|ngan|hinh thuc|nguyen tac|noi dung|nhiem vu|chuong|dieu|khoan|cum|dan toc|to chuc|ton giao|bai|hoc phan|thu quan|cap|loai|nhom|doi tuong|muc do|hang|diem|tin chi|lan|lop|phong|dai doi|tieu doi|trung doi|lu doan|su doan|quan khu|tinh|huyen|xa|phuong|don vi|muc tieu|yeu cau|bien phap|buoc|giai doan|tru cot|yeu to|dac trung|chuc nang|quyen|nghia vu|hanh vi|co quan|co so|trung tam|truong|dai hoc|giao vien|giang vien|hoc sinh|sinh vien|dan|sung|luu dan|chuc danh|nganh|mon|kenh|nhanh|bien gioi|duong|phuong cham|moi quan he|quan diem|nhan to|dac diem|tinh chat|tieu chuan|dieu kien|trinh do|giai phap|chinh sach|thanh phan|linh vuc|phuong thuc|cong viec|ky nang|bang|mau|khoi|luot|chiec|cai|tan|kg|g|lit|gio|buoi|ky|vung bien|vung|phan)';

const NUMBER_NORM_RE = new RegExp(
  `(?:\\d+(?:[.,]\\d+)?\\s*%|\\b(?:mot|hai|ba)\\s+phan\\s+(?:hai|ba|tu|nam|muoi)\\b|\\b\\d+\\s*\\/\\s*\\d+\\b|\\b1\\s*:\\s*\\d[\\d.]*|[≥≤<>~≈]\\s*\\d+(?:[.,]\\d+)?|\\b\\d+\\s*(?:lt|th)\\b|\\b(?:muc do|doi tuong|cap do|hang|nhom|loai|bac)\\s+(?:\\d+|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\\b|\\b\\d+(?:[.,]\\d+)?\\s*(?:(?:[-–]|den)\\s*\\d+(?:[.,]\\d+)?\\s*)?${NUMBER_UNITS_NORM}\\b)`,
  'i'
);

const CODE_NORM_RE =
  /(?:\b(?:dieu|khoan|chuong|muc|bai|hoc phan|phan|tieu muc)\s+(?:\d+[a-z]?|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b|\b\d+\s*\/\s*\d{4}\s*\/[a-z0-9-]+\b|\b(?:luat|nghi dinh|thong tu|nghi quyet|quyet dinh|chi thi|phap lenh|van ban hop nhat|vbhn)\s+(?:so\s+)?\d+(?:[/-][a-z0-9-]+)*\b|\bquoc hoi\s+khoa\s+(?:xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|\d+)\b|\bdai hoi\s+(?:dai bieu toan quoc\s+)?(?:lan thu\s+)?(?:xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|\d+)\b|\bhoi nghi\s+(?:trung uong\s+)?(?:lan thu\s+)?(?:\d+|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b|\bky hop\s+thu\s+\d+\b|\bkhoa\s+(?:xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b)/i;

const ANY_MEMORY_NORM_RE = new RegExp(
  `(${DATE_NORM_RE.source}|${NUMBER_NORM_RE.source}|${CODE_NORM_RE.source})`,
  'i'
);

// Câu hỏi hỏi trực tiếp mốc / con số / mã văn bản
const QUESTION_ASKS_EXACT_RE =
  /(?:bao nhieu|\bmay\b|ngay nao|nam nao|thang may|thang nao|tu khi nao|thoi han|bao lau|do tuoi|ty le|ti le|chieu dai|dai bao|rong bao|cach bao|tam ban|khoi luong|so luong|gom may|co may|dieu may|khoan may|chuong may|bai may|hoc phan may|hoc phan nao|khoa may|lan thu may|dai hoi.{0,25}nao|luat nao|nghi dinh nao|thong tu nao|van ban nao|nghi quyet nao|thay the|sua doi, bo sung boi|hop nhat|ban hanh ngay|hieu luc|muc do may|muc do nao|doi tuong may|doi tuong nao|si so|dinh muc|toi thieu|toi da|\btop\s*\d+|phan dau|tuong ung|cu ly|ty le ban do|vung bien|vung kinh te)/i;

// Các câu hỏi lý luận thuần túy (mục đích, vai trò, nhận định, nhiệm vụ chung, danh mục)
const CONCEPTUAL_STEM_RE =
  /(?:nham muc dich gi|muc tieu tong quat|nhan dinh nao sau day mo ta dung vai tro|nhiem vu nao thuoc nhom|ban hanh van ban nao kem theo|vi sao|tai sao|y nghia|ban chat|nguyen nhan nao quyet dinh)/i;

const HARD_EXCLUDE_STEM_RE =
  /(?:danh muc thiet bi|ban hanh van ban nao kem theo)/i;

/**
 * Danh sách bổ sung thủ công có kiểm duyệt các câu số liệu/mốc quan trọng
 * mà phương án nhiễu mang tính diễn giải dài hoặc con số nằm ở đề bài/ngoặc đơn.
 */
const CURATED_MEMORY_OVERRIDES: Record<
  number,
  { categories: MemoryCategory[]; keyBadges?: string[] }
> = {
  // Nhóm number
  222: { categories: ['number'], keyBadges: ['01 bộ', '02 quyển'] },
  561: { categories: ['number'], keyBadges: ['36 tháng tuổi'] },
  652: { categories: ['number'] },
  853: { categories: ['number'], keyBadges: ['2 mục đích'] },
  1243: { categories: ['number'], keyBadges: ['3 nhóm', '4 nguồn gốc'] },
  // Nhóm date
  457: { categories: ['date'] },
  1152: { categories: ['date'], keyBadges: ['năm 2025', 'năm 2030'] },
  // Nhóm code
  340: { categories: ['code'], keyBadges: ['123/2025/QH15', 'Sửa đổi Luật Giáo dục'] },
  627: { categories: ['code'] },
  640: { categories: ['code'] },
};

// Trích chữ ký giá trị số / mã / số La Mã có ngữ cảnh để đối chiếu sự khác biệt giữa 4 phương án
const VALUE_TOKEN_RE =
  /\d+(?:[.,/:–-]\d+)*(?:\s*%)?|\b(?:mot|hai|ba)\s+phan\s+(?:hai|ba|tu|nam|muoi)\b|\b(?:khoa|lan thu|hoc phan|phan|chuong|muc|muc do|doi tuong|cap do|hang|the ky|quy|dai hoi)\s+(?:xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/g;

function extractValueTokens(normalizedText: string): string[] {
  const matches = normalizedText.match(VALUE_TOKEN_RE);
  return matches ? matches.map((t) => t.trim()) : [];
}

/**
 * Loại bỏ các con số/mã vốn đã xuất hiện sẵn trong đề bài khi so sánh sự khác biệt giữa 4 phương án,
 * giúp loại trừ những câu lý luận mà cả 4 phương án chỉ nhắc lại cùng số hiệu văn bản từ câu hỏi.
 */
function extractNovelSignature(optionNorm: string, stemTokens: Set<string>): string {
  const tokens = extractValueTokens(optionNorm).filter((tok) => !stemTokens.has(tok));
  return tokens.join('|');
}

/**
 * Phân loại 1 câu hỏi có thuộc nhóm "Bắt buộc nhớ chính xác Ngày tháng, Số liệu & Mốc" hay không.
 * Trả về null nếu câu hỏi thuộc nhóm lý luận/suy luận thông thường.
 */
export function classifyMemoryQuestion(q: Question): MemoryQuestionEntry | null {
  const curated = CURATED_MEMORY_OVERRIDES[q.id];
  if (curated) {
    return {
      question: q,
      categories: [...curated.categories],
      keyBadges: curated.keyBadges ?? extractKeyBadges(q, curated.categories),
    };
  }

  const optsRaw = OPTION_KEYS.map((k) => q.options[k]);
  const optsCoreNorm = optsRaw.map((o) => normalizeVietnamese(stripParentheticalNotes(o)));
  const ansRaw = q.options[q.answer];
  const ansCoreNorm = normalizeVietnamese(stripParentheticalNotes(ansRaw));
  const qNorm = normalizeVietnamese(q.question);

  // Loại bỏ các câu lý luận thuần túy không yêu cầu nhớ số liệu cụ thể
  if (HARD_EXCLUDE_STEM_RE.test(qNorm) && !/(?:bao nhieu|\bmay\b|so luong)/.test(qNorm)) {
    return null;
  }
  if (CONCEPTUAL_STEM_RE.test(qNorm) && !QUESTION_ASKS_EXACT_RE.test(qNorm)) {
    return null;
  }

  const stemTokens = new Set(extractValueTokens(qNorm));

  const coreHitCount = optsCoreNorm.filter((o) => ANY_MEMORY_NORM_RE.test(o)).length;
  const ansCoreHit = ANY_MEMORY_NORM_RE.test(ansCoreNorm);
  const qAsk = QUESTION_ASKS_EXACT_RE.test(qNorm);

  // Kiểm tra số lượng chữ ký số liệu khác nhau giữa các phương án (ưu tiên các con số mới không lặp lại đề bài)
  const rawSigs = new Set(optsCoreNorm.map((o) => extractValueTokens(o).join('|')).filter(Boolean));
  const novelSigs = new Set(
    optsCoreNorm.map((o) => extractNovelSignature(o, stemTokens)).filter(Boolean)
  );

  // Nếu cả 4 phương án chỉ nhắc lại đúng con số đã có trên đề bài (không có con số mới cạnh tranh) -> bỏ qua
  if (novelSigs.size === 0 && rawSigs.size <= 1) {
    return null;
  }

  // Trường hợp đặc biệt: đáp án đúng có phân số trong ngoặc đơn như "Ít nhất một phần ba (1/3)"
  const ansRawNorm = normalizeVietnamese(ansRaw);
  const hasExplicitFraction = /\b(?:mot|hai|ba)\s+phan\s+(?:hai|ba|tu|nam|muoi)\b/.test(ansRawNorm);

  const isMemory =
    (coreHitCount >= 3 && ansCoreHit && novelSigs.size >= 2) ||
    (coreHitCount >= 2 && ansCoreHit && novelSigs.size >= 2 && (qAsk || ansCoreNorm.length <= 135)) ||
    (coreHitCount === 1 && ansCoreHit && qAsk && ansCoreNorm.length <= 105 && novelSigs.size >= 1) ||
    (hasExplicitFraction && qAsk);

  if (!isMemory) return null;

  // Chống nhiễu cho câu mô tả chính sách quá dài nhưng chỉ nhắc thoáng qua tên văn bản trong câu hỏi
  if (ansCoreNorm.length > 175 && !qAsk && novelSigs.size < 3) {
    return null;
  }

  // Xác định các nhóm thẻ (1 câu có thể thuộc nhiều nhóm nếu có cả ngày tháng, số liệu và mã văn bản)
  const categories: MemoryCategory[] = [];
  const allCoreNorm = `${ansCoreNorm} ${optsCoreNorm.join(' ')}`;

  // 1. Nhóm Ngày tháng & Mốc thời gian
  // Loại trừ năm nằm trong mã văn bản kiểu 30/2013/QH13 khi xét riêng nhóm date
  const stripDocCodeYears = (s: string) =>
    s
      .replace(/\b\d+\s*\/\s*\d{4}\s*\/[a-z0-9-]+\b/gi, ' ')
      .replace(/\b(?:luat|nghi dinh|thong tu|nghi quyet|quyet dinh|chi thi|vbhn|van ban hop nhat)\s+(?:so\s+)?\d+(?:[/-][a-z0-9-]+)*\b/gi, ' ');

  const ansWithoutDocCodes = stripDocCodeYears(ansCoreNorm);
  const allWithoutDocCodes = stripDocCodeYears(allCoreNorm);

  if (
    DATE_NORM_RE.test(ansWithoutDocCodes) ||
    (DATE_NORM_RE.test(allWithoutDocCodes) &&
      /(?:ngay|thang|nam|khi nao|thoi han|bao lau|hieu luc|ban hanh|moc|the ky|tu khi nao)/.test(
        qNorm
      ))
  ) {
    categories.push('date');
  }

  // 2. Nhóm Số Điều, Chương, Văn bản & Đại hội
  if (
    CODE_NORM_RE.test(ansCoreNorm) ||
    (CODE_NORM_RE.test(ansRawNorm) && /(?:van ban phap luat|luat nao|nghi dinh nao|thong tu nao|nghi quyet nao)/.test(qNorm)) ||
    (CODE_NORM_RE.test(allCoreNorm) &&
      /(?:dieu|khoan|chuong|bai|hoc phan|luat|nghi dinh|thong tu|nghi quyet|van ban|khoa|dai hoi|hop nhat|thay the|sua doi)/.test(
        qNorm
      ))
  ) {
    categories.push('code');
  }

  // 3. Nhóm Số liệu, Tỷ lệ % & Định mức
  // Loại bỏ các cụm "Điều 9", "Học phần II", "19/6/2013", "18 tháng" khi kiểm tra xem có số liệu định lượng thực không
  const ansForNumberCheck = ansWithoutDocCodes
    .replace(/\b(?:dieu|khoan|chuong|muc|bai|hoc phan|phan|tieu muc)\s+(?:\d+[a-z]?|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/gi, ' ')
    .replace(/\b\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}\b/g, ' ')
    .replace(/\b(?:ngay\s+\d{1,2}(?:\s+thang\s+\d{1,2}(?:\s+nam\s+\d{4})?)?|thang\s+\d{1,2}(?:\s+nam\s+\d{4})?|nam\s+\d{2,4})\b/gi, ' ')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:(?:[-–]|den)\s*\d+(?:[.,]\d+)?\s*)?(?:nam|thang|ngay|tuan|phut|giay)\b/gi, ' ');

  if (
    NUMBER_NORM_RE.test(ansForNumberCheck) ||
    hasExplicitFraction ||
    // Trường hợp hỏi tổng số chương/điều ("08 chương, 47 điều"), số bài, số học phần ("4 học phần")
    (/\b\d+\s+(?:chuong|dieu|khoan|bai|hoc phan|hinh thuc|nguyen tac|noi dung|nhiem vu|vung|co so|dai hoc|gio)\b/i.test(
      ansWithoutDocCodes
    ) &&
      /(?:bao nhieu|\bmay\b|gom|so luong|thoi luong|tiet|gio)/.test(qNorm))
  ) {
    categories.push('number');
  }

  // Fallback an toàn nếu câu qua bộ lọc nhưng chưa gắn được nhóm
  if (categories.length === 0) {
    if (DATE_NORM_RE.test(ansRawNorm)) categories.push('date');
    else if (CODE_NORM_RE.test(ansRawNorm)) categories.push('code');
    else categories.push('number');
  }

  return {
    question: q,
    categories,
    keyBadges: extractKeyBadges(q, categories),
  };
}

// =====================================================================
// TÔ SÁNG SỐ LIỆU (<mark>) & TRÍCH XUẤT CHỐT SỐ CẦN NHỚ (keyBadges)
// =====================================================================

// Regex khớp các cụm số liệu, ngày tháng, tỷ lệ %, đơn vị, số Điều/Khoản/Chương/Văn bản trên văn bản có dấu gốc
const HIGHLIGHT_TOKEN_RE = new RegExp(
  [
    // 1. Ngày tháng đầy đủ: "Ngày 17 tháng 3 năm 2026", "ngày 19/6/2013", "19/6/2013", "tháng 9/1960", "tháng 7"
    '(?:[Nn]gày\\s+\\d{1,2}\\s+tháng\\s+\\d{1,2}(?:\\s+năm\\s+\\d{4})?)',
    '(?:[Nn]gày\\s+\\d{1,2}\\/\\d{1,2}\\/\\d{2,4})',
    '(?:\\b\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}\\b)',
    '(?:[Tt]háng\\s+\\d{1,2}(?:\\/\\d{4}|\\s+năm\\s+\\d{4})?)',
    '(?:[Nn]ăm\\s+\\d{2,4}(?:\\s*(?:TCN|SCN))?)',
    '(?:\\b\\d{2,4}\\s*(?:TCN|SCN)\\b)',
    // 2. Số hiệu văn bản: "30/2013/QH13", "48/VBHN-VPQH", "53/VBHN-BQP", "13/2014/NĐ-CP", "71-NQ/TW", "281/NQ-CP"
    '(?:\\b\\d{1,3}\\/\\d{4}\\/[A-ZĐ0-9-]+)',
    '(?:\\b\\d{1,3}\\/(?:VBHN|NQ|NĐ|TT|QĐ|CT)-[A-ZĐ0-9-]+)',
    '(?:\\b\\d{1,3}-(?:NQ|CT|QĐ|KL)\\/[A-ZĐ0-9-]+)',
    // 3. Quốc hội khóa / Đại hội lần thứ / Kỳ họp thứ / Thế kỷ
    '(?:[Qq]uốc\\s+hội\\s+khóa\\s+(?:XVI|XV|XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|\\d+))',
    '(?:[Đđ]ại\\s+hội\\s+(?:đại\\s+biểu\\s+toàn\\s+quốc\\s+)?(?:lần\\s+thứ\\s+)?(?:XVI|XV|XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|\\d+))',
    '(?:[Kk]ỳ\\s+họp\\s+thứ\\s+\\d+)',
    '(?:[Tt]hế\\s+kỷ\\s+(?:XVI|XV|XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I|\\d+))',
    // 4. Điều / Khoản / Chương / Mục / Học phần / Bài / Đối tượng / Mức độ
    '(?:(?:[Đđ]iều|[Kk]hoản|[Cc]hương|[Mm]ục|[Tt]iểu\\s+mục|[Hh]ọc\\s+phần|[Pp]hần|[Bb]ài|[Đđ]ối\\s+tượng|[Mm]ức\\s+độ|[Cc]ấp\\s+độ|[Hh]ạng)\\s+(?:\\d+[a-z]?(?:\\s*[–-]\\s*\\d+)?|XVI|XV|XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I))',
    // 5. Tỷ lệ bản đồ & Tỷ lệ % & Phân số & So sánh
    '(?:\\b1:\\d[\\d.]*)',
    '(?:[≥≤<>~≈]\\s*\\d+(?:[.,]\\d+)?(?:\\s*(?:%|người|m|km|cm|tuổi|năm|tháng|tiết|giờ|hải\\s*lý))?)',
    '(?:~?\\d+(?:[.,]\\d+)?\\s*%)',
    '(?:\\b\\d+\\/\\d+\\b)',
    '(?:(?:một|hai|ba)\\s+phần\\s+(?:hai|ba|tư|năm|mười))',
    // 6. Số lượng + đơn vị đo / thời hạn / định mức
    '(?:\\b\\d+(?:[.,]\\d+)?(?:\\s*(?:[–-]|đến)\\s*\\d+(?:[.,]\\d+)?)?\\s*(?:năm|tháng(?:\\s+tuổi)?|ngày|tuần|giờ|phút|giây|tuổi|người|khẩu|quả|bộ\\s+phận|bộ|quyển|tiết|LT|TH|km²|km2|km|mét|ha|cm|mm|m(?![a-zà-ỹ])|hải\\s*lý|vạn|triệu|tỷ|nghìn|ngàn|hình\\s*thức|nguyên\\s*tắc|nội\\s*dung|nhiệm\\s*vụ|mục\\s*đích|nguồn\\s*gốc|chương|điều|khoản|cụm|dân\\s*tộc|tổ\\s*chức|tôn\\s*giáo|bài|học\\s*phần|thứ\\s*quân|cơ\\s*sở|đại\\s*học|vùng\\s*biển|vùng|tín\\s*chỉ|lần|lớp|phòng|nhóm|loại|bậc|điểm|đối\\s*tượng|mức\\s*độ))',
    // 7. Năm đứng độc lập (1800–2039) hoặc top N
    '(?:[Tt]op\\s+\\d+)',
    '(?:\\b(?:1[0-9]{3}|20[0-3]\\d)\\b)',
  ].join('|'),
  'g'
);

/**
 * Tách văn bản thành các đoạn thường và đoạn cần tô sáng (<mark>)
 * tự động nhận diện ngày tháng, mốc năm, tỷ lệ %, đơn vị, số liệu và Điều/Khoản/Văn bản.
 */
export function splitMemoryHighlights(text: string): HighlightSegment[] {
  if (!text) return [];
  const segments: HighlightSegment[] = [];
  let lastIndex = 0;

  HIGHLIGHT_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = HIGHLIGHT_TOKEN_RE.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;

    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start), highlight: false });
    }
    segments.push({ text: match[0], highlight: true });
    lastIndex = end;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlight: false });
  }

  return segments.length > 0 ? segments : [{ text, highlight: false }];
}

/**
 * Trích xuất các badge "Chốt số cần nhớ" ngắn gọn từ đáp án đúng (tối đa 5 mốc quan trọng).
 */
export function extractKeyBadges(q: Question, _categories?: MemoryCategory[]): string[] {
  const ansText = q.options[q.answer];
  const coreText = stripParentheticalNotes(ansText);

  const collectFrom = (src: string): string[] => {
    const found: string[] = [];
    HIGHLIGHT_TOKEN_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = HIGHLIGHT_TOKEN_RE.exec(src)) !== null) {
      const cleaned = m[0].trim().replace(/\s+/g, ' ');
      if (cleaned) found.push(cleaned);
    }
    return found;
  };

  // Ưu tiên trích từ phần lõi đáp án, sau đó bổ sung từ phần ngoặc đơn nếu cần (vd: ngày 19/6/2013, năm 2011)
  const rawTokens = [...collectFrom(coreText), ...collectFrom(ansText)];
  const unique: string[] = [];
  const seenNorm = new Set<string>();

  for (const tok of rawTokens) {
    const n = normalizeVietnamese(tok);
    // Tránh lặp lại chuỗi con đã nằm trong một badge đầy đủ hơn (vd: "2013" đã nằm trong "19/6/2013")
    const isSubOfExisting = unique.some((u) => normalizeVietnamese(u).includes(n));
    if (!seenNorm.has(n) && !isSubOfExisting) {
      seenNorm.add(n);
      unique.push(tok);
    }
    if (unique.length >= 5) break;
  }

  if (unique.length === 0) {
    // Fallback: lấy cụm ngắn đầu tiên của đáp án
    const compact = coreText.length <= 42 ? coreText : `${coreText.slice(0, 40).trim()}…`;
    return [compact];
  }

  return unique;
}

export function getMemoryQuestions(questions: Question[]): MemoryQuestionEntry[] {
  const result: MemoryQuestionEntry[] = [];
  for (const q of questions) {
    const entry = classifyMemoryQuestion(q);
    if (entry) result.push(entry);
  }
  return result;
}

export const MEMORY_QUESTIONS: MemoryQuestionEntry[] = getMemoryQuestions(ALL_QUESTIONS);

export const MEMORY_QUESTION_MAP: Record<number, MemoryQuestionEntry> = Object.fromEntries(
  MEMORY_QUESTIONS.map((entry) => [entry.question.id, entry])
);

export const MEMORY_STATS = {
  total: MEMORY_QUESTIONS.length,
  byCategory: {
    date: MEMORY_QUESTIONS.filter((e) => e.categories.includes('date')).length,
    number: MEMORY_QUESTIONS.filter((e) => e.categories.includes('number')).length,
    code: MEMORY_QUESTIONS.filter((e) => e.categories.includes('code')).length,
  },
  byPart: {
    I: MEMORY_QUESTIONS.filter((e) => e.question.partId === 'I').length,
    II: MEMORY_QUESTIONS.filter((e) => e.question.partId === 'II').length,
    III: MEMORY_QUESTIONS.filter((e) => e.question.partId === 'III').length,
    IV: MEMORY_QUESTIONS.filter((e) => e.question.partId === 'IV').length,
  } as Record<PartId, number>,
};

export function getShuffledOptionKeys(questionId: number, seed: number, enabled: boolean): OptionKey[] {
  if (!enabled) return [...OPTION_KEYS];
  // Hoán vị xác định theo (questionId, seed) để thứ tự ổn định trong phiên nhưng đảo đều A/B/C/D
  const keys: OptionKey[] = [...OPTION_KEYS];
  let s = (questionId * 2654435761 + seed * 1597334677) >>> 0;
  for (let i = keys.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [keys[i], keys[j]] = [keys[j], keys[i]];
  }
  return keys;
}
