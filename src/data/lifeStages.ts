export interface LifeStage {
  id: number;
  startHour: number;
  endHour: number;
  timeLabel: string;
  shortLabel: string;
  title: string;
  desc: string;
  accent: string;
  accentSoft: string;
  accentRing: string;
  prompts: string[];
}

export type LifespanMode = '60' | '80' | 'custom';
export type StageTemporalStatus = 'past' | 'present' | 'future';

export type MoodId =
  | 'grateful'
  | 'proud'
  | 'peaceful'
  | 'reflective'
  | 'excited'
  | 'growth';

export interface MoodOption {
  id: MoodId;
  label: string;
  color: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'grateful', label: 'Biết ơn', color: '#D97706' },
  { id: 'proud', label: 'Tự hào', color: '#EA580C' },
  { id: 'peaceful', label: 'Bình yên', color: '#059669' },
  { id: 'reflective', label: 'Trăn trở', color: '#4F46E5' },
  { id: 'excited', label: 'Hào hứng', color: '#0284C7' },
  { id: 'growth', label: 'Trưởng thành', color: '#7C3AED' },
];

export function getMoodOption(moodId: MoodId): MoodOption {
  return MOOD_OPTIONS.find((m) => m.id === moodId) ?? MOOD_OPTIONS[0];
}

export type PlanTagId =
  | 'career'
  | 'finance'
  | 'family'
  | 'health'
  | 'experience'
  | 'meaning';

export interface PlanTagOption {
  id: PlanTagId;
  label: string;
  color: string;
}

export const PLAN_TAG_OPTIONS: PlanTagOption[] = [
  { id: 'career', label: 'Sự nghiệp', color: '#0284C7' },
  { id: 'finance', label: 'Tài chính', color: '#D97706' },
  { id: 'family', label: 'Gia đình', color: '#E16B5A' },
  { id: 'health', label: 'Sức khỏe', color: '#059669' },
  { id: 'experience', label: 'Trải nghiệm', color: '#7C3AED' },
  { id: 'meaning', label: 'Ý nghĩa sống', color: '#4F46E5' },
];

export function getPlanTagOption(tagId?: PlanTagId): PlanTagOption {
  return PLAN_TAG_OPTIONS.find((t) => t.id === tagId) ?? PLAN_TAG_OPTIONS[0];
}

export const REAL_SECONDS_PER_YEAR = 365.2425 * 86400;
export const REAL_MS_PER_YEAR = REAL_SECONDS_PER_YEAR * 1000;

