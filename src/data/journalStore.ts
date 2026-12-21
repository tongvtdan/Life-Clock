import {
  LIFE_STAGES,
  LifespanMode,
  MoodId,
  PlanTagId,
  ageToClockMinutes,
  ageToRealIsoDate,
  formatClockMinutesHHMM,
  formatIsoDateVi,
  formatViNumber,
  getMoodOption,
  getStageByHour,
  getPlanTagOption,
  getStageAgeBounds,
  getStageTemporalStatus,
  getTemporalStatusLabel,
  getTodayIsoDate,
} from './lifeStages';

export interface JournalEntry {
  id: string;
  stageId: number;
  ageMilestone: number;
  eventDate?: string; // YYYY-MM-DD real-world calendar date
  clockMinutes?: number; // 0..1440 on the 24-hour life clock
  mood: MoodId;
  promptUsed?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlanItem {
  id: string;
  stageId: number;
  text: string;
  tag?: PlanTagId;
  promptUsed?: string;
  targetAge?: number;
  targetDate?: string; // YYYY-MM-DD real-world calendar date
  clockMinutes?: number; // 0..1440 on the 24-hour life clock
  completed: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SavedPrefs {
  age: number;
  lifespan: number;
  lifespanMode: LifespanMode;
  customLifespan: number;
}

export interface LifeJournalData {
  entries: JournalEntry[];
  plans: PlanItem[];
  stageVisions: Record<number, string>;
}

const PREFS_STORAGE_KEY = 'life-clock-24h-prefs-v1';
export const JOURNAL_STORAGE_KEY = 'life-clock-24h-journal-v1';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadPrefs(): SavedPrefs {
  const defaults: SavedPrefs = {
    age: 35,
    lifespan: 60,
    lifespanMode: '60',
    customLifespan: 75,
  };
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    const lifespanMode: LifespanMode =
      parsed.lifespanMode === '60' ||
      parsed.lifespanMode === '80' ||
      parsed.lifespanMode === 'custom'
        ? parsed.lifespanMode
        : '60';
    const customLifespan =
      typeof parsed.customLifespan === 'number' && Number.isFinite(parsed.customLifespan)
        ? Math.max(40, Math.min(120, Math.round(parsed.customLifespan)))
        : 75;
    const lifespan =
      lifespanMode === '60' ? 60 : lifespanMode === '80' ? 80 : customLifespan;
    const age =
      typeof parsed.age === 'number' && Number.isFinite(parsed.age)
        ? Math.max(0, Math.min(lifespan, parsed.age))
        : Math.min(35, lifespan);

    return { age, lifespan, lifespanMode, customLifespan };
  } catch {
    return defaults;
  }
}

export function savePrefs(prefs: SavedPrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore private mode / quota issues
  }
}

/** Read the persisted snapshot without hiding errors from writers. */
export function readJournalData(): LifeJournalData {
  const raw = window.localStorage.getItem(JOURNAL_STORAGE_KEY);
  return raw ? parseBackupJson(raw).journal : { entries: [], plans: [], stageVisions: {} };
}

export function loadJournalData(): LifeJournalData {
  try {
    return readJournalData();
  } catch {
    return { entries: [], plans: [], stageVisions: {} };
  }
}

