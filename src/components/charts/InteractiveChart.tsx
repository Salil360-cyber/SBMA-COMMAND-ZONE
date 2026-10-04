import React, { useState } from 'react';
import { ChartType, ChartDataPoint } from '../../types/dataset';
import { BarChart3, LineChart as LineIcon, PieChart as PieIcon, Activity } from 'lucide-react';

interface InteractiveChartProps {
  type: ChartType;
  title?: string;
  data: ChartDataPoint[];
  xAxisLabel?: string;
  yAxisLabel?: string;
  height?: number;
  colorScheme?: 'indigo' | 'cyan' | 'emerald' | 'violet' | 'amber';
  correlationData?: {
    columns: string[];
    matrix: number[][];
  };
  scatterPoints?: { x: number; y: number; label?: string }[];
}

export const InteractiveChart: React.FC<InteractiveChartProps> = ({
  type,
  title,
  data,
  xAxisLabel,
  yAxisLabel,
  height = 280,
  colorScheme = 'indigo',
  correlationData,
  scatterPoints,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ x: string; y: string; val: number } | null>(null);

  // Palette generator
  const getThemeColors = (idx: number, total: number) => {
    const palettes = {
      indigo: ['#6366f1', '#4f46e5', '#818cf8', '#a5b4fc', '#3730a3'],
      cyan: ['#06b6d4', '#0891b2', '#22d3ee', '#67e8f9', '#155e75'],
      emerald: ['#10b981', '#059669', '#34d399', '#6ee7b7', '#065f46'],
      violet: ['#8b5cf6', '#7c3aed', '#a78bfa', '#c4b5fd', '#5b21b6'],
      amber: ['#f59e0b', '#d97706', '#fbbf24', '#fcd34d', '#b45309'],
    };
    const list = palettes[colorScheme] || palettes.indigo;
    return list[idx % list.length];
  };

  const primaryColor = {
    indigo: '#6366f1',
    cyan: '#06b6d4',
    emerald: '#10b981',
    violet: '#8b5cf6',
    amber: '#f59e0b',
  }[colorScheme];

  // If no data
  if ((!data || data.length === 0) && !correlationData && (!scatterPoints || scatterPoints.length === 0)) {
    return (
      <div style={{ height }} className="w-full flex flex-col items-center justify-center rounded-xl bg-slate-900/40 border border-slate-800/80 text-slate-400">
        <Activity className="w-8 h-8 mb-2 text-slate-600 animate-pulse" />
        <p className="text-sm font-medium">No plottable data points for this view</p>
        <span className="text-xs text-slate-500 mt-1">Select valid numeric or categorical dimensions</span>
      </div>
    );
  }

  // 1. Correlation Heatmap
  if (type === 'heatmap' && correlationData) {
    const { columns, matrix } = correlationData;
    const n = columns.length;
    return (
      <div className="w-full flex flex-col items-center p-2">
        <div className="w-full overflow-x-auto pb-2">
          <div className="inline-block min-w-full">
            <div className="grid gap-1" style={{ gridTemplateColumns: `auto repeat(${n}, minmax(48px, 1fr))` }}>
              {/* Header row */}
              <div className="h-8"></div>
              {columns.map((col, idx) => (
                <div key={idx} className="h-8 flex items-center justify-center px-1 text-[11px] font-semibold text-slate-400 truncate" title={col}>
                  {col.length > 7 ? col.substring(0, 7) + '..' : col}
                </div>
              ))}

              {/* Rows */}
              {columns.map((rowCol, rIdx) => (
                <React.Fragment key={rIdx}>
                  <div className="flex items-center justify-end pr-2 text-[11px] font-medium text-slate-400 truncate max-w-[100px]" title={rowCol}>
                    {rowCol.length > 10 ? rowCol.substring(0, 10) + '..' : rowCol}
                  </div>
                  {columns.map((col, cIdx) => {
                    const val = matrix[rIdx]?.[cIdx] ?? 0;
                    // Color based on r: +1 green/blue, -1 red/amber, 0 dark
                    let bg = 'rgba(255, 255, 255, 0.03)';
                    let textColor = '#94a3b8';

                    if (val > 0) {
                      bg = `rgba(99, 102, 241, ${Math.max(0.12, Math.abs(val) * 0.85)})`;
                      textColor = val > 0.5 ? '#ffffff' : '#cbd5e1';
                    } else if (val < 0) {
                      bg = `rgba(239, 68, 68, ${Math.max(0.12, Math.abs(val) * 0.85)})`;
                      textColor = val < -0.5 ? '#ffffff' : '#cbd5e1';
                    } else {
                      bg = 'rgba(30, 41, 59, 0.6)';
                    }

                    return (
                      <div
                        key={cIdx}
                        onMouseEnter={() => setHoveredCell({ x: col, y: rowCol, val })}
                        onMouseLeave={() => setHoveredCell(null)}
                        className="h-10 rounded flex items-center justify-center text-xs font-mono font-bold transition-transform hover:scale-105 cursor-pointer border border-slate-800/40 relative group"
                        style={{ backgroundColor: bg, color: textColor }}
                      >
                        {val.toFixed(2)}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {hoveredCell && (
          <div className="mt-2 text-xs px-3 py-1.5 rounded-md bg-slate-800 border border-slate-700 text-slate-200">
            Correlation between <span className="font-semibold text-indigo-400">{hoveredCell.y}</span> and{' '}
            <span className="font-semibold text-indigo-400">{hoveredCell.x}</span>: <span className="font-mono font-bold text-white">{hoveredCell.val.toFixed(3)}</span>{' '}
            ({Math.abs(hoveredCell.val) > 0.7 ? 'Strong' : Math.abs(hoveredCell.val) > 0.3 ? 'Moderate' : 'Weak'}{' '}
            {hoveredCell.val >= 0 ? 'positive' : 'inverse'} association)
          </div>
        )}
      </div>
    );
  }

  // 2. Scatter Plot
  if (type === 'scatter') {
    const points = scatterPoints && scatterPoints.length > 0
      ? scatterPoints
      : data.map((d, i) => ({ x: i + 1, y: d.value, label: d.label }));

    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxY = Math.max(...points.map(p => p.y));

    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;

    const width = 600;
    const plotHeight = 240;
    const padding = { top: 20, right: 30, bottom: 40, left: 55 };

    return (
      <div className="w-full flex flex-col items-center">
        <svg viewBox={`0 0 ${width} ${plotHeight}`} className="w-full overflow-visible">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
            const y = padding.top + (1 - pct) * (plotHeight - padding.top - padding.bottom);
            const val = minY + pct * spanY;
            return (
              <g key={i}>
                <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <text x={padding.left - 8} y={y + 3} textAnchor="end" fill="#64748b" fontSize="10">
                  {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Points */}
          {points.map((p, idx) => {
            const cx = padding.left + ((p.x - minX) / spanX) * (width - padding.left - padding.right);
            const cy = padding.top + (1 - (p.y - minY) / spanY) * (plotHeight - padding.top - padding.bottom);
            const isHovered = hoveredIndex === idx;

            return (
              <g key={idx}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 7 : 4.5}
                  fill={isHovered ? '#38bdf8' : primaryColor}
                  stroke="#0f172a"
                  strokeWidth="1.5"
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              </g>
            );
          })}
        </svg>

        {hoveredIndex !== null && points[hoveredIndex] && (
          <div className="mt-1 text-xs px-3 py-1 rounded bg-slate-800 text-slate-200 border border-slate-700">
            {points[hoveredIndex].label ? <span className="font-semibold">{points[hoveredIndex].label}: </span> : null}
            X = {points[hoveredIndex].x.toLocaleString()}, Y = {points[hoveredIndex].y.toLocaleString()}
          </div>
        )}
      </div>
    );
  }

  // 3. Donut / Pie Chart
  if (type === 'donut') {
    const total = data.reduce((acc, d) => acc + Math.max(0, d.value), 0) || 1;
    let accumulatedAngle = 0;
    const size = 260;
    const center = size / 2;
    const radius = 95;
    const innerRadius = 58;

    const slices = data.map((d, i) => {
      const sliceVal = Math.max(0, d.value);
      const angle = (sliceVal / total) * 360;
      const startAngle = accumulatedAngle;
      accumulatedAngle += angle;
      const endAngle = accumulatedAngle;

      const startRad = ((startAngle - 90) * Math.PI) / 180;
      const endRad = ((endAngle - 90) * Math.PI) / 180;

      const x1 = center + radius * Math.cos(startRad);
      const y1 = center + radius * Math.sin(startRad);
      const x2 = center + radius * Math.cos(endRad);
      const y2 = center + radius * Math.sin(endRad);

      const ix1 = center + innerRadius * Math.cos(endRad);
      const iy1 = center + innerRadius * Math.sin(endRad);
      const ix2 = center + innerRadius * Math.cos(startRad);
      const iy2 = center + innerRadius * Math.sin(startRad);

      const largeArc = angle > 180 ? 1 : 0;
      const pathData = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;

      return {
        path: pathData,
        data: d,
        percentage: ((sliceVal / total) * 100).toFixed(1),
        color: getThemeColors(i, data.length),
      };
    });

    const activeItem = hoveredIndex !== null ? data[hoveredIndex] : null;

    return (
      <div className="w-full flex flex-col md:flex-row items-center justify-center gap-6 p-2">
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full transform -rotate-0 overflow-visible">
            {slices.map((slice, i) => (
              <path
                key={i}
                d={slice.path}
                fill={slice.color}
                stroke="#090d16"
                strokeWidth="2.5"
                className="transition-all duration-200 cursor-pointer hover:opacity-90"
                style={{
                  transform: hoveredIndex === i ? 'scale(1.04)' : 'scale(1)',
                  transformOrigin: `${center}px ${center}px`,
                }}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            ))}
          </svg>
          <div className="absolute flex flex-col items-center justify-center pointer-events-none text-center px-4">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              {activeItem ? activeItem.label : 'Total'}
            </span>
            <span className="text-lg font-bold text-white font-mono mt-0.5">
              {activeItem ? activeItem.value.toLocaleString() : total.toLocaleString()}
            </span>
            {activeItem && activeItem.percentage !== undefined && (
              <span className="text-xs font-semibold text-indigo-400">{activeItem.percentage}%</span>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-2 text-xs">
          {data.slice(0, 8).map((d, i) => (
            <div
              key={i}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`flex items-center justify-between gap-3 px-2 py-1 rounded transition-colors cursor-pointer ${
                hoveredIndex === i ? 'bg-slate-800' : 'hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-2 truncate max-w-[140px]">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: getThemeColors(i, data.length) }} />
                <span className="truncate text-slate-300 font-medium" title={d.label}>
                  {d.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-slate-200 font-semibold">{d.value.toLocaleString()}</span>
                <span className="font-mono text-[11px] text-slate-500 w-9 text-right">{d.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. Line & Area Chart
  if (type === 'line' || type === 'area') {
    const width = 640;
    const plotHeight = 240;
    const padding = { top: 20, right: 25, bottom: 40, left: 55 };
    const chartW = width - padding.left - padding.right;
    const chartH = plotHeight - padding.top - padding.bottom;

    const values = data.map(d => d.value);
    const minVal = Math.min(...values, 0);
    const maxVal = Math.max(...values, 1);
    const span = maxVal - minVal || 1;

    const pts = data.map((d, i) => {
      const x = padding.left + (i / Math.max(1, data.length - 1)) * chartW;
      const y = padding.top + (1 - (d.value - minVal) / span) * chartH;
      return { x, y, data: d };
    });

    const pathD = pts.reduce((acc, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');
    const areaD = `${pathD} L ${pts[pts.length - 1].x} ${padding.top + chartH} L ${pts[0].x} ${padding.top + chartH} Z`;

    const gradientId = `area-gradient-${colorScheme}`;

    return (
      <div className="w-full flex flex-col items-center">
        <svg viewBox={`0 0 ${width} ${plotHeight}`} className="w-full overflow-visible">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.45" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
            const y = padding.top + (1 - pct) * chartH;
            const val = minVal + pct * span;
            return (
              <g key={i}>
                <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <text x={padding.left - 8} y={y + 3} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="monospace">
                  {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {type === 'area' && <path d={areaD} fill={`url(#${gradientId})`} />}

          {/* Stroke path */}
          <path d={pathD} fill="none" stroke={primaryColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Data Points */}
          {pts.map((p, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <g key={idx}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 6 : 3.5}
                  fill={isHovered ? '#38bdf8' : primaryColor}
                  stroke="#090d16"
                  strokeWidth="2"
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              </g>
            );
          })}

          {/* X Axis labels (subsampled if too many) */}
          {pts.map((p, idx) => {
            const step = Math.ceil(data.length / 7);
            if (idx % step !== 0 && idx !== data.length - 1) return null;
            return (
              <text key={idx} x={p.x} y={plotHeight - 12} textAnchor="middle" fill="#64748b" fontSize="10">
                {p.data.label.length > 9 ? p.data.label.substring(0, 9) + '..' : p.data.label}
              </text>
            );
          })}
        </svg>

        {hoveredIndex !== null && data[hoveredIndex] && (
          <div className="mt-2 text-xs px-3 py-1.5 rounded bg-slate-800 border border-slate-700 text-slate-200">
            <span className="font-semibold text-indigo-400">{data[hoveredIndex].label}</span>:{' '}
            <span className="font-mono font-bold text-white">{data[hoveredIndex].value.toLocaleString()}</span>
          </div>
        )}
      </div>
    );
  }

  // 5. Default: Bar Chart & Histogram
  const width = 640;
  const plotHeight = 240;
  const padding = { top: 20, right: 25, bottom: 45, left: 55 };
  const chartW = width - padding.left - padding.right;
  const chartH = plotHeight - padding.top - padding.bottom;

  const values = data.map(d => d.value);
  const minVal = Math.min(...values, 0);
  const maxVal = Math.max(...values, 1);
  const span = maxVal - minVal || 1;

  const barCount = data.length;
  const barSlotW = chartW / Math.max(1, barCount);
  const barW = Math.max(8, Math.min(42, barSlotW * 0.72));

  return (
    <div className="w-full flex flex-col items-center">
      <svg viewBox={`0 0 ${width} ${plotHeight}`} className="w-full overflow-visible">
        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
          const y = padding.top + (1 - pct) * chartH;
          const val = minVal + pct * span;
          return (
            <g key={i}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <text x={padding.left - 8} y={y + 3} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="monospace">
                {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((d, idx) => {
          const barH = Math.max(3, ((d.value - minVal) / span) * chartH);
          const x = padding.left + idx * barSlotW + (barSlotW - barW) / 2;
          const y = padding.top + chartH - barH;
          const isHovered = hoveredIndex === idx;

          return (
            <g key={idx}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="4"
                fill={isHovered ? '#38bdf8' : getThemeColors(idx, data.length)}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              {/* Optional data label on top if <= 8 items */}
              {barCount <= 8 && (
                <text x={x + barW / 2} y={y - 5} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  {d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : d.value}
                </text>
              )}
            </g>
          );
        })}

        {/* X Axis Labels */}
        {data.map((d, idx) => {
          const x = padding.left + idx * barSlotW + barSlotW / 2;
          const step = Math.ceil(data.length / 10);
          if (idx % step !== 0 && idx !== data.length - 1) return null;
          return (
            <text
              key={idx}
              x={x}
              y={plotHeight - 14}
              textAnchor="middle"
              fill={hoveredIndex === idx ? '#f8fafc' : '#64748b'}
              fontSize="10"
              className="transition-colors"
            >
              {d.label.length > 8 ? d.label.substring(0, 8) + '..' : d.label}
            </text>
          );
        })}
      </svg>

      {hoveredIndex !== null && data[hoveredIndex] && (
        <div className="mt-2 text-xs px-3 py-1.5 rounded bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-2">
          <span className="font-semibold text-indigo-400">{data[hoveredIndex].label}</span>:
          <span className="font-mono font-bold text-white">{data[hoveredIndex].value.toLocaleString()}</span>
          {data[hoveredIndex].percentage !== undefined && (
            <span className="text-slate-400">({data[hoveredIndex].percentage}%)</span>
          )}
        </div>
      )}
    </div>
  );
};
