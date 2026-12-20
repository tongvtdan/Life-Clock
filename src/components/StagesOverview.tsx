import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { LifeJournalData } from '../data/journalStore';
import {
  LIFE_STAGES,
  formatViNumber,
  getStageAgeBounds,
  getStageTemporalStatus,
  getTemporalStatusLabel,
} from '../data/lifeStages';

interface StagesOverviewProps {
  currentAge: number;
  lifespan: number;
  journalData: LifeJournalData;
  onInspectStageOnClock: (stageId: number) => void;
}

export const StagesOverview: React.FC<StagesOverviewProps> = ({
  currentAge,
  lifespan,
  journalData,
  onInspectStageOnClock,
}) => {
  return (
    <section
      aria-label="Giải thích 8 giai đoạn cuộc đời"
      className="animate-panel-reveal max-w-5xl mx-auto"
    >
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-2">
            Bản đồ 24 giờ
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 text-balance">
            8 giai đoạn của một ngày đời người
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 max-w-2xl leading-relaxed">
            Mỗi khung giờ mang một nhịp điệu riêng. Chọn bất kỳ giai đoạn nào để mở trực tiếp cung màu tương ứng trên đồng hồ và ghi chép.
          </p>
        </div>
        <span className="text-xs font-medium text-zinc-500 tabular-nums shrink-0">
          Quy đổi theo mốc {lifespan} năm
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {LIFE_STAGES.map((stage) => {
          const { startAge, endAge } = getStageAgeBounds(stage, lifespan);
          const status = getStageTemporalStatus(stage, currentAge, lifespan);
          const isPresent = status === 'present';

          const entryCount = journalData.entries.filter(
            (e) => e.stageId === stage.id
          ).length;
          const planCount = journalData.plans.filter(
            (p) => p.stageId === stage.id
          ).length;

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onInspectStageOnClock(stage.id)}
              className={`group text-left p-6 rounded-3xl border transition-colors duration-200 cursor-pointer flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
                isPresent
                  ? 'bg-white border-zinc-400'
                  : 'bg-white border-stone-200/80 hover:border-stone-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs mb-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span
                      className="font-mono font-semibold tabular-nums"
                      style={{ color: stage.accent }}
                    >
                      {stage.timeLabel}
                    </span>
                    <span className="text-zinc-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-zinc-600 font-medium tabular-nums">
                      {formatViNumber(startAge, 1)} – {formatViNumber(endAge, 1)} tuổi
                    </span>
                  </div>

                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      isPresent ? '' : 'text-zinc-400'
                    }`}
                    style={isPresent ? { color: stage.accent } : undefined}
                  >
                    {getTemporalStatusLabel(status)}
                  </span>
                </div>

                <h2 className="font-display text-xl font-medium text-zinc-900 leading-snug mb-2">
                  {stage.title}
                </h2>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  {stage.desc}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between gap-3 text-xs">
                <span className="text-zinc-500 tabular-nums">
                  {entryCount} kỷ niệm · {planCount} mục tiêu
                </span>

                <span className="inline-flex items-center gap-1 font-medium text-zinc-600 group-hover:text-zinc-900 transition-colors">
                  <span>Mở cung này</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