export const LIFE_STAGES: LifeStage[] = [
  {
    id: 0,
    startHour: 0,
    endHour: 5,
    timeLabel: '00:00 – 05:00',
    shortLabel: 'Đêm sâu',
    title: 'Giấc ngủ sâu để lớn lên',
    desc: 'Giai đoạn nạp năng lượng nền tảng. Lớn lên trong vòng tay gia đình, hình thành thể chất và những ký ức đầu đời.',
    accent: '#4F46E5',
    accentSoft: '#EEF2FF',
    accentRing: 'rgba(79, 70, 229, 0.13)',
    prompts: [
      'Ký ức tuổi thơ nào vẫn khiến bạn mỉm cười mỗi khi nhớ về?',
      'Ai là người đã cho bạn cảm giác an toàn nhất trong những năm đầu đời?',
      'Ước mơ ngây thơ đầu tiên mà bạn từng giữ trong lòng là gì?',
    ],
  },
  {
    id: 1,
    startHour: 5,
    endHour: 8,
    timeLabel: '05:00 – 08:00',
    shortLabel: 'Bình minh',
    title: 'Bình minh & chuẩn bị hành trang',
    desc: 'Thức dậy và chuẩn bị ra khỏi nhà. Khoảng thời gian học hỏi, rèn kỹ năng và chọn hướng đi trước khi vào đường đua.',
    accent: '#E16B5A',
    accentSoft: '#FFF1EE',
    accentRing: 'rgba(225, 107, 90, 0.14)',
    prompts: [
      'Quyết định học tập hoặc chọn đường đi nào đã định hình con người bạn hôm nay?',
      'Người thầy, người bạn hoặc cuốn sách nào đã mở ra thế giới mới cho bạn?',
      'Nếu được nhắn một câu cho phiên bản tuổi trẻ lúc bình minh, bạn sẽ nói gì?',
    ],
  },
  {
    id: 2,
    startHour: 8,
    endHour: 12,
    timeLabel: '08:00 – 12:00',
    shortLabel: 'Ca sáng',
    title: 'Ca sáng: Khởi động & thử sai',
    desc: 'Bắt đầu ngày làm việc với năng lượng cao nhất. Va vấp, thử nghiệm, xây dựng nền móng sự nghiệp và tài chính.',
    accent: '#0284C7',
    accentSoft: '#F0F9FF',
    accentRing: 'rgba(2, 132, 199, 0.13)',
    prompts: [
      'Lần thử sai táo bạo nào đã dạy cho bạn bài học quý giá nhất?',
      'Thành quả đầu tiên tự tay làm ra khiến bạn tự hào nhất là gì?',
      'Bạn muốn xây dựng nền móng kỹ năng và tài chính nào trong khung giờ này?',
    ],
  },
  {
    id: 3,
    startHour: 12,
    endHour: 13,
    timeLabel: '12:00 – 13:00',
    shortLabel: 'Nghỉ trưa',
    title: 'Nghỉ trưa: Khoảng lặng giữa ngày',
    desc: 'Điểm dừng ngắn để nạp lại sức và nhìn lại buổi sáng đã qua. Nhiều bước ngoặt lớn về gia đình và sự nghiệp bắt đầu từ đây.',
    accent: '#059669',
    accentSoft: '#ECFDF5',
    accentRing: 'rgba(5, 150, 105, 0.13)',
    prompts: [
      'Bước ngoặt nào khiến bạn dừng lại và nhìn cuộc sống bằng lăng kính khác?',
      'Điều gì bạn từng xem nhẹ ở buổi sáng nhưng giờ thấy thực sự quan trọng?',
      'Bạn muốn giữ lại điều gì và buông bỏ điều gì trước khi bước vào ca chiều?',
    ],
  },
  {
    id: 4,
    startHour: 13,
    endHour: 17,
    timeLabel: '13:00 – 17:00',
    shortLabel: 'Ca chiều',
    title: 'Ca chiều: Giờ cao điểm',
    desc: 'Khung giờ áp lực nhất nhưng cũng tạo ra giá trị lớn nhất. Sự nghiệp chín muồi song hành cùng trách nhiệm lớn với gia đình.',
    accent: '#D97706',
    accentSoft: '#FFFBEB',
    accentRing: 'rgba(217, 119, 6, 0.14)',
    prompts: [
      'Giá trị hoặc di sản công việc nào bạn muốn tạo ra trong giai đoạn chín muồi này?',
      'Làm thế nào để bạn giữ sự hiện diện trọn vẹn cho gia đình giữa những bộn bề?',
      'Thói quen sức khỏe và tinh thần nào giúp bạn đi đường dài mà không kiệt sức?',
    ],
  },
  {
    id: 5,
    startHour: 17,
    endHour: 20,
    timeLabel: '17:00 – 20:00',
    shortLabel: 'Hoàng hôn',
    title: 'Tan tầm hay... tăng ca?',
    desc: 'Mặt trời bắt đầu xuống. Người đã tích lũy tốt sẽ chuyển sang làm việc chọn lọc và tận hưởng; người chưa kịp chuẩn bị sẽ phải tăng ca.',
    accent: '#EA580C',
    accentSoft: '#FFF7ED',
    accentRing: 'rgba(234, 88, 12, 0.14)',
    prompts: [
      'Định nghĩa về sự tự do tài chính và tự do thời gian của bạn ở tuổi này là gì?',
      'Nếu không còn bị áp lực cơm áo dẫn dắt, bạn muốn dành thời gian cho điều gì?',
      'Trải nghiệm, chuyến đi hay đam mê nào bạn nhất định muốn thực hiện trước khi trời tối?',
    ],
  },
  {
    id: 6,
    startHour: 20,
    endHour: 22,
    timeLabel: '20:00 – 22:00',
    shortLabel: 'Buổi tối',
    title: 'Buổi tối: Quây quần & thu dọn',
    desc: 'Ánh đèn trong nhà ấm hơn ngoài đường. Ưu tiên sức khỏe, giữ lại những mối quan hệ chất lượng và buông bớt điều không còn quan trọng.',
    accent: '#7C3AED',
    accentSoft: '#F5F3FF',
    accentRing: 'rgba(124, 58, 237, 0.13)',
    prompts: [
      'Những ai là người bạn muốn cùng ngồi bên bàn trà ấm áp vào buổi tối cuộc đời?',
      'Kinh nghiệm sống nào bạn muốn kể lại hoặc truyền cảm hứng cho thế hệ sau?',
      'Không gian sống bình yên lý tưởng của bạn trong chương này trông như thế nào?',
    ],
  },
  {
    id: 7,
    startHour: 22,
    endHour: 24,
    timeLabel: '22:00 – 24:00',
    shortLabel: 'Đêm muộn',
    title: 'Đêm muộn: Tắt đèn & bình yên',
    desc: 'Giai đoạn nghỉ hưu trọn vẹn. Không còn chạy theo deadline, chỉ còn sự thong dong và khép lại một ngày không hối tiếc.',
    accent: '#475569',
    accentSoft: '#F1F5F9',
    accentRing: 'rgba(71, 85, 105, 0.13)',
    prompts: [
      'Điều gì sẽ khiến bạn mỉm cười mãn nguyện khi nhìn lại trọn vẹn 24 giờ đã sống?',
      'Bạn muốn được những người thương yêu nhớ về mình bằng một câu nói nào?',
      'Niềm vui giản dị mỗi ngày nào bạn mong vẫn còn giữ được ở chương cuối này?',
    ],
  },
];

