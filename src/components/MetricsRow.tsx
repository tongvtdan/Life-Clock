import React from 'react';
import { ClockMetrics, formatViNumber } from '../data/lifeStages';

interface MetricsRowProps {
  metrics: ClockMetrics;
}

export const MetricsRow: React.FC<MetricsRowProps> = ({ metrics }) => {
  return (
    <section
      aria-label="Các chỉ số quy đổi thời gian"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"
    >
      {/* Card 1: Conversion Rate */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-5">
        <p className="text-xs font-medium text-zinc-500 mb-1.5">Tỷ lệ quy đổi</p>
        <p className="text-xl font-semibold text-zinc-900 tabular-nums tracking-tight">
          1 năm = {formatViNumber(metrics.minutesPerYear, 1)} phút
        </p>
        <p className="text-xs text-zinc-500 mt-1 tabular-nums">
          1 giờ đồng hồ = {formatViNumber(metrics.yearsPerHour, 2)} năm
        </p>
      </div>

      {/* Card 2: Remaining Time */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-5">
        <p className="text-xs font-medium text-zinc-500 mb-1.5">
          Thời gian còn lại trong ngày
        </p>
        <p className="text-xl font-semibold text-zinc-900 tabular-nums tracking-tight">
          {metrics.remHours} giờ {metrics.remMins} phút
        </p>
        <p className="text-xs text-zinc-500 mt-1 tabular-nums">
          Tương ứng còn {formatViNumber(metrics.remYears, 1)} năm
        </p>
      </div>

      {/* Card 3: Journey Percentage */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-1.5">
            Hành trình đã đi qua
          </p>
          <div className="flex items-baseline gap-2">
            <p className="text-xl font-semibold text-zinc-900 tabular-nums tracking-tight">
              {formatViNumber(metrics.percentVal, 1)}%
            </p>
            <span className="text-xs text-zinc-500">của 24 giờ</span>
          </div>
        </div>
        <div
          className="w-full h-1.5 bg-zinc-100 rounded-full mt-3 overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(metrics.percentVal)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Phần trăm hành trình đã đi qua"
        >
          <div
            className="h-full rounded-full origin-left transition-transform duration-300"
            style={{
              transform: `scaleX(${Math.max(0, Math.min(1, metrics.ratio))})`,
              backgroundColor: 'var(--accent)',
            }}
          />
        </div>
      </div>
    </section>
  );
};
