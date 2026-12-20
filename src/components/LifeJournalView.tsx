import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Trash2 } from 'lucide-react';
import {
  LifeJournalData,
  resolveEntryDisplayTime,
  resolvePlanDisplayTime,
} from '../data/journalStore';
import {
  LIFE_STAGES,
  MOOD_OPTIONS,
  MoodId,
  PLAN_TAG_OPTIONS,
  PlanTagId,
  formatViNumber,
  getMoodOption,
  getPlanTagOption,
} from '../data/lifeStages';

interface LifeJournalViewProps {
  currentAge: number;
  lifespan: number;
  journalData: LifeJournalData;
  onInspectStageOnClock: (stageId: number) => void;
  onTogglePlan: (id: string) => void;
  onDeleteEntry: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onGoToClock: () => void;
}

type BookFilter = 'all' | 'entries' | 'plans';

export const LifeJournalView: React.FC<LifeJournalViewProps> = ({
  currentAge,
  lifespan,
  journalData,
  onInspectStageOnClock,
  onTogglePlan,
  onDeleteEntry,
  onDeletePlan,
  onGoToClock,
}) => {
  const [filter, setFilter] = useState<BookFilter>('all');
  const [moodFilter, setMoodFilter] = useState<MoodId | 'all'>('all');
  const [planTagFilter, setPlanTagFilter] = useState<PlanTagId | 'all'>('all');

  const sortedEntries = useMemo(() => {
    return [...journalData.entries]
      .filter((e) => (moodFilter === 'all' ? true : e.mood === moodFilter))
      .sort((a, b) => {
        const dateA = a.eventDate ?? '';
        const dateB = b.eventDate ?? '';
        if (dateA && dateB && dateA !== dateB) return dateA.localeCompare(dateB);
        return a.ageMilestone - b.ageMilestone;
      });
  }, [journalData.entries, moodFilter]);

  const plansByStage = useMemo(() => {
    return LIFE_STAGES.map((stage) => {
      const stagePlans = journalData.plans
        .filter((p) => p.stageId === stage.id)
        .filter((p) =>
          planTagFilter === 'all' ? true : (p.tag ?? 'career') === planTagFilter
        )
        .sort((a, b) => {
          const dateA = a.targetDate ?? '';
          const dateB = b.targetDate ?? '';
          if (dateA && dateB && dateA !== dateB) return dateA.localeCompare(dateB);
          return (a.targetAge ?? 0) - (b.targetAge ?? 0);
        });
      const vision =
        planTagFilter === 'all'
          ? (journalData.stageVisions[stage.id] ?? '').trim()
          : '';
      return { stage, plans: stagePlans, vision };
    }).filter((group) => group.plans.length > 0 || group.vision.length > 0);
  }, [journalData.plans, journalData.stageVisions, planTagFilter]);

  const totalCount =
    journalData.entries.length +
    journalData.plans.length +
    Object.values(journalData.stageVisions).filter((v) => v.trim().length > 0).length;

  const completedPlans = journalData.plans.filter((p) => p.completed).length;

  return (
    <section
      aria-label="Cuốn sổ nhật ký và kế hoạch cuộc đời"
      className="animate-panel-reveal max-w-4xl mx-auto"
    >
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-2">
            Cuốn sổ cuộc đời
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900">
            Nhật ký & Kế hoạch đã lưu
          </h1>
          <p className="text-sm text-zinc-600 mt-2">
            {journalData.entries.length} kỷ niệm · {completedPlans}/
            {journalData.plans.length} mục tiêu hoàn thành
          </p>
        </div>

        {/* Clean Segmented Filter */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-stone-200/70 rounded-xl self-start sm:self-auto"
          role="tablist"
          aria-label="Lọc nội dung sổ cuộc đời"
        >
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'entries', label: 'Nhật ký' },
              { id: 'plans', label: 'Kế hoạch' },
            ] as const
          ).map((item) => {
            const isSelected = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setFilter(item.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {totalCount === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-10 text-center">
          <h2 className="font-display text-xl font-medium text-zinc-900 mb-2">
            Trang giấy vẫn đang mở chờ bạn
          </h2>
          <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed mb-6">
            Chạm vào bất kỳ cung màu nào trên mặt đồng hồ để lưu lại một kỷ niệm tuổi trẻ hoặc vạch ra mục tiêu cho chương tiếp theo.
          </p>
          <button
            type="button"
            onClick={onGoToClock}
            className="px-4 py-2.5 rounded-xl text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Quay lại mặt đồng hồ
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* SECTION 1: MEMORIES */}
          {(filter === 'all' || filter === 'entries') && (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-stone-100">
                <h2 className="font-display text-xl font-medium text-zinc-900">
                  Dòng ký ức theo thời gian
                </h2>

                {/* Mood Filter Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMoodFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      moodFilter === 'all'
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-stone-100'
                    }`}
                  >
                    Mọi cảm xúc
                  </button>
                  {MOOD_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMoodFilter(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        moodFilter === m.id
                          ? 'bg-zinc-900 text-white'
                          : 'text-zinc-500 hover:text-zinc-900 hover:bg-stone-100'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {sortedEntries.length === 0 ? (
                <p className="text-sm text-zinc-500 py-8 text-center">
                  Không có kỷ niệm nào khớp với bộ lọc hiện tại.
                </p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {sortedEntries.map((entry) => {
                    const stage = LIFE_STAGES[entry.stageId] ?? LIFE_STAGES[0];
                    const moodInfo = getMoodOption(entry.mood);
                    const timeInfo = resolveEntryDisplayTime(
                      entry,
                      currentAge,
                      lifespan
                    );

                    return (
                      <article key={entry.id} className="py-5 last:pb-0">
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
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => onInspectStageOnClock(stage.id)}
                              className="inline-flex items-center gap-0.5 font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
                            >
                              <span>{stage.shortLabel}</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label="Xóa kỷ niệm"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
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
          )}

          {/* SECTION 2: PLANS & STAGE VISIONS */}
          {(filter === 'all' || filter === 'plans') && (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-stone-100">
                <h2 className="font-display text-xl font-medium text-zinc-900">
                  Kế hoạch & Tầm nhìn theo khung giờ
                </h2>

                {/* Plan Tag Filter Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPlanTagFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      planTagFilter === 'all'
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-stone-100'
                    }`}
                  >
                    Mọi lĩnh vực
                  </button>
                  {PLAN_TAG_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPlanTagFilter(t.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        planTagFilter === t.id
                          ? 'bg-zinc-900 text-white'
                          : 'text-zinc-500 hover:text-zinc-900 hover:bg-stone-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {plansByStage.length === 0 ? (
                <p className="text-sm text-zinc-500 py-8 text-center">
                  Không có kế hoạch nào khớp với bộ lọc hiện tại.
                </p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {plansByStage.map(({ stage, plans, vision }) => (
                    <div key={stage.id} className="py-5 last:pb-0">
                      <div className="flex items-center justify-between gap-2 mb-3.5">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className="font-mono font-semibold tabular-nums"
                            style={{ color: stage.accent }}
                          >
                            {stage.timeLabel}
                          </span>
                          <span className="text-zinc-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-semibold text-zinc-900">
                            {stage.title}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onInspectStageOnClock(stage.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer shrink-0"
                        >
                          <span>Chỉnh sửa</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {plans.length > 0 && (
                        <ul className="space-y-3 mb-3">
                          {plans.map((plan) => {
                            const tagInfo = getPlanTagOption(plan.tag);
                            const timeInfo = resolvePlanDisplayTime(
                              plan,
                              currentAge,
                              lifespan
                            );
                            return (
                              <li
                                key={plan.id}
                                className="flex items-start justify-between gap-3"
                              >
                                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onTogglePlan(plan.id)}
                                    aria-pressed={plan.completed}
                                    aria-label={
                                      plan.completed
                                        ? 'Đánh dấu chưa hoàn thành'
                                        : 'Đánh dấu hoàn thành'
                                    }
                                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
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
                                      <Check className="w-3 h-3" aria-hidden="true" />
                                    )}
                                  </button>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mb-1">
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

                                <button
                                  type="button"
                                  onClick={() => onDeletePlan(plan.id)}
                                  aria-label="Xóa mục tiêu"
                                  className="p-1 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      {vision && (
                        <p className="text-sm text-zinc-600 leading-relaxed bg-stone-50 rounded-xl px-4 py-3 whitespace-pre-wrap">
                          {vision}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
