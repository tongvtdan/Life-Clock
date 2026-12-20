import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import {
  LifeStage,
  ageToClockMinutes,
  ageToRealIsoDate,
  clockMinutesToAge,
  formatIsoDateVi,
  formatViNumber,
  getTodayIsoDate,
  realIsoDateToAge,
  splitClockMinutes,
} from '../data/lifeStages';

interface TimeSyncPickerProps {
  mode: 'journal' | 'plan';
  clockMinutes: number;
  isoDate: string;
  ageMilestone: number;
  currentAge: number;
  lifespan: number;
  stage: LifeStage;
  onChange: (next: {
    clockMinutes: number;
    isoDate: string;
    ageMilestone: number;
  }) => void;
}

export const TimeSyncPicker: React.FC<TimeSyncPickerProps> = ({
  mode,
  clockMinutes,
  isoDate,
  ageMilestone,
  currentAge,
  lifespan,
  stage,
  onChange,
}) => {
  const todayIso = getTodayIsoDate();
  const currentClockMinutes = ageToClockMinutes(currentAge, lifespan);
  const { hour, minute } = splitClockMinutes(clockMinutes);

  const applyClockMinutes = (rawHour: number, rawMinute: number) => {
    let safeHour = Number.isFinite(rawHour) ? Math.max(0, Math.min(24, Math.floor(rawHour))) : 0;
    let safeMin = Number.isFinite(rawMinute) ? Math.max(0, Math.min(59, Math.floor(rawMinute))) : 0;
    if (safeHour === 24) safeMin = 0;

    let nextMinutes = safeHour * 60 + safeMin;

    // For journal entries, cap adjustment at the current moment (past or present only)
    if (mode === 'journal' && nextMinutes > currentClockMinutes) {
      nextMinutes = currentClockMinutes;
    }

    const nextAge = clockMinutesToAge(nextMinutes, lifespan);
    const nextIso =
      nextMinutes === currentClockMinutes
        ? todayIso
        : ageToRealIsoDate(nextAge, currentAge);

    onChange({
      clockMinutes: nextMinutes,
      isoDate: mode === 'journal' && nextIso > todayIso ? todayIso : nextIso,
      ageMilestone: nextAge,
    });
  };

  const handleDateChange = (nextIso: string) => {
    if (!nextIso) return;
    const clampedIso =
      mode === 'journal' && nextIso > todayIso ? todayIso : nextIso;
    const computedAge = realIsoDateToAge(clampedIso, currentAge, lifespan);
    if (computedAge === null) return;
    const nextMinutes = ageToClockMinutes(computedAge, lifespan);
    onChange({
      clockMinutes: nextMinutes,
      isoDate: clampedIso,
      ageMilestone: computedAge,
    });
  };

  const handleResetNow = () => {
    onChange({
      clockMinutes: currentClockMinutes,
      isoDate: todayIso,
      ageMilestone: Math.round(currentAge * 10) / 10,
    });
  };

  const stageMidMinutes = Math.round(((stage.startHour + stage.endHour) / 2) * 60);
  const canJumpStageMid =
    mode === 'plan' || stageMidMinutes <= currentClockMinutes;

  const handleJumpStageMid = () => {
    const targetMinutes =
      mode === 'journal'
        ? Math.min(stageMidMinutes, currentClockMinutes)
        : stageMidMinutes;
    const nextAge = clockMinutesToAge(targetMinutes, lifespan);
    const nextIso = ageToRealIsoDate(nextAge, currentAge);
    onChange({
      clockMinutes: targetMinutes,
      isoDate: mode === 'journal' && nextIso > todayIso ? todayIso : nextIso,
      ageMilestone: nextAge,
    });
  };

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 px-4 py-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-600">
          {mode === 'journal'
            ? 'Thời điểm kỷ niệm (mặc định lúc thêm, có thể chỉnh về quá khứ)'
            : 'Thời điểm dự kiến trên đồng hồ & ngày thực tế'}
        </span>

        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={handleResetNow}
            className="font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
          >
            Hiện tại
          </button>
          {canJumpStageMid && (
            <>
              <span className="text-zinc-300" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={handleJumpStageMid}
                className="font-medium transition-colors cursor-pointer hover:opacity-80"
                style={{ color: stage.accent }}
              >
                Giữa khung {stage.timeLabel}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bi-directional Controls: Life Clock HH:MM <-> Real Calendar Date */}
      <div className="flex flex-wrap items-center gap-3">
        {/* 24h Life Clock Hour & Minute */}
        <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-1.5 focus-within:border-zinc-500 transition-colors">
          <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
          <label htmlFor={`${mode}-clock-hour`} className="sr-only">
            Giờ trên đồng hồ cuộc đời
          </label>
          <input
            id={`${mode}-clock-hour`}
            type="number"
            min={0}
            max={24}
            value={String(hour).padStart(2, '0')}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              applyClockMinutes(Number.isNaN(parsed) ? 0 : parsed, minute);
            }}
            className="w-10 text-center text-sm font-mono font-semibold text-zinc-900 bg-transparent outline-none tabular-nums"
          />
          <span className="text-xs font-mono text-zinc-400" aria-hidden="true">
            :
          </span>
          <label htmlFor={`${mode}-clock-minute`} className="sr-only">
            Phút trên đồng hồ cuộc đời
          </label>
          <input
            id={`${mode}-clock-minute`}
            type="number"
            min={0}
            max={59}
            value={String(minute).padStart(2, '0')}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              applyClockMinutes(hour, Number.isNaN(parsed) ? 0 : parsed);
            }}
            className="w-10 text-center text-sm font-mono font-semibold text-zinc-900 bg-transparent outline-none tabular-nums"
          />
          <span className="text-[11px] text-zinc-400 whitespace-nowrap">
            giờ đời
          </span>
        </div>

        {/* Real-world Calendar Date Picker */}
        <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-1.5 focus-within:border-zinc-500 transition-colors">
          <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
          <label htmlFor={`${mode}-real-date`} className="sr-only">
            Ngày tháng năm thực tế
          </label>
          <input
            id={`${mode}-real-date`}
            type="date"
            max={mode === 'journal' ? todayIso : undefined}
            value={isoDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="text-sm font-medium text-zinc-900 bg-transparent outline-none tabular-nums cursor-pointer"
          />
        </div>

        {/* Live Converted Real-World Summary */}
        <div className="text-xs text-zinc-500 tabular-nums">
          <span>Ngày thực tế: </span>
          <span className="font-semibold text-zinc-800">
            {formatIsoDateVi(isoDate)}
          </span>
          <span className="mx-1.5 text-zinc-300" aria-hidden="true">
            ·
          </span>
          <span>{formatViNumber(ageMilestone, 1)} tuổi</span>
        </div>
      </div>
    </div>
  );
};
