import React from 'react';
import {
  GitBranch,
  CheckCircle2,
  Cpu,
  Database,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Clock,
  Play,
  Activity,
  Layers,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';
import { NavTab } from '../layout/Sidebar';

interface WorkflowsViewProps {
  dataset: Dataset | null;
  onNavigate: (tab: NavTab) => void;
  onTriggerAIInsights: () => void;
  isAiLoading?: boolean;
}

export const WorkflowsView: React.FC<WorkflowsViewProps> = ({
  dataset,
  onNavigate,
  onTriggerAIInsights,
  isAiLoading = false,
}) => {
  if (!dataset) {
    return (
      <div className="flex-1 p-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
          <GitBranch className="w-6 h-6 text-cyan-400" />
        </div>
        <h3 className="text-lg font-bold text-white">No Active Intelligence Workflow</h3>
        <p className="text-xs text-slate-400 max-w-md">
          Load an enterprise dataset to initialize and inspect the multi-stage autonomous analytical pipeline.
        </p>
        <button
          onClick={() => onNavigate('upload')}
          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/25 transition-all cursor-pointer"
        >
          Initialize Pipeline at Data Intake →
        </button>
      </div>
    );
  }

  const { profile, quality, kpis, insights } = dataset;

  const pipelineStages = [
    {
      id: 'intake',
      stepNumber: '01',
      title: 'Canonical Data Ingestion & Sanitization',
      status: 'VERIFIED & LOCKED',
      statusColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      description: `Parsed ${profile.rowCount.toLocaleString()} records across ${profile.columnCount} fields from source file "${dataset.fileName}".`,
      metrics: [
        { label: 'File Type', value: dataset.fileType.toUpperCase() },
        { label: 'Total Rows', value: profile.rowCount.toLocaleString() },
        { label: 'Duplication', value: `${(profile.duplicateRatio * 100).toFixed(1)}%` },
      ],
      actionLabel: 'Inspect Raw Data',
      actionTab: 'upload' as NavTab,
    },
    {
      id: 'profile',
      stepNumber: '02',
      title: 'Statistical Profiling & Schema Classification',
      status: 'COMPLETED',
      statusColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      description: `Classified columns into ${profile.numericCols.length} metrics, ${profile.dimensionCols.length} dimensions, and ${profile.dateCols.length} temporal keys. Domain detected as ${profile.domain.toUpperCase()}.`,
      metrics: [
        { label: 'Domain', value: profile.domain.toUpperCase() },
        { label: 'Metric Columns', value: `${profile.metricCols.length}` },
        { label: 'Dimensions', value: `${profile.dimensionCols.length}` },
      ],
      actionLabel: 'View Statistical Profile',
      actionTab: 'profile' as NavTab,
    },
    {
      id: 'quality',
      stepNumber: '03',
      title: 'Deterministic Data Quality & Integrity Audit',
      status: quality.score >= 80 ? 'HEALTHY' : quality.score >= 60 ? 'WARNING' : 'CRITICAL',
      statusColor:
        quality.score >= 80
          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
          : 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      description: `Audited ${profile.totalCells.toLocaleString()} data cells. Detected ${profile.totalMissingCells.toLocaleString()} missing cells (${(profile.missingRatio * 100).toFixed(1)}% null ratio). Overall score: ${quality.score}/100.`,
      metrics: [
        { label: 'Quality Score', value: `${quality.score} / 100` },
        { label: 'Rating', value: quality.grade },
        { label: 'Missing Cells', value: profile.totalMissingCells.toLocaleString() },
      ],
      actionLabel: 'Audit Quality Controls',
      actionTab: 'quality' as NavTab,
    },
    {
      id: 'deterministic',
      stepNumber: '04',
      title: 'Deterministic Query & Mathematical Execution',
      status: 'ONLINE & FROZEN',
      statusColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      description: 'Executes exact in-memory counts, conditional aggregations, group-by breakdowns, and Pearson correlations without LLM approximation.',
      metrics: [
        { label: 'Engine', value: 'FROZEN IN-MEMORY' },
        { label: 'Precision', value: '100% FACTUAL' },
        { label: 'Active KPIs', value: `${kpis.length} tracked` },
      ],
      actionLabel: 'Query with AI Analyst',
      actionTab: 'analyst' as NavTab,
    },
    {
      id: 'insights',
      stepNumber: '05',
      title: 'Neural Explanation & Contextual Synthesis',
      status: isAiLoading ? 'SYNTHESIZING...' : insights.length > 0 ? 'ACTIVE' : 'READY TO RUN',
      statusColor: isAiLoading
        ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
        : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
      description: 'Translates calculated mathematical facts into executive insights and evidence-grounded operational recommendations via Gemini API with resilient fallback.',
      metrics: [
        { label: 'Insights Generated', value: `${insights.length}` },
        { label: 'AI Layer', value: 'DUAL-MODEL FALLBACK' },
        { label: 'State', value: isAiLoading ? 'Processing' : 'Standby' },
      ],
      actionLabel: 'View AI Insights',
      actionTab: 'insights' as NavTab,
    },
  ];

  return (
    <div className="flex-1 p-6 lg:p-8 space-y-6 max-w-6xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
              SBMA COMMAND ZONE
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-[10px] font-mono font-bold tracking-widest text-purple-400 uppercase">
              AUTONOMOUS PIPELINES
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
            Intelligence Workflows & Pipeline Monitor
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            End-to-end data lifecycle orchestration from ingestion to executive synthesis.
          </p>
        </div>

        <button
          onClick={onTriggerAIInsights}
          disabled={isAiLoading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/25 transition-all cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isAiLoading ? 'Synthesizing Pipeline...' : 'Run Full AI Synthesis'}</span>
        </button>
      </div>

      {/* Pipeline Status Summary Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900/90 via-purple-950/20 to-slate-900/90 border border-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center">
            <Activity className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">Pipeline Status: Autonomous Intelligence Active</span>
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                ● 5 / 5 OPERATIONAL
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Target Scope: <span className="text-slate-200 font-semibold">{dataset.name}</span> ({profile.rowCount.toLocaleString()} rows)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <Clock className="w-3.5 h-3.5 text-cyan-400" />
          <span>Deterministic execution: In-memory live</span>
        </div>
      </div>

      {/* Visual Pipeline Stages */}
      <div className="space-y-4">
        {pipelineStages.map((stage) => (
          <div
            key={stage.id}
            className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-purple-500/30 transition-all space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-slate-950 border border-slate-800 text-purple-400 font-mono text-xs font-bold flex items-center justify-center">
                  {stage.stepNumber}
                </span>
                <h4 className="text-sm font-semibold text-white tracking-tight">
                  {stage.title}
                </h4>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border self-start sm:self-auto ${stage.statusColor}`}>
                {stage.status}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed pl-10">
              {stage.description}
            </p>

            {/* Metrics Chips */}
            <div className="pl-10 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/40">
              <div className="flex flex-wrap items-center gap-2">
                {stage.metrics.map((m, idx) => (
                  <div key={idx} className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800/60 text-[11px] font-mono">
                    <span className="text-slate-500">{m.label}: </span>
                    <span className="text-slate-200 font-semibold">{m.value}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => onNavigate(stage.actionTab)}
                className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 font-medium transition-colors cursor-pointer"
              >
                <span>{stage.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
