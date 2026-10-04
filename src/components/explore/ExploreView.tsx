import React, { useState, useMemo } from 'react';
import {
  Compass,
  Hash,
  Type,
  Calendar,
  Grid,
  TrendingUp,
  BarChart2,
  Sliders,
  Maximize2,
  Cpu,
  Layers,
  CheckCircle2,
  ChevronDown,
  Sparkles,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';
import { InteractiveChart } from '../charts/InteractiveChart';
import {
  calculateCorrelationMatrix,
  calculateHistogram,
  aggregateData,
  parseNumericValue,
} from '../../utils/dataProfiler';

interface ExploreViewProps {
  dataset: Dataset;
}

export const ExploreView: React.FC<ExploreViewProps> = ({ dataset }) => {
  const { profile, data } = dataset;

  const validMetrics = profile.metricCols.filter((c) => !profile.identifierCols.includes(c));
  const validDims = profile.dimensionCols.filter((c) => !profile.identifierCols.includes(c));

  // Selected column for deep single-column statistical inspection
  const [selectedNumCol, setSelectedNumCol] = useState<string>(
    validMetrics[0] || profile.numericCols[0] || ''
  );

  // Selected dimensions for Group By / Pivot breakdown
  const [pivotCatCol, setPivotCatCol] = useState<string>(
    validDims[0] || profile.categoricalCols[0] || ''
  );
  const [pivotNumCol, setPivotNumCol] = useState<string>(
    validMetrics[0] || profile.numericCols[0] || ''
  );
  const [pivotAgg, setPivotAgg] = useState<'sum' | 'avg' | 'count' | 'min' | 'max'>('avg');

  // Compute Correlation Matrix for all numeric columns (excluding identifiers)
  const correlationData = useMemo(() => {
    if (validMetrics.length < 2) return null;
    return calculateCorrelationMatrix(data, validMetrics, profile.identifierCols);
  }, [data, validMetrics, profile.identifierCols]);

  // Compute selected numeric column stats
  const activeColProfile = useMemo(() => {
    return profile.columns.find((c) => c.name === selectedNumCol);
  }, [profile.columns, selectedNumCol]);

  // Compute histogram for active numeric column
  const histogramData = useMemo(() => {
    if (!selectedNumCol) return [];
    return calculateHistogram(data, selectedNumCol, 8);
  }, [data, selectedNumCol]);

  // Compute pivot aggregation data
  const pivotData = useMemo(() => {
    if (!pivotCatCol) return [];
    return aggregateData(data, pivotCatCol, pivotNumCol || undefined, pivotAgg, 8, 'desc');
  }, [data, pivotCatCol, pivotNumCol, pivotAgg]);

  const pipelineStages = [
    { label: 'ANALYSIS REQUEST', detail: 'Natural language or multi-metric directive' },
    { label: 'QUERY PLAN', detail: 'Authoritative AST with dimensions & metrics' },
    { label: 'DETERMINISTIC ENGINE', detail: 'In-memory mathematical execution' },
    { label: 'VALIDATED RESULTS', detail: 'Schema-checked row aggregations' },
    { label: 'AI EXPLANATION', detail: 'Qualitative synthesis via Gemini 3.8' },
  ];

  return (
    <div className="flex-1 p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full select-text">
      {/* 1. Header with Analysis Structure Pipeline (Requirement 12) */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-indigo-950/40 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
                SBMA COMMAND ZONE
              </span>
              <span className="text-slate-600">/</span>
              <span className="text-[10px] font-mono text-purple-300 uppercase">STATISTICAL ENGINE</span>
            </div>
            <h2 className="text-xl font-black text-white tracking-tight uppercase font-mono mt-0.5">
              AI ANALYSIS WORKSPACE
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-md">
            Interactive multi-variable analytical pipeline grounded in {profile.rowCount.toLocaleString()} records.
          </p>
        </div>

        {/* Process Flow: ANALYSIS REQUEST -> QUERY PLAN -> DETERMINISTIC ENGINE -> VALIDATED RESULTS -> AI EXPLANATION */}
        <div className="pt-2 border-t border-slate-800/80">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 font-mono">
            {pipelineStages.map((stg, idx) => (
              <div
                key={stg.label}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-purple-500/40 transition-all text-center space-y-1"
              >
                <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-cyan-300">
                  <span className="text-purple-400">0{idx + 1}.</span>
                  <span>{stg.label}</span>
                </div>
                <p className="text-[9px] text-slate-400 leading-tight">{stg.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Expandable Calculation Inspector Panel (Requirement 12) */}
        <details className="pt-2 border-t border-slate-800/80 group">
          <summary className="text-xs font-mono font-semibold text-purple-300 hover:text-purple-200 cursor-pointer flex items-center justify-between select-none">
            <span className="flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>INSPECT DETERMINISTIC CALCULATION DETAILS (ACTIVE SCOPE)</span>
            </span>
            <span className="text-[10px] text-slate-500 group-open:rotate-180 transition-transform">▼</span>
          </summary>
          <div className="mt-3 p-4 rounded-xl bg-slate-950/90 border border-purple-500/20 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono">
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">QUERY INTENT</span>
              <span className="text-white font-semibold">multi_metric_pivot</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">DIMENSIONS</span>
              <span className="text-purple-300 font-semibold truncate block" title={pivotCatCol || 'None'}>
                {pivotCatCol || 'None'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">METRICS</span>
              <span className="text-cyan-300 font-semibold truncate block" title={pivotNumCol || 'Count'}>
                {pivotNumCol || 'Count'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">FILTERS</span>
              <span className="text-slate-300">None (Full Dataset)</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">ROWS ANALYZED</span>
              <span className="text-emerald-400 font-semibold">{profile.rowCount.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">CALCULATION</span>
              <span className="text-purple-300 font-semibold">{pivotAgg.toUpperCase()}({pivotNumCol || 'Records'})</span>
            </div>
          </div>
        </details>
      </div>

      {/* 2. Numeric Dimension Statistical Inspector */}
      {profile.numericCols.length > 0 && activeColProfile && (
        <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 uppercase font-mono">
                <Hash className="w-4 h-4 text-cyan-400" />
                <span>Single-Variable Statistical Distribution</span>
              </h3>
              <p className="text-xs text-slate-400">Parametric moments, quartiles, and frequency histogram</p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-mono font-medium">Select Variable:</span>
              <select
                value={selectedNumCol}
                onChange={(e) => setSelectedNumCol(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-cyan-300 font-mono focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                {profile.numericCols.map((col) => (
                  <option key={col} value={col}>
                    {col} {profile.identifierCols.includes(col) ? '(Identifier)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 5-Number Summary Metric Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 font-mono">
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Min</span>
              <span className="text-sm font-bold text-white mt-1 block">
                {activeColProfile.min !== undefined ? activeColProfile.min : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Q1 (25%)</span>
              <span className="text-sm font-bold text-slate-300 mt-1 block">
                {activeColProfile.q1 !== undefined ? activeColProfile.q1.toFixed(2) : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-purple-500/30">
              <span className="text-[10px] text-purple-400 uppercase font-semibold block">Median (50%)</span>
              <span className="text-sm font-bold text-purple-300 mt-1 block">
                {activeColProfile.median !== undefined ? activeColProfile.median.toFixed(2) : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Q3 (75%)</span>
              <span className="text-sm font-bold text-slate-300 mt-1 block">
                {activeColProfile.q3 !== undefined ? activeColProfile.q3.toFixed(2) : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Max</span>
              <span className="text-sm font-bold text-white mt-1 block">
                {activeColProfile.max !== undefined ? activeColProfile.max : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-cyan-500/30">
              <span className="text-[10px] text-cyan-400 uppercase font-semibold block">Mean (μ)</span>
              <span className="text-sm font-bold text-cyan-300 mt-1 block">
                {activeColProfile.mean !== undefined ? activeColProfile.mean.toFixed(2) : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Std Dev (σ)</span>
              <span className="text-sm font-bold text-slate-300 mt-1 block">
                {activeColProfile.stdDev !== undefined ? activeColProfile.stdDev.toFixed(2) : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-amber-400 uppercase block">Outliers</span>
              <span className="text-sm font-bold text-amber-300 mt-1 block">
                {activeColProfile.outliersCount || 0}
              </span>
            </div>
          </div>

          {/* Histogram Chart */}
          {histogramData.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-300">Distribution Frequency Bins</span>
                <span className="font-mono text-[11px]">8 Equal Width Bins</span>
              </div>
              <InteractiveChart
                type="histogram"
                data={histogramData}
                colorScheme="cyan"
                xAxisLabel={selectedNumCol}
                yAxisLabel="Frequency"
                height={220}
              />
            </div>
          )}
        </div>
      )}

      {/* 3. Multi-Variable Group By / Pivot Engine */}
      <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 uppercase font-mono">
              <BarChart2 className="w-4 h-4 text-purple-400" />
              <span>Multi-Variable Group By & Aggregation Engine</span>
            </h3>
            <p className="text-xs text-slate-400">
              Perform interactive slices across categorical dimensions and numeric measures
            </p>
          </div>

          {/* Pivot Controls */}
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <select
              value={pivotCatCol}
              onChange={(e) => setPivotCatCol(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-purple-300 focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="">Select Group By Dimension</option>
              {profile.dimensionCols.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            <select
              value={pivotAgg}
              onChange={(e) => setPivotAgg(e.target.value as any)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="avg">AVERAGE (AVG)</option>
              <option value="sum">SUM</option>
              <option value="count">COUNT</option>
              <option value="min">MIN</option>
              <option value="max">MAX</option>
            </select>

            <select
              value={pivotNumCol}
              onChange={(e) => setPivotNumCol(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-cyan-300 focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="">Records (Count Only)</option>
              {profile.metricCols.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pivot Results Chart & Table */}
        {pivotData.length > 0 && pivotCatCol ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <InteractiveChart
              type="bar"
              data={pivotData}
              colorScheme="violet"
              xAxisLabel={pivotCatCol}
              yAxisLabel={`${pivotAgg.toUpperCase()}(${pivotNumCol || 'Records'})`}
              height={260}
            />

            <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/60">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-900 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px] font-mono">
                  <tr>
                    <th className="py-2.5 px-3">{pivotCatCol}</th>
                    <th className="py-2.5 px-3 text-right">
                      {pivotAgg.toUpperCase()}({pivotNumCol || 'Count'})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-[11px] text-slate-300">
                  {pivotData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/50 transition-colors">
                      <td className="py-2 px-3 font-semibold text-white">{row.label}</td>
                      <td className="py-2 px-3 text-right text-cyan-300 font-bold">
                        {typeof row.value === 'number'
                          ? row.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                          : row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-500 font-mono">
            Select a dimension and metric to calculate interactive slices.
          </div>
        )}
      </div>

      {/* 4. Pearson Correlation Matrix */}
      {correlationData && correlationData.columns.length > 1 && (
        <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                PEARSON CORRELATION MATRIX (r)
              </h3>
              <p className="text-xs text-slate-400">
                Linear correlation coefficients between quantitative metrics (-1.0 to +1.0)
              </p>
            </div>
            <span className="text-[10px] font-mono text-cyan-400">
              {correlationData.columns.length} variables computed
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800 uppercase text-[10px] font-mono">
                <tr>
                  <th className="py-2.5 px-3">Variable</th>
                  {correlationData.columns.map((col) => (
                    <th key={col} className="py-2.5 px-3 text-center whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                {correlationData.columns.map((rowCol, rIdx) => (
                  <tr key={rowCol} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-white whitespace-nowrap">
                      {rowCol}
                    </td>
                    {correlationData.columns.map((colCol, cIdx) => {
                      const r = correlationData.matrix[rIdx][cIdx];
                      const isHigh = Math.abs(r) >= 0.7 && rIdx !== cIdx;
                      const isMod = Math.abs(r) >= 0.4 && rIdx !== cIdx;
                      return (
                        <td
                          key={colCol}
                          className={`py-2.5 px-3 text-center font-bold ${
                            rIdx === cIdx
                              ? 'text-slate-500 bg-slate-950/30'
                              : isHigh
                              ? r > 0
                                ? 'text-emerald-400 bg-emerald-950/20'
                                : 'text-red-400 bg-red-950/20'
                              : isMod
                              ? 'text-cyan-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {r.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
