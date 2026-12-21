import React, { useEffect, useState } from 'react';

interface RealTimeSubdialProps {
  cx: number;
  cy: number;
  radius?: number;
}

export const RealTimeSubdial: React.FC<RealTimeSubdialProps> = ({
  cx,
  cy,
  radius = 35,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    // 100ms tick gives responsive, crisp real-time hand movement with minimal CPU cost
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ms = now.getMilliseconds();

  const hourDeg = ((hours % 12) + minutes / 60 + seconds / 3600) * 30;
  const minuteDeg = (minutes + seconds / 60) * 6;
  // Smooth sweeping real-time second hand so the rapid flow of real time is immediately felt
  const secondDeg = (seconds + ms / 1000) * 6;

  const digitalTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return (
    <g
      className="pointer-events-none"
      aria-label={`Đồng hồ thời gian thực tế: ${digitalTime}`}
    >
      {/* Sunken Chronograph Subdial Well */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="#FAF9F6"
        stroke="#E4E1DA"
        strokeWidth="1"
      />
      <circle
        cx={cx}
        cy={cy}
        r={radius - 2.5}
        fill="none"
        stroke="#F1EFEA"
        strokeWidth="0.75"
      />

      {/* 12 Fine Subdial Hour Ticks */}
      {Array.from({ length: 12 }, (_, i) => {
        const isMajor = i % 3 === 0;
        const angleRad = ((i * 30 - 90) * Math.PI) / 180;
        const innerR = radius - (isMajor ? 6.5 : 4.5);
        const outerR = radius - 2;
        return (
          <line
            key={i}
            x1={(cx + innerR * Math.cos(angleRad)).toFixed(2)}
            y1={(cy + innerR * Math.sin(angleRad)).toFixed(2)}
            x2={(cx + outerR * Math.cos(angleRad)).toFixed(2)}
            y2={(cy + outerR * Math.sin(angleRad)).toFixed(2)}
            stroke={isMajor ? '#71717A' : '#D4D4D8'}
            strokeWidth={isMajor ? 1.2 : 0.8}
            strokeLinecap="round"
          />
        );
      })}

      {/* Quiet Label at Top of Subdial */}
      <text
        x={cx}
        y={cy - 12}
        textAnchor="middle"
        className="fill-zinc-400 text-[7px] font-semibold tracking-wide"
      >
        Thực tế
      </text>

      {/* Crisp Live Digital HH:MM:SS inside Lower Subdial */}
      <text
        x={cx}
        y={cy + 18.5}
        textAnchor="middle"
        className="fill-zinc-600 font-mono text-[7.5px] font-medium tabular-nums"
      >
        {digitalTime}
      </text>

      {/* Real-Time Hour Hand (Shortest & Boldest) */}
      <line
        x1={cx}
        y1={cy + 4}
        x2={cx}
        y2={cy - (radius - 19)}
        stroke="#27272A"
        strokeWidth="2"
        strokeLinecap="round"
        transform={`rotate(${hourDeg.toFixed(2)} ${cx} ${cy})`}
      />

      {/* Real-Time Minute Hand (Medium-Long) */}
      <line
        x1={cx}
        y1={cy + 5}
        x2={cx}
        y2={cy - (radius - 11)}
        stroke="#52525B"
        strokeWidth="1.35"
        strokeLinecap="round"
        transform={`rotate(${minuteDeg.toFixed(2)} ${cx} ${cy})`}
      />

      {/* Fast-Sweeping Real-Time Second Hand (Longest & Accent-Colored) */}
      <line
        x1={cx}
        y1={cy + 7}
        x2={cx}
        y2={cy - (radius - 6.5)}
        stroke="#DC2626"
        strokeWidth="0.95"
        strokeLinecap="round"
        transform={`rotate(${secondDeg.toFixed(2)} ${cx} ${cy})`}
      />

      {/* Subdial Center Pin */}
      <circle cx={cx} cy={cy} r="2" fill="#27272A" />
      <circle cx={cx} cy={cy} r="0.8" fill="#FFFFFF" />
    </g>
  );
};
