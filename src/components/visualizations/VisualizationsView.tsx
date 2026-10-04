import React, { useState, useMemo } from 'react';
import {
  BarChart2,
  LineChart as LineIcon,
  PieChart as PieIcon,
  Sparkles,
  Sliders,
  RotateCcw,
  Download,
  Share2,
  Grid,
  Maximize2,
  X,
  Layers,
} from 'lucide-react';
import { Dataset, ChartType, AggregationType } from '../../types/dataset';
import { InteractiveChart } from '../charts/InteractiveChart';
import {
  aggregateData,
  calculateHistogram,
  calculateCorrelationMatrix,
  parseNumericValue,
} from '../../utils/dataProfiler';

interface VisualizationsViewProps {
  dataset: Dataset;
}

export const VisualizationsView: React.FC<VisualizationsViewProps> = ({ dataset }) => {
  const { profile, data } = dataset;

  // Use meaningful non-identifier columns by default
  const validDims = profile.dimensionCols.filter((c) => !profile.identifierCols.includes(c));
  const validMetrics = profile.metricCols.filter((c) => !profile.identifierCols.includes(c));

  const defaultX = validDims[0] || profile.dateCols[0] || profile.columns[0]?.name || '';
  const defaultY = validMetrics[0] || profile.numericCols[0] || '';

  // Builder Controls State
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [xAxis, setXAxis] = useState<string>(defaultX);
  const [yAxis, setYAxis] = useState<string>(defaultY);
  const [aggregation, setAggregation] = useState<AggregationType>(
    defaultY && /time|delay|age|score|satisfaction/i.test(defaultY) ? 'avg' : 'sum'
  );
  const [limit, setLimit] = useState<number>(10);
  const [colorScheme, setColorScheme] = useState<'indigo' | 'cyan' | 'emerald' | 'violet' | 'amber'>('cyan');

  // Fullscreen expanded chart state
  const [expandedChart, setExpandedChart] = useState<{
    title: string;
    subtitle: string;
    type: ChartType;
    data: any[];
    colorScheme: 'indigo' | 'cyan' | 'emerald' | 'violet' | 'amber';
    xAxisLabel?: string;
    yAxisLabel?: string;
  } | null>(null);

  // Reset to default
  const handleReset = () => {
    setChartType('bar');
    setXAxis(defaultX);
    setYAxis(defaultY);
    setAggregation(defaultY && /time|delay|age|score|satisfaction/i.test(defaultY) ? 'avg' : 'sum');
    setLimit(10);
    setColorScheme('cyan');
  };

  // Compute builder chart data
  const customChartData = useMemo(() => {
    if (chartType === 'histogram' && yAxis) {
      return calculateHistogram(data, yAxis, 8);
    }
    if (!xAxis) return [];
    return aggregateData(data, xAxis, yAxis || undefined, aggregation, limit, 'desc');
  }, [data, chartType, xAxis, yAxis, aggregation, limit]);

  // Scatter plot points if selected
  const scatterPoints = useMemo(() => {
    if (chartType !== 'scatter' || !xAxis || !yAxis) return undefined;
    const pts: { x: number; y: number; label?: string }[] = [];
    for (const r of data) {
      const x = parseNumericValue(r[xAxis]);
      const y = parseNumericValue(r[yAxis]);
      if (x !== null && y !== null) {
        pts.push({
          x,
          y,
          label: r[validDims[0] || ''] ? String(r[validDims[0]]) : undefined,
        });
      }
    }
    return pts.slice(0, 100);
  }, [data, chartType, xAxis, yAxis, validDims]);

  // Pre-calculated auto charts for the gallery (strictly non-identifier dimensions)
  const autoGallery = useMemo(() => {
    const list: {
      title: string;
      subtitle: string;
      type: ChartType;
      data: any[];
      color: 'indigo' | 'cyan' | 'emerald' | 'violet' | 'amber';
      xAxisLabel?: string;
      yAxisLabel?: string;
    }[] = [];

    const dim = validDims[0];
    const metric1 = validMetrics[0];
    const metric2 = validMetrics[1];
    const isMetric1Avg = metric1 && /time|delay|age|score|satisfaction/i.test(metric1);

    // 1. Primary category vs primary metric
    if (dim && metric1) {
      list.push({
        title: `${isMetric1Avg ? 'Average' : 'Total'} ${metric1} by ${dim}`,
        subtitle: `Aggregated ${isMetric1Avg ? 'mean' : 'sum'} across top groups`,
        type: 'bar',
        data: aggregateData(data, dim, metric1, isMetric1Avg ? 'avg' : 'sum', 8, 'desc'),
        color: 'cyan',
        xAxisLabel: dim,
        yAxisLabel: `${isMetric1Avg ? 'AVG' : 'SUM'}(${metric1})`,
      });
    }

    // 2. Time series (if date exists)
    if (profile.dateCols[0]) {
      const dateCol = profile.dateCols[0];
      list.push({
        title: metric1 ? `Timeline Progression of ${metric1}` : `Volume Trend Over Time`,
        subtitle: `Chronological trajectory mapped across ${dateCol}`,
        type: 'area',
        data: aggregateData(data, dateCol, metric1 || undefined, metric1 && !isMetric1Avg ? 'sum' : 'avg', 12, 'asc'),
        color: 'violet',
        xAxisLabel: dateCol,
        yAxisLabel: metric1 || 'Volume',
      });
    }

    // 3. Category share donut
    if (dim) {
      list.push({
        title: `${dim} Proportional Distribution`,
        subtitle: `Relative percentage share across segments`,
        type: 'donut',
        data: aggregateData(data, dim, undefined, 'count', 6, 'desc'),
        color: 'indigo',
      });
    }

    // 4. Secondary metric comparison (if available)
    if (dim && metric2) {
      const isMetric2Avg = /time|delay|age|score|satisfaction/i.test(metric2);
      list.push({
        title: `${isMetric2Avg ? 'Average' : 'Total'} ${metric2} by ${dim}`,
        subtitle: `Secondary dimensional driver comparison`,
        type: 'bar',
        data: aggregateData(data, dim, metric2, isMetric2Avg ? 'avg' : 'sum', 8, 'desc'),
        color: 'emerald',
        xAxisLabel: dim,
        yAxisLabel: `${isMetric2Avg ? 'AVG' : 'SUM'}(${metric2})`,
      });
    }

    return list;
  }, [data, validDims, validMetrics, profile.dateCols]);

  return (
    <div className="flex-1 p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full select-text">
      {/* 1. Header (Requirement 14) */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-indigo-950/40 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
              SBMA COMMAND ZONE
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-[10px] font-mono text-purple-300 uppercase">VISUAL MATRIX</span>
          </div>
          <h2 className="text-xl font-black text-white tracking-tight uppercase font-mono mt-0.5">
            INTELLIGENCE VISUALIZATIONS
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Deterministic chart surfaces without misleading scaling. Visualizing actual facts from {dataset.name}.
          </p>
        </div>
      </div>

      {/* 2. Interactive Chart Builder Section */}
      <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              CUSTOM MULTI-DIMENSIONAL BUILDER
            </h3>
          </div>

          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer self-start md:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {/* Builder Parameter Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Chart Type</label>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as ChartType)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-cyan-300 focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="bar">Bar Chart</option>
              <option value="line">Line Chart</option>
              <option value="area">Area Chart</option>
              <option value="donut">Donut Chart</option>
              <option value="histogram">Histogram</option>
              <option value="scatter">Scatter Plot</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
              {chartType === 'histogram' ? 'Histogram Metric' : 'X-Axis / Dimension'}
            </label>
            <select
              value={xAxis}
              onChange={(e) => setXAxis(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-purple-300 focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              {profile.columns.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} {profile.identifierCols.includes(c.name) ? '(ID)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
              {chartType === 'histogram' ? 'Value Axis' : 'Y-Axis / Measure'}
            </label>
            <select
              value={yAxis}
              onChange={(e) => setYAxis(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="">Record Count (Default)</option>
              {profile.numericCols.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Aggregation</label>
            <select
              value={aggregation}
              onChange={(e) => setAggregation(e.target.value as AggregationType)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-emerald-300 focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="avg">AVERAGE (AVG)</option>
              <option value="sum">SUM</option>
              <option value="count">COUNT</option>
              <option value="min">MIN</option>
              <option value="max">MAX</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Limit Groups</label>
            <select
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value, 10))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value={5}>Top 5</option>
              <option value={8}>Top 8</option>
              <option value={10}>Top 10</option>
              <option value={15}>Top 15</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Palette</label>
            <select
              value={colorScheme}
              onChange={(e) => setColorScheme(e.target.value as any)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-cyan-300 focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="cyan">Cyber Cyan</option>
              <option value="indigo">Electric Purple</option>
              <option value="violet">Deep Violet</option>
              <option value="emerald">Neon Emerald</option>
              <option value="amber">Amber Gold</option>
            </select>
          </div>
        </div>

        {/* Builder Chart Canvas */}
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-white font-mono">
              {yAxis
                ? `${aggregation.toUpperCase()}(${yAxis}) by ${xAxis}`
                : `Record Frequency by ${xAxis}`}
            </span>
            <button
              onClick={() =>
                setExpandedChart({
                  title: yAxis
                    ? `${aggregation.toUpperCase()}(${yAxis}) by ${xAxis}`
                    : `Record Frequency by ${xAxis}`,
                  subtitle: `Exact calculated distribution (${customChartData.length} groups)`,
                  type: chartType,
                  data: customChartData,
                  colorScheme,
                  xAxisLabel: xAxis,
                  yAxisLabel: yAxis ? `${aggregation.toUpperCase()}(${yAxis})` : 'Count',
                })
              }
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Expand Chart Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <InteractiveChart
            type={chartType}
            data={customChartData}
            scatterPoints={scatterPoints}
            colorScheme={colorScheme}
            xAxisLabel={xAxis}
            yAxisLabel={yAxis ? `${aggregation.toUpperCase()}(${yAxis})` : 'Count'}
            height={300}
          />
        </div>
      </div>

      {/* 3. Pre-Calculated Intelligence Gallery (Requirement 14) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              AUTOMATIC INTELLIGENCE GALLERY
            </h3>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">
            IDENTIFIERS EXCLUDED AUTOMATICALLY
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {autoGallery.map((c, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4 shadow-sm relative group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white tracking-tight">{c.title}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{c.subtitle}</p>
                </div>
                <button
                  onClick={() =>
                    setExpandedChart({
                      title: c.title,
                      subtitle: c.subtitle,
                      type: c.type,
                      data: c.data,
                      colorScheme: c.color,
                      xAxisLabel: c.xAxisLabel,
                      yAxisLabel: c.yAxisLabel,
                    })
                  }
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
                  title="Expand Fullscreen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <InteractiveChart
                type={c.type}
                data={c.data}
                colorScheme={c.color}
                xAxisLabel={c.xAxisLabel}
                yAxisLabel={c.yAxisLabel}
                height={240}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Fullscreen Expanded Chart Modal */}
      {expandedChart && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
          <div className="bg-[#090e1f] border border-purple-500/40 rounded-3xl max-w-4xl w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white font-mono">{expandedChart.title}</h3>
                <p className="text-xs text-slate-400">{expandedChart.subtitle}</p>
              </div>
              <button
                onClick={() => setExpandedChart(null)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800">
              <InteractiveChart
                type={expandedChart.type}
                data={expandedChart.data}
                colorScheme={expandedChart.colorScheme}
                xAxisLabel={expandedChart.xAxisLabel}
                yAxisLabel={expandedChart.yAxisLabel}
                height={420}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
