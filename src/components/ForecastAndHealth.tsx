/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Activity, Info } from 'lucide-react';
import { DayForecastPoint, CalculatedPlan } from '../types/finance';
import { formatINR } from '../utils/financeCalculations';

interface ForecastAndHealthProps {
  forecastPoints: DayForecastPoint[];
  currentPlan: CalculatedPlan;
  simulatedPlan: CalculatedPlan;
  isSimulating: boolean;
  emergencyBuffer: number;
  currentDay?: number;
  totalDays?: number;
  isDemoMode?: boolean;
}

function buildNiceTicks(maxVal: number, count = 4): number[] {
  const safeMax = Math.max(100, maxVal);
  const rawStep = safeMax / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  const niceFactor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = Math.max(50, Math.ceil(niceFactor * magnitude));
  const ticks: number[] = [];
  for (let i = 0; i <= count; i++) {
    ticks.push(i * step);
  }
  return ticks;
}

function buildDayTicks(minDay: number, maxDay: number, todayDay: number): number[] {
  if (maxDay <= minDay) return [minDay];
  const span = maxDay - minDay;
  if (span <= 6) {
    return Array.from({ length: span + 1 }, (_, i) => minDay + i);
  }
  const candidates = new Set<number>([minDay, maxDay]);
  if (todayDay >= minDay && todayDay <= maxDay) {
    candidates.add(todayDay);
  }
  const targetSteps = 4;
  for (let i = 1; i < targetSteps; i++) {
    const day = Math.round(minDay + (span * i) / targetSteps);
    // Avoid label collision too close to today, start, or end
    const tooClose = Array.from(candidates).some((c) => Math.abs(c - day) < Math.max(2, Math.round(span * 0.11)));
    if (!tooClose) candidates.add(day);
  }
  return Array.from(candidates).sort((a, b) => a - b);
}