/** Returns false when the browser refused the write (quota, private mode...). */
export function saveJournalData(data: LifeJournalData): boolean {
  try {
    window.localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Serialize read-modify-write operations across tabs on the same origin. */
export async function withJournalLock<T>(commit: () => T): Promise<T> {
  if (navigator.locks) return navigator.locks.request(JOURNAL_STORAGE_KEY, commit);

  // Web Locks require a secure context. An IndexedDB write transaction also
  // provides an origin-wide exclusive lock, including on HTTP origins.
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('life-clock-journal-lock', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('lock');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('lock', 'readwrite');
      let result: T;
      const request = transaction.objectStore('lock').get('journal');
      request.onsuccess = () => {
        try {
          result = commit();
        } catch (error) {
          transaction.abort();
          reject(error);
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

/** Derive timed items' stages from the same clock minute used by the UI. */
export function journalForLifespan(journal: LifeJournalData, lifespan: number): LifeJournalData {
  const stageForAge = (age: number) => getStageByHour(ageToClockMinutes(age, lifespan) / 60).id;
  return {
    ...journal,
    entries: journal.entries.map((entry) => ({ ...entry, stageId: stageForAge(entry.ageMilestone) })),
    plans: journal.plans.map((plan) => plan.targetAge === undefined
      ? plan
      : { ...plan, stageId: stageForAge(plan.targetAge) }),
  };
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  prefs: SavedPrefs;
  journal: LifeJournalData;
}

export function exportBackupJson(prefs: SavedPrefs, journal: LifeJournalData): string {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    prefs,
    journal,
  };
  return JSON.stringify(payload, null, 2);
}

const VALID_MOODS: MoodId[] = [
  'grateful',
  'proud',
  'peaceful',
  'reflective',
  'excited',
  'growth',
];

const VALID_PLAN_TAGS: PlanTagId[] = [
  'career',
  'finance',
  'family',
  'health',
  'experience',
  'meaning',
];

function sanitizeIsoDate(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  return /^\d{4}-\d{2}-\d{2}$/.test(val.trim()) ? val.trim() : undefined;
}

function sanitizeClockMinutes(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(0, Math.min(1440, Math.round(val)));
}

export interface ParsedBackup {
  prefs?: SavedPrefs;
  journal: LifeJournalData;
}

export function parseBackupJson(rawText: string): ParsedBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Tệp không phải định dạng JSON hợp lệ.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Cấu trúc tệp sao lưu không hợp lệ.');
  }

  const obj = parsed as Record<string, unknown>;
  const journalObj = (obj.journal && typeof obj.journal === 'object'
    ? obj.journal
    : obj) as Record<string, unknown>;

  if (!Array.isArray(journalObj.entries) && !Array.isArray(journalObj.plans)) {
    throw new Error('Không tìm thấy dữ liệu nhật ký hoặc kế hoạch trong tệp này.');
  }

  const sanitizedEntries: JournalEntry[] = Array.isArray(journalObj.entries)
    ? journalObj.entries
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === 'object'
        )
        .map((item) => {
          const stageId = Number(item.stageId);
          const safeStageId =
            Number.isInteger(stageId) && stageId >= 0 && stageId < LIFE_STAGES.length
              ? stageId
              : 0;
          const ageMilestone = Number(item.ageMilestone);
          const moodRaw = String(item.mood) as MoodId;
          const safeMood: MoodId = VALID_MOODS.includes(moodRaw) ? moodRaw : 'grateful';
          const content = String(item.content ?? '').trim();
          const now = new Date().toISOString();
          return {
            id: typeof item.id === 'string' && item.id ? item.id : createId(),
            stageId: safeStageId,
            ageMilestone: Number.isFinite(ageMilestone)
              ? Math.max(0, Math.min(120, ageMilestone))
              : 0,
            eventDate: sanitizeIsoDate(item.eventDate),
            clockMinutes: sanitizeClockMinutes(item.clockMinutes),
            mood: safeMood,
            promptUsed:
              typeof item.promptUsed === 'string' && item.promptUsed.trim()
                ? item.promptUsed.trim()
                : undefined,
            content,
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
            updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
          };
        })
        .filter((entry) => entry.content.length > 0)
    : [];

  const sanitizedPlans: PlanItem[] = Array.isArray(journalObj.plans)
    ? journalObj.plans
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === 'object'
        )
        .map((item) => {
          const stageId = Number(item.stageId);
          const safeStageId =
            Number.isInteger(stageId) && stageId >= 0 && stageId < LIFE_STAGES.length
              ? stageId
              : 0;
          const targetAgeNum =
            item.targetAge !== undefined && item.targetAge !== null
              ? Number(item.targetAge)
              : undefined;
          const tagRaw = String(item.tag ?? '') as PlanTagId;
          const safeTag: PlanTagId | undefined = VALID_PLAN_TAGS.includes(tagRaw)
            ? tagRaw
            : undefined;
          const text = String(item.text ?? '').trim();
          const now = new Date().toISOString();
          return {
            id: typeof item.id === 'string' && item.id ? item.id : createId(),
            stageId: safeStageId,
            text,
            tag: safeTag,
            promptUsed:
              typeof item.promptUsed === 'string' && item.promptUsed.trim()
                ? item.promptUsed.trim()
                : undefined,
            targetAge:
              targetAgeNum !== undefined && Number.isFinite(targetAgeNum)
                ? Math.max(0, Math.min(120, targetAgeNum))
                : undefined,
            targetDate: sanitizeIsoDate(item.targetDate),
            clockMinutes: sanitizeClockMinutes(item.clockMinutes),
            completed: Boolean(item.completed),
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
            updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
          };
        })
        .filter((plan) => plan.text.length > 0)
    : [];

  const sanitizedVisions: Record<number, string> = {};
  if (journalObj.stageVisions && typeof journalObj.stageVisions === 'object') {
    Object.entries(journalObj.stageVisions as Record<string, unknown>).forEach(
      ([k, v]) => {
        const idx = Number(k);
        if (
          Number.isInteger(idx) &&
          idx >= 0 &&
          idx < LIFE_STAGES.length &&
          typeof v === 'string' &&
          v.trim()
        ) {
          sanitizedVisions[idx] = v;
        }
      }
    );
  }

  let parsedPrefs: SavedPrefs | undefined;
  if (obj.prefs && typeof obj.prefs === 'object') {
    const p = obj.prefs as Record<string, unknown>;
    const lifespanMode: LifespanMode =
      p.lifespanMode === '60' || p.lifespanMode === '80' || p.lifespanMode === 'custom'
        ? p.lifespanMode
        : '60';
    const customLifespan =
      typeof p.customLifespan === 'number' && Number.isFinite(p.customLifespan)
        ? Math.max(40, Math.min(120, Math.round(p.customLifespan)))
        : 75;
    const lifespan =
      lifespanMode === '60' ? 60 : lifespanMode === '80' ? 80 : customLifespan;
    const age =
      typeof p.age === 'number' && Number.isFinite(p.age)
        ? Math.max(0, Math.min(lifespan, p.age))
        : Math.min(35, lifespan);
    parsedPrefs = { age, lifespan, lifespanMode, customLifespan };
  }

  const seenIds = new Set<string>();
  const uniqueId = <T extends { id: string }>(item: T): T => {
    if (seenIds.has(item.id)) item = { ...item, id: createId() };
    seenIds.add(item.id);
    return item;
  };

  return {
    prefs: parsedPrefs,
    journal: {
      entries: sanitizedEntries.map(uniqueId),
      plans: sanitizedPlans.map(uniqueId),
      stageVisions: sanitizedVisions,
    },
  };
}

export function resolveEntryDisplayTime(
  entry: JournalEntry,
  currentAge: number,
  lifespan: number
) {
  // Age is the source of truth: derive the clock time so it stays correct when the lifespan changes.
  const clockMinutes = ageToClockMinutes(entry.ageMilestone, lifespan);
  const eventDate =
    entry.eventDate ?? ageToRealIsoDate(entry.ageMilestone, currentAge);
  return {
    clockHHMM: formatClockMinutesHHMM(clockMinutes),
    dateVi: formatIsoDateVi(eventDate),
    eventDate,
    clockMinutes,
  };
}

export function resolvePlanDisplayTime(
  plan: PlanItem,
  currentAge: number,
  lifespan: number
) {
  const ageVal = plan.targetAge ?? currentAge;
  const clockMinutes = ageToClockMinutes(ageVal, lifespan);
  const targetDate =
    plan.targetDate ??
    (plan.targetAge !== undefined
      ? ageToRealIsoDate(plan.targetAge, currentAge)
      : getTodayIsoDate());
  return {
    clockHHMM: formatClockMinutesHHMM(clockMinutes),
    dateVi: formatIsoDateVi(targetDate),
    targetDate,
    clockMinutes,
  };
}

/** Keep user text from being parsed as headings / rules in the exported Markdown. */
function escapeMarkdownBlock(text: string): string {
  return text
    .replace(/^(\s*)(#{1,6}(?:\s|$))/gm, '$1\\$2')
    .replace(/^(\s*)([-*_]{3,}\s*)$/gm, '$1\\$2');
}

function indentMarkdown(text: string, spaces = 2): string {
  const pad = ' '.repeat(spaces);
  return escapeMarkdownBlock(text)
    .split('\n')
    .map((line) => (line.trim() ? pad + line : ''))
    .join('\n');
}

export function exportJournalToMarkdown(
  prefs: SavedPrefs,
  journal: LifeJournalData
): string {
  const dateStr = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const lines: string[] = [
    '# Nhật Ký & Kế Hoạch — Đồng Hồ Cuộc Đời 24 Giờ',
    '',
    `- **Tuổi hiện tại:** ${formatViNumber(prefs.age, 1)} tuổi`,
    `- **Mốc tuổi thọ kỳ vọng:** ${prefs.lifespan} năm`,
    `- **Ngày xuất bản lưu:** ${dateStr}`,
    '',
    '---',
    '',
  ];

  journal = journalForLifespan(journal, prefs.lifespan);
  LIFE_STAGES.forEach((stage) => {
    const { startAge, endAge } = getStageAgeBounds(stage, prefs.lifespan);
    const status = getStageTemporalStatus(stage, prefs.age, prefs.lifespan);
    const stageEntries = journal.entries
      .filter((e) => e.stageId === stage.id)
      .sort((a, b) => a.ageMilestone - b.ageMilestone);
    const stagePlans = journal.plans
      .filter((p) => p.stageId === stage.id)
      .sort((a, b) => (a.targetAge ?? 0) - (b.targetAge ?? 0));
    const vision = (journal.stageVisions[stage.id] ?? '').trim();

    if (stageEntries.length === 0 && stagePlans.length === 0 && !vision) {
      return;
    }

    lines.push(
      `## ${stage.timeLabel} · ${stage.title} (${formatViNumber(startAge, 1)} – ${formatViNumber(endAge, 1)} tuổi · ${getTemporalStatusLabel(status)})`
    );
    lines.push('');

    if (stageEntries.length > 0) {
      lines.push('### Nhật ký kỷ niệm');
      lines.push('');
      stageEntries.forEach((entry) => {
        const mood = getMoodOption(entry.mood);
        const timeInfo = resolveEntryDisplayTime(entry, prefs.age, prefs.lifespan);
        lines.push(
          `- **${timeInfo.clockHHMM}** · ${timeInfo.dateVi} (${formatViNumber(entry.ageMilestone, 1)} tuổi) · *${mood.label}*`
        );
        if (entry.promptUsed) {
          lines.push(`  > ${entry.promptUsed}`);
        }
        lines.push(indentMarkdown(entry.content));
        lines.push('');
      });
    }

    if (stagePlans.length > 0) {
      lines.push('### Kế hoạch & Mục tiêu');
      lines.push('');
      stagePlans.forEach((plan) => {
        const check = plan.completed ? 'x' : ' ';
        const tag = getPlanTagOption(plan.tag);
        const timeInfo = resolvePlanDisplayTime(plan, prefs.age, prefs.lifespan);
        const ageLabel =
          plan.targetAge !== undefined
            ? ` (${formatViNumber(plan.targetAge, 1)} tuổi)`
            : '';
        lines.push(
          `- [${check}] **${timeInfo.clockHHMM}** · ${timeInfo.dateVi}${ageLabel} · *${tag.label}*`
        );
        if (plan.promptUsed) {
          lines.push(`  > ${plan.promptUsed}`);
        }
        lines.push(indentMarkdown(plan.text));
        lines.push('');
      });
    }

    if (vision) {
      lines.push('### Ghi chú tầm nhìn');
      lines.push('');
      lines.push(escapeMarkdownBlock(vision));
      lines.push('');
    }

    lines.push('---');
    lines.push('');
  });

  if (
    journal.entries.length === 0 &&
    journal.plans.length === 0 &&
    Object.values(journal.stageVisions).every((v) => !v?.trim())
  ) {
    lines.push('*Chưa có kỷ niệm hoặc kế hoạch nào được ghi lại.*');
  }

  return lines.join('\n');
}

export function triggerTextDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
