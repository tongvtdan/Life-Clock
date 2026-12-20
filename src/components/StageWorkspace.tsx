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
import { JournalEntry, PlanItem } from '../data/journalStore';
import {
  LIFE_STAGES,
  LifeStage,
  MOOD_OPTIONS,
  MoodId,
  formatViNumber,
  getMoodOption,
  getStageAgeBounds,
  getStageTemporalStatus,
  getTemporalStatusLabel,
} from '../data/lifeStages';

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
    mood: MoodId;
    promptUsed?: string;
    content: string;
  }) => void;
  onUpdateEntry: (
    id: string,
    payload: {
      ageMilestone: number;
      mood: MoodId;
      promptUsed?: string;
      content: string;
    }
  ) => void;
  onDeleteEntry: (id: string) => void;
  onAddPlan: (payload: {
    stageId: number;
    text: string;
    targetAge?: number;
  }) => void;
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
  onTogglePlan,
  onDeletePlan,
  onChangeVision,
}) => {
  const bounds = useMemo(() => getStageAgeBounds(stage, lifespan), [stage, lifespan]);
  const temporalStatus = useMemo(
    () => getStageTemporalStatus(stage, currentAge, lifespan),
    [stage, currentAge, lifespan]
  );

  const defaultTab: WorkspaceTab = temporalStatus === 'future' ? 'plan' : 'journal';
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(defaultTab);

  // Journal composer state
  const defaultAgeMilestone = useMemo(() => {
    if (temporalStatus === 'present') {
      return Math.round(currentAge * 10) / 10;
    }
    const mid = (bounds.startAge + bounds.endAge) / 2;
    return Math.round(mid * 10) / 10;
  }, [temporalStatus, currentAge, bounds]);

  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [ageDraft, setAgeDraft] = useState<string>(String(defaultAgeMilestone));
  const [mood, setMood] = useState<MoodId>('grateful');
  const [selectedPrompt, setSelectedPrompt] = useState<string | undefined>(undefined);
  const [content, setContent] = useState<string>('');

  // Plan composer state
  const [planText, setPlanText] = useState<string>('');
  const [planAgeDraft, setPlanAgeDraft] = useState<string>('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const visionRef = useRef<HTMLTextAreaElement | null>(null);

  // Reset contextual defaults when switching stages
  useEffect(() => {
    setActiveTab(temporalStatus === 'future' ? 'plan' : 'journal');
    setEditingEntryId(null);
    setAgeDraft(String(defaultAgeMilestone));
    setSelectedPrompt(undefined);
    setContent('');
    setPlanText('');
    setPlanAgeDraft('');
  }, [stage.id, temporalStatus, defaultAgeMilestone]);

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => a.ageMilestone - b.ageMilestone),
    [entries]
  );

  const completedPlansCount = useMemo(
    () => plans.filter((p) => p.completed).length,
    [plans]
  );

  const hasPrev = stage.id > 0;
  const hasNext = stage.id < LIFE_STAGES.length - 1;

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    const parsedAge = parseFloat(ageDraft);
    const safeAge = Number.isFinite(parsedAge)
      ? Math.max(0, Math.min(lifespan, Math.round(parsedAge * 10) / 10))
      : defaultAgeMilestone;

    if (editingEntryId) {
      onUpdateEntry(editingEntryId, {
        ageMilestone: safeAge,
        mood,
        promptUsed: selectedPrompt,
        content: trimmed,
      });
      setEditingEntryId(null);
    } else {
      onAddEntry({
        stageId: stage.id,
        ageMilestone: safeAge,
        mood,
        promptUsed: selectedPrompt,
        content: trimmed,
      });
    }

    setContent('');
    setSelectedPrompt(undefined);
  };

  const handleStartEditEntry = (entry: JournalEntry) => {
    setActiveTab('journal');
    setEditingEntryId(entry.id);
    setAgeDraft(String(entry.ageMilestone));
    setMood(entry.mood);
    setSelectedPrompt(entry.promptUsed);
    setContent(entry.content);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const handleCancelEdit = () => {
    setEditingEntryId(null);
    setAgeDraft(String(defaultAgeMilestone));
    setSelectedPrompt(undefined);
    setContent('');
  };

  const handlePickPrompt = (prompt: string) => {
    if (activeTab === 'journal') {
      setSelectedPrompt((prev) => (prev === prompt ? undefined : prompt));
      textareaRef.current?.focus();
    } else {
      const nextVision = visionNote.trim()
        ? `${visionNote.trim()}\n\n${prompt}\n`
        : `${prompt}\n`;
      onChangeVision(stage.id, nextVision);
      visionRef.current?.focus();
    }
  };

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = planText.trim();
    if (!trimmed) return;

    const parsedTarget = parseFloat(planAgeDraft);
    const safeTarget =
      planAgeDraft.trim() !== '' && Number.isFinite(parsedTarget)
        ? Math.max(0, Math.min(lifespan, Math.round(parsedTarget * 10) / 10))
        : undefined;

    onAddPlan({
      stageId: stage.id,
      text: trimmed,
      targetAge: safeTarget,
    });
    setPlanText('');
    setPlanAgeDraft('');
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
            <span className="font-medium text-zinc-500">
              {statusToneText}
            </span>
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

      {/* Mode Switcher: Nhật ký (Past/Present) vs Kế hoạch (Future/Present) */}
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
            onClick={() => setActiveTab('journal')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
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
            ? temporalStatus === 'future'
              ? 'Viết một lá thư gửi bản thân hoặc lưu điều bạn mong nhớ ở chương này.'
              : 'Lưu giữ kỷ niệm đáng nhớ gắn với mốc tuổi và cảm xúc thật của bạn.'
            : 'Liệt kê các mục tiêu cụ thể và đánh dấu khi bạn hoàn thành.'}
        </p>
      </div>

      {/* Tailored Reflection Prompts */}
      <div className="py-5 border-b border-stone-100">
        <p className="text-xs font-medium text-zinc-500 mb-3">
          Gợi ý câu hỏi chiêm nghiệm cho khung giờ {stage.timeLabel}
        </p>
        <div className="space-y-2">
          {stage.prompts.map((prompt) => {
            const isPicked = activeTab === 'journal' && selectedPrompt === prompt;
            return (
              <button
                key={prompt}
                type="button"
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

      {/* TAB 1: JOURNAL (NHẬT KÝ KỶ NIỆM) */}
      {activeTab === 'journal' && (
        <div className="pt-6">
          <form onSubmit={handleSubmitEntry} className="space-y-4">
            {/* Age Milestone + Mood Selection */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="journalAgeInput"
                  className="text-xs font-medium text-zinc-600 whitespace-nowrap"
                >
                  Mốc tuổi
                </label>
                <div className="flex items-center gap-1.5 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 focus-within:border-zinc-500 focus-within:bg-white transition-colors">
                  <input
                    id="journalAgeInput"
                    type="number"
                    min={0}
                    max={lifespan}
                    step={0.5}
                    value={ageDraft}
                    onChange={(e) => setAgeDraft(e.target.value)}
                    className="w-14 text-right text-sm font-semibold text-zinc-900 bg-transparent outline-none tabular-nums"
                  />
                  <span className="text-xs text-zinc-500">tuổi</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Chọn cảm xúc">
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
            </div>

            {selectedPrompt && (
              <div className="flex items-start justify-between gap-3 bg-stone-50 rounded-xl px-4 py-3 text-xs text-zinc-700">
                <p className="italic leading-relaxed">Đang trả lời: “{selectedPrompt}”</p>
                <button
                  type="button"
                  onClick={() => setSelectedPrompt(undefined)}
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
                ref={textareaRef}
                id="journalContent"
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  temporalStatus === 'past'
                    ? 'Viết lại một kỷ niệm, bài học hoặc khoảnh khắc đáng nhớ trong giai đoạn này...'
                    : 'Hôm nay bạn đang trải qua điều gì đáng trân trọng hoặc suy ngẫm?'
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50/60 focus:bg-white focus:border-zinc-500 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-colors leading-relaxed resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              {editingEntryId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Hủy chỉnh sửa
                </button>
              )}
              <button
                type="submit"
                disabled={!content.trim()}
                className="px-4 py-2.5 rounded-xl text-xs font-medium text-white transition-opacity disabled:opacity-40 disabled:pointer-events-none cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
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
                  Sắp xếp theo mốc tuổi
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
                  const dateText = new Date(entry.createdAt).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  });

                  return (
                    <article key={entry.id} className="py-4 first:pt-1 last:pb-0">
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                            {formatViNumber(entry.ageMilestone, 1)} tuổi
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
                          <span className="text-zinc-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-zinc-400 tabular-nums">{dateText}</span>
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

      {/* TAB 2: PLANS (KẾ HOẠCH & CHECKLIST MỤC TIÊU) */}
      {activeTab === 'plan' && (
        <div className="pt-6 space-y-8">
          {/* Add Goal Form */}
          <div>
            <form onSubmit={handleAddPlan} className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <label htmlFor="planGoalInput" className="sr-only">
                  Mục tiêu kế hoạch
                </label>
                <input
                  id="planGoalInput"
                  type="text"
                  value={planText}
                  onChange={(e) => setPlanText(e.target.value)}
                  placeholder="Thêm một mục tiêu hoặc trải nghiệm bạn muốn thực hiện..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/60 focus:bg-white focus:border-zinc-500 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-colors"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 focus-within:border-zinc-500 focus-within:bg-white transition-colors">
                  <input
                    id="planTargetAge"
                    type="number"
                    min={0}
                    max={lifespan}
                    step={1}
                    value={planAgeDraft}
                    onChange={(e) => setPlanAgeDraft(e.target.value)}
                    placeholder={String(Math.round((bounds.startAge + bounds.endAge) / 2))}
                    aria-label="Tuổi dự kiến hoàn thành"
                    className="w-12 text-right text-sm font-medium text-zinc-900 bg-transparent outline-none tabular-nums placeholder:text-zinc-400"
                  />
                  <span className="text-xs text-zinc-500 whitespace-nowrap">tuổi</span>
                </div>

                <button
                  type="submit"
                  disabled={!planText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium text-white transition-opacity disabled:opacity-40 disabled:pointer-events-none cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
                  style={{ backgroundColor: stage.accent }}
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Thêm mục tiêu</span>
                </button>
              </div>
            </form>

            {/* Checklist Progress & Items */}
            <div className="mt-6">
              {plans.length > 0 && (
                <div className="mb-4">
                  <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                    <span className="font-medium text-zinc-700">
                      Checklist mục tiêu ({getTemporalStatusLabel(temporalStatus)})
                    </span>
                    <span className="tabular-nums">
                      Hoàn thành {completedPlansCount} / {plans.length}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full origin-left transition-transform duration-300"
                      style={{
                        transform: `scaleX(${plans.length > 0 ? completedPlansCount / plans.length : 0})`,
                        backgroundColor: stage.accent,
                      }}
                    />
                  </div>
                </div>
              )}

              {plans.length === 0 ? (
                <p className="text-sm text-zinc-500 py-5 text-center">
                  Chưa có mục tiêu nào cho khung giờ {stage.timeLabel}. Hãy thêm điều đầu tiên bạn mong muốn đạt được.
                </p>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {plans.map((plan) => (
                    <li
                      key={plan.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onTogglePlan(plan.id)}
                        aria-pressed={plan.completed}
                        className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer group focus-visible:outline-none"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            plan.completed
                              ? 'border-transparent text-white'
                              : 'border-stone-300 bg-white group-hover:border-zinc-500'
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
                        </span>
                        <span className="flex flex-col min-w-0">
                          <span
                            className={`text-sm leading-snug ${
                              plan.completed
                                ? 'line-through text-zinc-400'
                                : 'text-zinc-800'
                            }`}
                          >
                            {plan.text}
                          </span>
                          {plan.targetAge !== undefined && (
                            <span className="text-xs text-zinc-400 tabular-nums mt-0.5">
                              Dự kiến năm {formatViNumber(plan.targetAge, 1)} tuổi
                            </span>
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeletePlan(plan.id)}
                        aria-label="Xóa mục tiêu"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Stage Vision Note (Auto-saved) */}
          <div className="pt-6 border-t border-stone-100">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <label
                htmlFor="stageVisionTextarea"
                className="text-xs font-semibold text-zinc-700"
              >
                Ghi chú tầm nhìn cho giai đoạn này
              </label>
              <span className="text-xs text-zinc-400">Tự động lưu</span>
            </div>
            <textarea
              ref={visionRef}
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
