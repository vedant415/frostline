import { useState } from 'react';
import type { ForecastPoint } from '../types/emergency';

interface ForecastChartProps {
  points: ForecastPoint[];
  locationName: string;
  source: 'scenario' | 'live';
}

export function ForecastChart({ points, locationName, source }: ForecastChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!points || points.length < 2) return null;

  const width = 760;
  const height = 176;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 34;

  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allTemps = points.flatMap((p) => [p.tempF, p.windChillF]);
  const rawMin = Math.min(...allTemps);
  const rawMax = Math.max(...allTemps);
  const minTemp = Math.floor((rawMin - 4) / 5) * 5;
  const maxTemp = Math.ceil((rawMax + 4) / 5) * 5;
  const tempSpan = Math.max(10, maxTemp - minTemp);

  const maxSnow = Math.max(1.0, ...points.map((p) => p.snowfallIn));

  const xFor = (i: number) => padL + (i / (points.length - 1)) * plotW;
  const yForTemp = (t: number) => padT + ((maxTemp - t) / tempSpan) * plotH;

  const tempPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yForTemp(p.tempF).toFixed(1)}`)
    .join(' ');
  const wcPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yForTemp(p.windChillF).toFixed(1)}`)
    .join(' ');

  const worstIdx = points.reduce(
    (best, p, i) => (p.windChillF < points[best].windChillF ? i : best),
    0
  );
  const activeIdx = hoverIdx ?? worstIdx;
  const activePoint = points[activeIdx];

  const yTicks = [minTemp, Math.round((minTemp + maxTemp) / 2), maxTemp];
  const barW = Math.max(8, Math.min(20, (plotW / points.length) * 0.42));

  return (
    <section className="rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            12-Hour Cold &amp; Snowfall Outlook
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {locationName} · {source === 'live' ? 'Live Open-Meteo forecast' : 'Sample storm curve'} · Lowest wind chill at {points[worstIdx].hourLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#334155]">
          <span className="font-semibold text-[#0F172A]">{activePoint.hourLabel}</span>
          <span className="text-[#0369A1]">Air {activePoint.tempF}°F</span>
          <span className="text-[#D9531E] font-semibold">Chill {activePoint.windChillF}°F</span>
          <span className="text-[#475569]">Wind {activePoint.windMph} mph</span>
          <span className="text-[#475569]">Snow {activePoint.snowfallIn} in/hr</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="12-hour air temperature, wind chill, and snowfall forecast chart"
          className="block w-full min-w-[540px] h-auto"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((tick) => {
            const y = yForTemp(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748B"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {tick}°
                </text>
              </g>
            );
          })}

          {/* Frostbite warning threshold (-18°F) if in range */}
          {minTemp <= -18 && maxTemp >= -18 && (
            <g>
              <line
                x1={padL}
                x2={width - padR}
                y1={yForTemp(-18)}
                y2={yForTemp(-18)}
                stroke="#DC2626"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.6"
              />
              <text
                x={width - padR}
                y={yForTemp(-18) - 4}
                textAnchor="end"
                fontSize="9.5"
                fill="#DC2626"
                fontFamily="Public Sans, sans-serif"
                fontWeight="600"
              >
                -18°F 30-min frostbite threshold
              </text>
            </g>
          )}

          {/* Snowfall intensity bars along bottom */}
          {points.map((p, i) => {
            const h = (p.snowfallIn / maxSnow) * (plotH * 0.42);
            const x = xFor(i) - barW / 2;
            const y = padT + plotH - h;
            return (
              <rect
                key={`snow-${p.hourLabel}-${i}`}
                x={x}
                y={y}
                width={barW}
                height={Math.max(0, h)}
                rx="2"
                fill="#CBD5E1"
                opacity={activeIdx === i ? 0.95 : 0.55}
              />
            );
          })}

          {/* Air temperature line */}
          <path
            d={tempPath}
            fill="none"
            stroke="#0369A1"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Wind chill curve */}
          <path
            d={wcPath}
            fill="none"
            stroke="#D9531E"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active vertical hairline guide */}
          <line
            x1={xFor(activeIdx)}
            x2={xFor(activeIdx)}
            y1={padT}
            y2={padT + plotH}
            stroke="#94A3B8"
            strokeWidth="1"
          />

          {/* Points & interactive hover targets */}
          {points.map((p, i) => {
            const cx = xFor(i);
            const colW = plotW / Math.max(1, points.length - 1);
            return (
              <g key={`pt-${p.hourLabel}-${i}`}>
                <circle
                  cx={cx}
                  cy={yForTemp(p.tempF)}
                  r={activeIdx === i ? 4.5 : 2.5}
                  fill="#0369A1"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx}
                  cy={yForTemp(p.windChillF)}
                  r={activeIdx === i ? 5 : 2.8}
                  fill="#D9531E"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill={activeIdx === i ? '#0F172A' : '#64748B'}
                  fontWeight={activeIdx === i ? '600' : '400'}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {p.hourLabel}
                </text>
                <rect
                  x={cx - colW / 2}
                  y={0}
                  width={colW}
                  height={height}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(i)}
                  onClick={() => setHoverIdx(i)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-[#0369A1]" aria-hidden="true" />
          Air temperature
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-[#D9531E]" aria-hidden="true" />
          Wind chill index
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3 rounded-[2px] bg-[#CBD5E1]" aria-hidden="true" />
          Snowfall rate (in/hr)
        </span>
      </div>
    </section>
  );
}
