import React, { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Award,
  GitCompare,
  ShieldCheck,
  RefreshCw,
  Download,
  Filter,
  CheckCircle,
  HelpCircle,
  Layers,
  ArrowRight,
  Database,
  Compass,
} from 'lucide-react';
import { Dataset, AIInsight, InsightCategory } from '../../types/dataset';

interface InsightsViewProps {
  dataset: Dataset;
  onGenerateInsights: () => void;
  isAiLoading?: boolean;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  dataset,
  onGenerateInsights,
  isAiLoading = false,
}) => {
  const { insights } = dataset;
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const categories: { id: string; label: string; count: number }[] = [
    { id: 'ALL', label: 'All Insights', count: insights.length },
    { id: 'TREND', label: 'Patterns & Trends', count: insights.filter((i) => i.category === 'TREND').length },
    { id: 'ANOMALY', label: 'Anomalies', count: insights.filter((i) => i.category === 'ANOMALY').length },
    { id: 'PERFORMANCE', label: 'Opportunities', count: insights.filter((i) => i.category === 'PERFORMANCE').length },
    { id: 'COMPARISON', label: 'Observations', count: insights.filter((i) => i.category === 'COMPARISON').length },
    { id: 'DATA QUALITY', label: 'Quality & Audit', count: insights.filter((i) => i.category === 'DATA QUALITY').length },
  ];

  const filteredInsights =
    activeCategory === 'ALL'
      ? insights
      : insights.filter((i) => i.category === activeCategory);

  const mapCategoryToBadge = (cat: InsightCategory): string => {
    switch (cat) {
      case 'TREND':
        return 'PATTERN';
      case 'ANOMALY':
        return 'ANOMALY';
      case 'PERFORMANCE':
        return 'OPPORTUNITY';
      case 'COMPARISON':
        return 'OBSERVATION';
      case 'DATA QUALITY':
        return 'RECOMMENDED NEXT ANALYSIS';
      default:
        return 'OBSERVATION';
    }
  };

  const getCategoryStyle = (category: InsightCategory) => {
    switch (category) {
      case 'TREND':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
      case 'ANOMALY':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'PERFORMANCE':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'COMPARISON':
        return 'bg-violet-500/10 text-violet-400 border-violet-500/30';
      case 'DATA QUALITY':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    }
  };

  // Export report
  const handleExportInsights = () => {
    const reportText =
      `SBMA AI - Executive Insights Report\n` +
      `Platform: SBMA COMMAND ZONE\n` +
      `Dataset: ${dataset.name} (${dataset.profile.rowCount} rows)\n` +
      `Domain: ${dataset.profile.domain}\n` +
      `Date: ${new Date().toLocaleString()}\n\n` +
      insights
        .map(
          (ins, idx) =>
            `[${idx + 1}] [${mapCategoryToBadge(ins.category)}] ${ins.title}\n` +
            `DETERMINISTIC FACT: ${ins.supportingMetric}\n` +
            `CALCULATION BASIS: ${ins.calculationBasis}\n` +
            `AI INTERPRETATION: ${ins.explanation}\n` +
            `WHY IT MATTERS: ${ins.whyItMatters || 'Core operational indicator'}\n` +
            `RECOMMENDED DIRECTIVE: ${ins.recommendation}\n`
        )
        .join('\n---\n\n');

    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SBMA_Insights_${dataset.name.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full select-text">
      {/* 1. Header with Dual-Layer Intelligence Card (Requirement 15) */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-indigo-950/40 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl shadow-purple-950/20">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
              SBMA COMMAND ZONE
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-[10px] font-mono text-purple-300 uppercase">REASONING ENGINE</span>
          </div>

          <h2 className="text-xl font-black text-white tracking-tight uppercase font-mono">
            SBMA AI INSIGHTS
          </h2>

          <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
            SBMA AI combines deterministic mathematical profiling with Gemini 3.8 Flash to interpret patterns
            without hallucinating numerical values. Clearly separates factual findings from AI interpretation.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onGenerateInsights}
            disabled={isAiLoading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isAiLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-200" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            )}
            <span>{isAiLoading ? 'Synthesizing...' : 'Re-Synthesize Insights'}</span>
          </button>

          <button
            onClick={handleExportInsights}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 transition-colors cursor-pointer"
            title="Export Insights Dossier"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all shrink-0 cursor-pointer ${
              activeCategory === cat.id
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <span>{cat.label}</span>
            <span className="ml-1.5 text-[10px] opacity-75">({cat.count})</span>
          </button>
        ))}
      </div>

      {/* 3. Premium Insight Cards (Requirement 15: Fact vs AI Interpretation) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredInsights.map((insight) => {
          const badgeType = mapCategoryToBadge(insight.category);
          return (
            <div
              key={insight.id}
              className="p-6 rounded-2xl bg-[#090e1f]/90 border border-slate-800/90 hover:border-purple-500/40 transition-all space-y-4 shadow-sm relative overflow-hidden group"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <span
                  className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${getCategoryStyle(
                    insight.category
                  )}`}
                >
                  {badgeType}
                </span>

                <div className="flex items-center gap-2 font-mono text-[10px]">
                  <span className="text-slate-500 uppercase">Impact:</span>
                  <span
                    className={`font-bold uppercase ${
                      insight.impact === 'high'
                        ? 'text-red-400'
                        : insight.impact === 'medium'
                        ? 'text-amber-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {insight.impact}
                  </span>
                </div>
              </div>

              {/* Title */}
              <h3 className="text-sm font-bold text-white tracking-tight leading-snug group-hover:text-cyan-300 transition-colors">
                {insight.title}
              </h3>

              {/* Sub-panel 1: DETERMINISTIC FACT (Distinct from AI) */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-cyan-500/25 space-y-1 text-xs font-mono">
                <div className="flex items-center justify-between text-[10px] text-cyan-400 font-bold uppercase">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="w-3 h-3" /> DETERMINISTIC FACT
                  </span>
                  <span className="text-slate-500">CANONICAL ROW DATA</span>
                </div>
                <div className="text-white font-semibold pt-0.5">{insight.supportingMetric}</div>
                <div className="text-[10px] text-slate-400 truncate">
                  Basis: {insight.calculationBasis}
                </div>
              </div>

              {/* Sub-panel 2: AI INTERPRETATION */}
              <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/25 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[10px] font-mono text-purple-300 font-bold uppercase">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-purple-400" /> AI INTERPRETATION & PATTERN
                  </span>
                  <span className="text-slate-500">QUALITATIVE REASONING</span>
                </div>
                <p className="text-slate-300 leading-relaxed">{insight.explanation}</p>
              </div>

              {/* Strategic Directive / Recommendation */}
              <div className="pt-2 border-t border-slate-800/80 flex items-start gap-2 text-xs">
                <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-[11px] text-emerald-300 font-medium">
                  <span className="text-slate-400 font-mono font-bold uppercase">Actionable Directive: </span>
                  {insight.recommendation}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
