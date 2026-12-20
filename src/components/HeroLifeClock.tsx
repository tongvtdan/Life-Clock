import React, { useMemo, useRef, useState } from 'react';
import { Pause, Play, SlidersHorizontal } from 'lucide-react';
import {
  ClockMetrics,
  LIFE_STAGES,
  formatViNumber,
  getStageAgeBounds,
  getStageTemporalStatus,
  getTemporalStatusLabel,
} from '../data/lifeStages';

interface HeroLifeClockProps {
  metrics: ClockMetrics;
  lifespan: number;
  selectedStageId: number | null;
  stageActivityMap: Record<number, number>;
  isLive: boolean;
  disableTransitions: boolean;
  onSelectStage: (stageId: number) => void;
  onToggleLive: () => void;
  onOpenSettings: () => void;
  onScrubStart: () => void;
  onScrubAge: (newAge: number) => void;
  onScrubEnd: () => void;
}

const VIEW_SIZE = 440;
const CENTER = VIEW_SIZE / 2; // 220
const MAIN_ARC_RADIUS = 158;
const OUTER_HALO_RADIUS = 179;
const INDICATOR_DOT_RADIUS = 188;

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDegFromTop: number
) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcPath(
  cx: number,
  cy: number,
  r: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const safeSpan = Math.max(0.1, endAngleDeg - startAngleDeg);
  const clampedEnd = startAngleDeg + Math.min(359.8, safeSpan);
  const start = polarToCartesian(cx, cy, r, clampedEnd);
  const end = polarToCartesian(cx, cy, r, startAngleDeg);
  const largeArcFlag = clampedEnd - startAngleDeg <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const HeroLifeClock: React.FC<HeroLifeClockProps> = ({
  metrics,
  lifespan,
  selectedStageId,
  stageActivityMap,
  isLive,
  disableTransitions,
  onSelectStage,
  onToggleLive,
  onOpenSettings,
  onScrubStart,
  onScrubAge,
  onScrubEnd,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredStageId, setHoveredStageId] = useState<number | null>(null);
  const [isDraggingHand, setIsDraggingHand] = useState(false);

  const ticks = useMemo(() => {
    const items: Array<{
      index: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isMajor: boolean;
      isHalfHour: boolean;
    }> = [];

    for (let i = 0; i < 48; i++) {
      const isHalfHour = i % 2 === 1;
      const hourIndex = i / 2;
      const isMajor = !isHalfHour && hourIndex % 6 === 0;
      const angleDeg = i * 7.5;
      const innerR = isMajor ? 127 : isHalfHour ? 134 : 131;
      const outerR = 138;
      const p1 = polarToCartesian(CENTER, CENTER, innerR, angleDeg);
      const p2 = polarToCartesian(CENTER, CENTER, outerR, angleDeg);
      items.push({
        index: i,
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        isMajor,
        isHalfHour,
      });
    }
    return items;
  }, []);

  const computeAgeFromPointer = (clientX: number, clientY: number): number | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;

    let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angleDeg < 0) angleDeg += 360;

    const ratio = Math.max(0, Math.min(1, angleDeg / 360));
    return Math.round(ratio * lifespan * 10) / 10;
  };

  const handleKnobPointerDown = (e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation();
    const svg = svgRef.current;
    if (!svg) return;
    svg.setPointerCapture(e.pointerId);
    setIsDraggingHand(true);
    onScrubStart();
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingHand) return;
    const nextAge = computeAgeFromPointer(e.clientX, e.clientY);
    if (nextAge !== null) {
      onScrubAge(nextAge);
    }
  };

  const handleSvgPointerUpOrCancel = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingHand) return;
    if (svgRef.current?.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
    setIsDraggingHand(false);
    onScrubEnd();
  };

  const rotationDeg = metrics.ratio * 360;
  const noAnim = disableTransitions || isLive || isDraggingHand;

  const previewStage =
    hoveredStageId !== null
      ? LIFE_STAGES[hoveredStageId]
      : selectedStageId !== null
      ? LIFE_STAGES[selectedStageId]
      : null;

  const previewMeta = previewStage
    ? {
        bounds: getStageAgeBounds(previewStage, lifespan),
        status: getStageTemporalStatus(previewStage, metrics.clampedAge, lifespan),
      }
    : null;

  return (
    <div className="flex flex-col items-center w-full">
      {/* Main Interactive Horological SVG */}
      <div className="relative w-full max-w-[400px] sm:max-w-[450px] aspect-square flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUpOrCancel}
          onPointerCancel={handleSvgPointerUpOrCancel}
          className="w-full h-full select-none overflow-visible"
          role="img"
          aria-label={`Đồng hồ cuộc đời đang chỉ ${metrics.digitalHHMM}, tương ứng ${formatViNumber(metrics.clampedAge, 1)} tuổi trên mốc ${lifespan} năm`}
        >
          <defs>
            <filter id="knobShadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="3.5"
                floodColor="#18181B"
                floodOpacity="0.18"
              />
            </filter>
            <filter id="dialElevation" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow
                dx="0"
                dy="10"
                stdDeviation="18"
                floodColor="#1C1917"
                floodOpacity="0.06"
              />
            </filter>
          </defs>

          {/* Warm Paper Horological Base Disc */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="196"
            fill="#FFFFFF"
            stroke="#E7E5E0"
            strokeWidth="1"
            filter="url(#dialElevation)"
          />

          {/* Subtle Inner Dial Surface */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="142"
            fill="#FAF9F6"
            stroke="#ECEAE4"
            strokeWidth="1"
          />

          {/* 8 Multi-Colored Interactive Life Stage Arcs */}
          <g aria-label="8 cung giai đoạn cuộc đời">
            {LIFE_STAGES.map((stage) => {
              const gapDeg = 2.0;
              const startDeg = (stage.startHour / 24) * 360 + gapDeg / 2;
              const endDeg = (stage.endHour / 24) * 360 - gapDeg / 2;
              const midDeg = (startDeg + endDeg) / 2;

              const status = getStageTemporalStatus(
                stage,
                metrics.clampedAge,
                lifespan
              );
              const isSelected = selectedStageId === stage.id;
              const isHovered = hoveredStageId === stage.id;
              const hasContent = (stageActivityMap[stage.id] ?? 0) > 0;

              const strokeWidth = isSelected ? 27 : isHovered ? 25 : 21;
              const fullPath = describeArcPath(
                CENTER,
                CENTER,
                MAIN_ARC_RADIUS,
                startDeg,
                endDeg
              );
              const haloPath = describeArcPath(
                CENTER,
                CENTER,
                OUTER_HALO_RADIUS,
                startDeg,
                endDeg
              );
              const dotPos = polarToCartesian(
                CENTER,
                CENTER,
                INDICATOR_DOT_RADIUS,
                midDeg
              );

              // For the present stage, split elapsed vs remaining subtly
              const clampedHandDeg = Math.max(
                startDeg,
                Math.min(endDeg, rotationDeg)
              );
              const hasElapsedPart =
                status === 'present' && clampedHandDeg - startDeg > 0.6;
              const elapsedPath = hasElapsedPart
                ? describeArcPath(
                    CENTER,
                    CENTER,
                    MAIN_ARC_RADIUS,
                    startDeg,
                    clampedHandDeg
                  )
                : '';

              const baseOpacity =
                status === 'past'
                  ? isSelected || isHovered
                    ? 0.96
                    : 0.78
                  : status === 'present'
                  ? isSelected || isHovered
                    ? 0.38
                    : 0.28
                  : isSelected
                  ? 0.68
                  : isHovered
                  ? 0.48
                  : 0.24;

              const bounds = getStageAgeBounds(stage, lifespan);

              return (
                <g
                  key={stage.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${stage.title} (${stage.timeLabel}, ${formatViNumber(bounds.startAge, 1)} đến ${formatViNumber(bounds.endAge, 1)} tuổi, ${getTemporalStatusLabel(status)})`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectStage(stage.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectStage(stage.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredStageId(stage.id)}
                  onMouseLeave={() => setHoveredStageId(null)}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Generous invisible hit area for effortless touch/click */}
                  <path
                    d={fullPath}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={36}
                  />

                  {/* Main Colored Stage Arc */}
                  <path
                    d={fullPath}
                    fill="none"
                    stroke={stage.accent}
                    strokeWidth={strokeWidth}
                    strokeOpacity={baseOpacity}
                    strokeLinecap="butt"
                    className="transition-all duration-200"
                  />

                  {/* Present Stage Elapsed Sub-Arc */}
                  {status === 'present' && hasElapsedPart && (
                    <path
                      d={elapsedPath}
                      fill="none"
                      stroke={stage.accent}
                      strokeWidth={strokeWidth}
                      strokeOpacity={isSelected || isHovered ? 1 : 0.92}
                      strokeLinecap="butt"
                      className={noAnim ? 'no-transition' : 'transition-all duration-200'}
                    />
                  )}

                  {/* Selected / Hovered Outer Halo Arc */}
                  {(isSelected || isHovered) && (
                    <path
                      d={haloPath}
                      fill="none"
                      stroke={stage.accent}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      strokeOpacity={isSelected ? 0.9 : 0.45}
                      strokeLinecap="round"
                    />
                  )}

                  {/* Quiet Saved-Content Indicator on Outer Rim */}
                  {hasContent && (
                    <circle
                      cx={dotPos.x}
                      cy={dotPos.y}
                      r={isSelected ? 3.5 : 2.8}
                      fill={stage.accent}
                      opacity={0.9}
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* 24-Hour & Half-Hour Precision Ticks */}
          <g className="pointer-events-none">
            {ticks.map((tick) => (
              <line
                key={tick.index}
                x1={tick.x1.toFixed(2)}
                y1={tick.y1.toFixed(2)}
                x2={tick.x2.toFixed(2)}
                y2={tick.y2.toFixed(2)}
                stroke={
                  tick.isMajor
                    ? '#71717A'
                    : tick.isHalfHour
                    ? '#E4E4E7'
                    : '#D4D4D8'
                }
                strokeWidth={tick.isMajor ? 1.8 : tick.isHalfHour ? 1 : 1.2}
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Cardinal Hour Numerals */}
          <g className="pointer-events-none">
            <text
              x={CENTER}
              y="112"
              textAnchor="middle"
              className="fill-zinc-500 text-[11px] font-medium font-mono tabular-nums"
            >
              00:00
            </text>
            <text
              x="325"
              y={CENTER + 4}
              textAnchor="middle"
              className="fill-zinc-500 text-[11px] font-medium font-mono tabular-nums"
            >
              06:00
            </text>
            <text
              x={CENTER}
              y="335"
              textAnchor="middle"
              className="fill-zinc-500 text-[11px] font-medium font-mono tabular-nums"
            >
              12:00
            </text>
            <text
              x="115"
              y={CENTER + 4}
              textAnchor="middle"
              className="fill-zinc-500 text-[11px] font-medium font-mono tabular-nums"
            >
              18:00
            </text>
          </g>

          {/* Center Clean White Disc */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="92"
            fill="#FFFFFF"
            stroke="#F0EEE9"
            strokeWidth="1"
            className="pointer-events-none"
          />

          {/* Current Age Horological Hand & Draggable Pointer Knob */}
          <g
            className={noAnim ? 'no-transition' : 'smooth-hand'}
            style={{
              transformOrigin: `${CENTER}px ${CENTER}px`,
              transform: `rotate(${rotationDeg}deg)`,
            }}
          >
            <line
              x1={CENTER}
              y1={CENTER - 92}
              x2={CENTER}
              y2={CENTER - MAIN_ARC_RADIUS + 11}
              stroke="#18181B"
              strokeWidth="2"
              strokeOpacity="0.65"
              strokeLinecap="round"
              className="pointer-events-none"
            />
            <circle
              cx={CENTER}
              cy={CENTER - MAIN_ARC_RADIUS}
              r={isDraggingHand ? 11.5 : 9.5}
              fill="#FFFFFF"
              stroke={metrics.stage.accent}
              strokeWidth="3.5"
              filter="url(#knobShadow)"
              onPointerDown={handleKnobPointerDown}
              className={`touch-none ${
                isDraggingHand ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <title>Kéo kim để điều chỉnh tuổi của bạn</title>
            </circle>
          </g>
        </svg>

        {/* Center Digital Time Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-8 text-center">
          <span
            className="text-xs font-semibold tracking-wide transition-colors duration-500 mb-1"
            style={{ color: metrics.stage.accent }}
          >
            {metrics.stage.shortLabel}
          </span>

          <div className="tabular-nums text-[2.85rem] sm:text-[3.35rem] leading-none font-semibold tracking-tight text-zinc-900">
            {metrics.digitalHHMM}
          </div>

          {isLive && (
            <div className="mt-1.5 text-xs font-mono font-medium text-zinc-500 tabular-nums">
              :{metrics.liveSecondsFormatted} giây
            </div>
          )}

          <span className="mt-2.5 text-xs text-zinc-500 font-medium tabular-nums">
            {formatViNumber(metrics.clampedAge, 1)} tuổi / {lifespan} năm
          </span>
        </div>
      </div>

      {/* Quiet Single-Line Contextual Hint */}
      <div className="mt-3 min-h-[1.5rem] text-center px-4">
        {previewStage && previewMeta ? (
          <p className="text-xs sm:text-sm text-zinc-600 transition-opacity duration-150">
            <span
              className="font-semibold"
              style={{ color: previewStage.accent }}
            >
              {previewStage.shortLabel}
            </span>
            <span className="mx-1.5 text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-xs tabular-nums text-zinc-500">
              {previewStage.timeLabel}
            </span>
            <span className="mx-1.5 text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums text-zinc-500">
              {formatViNumber(previewMeta.bounds.startAge, 1)} –{' '}
              {formatViNumber(previewMeta.bounds.endAge, 1)} tuổi
            </span>
            <span className="mx-1.5 text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span className="text-zinc-500">
              {getTemporalStatusLabel(previewMeta.status)}
            </span>
          </p>
        ) : (
          <p className="text-xs sm:text-sm text-zinc-500">
            Chạm vào bất kỳ cung màu nào trên mặt đồng hồ để mở nhật ký & kế hoạch — hoặc kéo nút kim để đổi tuổi.
          </p>
        )}
      </div>

      {/* Serene Minimalist Controls Row */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onToggleLive}
          aria-pressed={isLive}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 ${
            isLive
              ? 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800'
              : 'bg-white text-zinc-700 border-stone-200 hover:border-stone-300 hover:text-zinc-900'
          }`}
        >
          {isLive ? (
            <>
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator-pulse"
                aria-hidden="true"
              />
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Đang trôi thực tế</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Chạy theo thời gian thực</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-white text-zinc-700 border border-stone-200 hover:border-stone-300 hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Điều chỉnh tuổi & tuổi thọ</span>
        </button>
      </div>

      {isLive && (
        <p className="mt-3 text-xs text-zinc-500 text-center max-w-md">
          Tốc độ thực tế:{' '}
          <span className="font-medium text-zinc-800 tabular-nums">
            1 giây đồng hồ ≈ {metrics.realHoursPerClockSec} giờ{' '}
            {metrics.realMinsPerClockSec} phút
          </span>{' '}
          ngoài đời thực.
        </p>
      )}
    </div>
  );
};
