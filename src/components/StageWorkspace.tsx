import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  JournalEntry,
  PlanItem,
  resolveEntryDisplayTime,
  resolvePlanDisplayTime,
} from '../data/journalStore';
import {
  LIFE_STAGES,
  LifeStage,
  MOOD_OPTIONS,
  MoodId,
  PLAN_TAG_OPTIONS,
  PlanTagId,
  ageToClockMinutes,
  ageToRealIsoDate,
  clockMinutesToAge,
  formatViNumber,
  getDefaultStageMinutes,
  getMoodOption,
  isStageTimeValid,
  getPlanTagOption,
  getStageAgeBounds,
  getStageTemporalStatus,
  getTemporalStatusLabel,
  getTodayIsoDate,
} from '../data/lifeStages';
import { TimeSyncPicker } from './TimeSyncPicker';

interface StageWorkspaceProps {
  stage: LifeStage;
  currentAge: number;
  lifespan: number;
  entries: JournalEntry[];
  plans: PlanItem[];
  visionNote: string;
  onSelectStage: (stageId: number) => void;
  onClose: () => void;
  onAddEntry: (payload: {
    stageId: number;
    ageMilestone: number;
    eventDate: string;
    clockMinutes: number;
    mood: MoodId;
    promptUsed?: string;
    content: string;
  }) => void;
  onUpdateEntry: (
    id: string,
    payload: {
      ageMilestone: number;
      eventDate: string;
      clockMinutes: number;
      mood: MoodId;
      promptUsed?: string;
      content: string;
    }
  ) => void;
  onDeleteEntry: (id: string) => void;
  onAddPlan: (payload: {
    stageId: number;
    text: string;
    tag: PlanTagId;
    promptUsed?: string;
    targetAge: number;
    targetDate: string;
    clockMinutes: number;
  }) => void;
  onUpdatePlan: (
    id: string,
    payload: {
      text: string;
      tag: PlanTagId;
      promptUsed?: string;
      targetAge: number;
      targetDate: string;
      clockMinutes: number;
    }
  ) => void;
  onTogglePlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onChangeVision: (stageId: number, value: string) => void;
}

type WorkspaceTab = 'journal' | 'plan';