export function formatViNumber(num: number, maxDecimals = 1): string {
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(num * factor) / factor;
  return rounded.toLocaleString('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function getStageByHour(hour: number): LifeStage {
  if (hour >= 24) return LIFE_STAGES[LIFE_STAGES.length - 1];
  return (
    LIFE_STAGES.find((stage) => hour >= stage.startHour && hour < stage.endHour) ??
    LIFE_STAGES[0]
  );
}

export function getStageAgeBounds(stage: LifeStage, lifespan: number) {
  return {
    startAge: (stage.startHour / 24) * lifespan,
    endAge: (stage.endHour / 24) * lifespan,
  };
}

export function getStageTemporalStatus(
  stage: LifeStage,
  currentAge: number,
  lifespan: number
): StageTemporalStatus {
  const currentStage = getStageByHour(
    (Math.max(0, Math.min(lifespan, currentAge)) / lifespan) * 24
  );
  if (stage.id < currentStage.id) return 'past';
  if (stage.id === currentStage.id) return 'present';
  return 'future';
}

export function getTemporalStatusLabel(status: StageTemporalStatus): string {
  if (status === 'past') return 'Đã qua';
  if (status === 'present') return 'Đang sống';
  return 'Tương lai';
}

/* -------------------------------------------------------------------------- */
/* Bi-directional Life-Clock (HH:MM) <-> Age <-> Real-World Date Conversions  */
/* -------------------------------------------------------------------------- */

export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalIsoDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 12, 0, 0, 0);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function formatIsoDateVi(isoDate: string): string {
  const parsed = parseLocalIsoDate(isoDate);
  if (!parsed) return isoDate;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

export function getTodayIsoDate(): string {
  return toLocalIsoDate(new Date());
}

export function ageToClockMinutes(age: number, lifespan: number): number {
  const safeLifespan = Math.max(40, Math.min(120, lifespan));
  const clampedAge = Math.max(0, Math.min(safeLifespan, age));
  return Math.round((clampedAge / safeLifespan) * 1440);
}

export function clockMinutesToAge(clockMinutes: number, lifespan: number): number {
  const safeLifespan = Math.max(40, Math.min(120, lifespan));
  const clampedMinutes = Math.max(0, Math.min(1440, clockMinutes));
  // Keep enough precision that age -> clock minutes round-trips exactly.
  return Math.round((clampedMinutes / 1440) * safeLifespan * 10000) / 10000;
}

export type TimeSyncMode = 'journal' | 'plan';

/**
 * Allowed life-clock minute range for an item filed under `stage`.
 * Journal entries cannot be in the future; returns null when the stage has not started yet.
 */
export function getStageMinuteRange(
  stage: LifeStage,
  mode: TimeSyncMode,
  currentClockMinutes: number
): { min: number; max: number } | null {
  const min = stage.startHour * 60;
  const stageEnd = stage.endHour * 60 - (stage.endHour === 24 ? 0 : 1);
  const max = mode === 'journal' ? Math.min(stageEnd, currentClockMinutes) : stageEnd;
  return max < min ? null : { min, max };
}

/** Validate the submitted time against the current clock and stage. */
export function isStageTimeValid(
  stage: LifeStage,
  mode: TimeSyncMode,
  time: { clockMinutes: number; isoDate: string; ageMilestone: number },
  currentAge: number,
  lifespan: number
): boolean {
  const range = getStageMinuteRange(stage, mode, ageToClockMinutes(currentAge, lifespan));
  return range !== null &&
    Number.isFinite(time.ageMilestone) &&
    time.ageMilestone >= 0 && time.ageMilestone <= lifespan &&
    time.clockMinutes === ageToClockMinutes(time.ageMilestone, lifespan) &&
    time.clockMinutes >= range.min && time.clockMinutes <= range.max &&
    (mode !== 'journal' || (time.ageMilestone <= currentAge && time.isoDate <= getTodayIsoDate()));
}

/** "Now" when it falls inside the stage range, otherwise the middle of the allowed range. */
export function getDefaultStageMinutes(
  stage: LifeStage,
  mode: TimeSyncMode,
  currentClockMinutes: number
): number {
  const range = getStageMinuteRange(stage, mode, currentClockMinutes);
  if (!range) return Math.round(((stage.startHour + stage.endHour) / 2) * 60);
  if (currentClockMinutes >= range.min && currentClockMinutes <= range.max) {
    return currentClockMinutes;
  }
  return Math.round((range.min + range.max) / 2);
}

export function splitClockMinutes(clockMinutes: number): {
  hour: number;
  minute: number;
} {
  const clamped = Math.max(0, Math.min(1440, Math.round(clockMinutes)));
  if (clamped >= 1440) return { hour: 24, minute: 0 };
  return {
    hour: Math.floor(clamped / 60),
    minute: clamped % 60,
  };
}

export function formatClockMinutesHHMM(clockMinutes: number): string {
  const { hour, minute } = splitClockMinutes(clockMinutes);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function ageToRealIsoDate(
  targetAge: number,
  currentAge: number,
  referenceDate: Date = new Date()
): string {
  const noonRef = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0,
    0
  );
  const deltaYears = targetAge - currentAge;
  const result = new Date(noonRef.getTime() + deltaYears * REAL_MS_PER_YEAR);
  return toLocalIsoDate(result);
}

export function realIsoDateToAge(
  isoDate: string,
  currentAge: number,
  lifespan: number,
  referenceDate: Date = new Date()
): number | null {
  const target = parseLocalIsoDate(isoDate);
  if (!target) return null;
  const noonRef = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0,
    0
  );
  const deltaYears = (target.getTime() - noonRef.getTime()) / REAL_MS_PER_YEAR;
  const rawAge = currentAge + deltaYears;
  const clamped = Math.max(0, Math.min(lifespan, rawAge));
  return clamped;
}