export const ForecastAndHealth: React.FC<ForecastAndHealthProps> = ({
  forecastPoints,
  currentPlan,
  simulatedPlan,
  isSimulating,
  emergencyBuffer,
  currentDay,
  totalDays,
  isDemoMode = false,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<DayForecastPoint | null>(null);

  const activePlan = isSimulating ? simulatedPlan : currentPlan;

  // Chart Dimensions
  const width = 800;
  const height = 260;
  const padding = { top: 28, right: 30, bottom: 38, left: 68 };

  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const hasPoints = forecastPoints && forecastPoints.length > 0;
  const minDay = hasPoints ? forecastPoints[0].day : 1;
  const maxDay = hasPoints ? forecastPoints[forecastPoints.length - 1].day : Math.max(1, totalDays || 30);
  const todayPoint = hasPoints ? forecastPoints.find((p) => p.isToday) : undefined;
  const resolvedTodayDay = todayPoint?.day ?? currentDay ?? minDay;
  const daySpan = Math.max(1, maxDay - minDay);

  const highestVal = useMemo(() => {
    const pointMax = hasPoints
      ? Math.max(...forecastPoints.map((p) => Math.max(p.currentBalance || 0, p.simulatedBalance || 0)))
      : 0;
    return Math.max(pointMax, emergencyBuffer || 0, 500);
  }, [forecastPoints, hasPoints, emergencyBuffer]);

  const yTicks = useMemo(() => buildNiceTicks(highestVal, 4), [highestVal]);
  const maxBalance = yTicks[yTicks.length - 1] || 1000;
  const minBalance = 0;

  const xTicks = useMemo(
    () => buildDayTicks(minDay, maxDay, resolvedTodayDay),
    [minDay, maxDay, resolvedTodayDay]
  );

  // Coordinate mappers
  const getX = (day: number) => {
    if (maxDay <= minDay) return padding.left + chartW / 2;
    return padding.left + ((day - minDay) / daySpan) * chartW;
  };

  const getY = (val: number) => {
    const clamped = Math.max(minBalance, Math.min(maxBalance, val));
    return padding.top + chartH - (clamped / maxBalance) * chartH;
  };

  // Generate SVG paths safely
  const currentPath = hasPoints
    ? forecastPoints
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(pt.day).toFixed(1)} ${getY(pt.currentBalance).toFixed(1)}`)
        .join(' ')
    : '';

  const simulatedPath = hasPoints
    ? forecastPoints
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(pt.day).toFixed(1)} ${getY(pt.simulatedBalance).toFixed(1)}`)
        .join(' ')
    : '';

  const currentAreaPath = hasPoints
    ? `${currentPath} L ${getX(maxDay).toFixed(1)} ${getY(0).toFixed(1)} L ${getX(minDay).toFixed(1)} ${getY(0).toFixed(1)} Z`
    : '';

  const bufferY = getY(emergencyBuffer || 0);

  // Default active inspect point is today, or first available
  const displayPoint =
    (hoveredPoint && forecastPoints.some((p) => p.day === hoveredPoint.day) ? hoveredPoint : null) ||
    todayPoint ||
    (hasPoints ? forecastPoints[0] : null);

  return (
    <div className="bg-white border border-[#E8E3DA] rounded-3xl p-5 sm:p-7 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F0EBE2]">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#133226] text-[#D4F478] flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[#1C2B22]">
              {daySpan + 1}-Day Trajectory &amp; Health
            </h3>
          </div>
          <p className="text-xs text-[#5E7166] mt-0.5">
            Projected cash flow from Day {minDay} to Day {maxDay} with upcoming commitments and reserve threshold.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 flex-wrap text-[11px] font-medium text-[#5E7166]">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#133226] inline-block rounded-full" />
            <span>Committed</span>
          </div>
          {isSimulating && (
            <div className="flex items-center gap-1.5">
              <span
                className="w-3.5 h-0.5 inline-block border-t-2 border-dashed"
                style={{ borderColor: simulatedPlan.bufferDipped ? '#C2410C' : '#3B82F6' }}
              />
              <span>Simulated</span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 border-t border-dotted border-[#D97706] inline-block" />
            <span>{formatINR(emergencyBuffer)} Buffer</span>
          </div>
        </div>
      </div>

      {/* SVG Interactive Chart Canvas */}
      <div className="relative bg-[#FAF8F5] rounded-2xl p-3 sm:p-4 border border-[#EDE8E0]">
        {hasPoints ? (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto min-w-[520px] select-none"
              aria-label="Projected balance forecast chart"
            >
              {/* Dynamic Y-Axis Grid Lines */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padding.left}
                      y1={y}
                      x2={width - padding.right}
                      y2={y}
                      stroke="#E6E0D4"
                      strokeWidth="1"
                      strokeDasharray={tick === 0 ? 'none' : '3 3'}
                    />
                    <text
                      x={padding.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="text-[10px] fill-[#8B9B90] font-mono"
                    >
                      ₹{tick.toLocaleString('en-IN')}
                    </text>
                  </g>
                );
              })}

              {/* Dynamic Day Axis Ticks */}
              {xTicks.map((d) => {
                const x = getX(d);
                const isTodayTick = d === resolvedTodayDay;
                return (
                  <g key={d}>
                    <line
                      x1={x}
                      y1={padding.top}
                      x2={x}
                      y2={height - padding.bottom}
                      stroke={isTodayTick ? '#133226' : '#EDE8E0'}
                      strokeWidth={isTodayTick ? '1.5' : '1'}
                      strokeDasharray={isTodayTick ? '3 3' : 'none'}
                    />
                    <text
                      x={x}
                      y={height - padding.bottom + 18}
                      textAnchor="middle"
                      className={`text-[10px] font-mono ${
                        isTodayTick ? 'fill-[#133226] font-bold' : 'fill-[#8B9B90]'
                      }`}
                    >
                      {isTodayTick ? `Day ${d} (Today)` : `Day ${d}`}
                    </text>
                  </g>
                );
              })}

              {/* Emergency Buffer Dotted Threshold Line */}
              {emergencyBuffer > 0 && (
                <>
                  <line
                    x1={padding.left}
                    y1={bufferY}
                    x2={width - padding.right}
                    y2={bufferY}
                    stroke="#D97706"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={width - padding.right}
                    y={Math.max(padding.top + 10, bufferY - 6)}
                    textAnchor="end"
                    className="text-[9.5px] fill-[#B45309] font-semibold"
                  >
                    Emergency Cushion: {formatINR(emergencyBuffer)}
                  </text>
                </>
              )}

              {/* Area Fill for Committed Plan */}
              <path d={currentAreaPath} fill="#133226" fillOpacity="0.05" />

              {/* Committed Plan Line */}
              <path
                d={currentPath}
                fill="none"
                stroke="#133226"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Simulated Plan Line (if active) */}
              {isSimulating && (
                <path
                  d={simulatedPath}
                  fill="none"
                  stroke={simulatedPlan.bufferDipped ? '#C2410C' : '#3B82F6'}
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Interactive Data Nodes / Markers */}
              {forecastPoints.map((pt) => {
                const x = getX(pt.day);
                const yCurrent = getY(pt.currentBalance);
                const ySim = getY(pt.simulatedBalance);
                const isSelected = displayPoint?.day === pt.day;
                const hasEvents = Boolean(pt.events && pt.events.length > 0);
                const hitWidth = Math.max(12, Math.min(28, chartW / Math.max(1, forecastPoints.length)));

                return (
                  <g key={pt.day} className="cursor-pointer">
                    <rect
                      x={x - hitWidth / 2}
                      y={padding.top}
                      width={hitWidth}
                      height={chartH}
                      fill="transparent"
                      onMouseEnter={() => setHoveredPoint(pt)}
                      onClick={() => setHoveredPoint(pt)}
                    />

                    {(pt.isToday || isSelected || pt.day === maxDay || hasEvents) && (
                      <circle
                        cx={x}
                        cy={yCurrent}
                        r={isSelected ? 5 : hasEvents ? 4 : 3.5}
                        fill={pt.isShortfall ? '#C2410C' : '#133226'}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                    )}

                    {isSimulating && (pt.isToday || isSelected || pt.day === maxDay) && (
                      <circle
                        cx={x}
                        cy={ySim}
                        r={isSelected ? 5 : 3.5}
                        fill={simulatedPlan.bufferDipped ? '#C2410C' : '#3B82F6'}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-[#5E7166]">
            Add your starting balance and plan dates to generate your cash trajectory forecast.
          </div>
        )}

        {/* Selected Day Inspector Chip */}
        {displayPoint && (
          <div className="mt-3 p-3 bg-white rounded-xl border border-[#E5E0D8] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="px-2.5 py-1 bg-[#133226] text-white rounded-lg font-bold font-mono text-xs">
                {displayPoint.dayLabel}
                {displayPoint.date && ` · ${displayPoint.date}`}
                {displayPoint.isToday && ' (Today)'}
              </div>
              <div className="flex items-center gap-3 font-semibold text-[#1C2B22] flex-wrap">
                <span>
                  Committed: <strong className="tabular-nums">{formatINR(displayPoint.currentBalance)}</strong>
                </span>
                {isSimulating && (
                  <span className="text-[#C2410C]">
                    Simulated: <strong className="tabular-nums">{formatINR(displayPoint.simulatedBalance)}</strong>
                  </span>
                )}
              </div>
            </div>

            {displayPoint.events && displayPoint.events.length > 0 && (
              <div className="text-[11px] text-[#5E7166] flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-[#1C2B22]">Events:</span>
                {displayPoint.events.join(' · ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Financial Health Score & Risk Level Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Risk Level Card */}
        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE8E0] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#5E7166] uppercase tracking-wider">
              Financial Risk
            </span>
            <span className="text-xs font-mono text-[#8B9B90]">
              Score {activePlan.riskScore}/100
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-extrabold uppercase tracking-tight ${
                activePlan.riskLevel === 'low'
                  ? 'text-[#20703B]'
                  : activePlan.riskLevel === 'moderate'
                  ? 'text-[#B45309]'
                  : 'text-[#C2410C]'
              }`}
            >
              {activePlan.riskLevel} Risk
            </span>
          </div>

          <p className="text-xs text-[#5E7166] leading-relaxed">
            {activePlan.riskLevel === 'low'
              ? 'Your essentials, emergency buffer, and savings target remain well-protected with comfortable breathing room.'
              : activePlan.riskLevel === 'moderate'
              ? 'Your margin is narrow. Mindful day-to-day spending is required so you do not dip into your reserve.'
              : 'Caution: This scenario puts pressure on your emergency buffer or living commitments.'}
          </p>
        </div>

        {/* Health Score Card */}
        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE8E0] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#5E7166] uppercase tracking-wider">
              Pocketwise Health
            </span>
            <span className="text-xs font-semibold text-[#133226]">
              {activePlan.healthScore} / 100
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#E5E0D8] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                activePlan.healthScore >= 70
                  ? 'bg-[#133226]'
                  : activePlan.healthScore >= 45
                  ? 'bg-[#B45309]'
                  : 'bg-[#C2410C]'
              }`}
              style={{ width: `${activePlan.healthScore}%` }}
            />
          </div>

          <p className="text-xs font-semibold text-[#1C2B22]">
            {activePlan.healthSummary}
          </p>
          <p className="text-[11px] text-[#5E7166]">
            Based on buffer integrity, living allowances, and savings pace.
          </p>
        </div>

        {/* Key Factors */}
        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE8E0] space-y-2">
          <span className="text-xs font-bold text-[#5E7166] uppercase tracking-wider">
            Key Factors In Play
          </span>
          {activePlan.healthReasons.length > 0 ? (
            <ul className="text-xs text-[#4A5D50] space-y-1">
              {activePlan.healthReasons.slice(0, 3).map((reason, idx) => (
                <li key={idx} className="flex items-start gap-1.5 leading-snug">
                  <span className="text-[#133226] font-bold">·</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#5E7166]">
              No active risk warnings. Your commitments and emergency reserve are currently covered.
            </p>
          )}
        </div>
      </div>

      {/* Transparent Disclaimer */}
      <div className="p-3 bg-[#F4EFEA] rounded-xl text-center text-[11px] text-[#7A8C80] flex items-center justify-center gap-1.5">
        <Info className="w-3.5 h-3.5 text-[#8B9B90] shrink-0" />
        <span>
          {isDemoMode
            ? 'Demo preview using sample figures · Sign in to track your real financial plan.'
            : 'Deterministic calculation based on your recorded plan and commitments · Not certified financial advice.'}
        </span>
      </div>
    </div>
  );
};
