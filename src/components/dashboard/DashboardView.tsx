import React from 'react';
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Database,
  BarChart3,
  BotMessageSquare,
  FileSpreadsheet,
  CheckCircle,
  Hash,
  Type,
  Layers,
  HelpCircle,
  Activity,
  Zap,
} from 'lucide-react';
import { Dataset, KPI, AIInsight } from '../../types/dataset';
import { NavTab } from '../layout/Sidebar';
import { InteractiveChart } from '../charts/InteractiveChart';
import { aggregateData } from '../../utils/dataProfiler';
import { parseDateSafe } from '../../utils/columnClassifier';

interface DashboardViewProps {
  dataset: Dataset | null;
  onNavigate: (tab: NavTab) => void;
  onSelectSample: (sampleId: string) => void;
  onTriggerAIInsights: () => void;
  isAiLoading?: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  dataset,
  onNavigate,
  onSelectSample,
  onTriggerAIInsights,
  isAiLoading = false,
}) => {
  // 1. Onboarding State (No Dataset Loaded)
  if (!dataset) {
    return (
      <div className="flex-1 p-6 md:p-12 flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="max-w-2xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-300 text-xs font-semibold shadow-[0_0_15px_rgba(168,85,247,0.15)]">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>SBMA AI COMMAND ZONE • MISSION CONTROL</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight uppercase font-mono">
            SBMA COMMAND <span className="bg-gradient-to-r from-purple-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">CENTER</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl mx-auto">
            Unified AI-powered business intelligence workspace. Upload enterprise CSV, Excel, or JSON datasets.
            SBMA AI activates deterministic row calculations, automated data quality scoring, and factual insight synthesis.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => onNavigate('upload')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>Connect Data Intake</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onSelectSample('demo-hospital-er')}
              className="px-6 py-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 font-semibold text-sm border border-slate-700/80 transition-all flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Database className="w-4 h-4 text-cyan-400" />
              <span>Load Hospital ER Benchmark</span>
            </button>
          </div>

          {/* Quick Benchmark Cards */}
          <div className="pt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <div
              onClick={() => onSelectSample('demo-hospital-er')}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-purple-500/50 cursor-pointer transition-all hover:translate-y-[-2px] group"
            >
              <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider font-mono">Healthcare</span>
              <h4 className="text-sm font-semibold text-white mt-1 group-hover:text-rose-300">Hospital Emergency Room</h4>
              <p className="text-xs text-slate-400 mt-1">9,216 records: patient wait times, departments, admission rates, satisfaction.</p>
            </div>

            <div
              onClick={() => onSelectSample('demo-ecommerce')}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-purple-500/50 cursor-pointer transition-all hover:translate-y-[-2px] group"
            >
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider font-mono">E-Commerce</span>
              <h4 className="text-sm font-semibold text-white mt-1 group-hover:text-cyan-300">Retail Sales & Profit</h4>
              <p className="text-xs text-slate-400 mt-1">Regional margins, sales, product categories, and discount impact.</p>
            </div>

            <div
              onClick={() => onSelectSample('demo-aviation')}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-purple-500/50 cursor-pointer transition-all hover:translate-y-[-2px] group"
            >
              <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider font-mono">Transportation</span>
              <h4 className="text-sm font-semibold text-white mt-1 group-hover:text-purple-300">Commercial Aviation</h4>
              <p className="text-xs text-slate-400 mt-1">Flight delays, route pairs, fuel consumption, and carrier on-time logs.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Active Dashboard View
  const { profile, quality, kpis, insights } = dataset;

  // SMART FIELD SELECTION FOR DASHBOARD VISUALIZATIONS
  const validDimCandidates = profile.dimensionCols.filter((c) => !profile.identifierCols.includes(c));
  const primaryCat =
    validDimCandidates.find((c) => /department|dept|category|region|airline|carrier|segment/i.test(c)) ||
    validDimCandidates[0] ||
    profile.categoricalCols.find((c) => !profile.identifierCols.includes(c));

  const validMetricCandidates = profile.metricCols.filter((c) => !profile.identifierCols.includes(c));
  const primaryNum =
    validMetricCandidates.find((c) => /waittime|wait.*time|delay|sales|revenue|profit|cost/i.test(c)) ||
    validMetricCandidates.find((c) => !/age|id/i.test(c)) ||
    validMetricCandidates[0] ||
    profile.numericCols.find((c) => !profile.identifierCols.includes(c));

  const primaryDate = profile.dateCols[0];
  const isAvgMetric = primaryNum && /time|delay|age|score|rate|satisfaction|margin|pct|ratio/i.test(primaryNum);
  const aggType = isAvgMetric ? 'avg' : 'sum';

  // Chart 1: Categorical Breakdown
  const catChartData = primaryCat && primaryNum
    ? aggregateData(dataset.data, primaryCat, primaryNum, aggType, 8, 'desc')
    : primaryCat
    ? aggregateData(dataset.data, primaryCat, undefined, 'count', 8, 'desc')
    : [];

  // Chart 2: Time Series
  const timeChartData: { label: string; value: number }[] = [];
  if (primaryDate) {
    const buckets = new Map<string, number>();
    for (const r of dataset.data) {
      const parsed = parseDateSafe(r[primaryDate]);
      if (!parsed) continue;
      const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
      buckets.set(key, (buckets.get(key) || 0) + 1);
    }
    const sorted = Array.from(buckets.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    for (const [k, v] of sorted.slice(0, 12)) {
      timeChartData.push({ label: k, value: v });
    }
  }

  // System Command Cards Data (Requirement 7)
  const commandCards = [
    {
      id: 'total-records',
      label: 'TOTAL RECORDS',
      value: profile.rowCount.toLocaleString(),
      subValue: `${(profile.rowCount * profile.columnCount).toLocaleString()} cells`,
      icon: Database,
      accent: 'cyan',
      status: 'VERIFIED',
      statusColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    },
    {
      id: 'data-quality',
      label: 'DATA QUALITY',
      value: `${quality.score} / 100`,
      subValue: `Grade ${quality.grade} • ${quality.cleanCellsPct}% clean`,
      icon: ShieldCheck,
      accent: 'emerald',
      status: quality.score >= 80 ? 'HEALTHY' : quality.score >= 60 ? 'WARNING' : 'CRITICAL',
      statusColor:
        quality.score >= 80
          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
          : quality.score >= 60
          ? 'text-amber-400 bg-amber-500/10 border-amber-500/25'
          : 'text-red-400 bg-red-500/10 border-red-500/25',
    },
    {
      id: 'active-dataset',
      label: 'ACTIVE DATASET',
      value: dataset.name,
      subValue: `Domain: ${profile.domain.toUpperCase()}`,
      icon: Layers,
      accent: 'purple',
      status: dataset.isDemo ? 'BENCHMARK' : 'ENTERPRISE',
      statusColor: 'text-purple-400 bg-purple-500/10 border-purple-500/25',
    },
    {
      id: 'ai-insights',
      label: 'AI INSIGHTS',
      value: `${insights.length} SYNTHESIZED`,
      subValue: 'Factual & Grounded',
      icon: Sparkles,
      accent: 'purple',
      status: 'DUAL-LAYER',
      statusColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    },
    {
      id: 'missing-values',
      label: 'MISSING VALUES',
      value: profile.totalMissingCells.toLocaleString(),
      subValue: `${(profile.missingRatio * 100).toFixed(1)}% missingness ratio`,
      icon: AlertTriangle,
      accent: profile.missingRatio * 100 > 5 ? 'amber' : 'emerald',
      status: profile.missingRatio === 0 ? 'ZERO NULLS' : 'MONITORED',
      statusColor:
        profile.missingRatio === 0
          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
          : 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    },
    {
      id: 'numeric-columns',
      label: 'NUMERIC COLUMNS',
      value: `${profile.numericCols.length} METRICS`,
      subValue: profile.metricCols.slice(0, 2).join(', ') || 'Calculated in-memory',
      icon: Hash,
      accent: 'cyan',
      status: 'QUANTITATIVE',
      statusColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    },
    {
      id: 'categorical-columns',
      label: 'CATEGORICAL COLUMNS',
      value: `${profile.categoricalCols.length} DIMENSIONS`,
      subValue: profile.dimensionCols.slice(0, 2).join(', ') || 'Segment axes',
      icon: Type,
      accent: 'indigo',
      status: 'DISCRETE',
      statusColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25',
    },
  ];

  return (
    <div className="flex-1 p-6 lg:p-8 space-y-7 max-w-7xl mx-auto w-full">
      {/* 1. SBMA COMMAND CENTER Hero & Dataset Scope Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#0a0f24] via-[#0d142b] to-[#131130] border border-purple-500/25 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl shadow-purple-950/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-radial from-purple-600/10 to-transparent pointer-events-none" />

        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
              SBMA COMMAND CENTER
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-[10px] font-mono text-purple-300 uppercase">
              {profile.domain} TELEMETRY
            </span>
          </div>

          <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
            <span>{dataset.name}</span>
            {dataset.isDemo ? (
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                BENCHMARK
              </span>
            ) : (
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                ENTERPRISE
              </span>
            )}
          </h2>

          <p className="text-xs text-slate-400 flex flex-wrap items-center gap-3">
            <span>Unified AI-powered business intelligence workspace.</span>
            <span>•</span>
            <span className="font-mono text-slate-300">{profile.rowCount.toLocaleString()} rows</span>
            <span>•</span>
            <span className="font-mono text-slate-300">{profile.columnCount} columns</span>
            <span>•</span>
            <span className="text-slate-400">Ingested {dataset.uploadTime}</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 relative z-10 shrink-0">
          <button
            onClick={() => onNavigate('upload')}
            className="px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-xs font-semibold text-slate-300 border border-slate-700/80 transition-colors cursor-pointer"
          >
            Switch Dataset
          </button>
          <button
            onClick={() => onNavigate('analyst')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-semibold text-white shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2 cursor-pointer"
          >
            <BotMessageSquare className="w-3.5 h-3.5 text-cyan-300" />
            <span>SBMA AI Analyst</span>
          </button>
        </div>
      </div>

      {/* 2. KPI COMMAND GRID (Requirement 7) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 uppercase tracking-widest px-1">
          <span>COMMAND TELEMETRY GRID</span>
          <span className="text-cyan-400/80">REAL-TIME VALUES</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {commandCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800/80 hover:border-purple-500/40 transition-all duration-200 group hover:translate-y-[-1px] shadow-sm relative overflow-hidden"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 group-hover:text-cyan-300 transition-colors">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                      {card.label}
                    </span>
                  </div>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${card.statusColor}`}>
                    {card.status}
                  </span>
                </div>

                <div className="text-xl font-black text-white font-mono tracking-tight mt-1 truncate" title={card.value}>
                  {card.value}
                </div>

                <p className="text-[11px] text-slate-400 mt-1 truncate font-mono">
                  {card.subValue}
                </p>

                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent group-hover:opacity-100 opacity-20 transition-opacity" />
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Primary Domain KPIs */}
      {kpis.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 uppercase tracking-widest px-1">
            <span>DOMAIN OPERATIONAL DRIVERS</span>
            <span className="text-purple-400/80">FORMULA VALIDATED</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.id}
                className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800/80 hover:border-cyan-500/40 transition-all duration-200 group relative overflow-hidden"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
                  <span className="text-xs font-semibold text-slate-300 truncate">{kpi.label}</span>
                  <span className="text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-800">
                    {kpi.category}
                  </span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-white font-mono tracking-tight">
                    {kpi.formattedValue}
                  </span>
                  {kpi.trend === 'up' && (
                    <span className="text-xs font-semibold text-emerald-400 flex items-center font-mono">
                      <TrendingUp className="w-3 h-3 mr-0.5" /> Optimal
                    </span>
                  )}
                  {kpi.trend === 'down' && (
                    <span className="text-xs font-semibold text-amber-400 flex items-center font-mono">
                      <TrendingDown className="w-3 h-3 mr-0.5" /> Monitor
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 mt-1 truncate" title={kpi.description}>
                  {kpi.secondaryInfo || kpi.description}
                </p>
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-purple-500/40 to-transparent group-hover:opacity-100 opacity-20 transition-opacity" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Automated Visualizations Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Grouped Categorical Breakdown */}
        {catChartData.length > 0 && primaryCat && (
          <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                  <span>
                    {primaryNum
                      ? `${isAvgMetric ? 'Average' : 'Total'} ${primaryNum} by ${primaryCat}`
                      : `Records by ${primaryCat}`}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  {primaryNum
                    ? `${aggType.toUpperCase()} computation over active records`
                    : 'Record distribution across segments'}
                </p>
              </div>
              <button
                onClick={() => onNavigate('visualizations')}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Visual Matrix</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <InteractiveChart
              type="bar"
              data={catChartData}
              colorScheme="cyan"
              xAxisLabel={primaryCat}
              yAxisLabel={primaryNum ? `${aggType.toUpperCase()}(${primaryNum})` : 'Count'}
            />
          </div>
        )}

        {/* Chart 2: Time Series / Trend */}
        {timeChartData.length > 0 && primaryDate ? (
          <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                  <Activity className="w-4 h-4 text-purple-400" />
                  <span>Volume Over Time ({primaryDate})</span>
                </h3>
                <p className="text-xs text-slate-400">Monthly chronological record volume</p>
              </div>
              <button
                onClick={() => onNavigate('visualizations')}
                className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Explore Series</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <InteractiveChart
              type="area"
              data={timeChartData}
              colorScheme="violet"
              xAxisLabel={primaryDate}
              yAxisLabel="Records"
            />
          </div>
        ) : catChartData.length > 0 && primaryCat ? (
          <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight">
                  {primaryCat} Distribution Ratio
                </h3>
                <p className="text-xs text-slate-400">Percentage share across segment keys</p>
              </div>
              <button
                onClick={() => onNavigate('visualizations')}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Explore Matrix</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <InteractiveChart
              type="donut"
              data={catChartData}
              colorScheme="indigo"
            />
          </div>
        ) : null}
      </div>

      {/* 5. AI Insights Highlight Cards */}
      <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                SBMA AI INSIGHTS
              </h3>
              <p className="text-xs text-slate-400">
                Grounded strictly in {dataset.name} facts (zero hallucination)
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('insights')}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span>View All Insights ({insights.length})</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {insights.slice(0, 3).map((insight) => (
            <div
              key={insight.id}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-purple-500/30 transition-all flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                      insight.category === 'TREND'
                        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                        : insight.category === 'ANOMALY'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : insight.category === 'PERFORMANCE'
                        ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                        : insight.category === 'COMPARISON'
                        ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    {insight.category}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Impact: <span className="uppercase text-slate-300 font-semibold">{insight.impact}</span>
                  </span>
                </div>
                <h4 className="text-xs font-bold text-white leading-snug">{insight.title}</h4>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">{insight.explanation}</p>
              </div>

              <div className="pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 font-mono truncate">
                Basis: {insight.calculationBasis}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
