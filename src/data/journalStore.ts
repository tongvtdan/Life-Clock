import {
  LIFE_STAGES,
  LifespanMode,
  MoodId,
  formatViNumber,
  getMoodOption,
  getStageAgeBounds,
  getStageTemporalStatus,
  getTemporalStatusLabel,
} from './lifeStages';

export interface JournalEntry {
  id: string;
  stageId: number;
  ageMilestone: number;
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
  targetAge?: number;
  completed: boolean;
  createdAt: string;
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
const JOURNAL_STORAGE_KEY = 'life-clock-24h-journal-v1';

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

export function loadJournalData(): LifeJournalData {
  const empty: LifeJournalData = {
    entries: [],
    plans: [],
    stageVisions: {},
  };
  try {
    const raw = window.localStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LifeJournalData>;
    return {
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      plans: Array.isArray(parsed.plans) ? parsed.plans : [],
      stageVisions:
        parsed.stageVisions && typeof parsed.stageVisions === 'object'
          ? parsed.stageVisions
          : {},
    };
  } catch {
    return empty;
  }
}

export function saveJournalData(data: LifeJournalData): void {
  try {
    window.localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage restrictions
  }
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

export function parseBackupJson(rawText: string): {
  prefs?: SavedPrefs;
  journal: LifeJournalData;
} {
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
          const text = String(item.text ?? '').trim();
          return {
            id: typeof item.id === 'string' && item.id ? item.id : createId(),
            stageId: safeStageId,
            text,
            targetAge:
              targetAgeNum !== undefined && Number.isFinite(targetAgeNum)
                ? Math.max(0, Math.min(120, targetAgeNum))
                : undefined,
            completed: Boolean(item.completed),
            createdAt:
              typeof item.createdAt === 'string'
                ? item.createdAt
                : new Date().toISOString(),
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

  return {
    prefs: parsedPrefs,
    journal: {
      entries: sanitizedEntries,
      plans: sanitizedPlans,
      stageVisions: sanitizedVisions,
    },
  };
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

  LIFE_STAGES.forEach((stage) => {
    const { startAge, endAge } = getStageAgeBounds(stage, prefs.lifespan);
    const status = getStageTemporalStatus(stage, prefs.age, prefs.lifespan);
    const stageEntries = journal.entries
      .filter((e) => e.stageId === stage.id)
      .sort((a, b) => a.ageMilestone - b.ageMilestone);
    const stagePlans = journal.plans.filter((p) => p.stageId === stage.id);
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
        lines.push(`- **${formatViNumber(entry.ageMilestone, 1)} tuổi** · *${mood.label}*`);
        if (entry.promptUsed) {
          lines.push(`  > ${entry.promptUsed}`);
        }
        lines.push(`  ${entry.content.replace(/\n/g, '\n  ')}`);
        lines.push('');
      });
    }

    if (stagePlans.length > 0) {
      lines.push('### Kế hoạch & Mục tiêu');
      lines.push('');
      stagePlans.forEach((plan) => {
        const check = plan.completed ? 'x' : ' ';
        const ageNote =
          plan.targetAge !== undefined
            ? ` *(mục tiêu ${formatViNumber(plan.targetAge, 1)} tuổi)*`
            : '';
        lines.push(`- [${check}] ${plan.text}${ageNote}`);
      });
      lines.push('');
    }

    if (vision) {
      lines.push('### Ghi chú tầm nhìn');
      lines.push('');
      lines.push(vision);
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