export interface ClockMetrics {
  clampedAge: number;
  ratio: number;
  currentHourFloat: number;
  hours: number;
  minutes: number;
  secondsFloat: number;
  digitalHHMM: string;
  liveSecondsFormatted: string;
  stage: LifeStage;
  stageStartAge: number;
  stageEndAge: number;
  minutesPerYear: number;
  yearsPerHour: number;
  remHours: number;
  remMins: number;
  remYears: number;
  percentVal: number;
  realHoursPerClockSec: number;
  realMinsPerClockSec: number;
}

export function computeClockMetrics(age: number, lifespan: number): ClockMetrics {
  const safeLifespan = Math.max(40, Math.min(120, lifespan));
  const clampedAge = Math.max(0, Math.min(safeLifespan, age));
  const ratio = safeLifespan > 0 ? clampedAge / safeLifespan : 0;
  const totalClockSeconds = ratio * 86400;
  const currentHourFloat = ratio * 24;

  let hours = Math.floor(totalClockSeconds / 3600);
  let minutes = Math.floor((totalClockSeconds % 3600) / 60);
  let secondsFloat = totalClockSeconds % 60;

  if (ratio >= 1) {
    hours = 24;
    minutes = 0;
    secondsFloat = 0;
  }

  const digitalHHMM = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  const liveSecondsFormatted = secondsFloat.toFixed(4).padStart(7, '0');

  const stage = getStageByHour(currentHourFloat);
  const stageStartAge = (stage.startHour / 24) * safeLifespan;
  const stageEndAge = (stage.endHour / 24) * safeLifespan;

  const minutesPerYear = (24 * 60) / safeLifespan;
  const yearsPerHour = safeLifespan / 24;

  const remainingMinutesTotal = Math.max(0, Math.round((1 - ratio) * 24 * 60));
  const remHours = Math.floor(remainingMinutesTotal / 60);
  const remMins = remainingMinutesTotal % 60;
  const remYears = Math.max(0, safeLifespan - clampedAge);

  const percentVal = ratio * 100;

  const realSecPerClockSec = safeLifespan * 365.2425;
  const realHoursPerClockSec = Math.floor(realSecPerClockSec / 3600);
  const realMinsPerClockSec = Math.round((realSecPerClockSec % 3600) / 60);

  return {
    clampedAge,
    ratio,
    currentHourFloat,
    hours,
    minutes,
    secondsFloat,
    digitalHHMM,
    liveSecondsFormatted,
    stage,
    stageStartAge,
    stageEndAge,
    minutesPerYear,
    yearsPerHour,
    remHours,
    remMins,
    remYears,
    percentVal,
    realHoursPerClockSec,
    realMinsPerClockSec,
  };
}
