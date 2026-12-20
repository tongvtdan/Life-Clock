import React, { useEffect, useState } from 'react';
import { ClockMetrics, LifespanMode } from '../data/lifeStages';
import { MetricsRow } from './MetricsRow';

interface SettingsViewProps {
  age: number;
  lifespan: number;
  lifespanMode: LifespanMode;
  customLifespan: number;
  metrics: ClockMetrics;
  onAgeChange: (newAge: number) => void;
  onLifespanModeChange: (mode: LifespanMode) => void;
  onCustomLifespanChange: (val: number) => void;
  onBackToClock: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  age,
  lifespan,
  lifespanMode,
  customLifespan,
  metrics,
  onAgeChange,
  onLifespanModeChange,
  onCustomLifespanChange,
  onBackToClock,
}) => {
  const [ageDraft, setAgeDraft] = useState<string>(String(Math.round(age * 10) / 10));
  const [customDraft, setCustomDraft] = useState<string>(String(customLifespan));

  useEffect(() => {
    setAgeDraft(String(Math.round(age * 10) / 10));
  }, [age]);

  useEffect(() => {
    setCustomDraft(String(customLifespan));
  }, [customLifespan]);

  const sliderProgressPercent =
    lifespan > 0 ? Math.min(100, Math.max(0, (age / lifespan) * 100)) : 0;

  return (
    <section
      aria-label="Cài đặt thông số đồng hồ"
      className="animate-panel-reveal max-w-3xl mx-auto"
    >
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-2">
            Thông số cá nhân
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900">
            Cài đặt đồng hồ của bạn
          </h1>
          <p className="text-sm text-zinc-600 mt-2">
            Điều chỉnh tuổi hiện tại và mốc tuổi thọ kỳ vọng. Toàn bộ các cung giờ và tỷ lệ sẽ tự động cập nhật.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToClock}
          className="px-4 py-2 rounded-xl text-xs font-medium bg-white border border-stone-200 text-zinc-700 hover:border-stone-300 hover:text-zinc-900 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          Xem trên đồng hồ
        </button>
      </div>

      {/* Main Controls Card */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 mb-6">
        {/* Age Slider & Numeric Input */}
        <div className="mb-7">
          <div className="flex items-center justify-between gap-3 mb-4">
            <label htmlFor="settingsAgeInput" className="text-sm font-medium text-zinc-800">
              Tuổi hiện tại của bạn
            </label>
            <div className="flex items-center gap-1.5 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 focus-within:border-zinc-500 focus-within:bg-white transition-colors">
              <input
                id="settingsAgeInput"
                type="number"
                min={0}
                max={lifespan}
                step={0.5}
                value={ageDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setAgeDraft(raw);
                  const parsed = parseFloat(raw);
                  if (!Number.isNaN(parsed)) {
                    onAgeChange(parsed);
                  }
                }}
                onBlur={() => {
                  const parsed = parseFloat(ageDraft);
                  const safe = Number.isNaN(parsed)
                    ? age
                    : Math.max(0, Math.min(lifespan, parsed));
                  const rounded = Math.round(safe * 10) / 10;
                  setAgeDraft(String(rounded));
                  onAgeChange(rounded);
                }}
                className="w-16 text-right text-base font-semibold text-zinc-900 bg-transparent outline-none tabular-nums"
              />
              <span className="text-xs text-zinc-500 font-medium">tuổi</span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={lifespan}
            step={0.1}
            value={age}
            onChange={(e) => onAgeChange(parseFloat(e.target.value))}
            aria-label="Thanh trượt tuổi hiện tại"
            className="life-slider"
            style={{
              background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${sliderProgressPercent}%, #E7E5E0 ${sliderProgressPercent}%, #E7E5E0 100%)`,
            }}
          />

          <div className="flex justify-between text-xs text-zinc-400 mt-2.5 tabular-nums">
            <span>0 tuổi</span>
            <span>{Math.round(lifespan / 2)} tuổi</span>
            <span>{lifespan} tuổi</span>
          </div>
        </div>

        <div className="h-px bg-stone-100 my-6" />

        {/* Lifespan Segmented Control */}
        <div>
          <span className="block text-sm font-medium text-zinc-800 mb-3">
            Tuổi thọ kỳ vọng
          </span>
          <div
            className="grid grid-cols-3 gap-1.5 p-1 bg-stone-100 rounded-2xl"
            role="tablist"
            aria-label="Chọn mốc tuổi thọ kỳ vọng"
          >
            {(
              [
                { mode: '60', label: '60 năm' },
                { mode: '80', label: '80 năm' },
                { mode: 'custom', label: 'Tùy chỉnh' },
              ] as const
            ).map((option) => {
              const isSelected = lifespanMode === option.mode;
              return (
                <button
                  key={option.mode}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onLifespanModeChange(option.mode)}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
                    isSelected
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {lifespanMode === 'custom' && (
            <div className="mt-3.5 flex items-center justify-between gap-3 bg-stone-50 border border-stone-200 rounded-2xl px-4 py-3">
              <label htmlFor="settingsCustomLifespan" className="text-xs text-zinc-600">
                Nhập mốc tuổi thọ (40 – 120):
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="settingsCustomLifespan"
                  type="number"
                  min={40}
                  max={120}
                  step={1}
                  value={customDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setCustomDraft(raw);
                    const parsed = parseInt(raw, 10);
                    if (!Number.isNaN(parsed) && parsed >= 40 && parsed <= 120) {
                      onCustomLifespanChange(parsed);
                    }
                  }}
                  onBlur={() => {
                    const parsed = parseInt(customDraft, 10);
                    const clamped = Math.max(
                      40,
                      Math.min(120, Number.isNaN(parsed) ? 75 : parsed)
                    );
                    setCustomDraft(String(clamped));
                    onCustomLifespanChange(clamped);
                  }}
                  className="w-16 text-right text-sm font-semibold text-zinc-900 bg-white border border-stone-200 rounded-lg px-2.5 py-1 outline-none focus:border-zinc-500 tabular-nums"
                />
                <span className="text-xs text-zinc-500">năm</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Conversion & Remaining Time Metrics */}
      <MetricsRow metrics={metrics} />
    </section>
  );
};