export const StageWorkspace: React.FC<StageWorkspaceProps> = ({
  stage,
  currentAge,
  lifespan,
  entries,
  plans,
  visionNote,
  onSelectStage,
  onClose,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onAddPlan,
  onUpdatePlan,
  onTogglePlan,
  onDeletePlan,
  onChangeVision,
}) => {
  const bounds = useMemo(() => getStageAgeBounds(stage, lifespan), [stage, lifespan]);
  const temporalStatus = useMemo(
    () => getStageTemporalStatus(stage, currentAge, lifespan),
    [stage, currentAge, lifespan]
  );

  // Default time: "now" if it falls inside this stage, otherwise the stage midpoint.
  const makeDefaultTimeState = (mode: 'journal' | 'plan') => {
    const nowMinutes = ageToClockMinutes(currentAge, lifespan);
    const minutes = getDefaultStageMinutes(stage, mode, nowMinutes);
    const isNow = minutes === nowMinutes;
    const age = isNow
      ? currentAge
      : clockMinutesToAge(minutes, lifespan);
    return {
      clockMinutes: minutes,
      isoDate: isNow ? getTodayIsoDate() : ageToRealIsoDate(age, currentAge),
      ageMilestone: age,
    };
  };
  const makeJournalTimeState = () => makeDefaultTimeState('journal');
  const makePlanTimeState = () => makeDefaultTimeState('plan');

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    temporalStatus === 'future' ? 'plan' : 'journal'
  );

  // Journal composer state (default time = current moment when adding)
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [journalTime, setJournalTime] = useState(makeJournalTimeState);
  const [mood, setMood] = useState<MoodId>('grateful');
  const [journalPrompt, setJournalPrompt] = useState<string | undefined>(undefined);
  const [content, setContent] = useState<string>('');
  const [journalError, setJournalError] = useState<string | null>(null);

  // Plan composer state (same intuitive prompt + tag + time flow as Journal)
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planTime, setPlanTime] = useState(makePlanTimeState);
  const [planTag, setPlanTag] = useState<PlanTagId>('career');
  const [planPrompt, setPlanPrompt] = useState<string | undefined>(undefined);
  const [planText, setPlanText] = useState<string>('');
  const [planError, setPlanError] = useState<string | null>(null);

  const journalTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const planTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const prevStageIdRef = useRef<number>(stage.id);

  // Reset contextual defaults ONLY when switching to a different stage
  useEffect(() => {
    if (prevStageIdRef.current === stage.id) return;
    prevStageIdRef.current = stage.id;

    setActiveTab(temporalStatus === 'future' ? 'plan' : 'journal');

    setEditingEntryId(null);
    setJournalTime(makeJournalTimeState());
    setJournalPrompt(undefined);
    setContent('');
    setJournalError(null);

    setEditingPlanId(null);
    setPlanTime(makePlanTimeState());
    setPlanPrompt(undefined);
    setPlanText('');
    setPlanError(null);
  }, [stage.id, temporalStatus]);

  const sortedEntries = useMemo(
    () =>
      [...entries].sort((a, b) => {
        const dateA = a.eventDate ?? '';
        const dateB = b.eventDate ?? '';
        if (dateA && dateB && dateA !== dateB) return dateA.localeCompare(dateB);
        return a.ageMilestone - b.ageMilestone;
      }),
    [entries]
  );

  const sortedPlans = useMemo(
    () =>
      [...plans].sort((a, b) => {
        const dateA = a.targetDate ?? '';
        const dateB = b.targetDate ?? '';
        if (dateA && dateB && dateA !== dateB) return dateA.localeCompare(dateB);
        return (a.targetAge ?? 0) - (b.targetAge ?? 0);
      }),
    [plans]
  );

  const completedPlansCount = useMemo(
    () => plans.filter((p) => p.completed).length,
    [plans]
  );

  const hasPrev = stage.id > 0;
  const hasNext = stage.id < LIFE_STAGES.length - 1;

  // Unified prompt selector for BOTH Journal and Plan (never merges prompt text into answer box)
  const activePrompt = activeTab === 'journal' ? journalPrompt : planPrompt;

  const handlePickPrompt = (prompt: string) => {
    if (activeTab === 'journal') {
      setJournalPrompt((prev) => (prev === prompt ? undefined : prompt));
      journalTextareaRef.current?.focus();
    } else {
      setPlanPrompt((prev) => (prev === prompt ? undefined : prompt));
      planTextareaRef.current?.focus();
    }
  };

  // Journal submit / edit
  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setJournalError('Hãy viết nội dung kỷ niệm trước khi lưu.');
      journalTextareaRef.current?.focus();
      return;
    }

    if (!isStageTimeValid(stage, 'journal', journalTime, currentAge, lifespan)) {
      setJournalError('Hãy chọn thời điểm thuộc giai đoạn này và không nằm trong tương lai.');
      return;
    }

    if (editingEntryId) {
      onUpdateEntry(editingEntryId, {
        ageMilestone: journalTime.ageMilestone,
        eventDate: journalTime.isoDate,
        clockMinutes: journalTime.clockMinutes,
        mood,
        promptUsed: journalPrompt,
        content: trimmed,
      });
      setEditingEntryId(null);
    } else {
      onAddEntry({
        stageId: stage.id,
        ageMilestone: journalTime.ageMilestone,
        eventDate: journalTime.isoDate,
        clockMinutes: journalTime.clockMinutes,
        mood,
        promptUsed: journalPrompt,
        content: trimmed,
      });
    }

    setContent('');
    setJournalError(null);
    setJournalPrompt(undefined);
    setJournalTime(makeJournalTimeState());
  };

  const handleStartEditEntry = (entry: JournalEntry) => {
    const resolved = resolveEntryDisplayTime(entry, currentAge, lifespan);
    setActiveTab('journal');
    setEditingEntryId(entry.id);
    setJournalTime({
      clockMinutes: resolved.clockMinutes,
      isoDate: resolved.eventDate,
      ageMilestone: entry.ageMilestone,
    });
    setMood(entry.mood);
    setJournalPrompt(entry.promptUsed);
    setContent(entry.content);
    setJournalError(null);
    window.setTimeout(() => journalTextareaRef.current?.focus(), 20);
  };

  const handleCancelEditEntry = () => {
    setEditingEntryId(null);
    setJournalTime(makeJournalTimeState());
    setJournalPrompt(undefined);
    setContent('');
    setJournalError(null);
  };

  // Plan submit / edit
  const handleSubmitPlan = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = planText.trim();
    if (!trimmed) {
      setPlanError('Hãy nhập câu trả lời hoặc nội dung mục tiêu trước khi lưu.');
      planTextareaRef.current?.focus();
      return;
    }

    if (!isStageTimeValid(stage, 'plan', planTime, currentAge, lifespan)) {
      setPlanError('Hãy chọn thời điểm thuộc giai đoạn này.');
      return;
    }

    if (editingPlanId) {
      onUpdatePlan(editingPlanId, {
        text: trimmed,
        tag: planTag,
        promptUsed: planPrompt,
        targetAge: planTime.ageMilestone,
        targetDate: planTime.isoDate,
        clockMinutes: planTime.clockMinutes,
      });
      setEditingPlanId(null);
    } else {
      onAddPlan({
        stageId: stage.id,
        text: trimmed,
        tag: planTag,
        promptUsed: planPrompt,
        targetAge: planTime.ageMilestone,
        targetDate: planTime.isoDate,
        clockMinutes: planTime.clockMinutes,
      });
    }

    setPlanText('');
    setPlanError(null);
    setPlanPrompt(undefined);
    setPlanTime(makePlanTimeState());
    planTextareaRef.current?.focus();
  };

  const handleStartEditPlan = (plan: PlanItem) => {
    const resolved = resolvePlanDisplayTime(plan, currentAge, lifespan);
    setActiveTab('plan');
    setEditingPlanId(plan.id);
    setPlanTime({
      clockMinutes: resolved.clockMinutes,
      isoDate: resolved.targetDate,
      ageMilestone: plan.targetAge ?? currentAge,
    });
    setPlanTag(plan.tag ?? 'career');
    setPlanPrompt(plan.promptUsed);
    setPlanText(plan.text);
    setPlanError(null);
    window.setTimeout(() => planTextareaRef.current?.focus(), 20);
  };

  const handleCancelEditPlan = () => {
    setEditingPlanId(null);
    setPlanTime(makePlanTimeState());
    setPlanPrompt(undefined);
    setPlanText('');
    setPlanError(null);
  };

  const statusToneText =
    temporalStatus === 'past'
      ? 'Chương đã đi qua'
      : temporalStatus === 'present'
      ? 'Chương bạn đang sống'
      : 'Chương tương lai';

  return (
    <section
      aria-label={`Không gian ghi chép cho ${stage.title}`}
      className="animate-panel-reveal w-full max-w-3xl mx-auto mt-8 bg-white rounded-3xl border border-stone-200/90 p-6 sm:p-8"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between gap-4 pb-6 border-b border-stone-100">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-2">
            <span
              className="font-mono font-semibold tabular-nums"
              style={{ color: stage.accent }}
            >
              {stage.timeLabel}
            </span>
            <span className="text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-zinc-600 tabular-nums">
              {formatViNumber(bounds.startAge, 1)} – {formatViNumber(bounds.endAge, 1)} tuổi
            </span>
            <span className="text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-zinc-500">{statusToneText}</span>
          </div>

          <h2 className="font-display text-2xl sm:text-[1.65rem] font-medium tracking-tight text-zinc-900 leading-snug">
            {stage.title}
          </h2>
          <p className="text-sm text-zinc-600 leading-relaxed mt-1.5 max-w-2xl">
            {stage.desc}
          </p>
        </div>

        {/* Stage Stepper + Collapse */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => hasPrev && onSelectStage(stage.id - 1)}
            aria-label="Giai đoạn trước"
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => hasNext && onSelectStage(stage.id + 1)}
            aria-label="Giai đoạn tiếp theo"
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Thu gọn khung ghi chép"
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mode Switcher: Nhật ký vs Kế hoạch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 border-b border-stone-100">
        <div
          className="inline-flex items-center gap-1 p-1 bg-stone-100/90 rounded-xl self-start"
          role="tablist"
          aria-label="Chọn chế độ ghi chép"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'journal'}
            disabled={temporalStatus === 'future' && entries.length === 0}
            title={
              temporalStatus === 'future' && entries.length === 0
                ? 'Chương này chưa bắt đầu — hãy dùng Kế hoạch'
                : undefined
            }
            onClick={() => setActiveTab('journal')}
            className={`disabled:opacity-40 disabled:pointer-events-none px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
              activeTab === 'journal'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            Nhật ký ({entries.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'plan'}
            onClick={() => setActiveTab('plan')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
              activeTab === 'plan'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            Kế hoạch ({plans.length})
          </button>
        </div>

        <p className="text-xs text-zinc-500">
          {activeTab === 'journal'
            ? 'Chọn câu hỏi gợi ý, gắn cảm xúc và điều chỉnh thời gian ký ức nếu cần.'
            : 'Chọn câu hỏi gợi ý, gắn nhóm mục tiêu và đặt thời điểm dự kiến.'}
        </p>
      </div>

      {/* Unified Tailored Reflection Prompts */}
      <div className="py-5 border-b border-stone-100">
        <p className="text-xs font-medium text-zinc-500 mb-3">
          Gợi ý câu hỏi chiêm nghiệm cho khung giờ {stage.timeLabel} — chạm để chọn trả lời
        </p>
        <div className="space-y-2">
          {stage.prompts.map((prompt) => {
            const isPicked = activePrompt === prompt;
            return (
              <button
                key={prompt}
                type="button"
                aria-pressed={isPicked}
                onClick={() => handlePickPrompt(prompt)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
                  isPicked
                    ? 'border-zinc-400 bg-stone-50 text-zinc-900 font-medium'
                    : 'border-stone-200/75 bg-white text-zinc-600 hover:border-stone-300 hover:bg-stone-50/60 hover:text-zinc-900'
                }`}
              >
                “{prompt}”
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================== */}
      {/* TAB 1: NHẬT KÝ KỶ NIỆM                                             */}
      {/* ================================================================== */}
      {activeTab === 'journal' && (
        <div className="pt-6">
          <form onSubmit={handleSubmitEntry} noValidate className="space-y-4">
            {/* Synchronized Life-Clock HH:MM <-> Real-World Date */}
            <TimeSyncPicker
              mode="journal"
              clockMinutes={journalTime.clockMinutes}
              isoDate={journalTime.isoDate}
              ageMilestone={journalTime.ageMilestone}
              currentAge={currentAge}
              lifespan={lifespan}
              stage={stage}
              onChange={setJournalTime}
            />

            {/* Emotion Tags */}
            <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Chọn cảm xúc">
              <span className="text-xs font-medium text-zinc-500 mr-1.5">
                Cảm xúc:
              </span>
              {MOOD_OPTIONS.map((item) => {
                const isSelected = mood === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setMood(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
                      isSelected
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-600 border-stone-200 hover:border-stone-300 hover:text-zinc-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {journalPrompt && (
              <div className="flex items-start justify-between gap-3 bg-stone-50 rounded-xl px-4 py-3 text-xs text-zinc-700">
                <p className="italic leading-relaxed">
                  Đang trả lời: “{journalPrompt}”
                </p>
                <button
                  type="button"
                  onClick={() => setJournalPrompt(undefined)}
                  aria-label="Bỏ câu hỏi gợi ý"
                  className="text-zinc-400 hover:text-zinc-700 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div>
              <label htmlFor="journalContent" className="sr-only">
                Nội dung nhật ký
              </label>
              <textarea
                ref={journalTextareaRef}
                id="journalContent"
                rows={4}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (journalError) setJournalError(null);
                }}
                placeholder={
                  journalPrompt
                    ? 'Nhập câu trả lời của bạn cho câu hỏi gợi ý phía trên...'
                    : temporalStatus === 'past'
                    ? 'Viết lại một kỷ niệm, bài học hoặc khoảnh khắc đáng nhớ trong giai đoạn này...'
                    : 'Hôm nay bạn đang trải qua điều gì đáng trân trọng hoặc suy ngẫm?'
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50/60 focus:bg-white focus:border-zinc-500 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-colors leading-relaxed resize-y"
              />
              {journalError && (
                <p role="alert" className="mt-1.5 text-xs text-red-600">
                  {journalError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              {editingEntryId && (
                <button
                  type="button"
                  onClick={handleCancelEditEntry}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Hủy chỉnh sửa
                </button>
              )}
              <button
                type="submit"
                className={`px-4 py-2.5 rounded-xl text-xs font-medium text-white transition-opacity cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
                  content.trim()
                    ? 'opacity-100 hover:opacity-90'
                    : 'opacity-70 hover:opacity-85'
                }`}
                style={{ backgroundColor: stage.accent }}
              >
                {editingEntryId ? 'Cập nhật kỷ niệm' : 'Lưu kỷ niệm'}
              </button>
            </div>
          </form>

          {/* Saved Memories List */}
          <div className="mt-8 pt-6 border-t border-stone-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-zinc-900">
                Kỷ niệm đã ghi ({sortedEntries.length})
              </h3>
              {sortedEntries.length > 0 && (
                <span className="text-xs text-zinc-400">
                  Sắp xếp theo dòng thời gian
                </span>
              )}
            </div>

            {sortedEntries.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                Chưa có kỷ niệm nào cho khung giờ này. Bạn có thể chọn một câu hỏi gợi ý phía trên để bắt đầu.
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {sortedEntries.map((entry) => {
                  const moodInfo = getMoodOption(entry.mood);
                  const timeInfo = resolveEntryDisplayTime(
                    entry,
                    currentAge,
                    lifespan
                  );

                  return (
                    <article key={entry.id} className="py-4 first:pt-1 last:pb-0">
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                            {timeInfo.clockHHMM}
                          </span>
                          <span className="text-zinc-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-medium text-zinc-700 tabular-nums">
                            {timeInfo.dateVi}
                          </span>
                          <span className="text-zinc-400 tabular-nums">
                            ({formatViNumber(entry.ageMilestone, 1)} tuổi)
                          </span>
                          <span className="text-zinc-300" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className="font-medium"
                            style={{ color: moodInfo.color }}
                          >
                            {moodInfo.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditEntry(entry)}
                            aria-label="Chỉnh sửa kỷ niệm"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label="Xóa kỷ niệm"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {entry.promptUsed && (
                        <p className="text-xs italic text-zinc-500 mb-1.5">
                          “{entry.promptUsed}”
                        </p>
                      )}

                      <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">
                        {entry.content}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 2: KẾ HOẠCH & CHECKLIST MỤC TIÊU (UNIFIED FLOW)               */}
      {/* ================================================================== */}
      {activeTab === 'plan' && (
        <div className="pt-6 space-y-8">
          <form onSubmit={handleSubmitPlan} noValidate className="space-y-4">
            {/* Synchronized Life-Clock HH:MM <-> Real-World Date */}
            <TimeSyncPicker
              mode="plan"
              clockMinutes={planTime.clockMinutes}
              isoDate={planTime.isoDate}
              ageMilestone={planTime.ageMilestone}
              currentAge={currentAge}
              lifespan={lifespan}
              stage={stage}
              onChange={setPlanTime}
            />

            {/* Plan Focus Tags (parallel to Journal Moods) */}
            <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Chọn nhóm kế hoạch">
              <span className="text-xs font-medium text-zinc-500 mr-1.5">
                Lĩnh vực:
              </span>
              {PLAN_TAG_OPTIONS.map((item) => {
                const isSelected = planTag === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setPlanTag(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
                      isSelected
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-600 border-stone-200 hover:border-stone-300 hover:text-zinc-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Selected Prompt Quote (detached from answer box, identical to Journal) */}
            {planPrompt && (
              <div className="flex items-start justify-between gap-3 bg-stone-50 rounded-xl px-4 py-3 text-xs text-zinc-700">
                <p className="italic leading-relaxed">
                  Đang trả lời: “{planPrompt}”
                </p>
                <button
                  type="button"
                  onClick={() => setPlanPrompt(undefined)}
                  aria-label="Bỏ câu hỏi gợi ý"
                  className="text-zinc-400 hover:text-zinc-700 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div>
              <label htmlFor="planGoalInput" className="sr-only">
                Nội dung kế hoạch hoặc mục tiêu
              </label>
              <textarea
                ref={planTextareaRef}
                id="planGoalInput"
                rows={3}
                value={planText}
                onChange={(e) => {
                  setPlanText(e.target.value);
                  if (planError) setPlanError(null);
                }}
                placeholder={
                  planPrompt
                    ? 'Nhập câu trả lời hoặc mục tiêu cụ thể của bạn cho câu hỏi phía trên...'
                    : 'Viết mục tiêu, dự định hoặc trải nghiệm bạn muốn thực hiện...'
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50/60 focus:bg-white focus:border-zinc-500 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-colors leading-relaxed resize-y"
              />
              {planError && (
                <p role="alert" className="mt-1.5 text-xs text-red-600">
                  {planError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              {editingPlanId && (
                <button
                  type="button"
                  onClick={handleCancelEditPlan}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Hủy chỉnh sửa
                </button>
              )}
              <button
                type="submit"
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium text-white transition-opacity cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
                  planText.trim()
                    ? 'opacity-100 hover:opacity-90'
                    : 'opacity-70 hover:opacity-85'
                }`}
                style={{ backgroundColor: stage.accent }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{editingPlanId ? 'Cập nhật mục tiêu' : 'Thêm mục tiêu'}</span>
              </button>
            </div>
          </form>

          {/* Checklist Progress & Saved Plans */}
          <div className="pt-6 border-t border-stone-100">
            {sortedPlans.length > 0 && (
              <div className="mb-5">
                <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                  <span className="font-semibold text-zinc-900">
                    Kế hoạch đã đặt ({getTemporalStatusLabel(temporalStatus)})
                  </span>
                  <span className="tabular-nums">
                    Hoàn thành {completedPlansCount} / {sortedPlans.length}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${sortedPlans.length > 0 ? completedPlansCount / sortedPlans.length : 0})`,
                      backgroundColor: stage.accent,
                    }}
                  />
                </div>
              </div>
            )}

            {sortedPlans.length === 0 ? (
              <p className="text-sm text-zinc-500 py-5 text-center">
                Chưa có mục tiêu nào cho khung giờ {stage.timeLabel}. Hãy chọn một câu hỏi gợi ý hoặc viết điều đầu tiên bạn muốn thực hiện.
              </p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {sortedPlans.map((plan) => {
                  const tagInfo = getPlanTagOption(plan.tag);
                  const timeInfo = resolvePlanDisplayTime(
                    plan,
                    currentAge,
                    lifespan
                  );

                  return (
                    <li key={plan.id} className="py-4 first:pt-1 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onTogglePlan(plan.id)}
                            aria-pressed={plan.completed}
                            aria-label={
                              plan.completed
                                ? 'Đánh dấu chưa hoàn thành'
                                : 'Đánh dấu đã hoàn thành'
                            }
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              plan.completed
                                ? 'border-transparent text-white'
                                : 'border-stone-300 bg-white hover:border-zinc-500'
                            }`}
                            style={
                              plan.completed
                                ? { backgroundColor: stage.accent }
                                : undefined
                            }
                          >
                            {plan.completed && (
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            {/* Unboxed Metadata Row */}
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mb-1.5">
                              <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                                {timeInfo.clockHHMM}
                              </span>
                              <span className="text-zinc-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-medium text-zinc-700 tabular-nums">
                                {timeInfo.dateVi}
                              </span>
                              {plan.targetAge !== undefined && (
                                <span className="text-zinc-400 tabular-nums">
                                  ({formatViNumber(plan.targetAge, 1)} tuổi)
                                </span>
                              )}
                              <span className="text-zinc-300" aria-hidden="true">
                                ·
                              </span>
                              <span
                                className="font-medium"
                                style={{ color: tagInfo.color }}
                              >
                                {tagInfo.label}
                              </span>
                            </div>

                            {plan.promptUsed && (
                              <p className="text-xs italic text-zinc-500 mb-1">
                                “{plan.promptUsed}”
                              </p>
                            )}

                            <p
                              className={`text-sm leading-relaxed whitespace-pre-wrap ${
                                plan.completed
                                  ? 'line-through text-zinc-400'
                                  : 'text-zinc-800'
                              }`}
                            >
                              {plan.text}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditPlan(plan)}
                            aria-label="Chỉnh sửa mục tiêu"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePlan(plan.id)}
                            aria-label="Xóa mục tiêu"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Stage Vision Note (Auto-saved) */}
          <div className="pt-6 border-t border-stone-100">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <label
                htmlFor="stageVisionTextarea"
                className="text-xs font-semibold text-zinc-700"
              >
                Ghi chú tầm nhìn chung cho giai đoạn này
              </label>
              <span className="text-xs text-zinc-400">Tự động lưu</span>
            </div>
            <textarea
              id="stageVisionTextarea"
              rows={3}
              value={visionNote}
              onChange={(e) => onChangeVision(stage.id, e.target.value)}
              placeholder="Bức tranh cuộc sống, sức khỏe, gia đình hoặc công việc bạn mong thấy trong khung giờ này..."
              className="w-full rounded-2xl border border-stone-200 bg-stone-50/60 focus:bg-white focus:border-zinc-500 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-colors leading-relaxed resize-y"
            />
          </div>
        </div>
      )}
    </section>
  );
};
