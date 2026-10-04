import React from 'react';
import {
  Sparkles,
  Bot,
  Database,
  Cpu,
  Layers,
  Menu,
  Activity,
  Sliders,
  PanelRight,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';
import { NavTab } from './Sidebar';

interface HeaderProps {
  currentTab: NavTab;
  dataset: Dataset | null;
  onNavigate: (tab: NavTab) => void;
  onTriggerAIInsights: () => void;
  isAiLoading?: boolean;
  aiAvailable?: boolean;
  dataEngineStatus?: 'READY' | 'PROCESSING';
  onToggleAiCore?: () => void;
  isAiCoreOpen?: boolean;
  onOpenMobileSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  dataset,
  onNavigate,
  onTriggerAIInsights,
  isAiLoading = false,
  aiAvailable = true,
  dataEngineStatus = 'READY',
  onToggleAiCore,
  isAiCoreOpen = false,
  onOpenMobileSidebar,
}) => {
  const titles: Record<NavTab, { title: string; subtitle: string }> = {
    dashboard: {
      title: 'COMMAND CENTER',
      subtitle: 'Unified AI-powered business intelligence workspace & KPI telemetry',
    },
    upload: {
      title: 'DATA INTAKE & INGESTION',
      subtitle: 'Upload CSV, Excel, or JSON datasets or select verified benchmark corpuses',
    },
    profile: {
      title: 'DATA PROFILE INTELLIGENCE',
      subtitle: 'Statistical distributions, column types, cardinality, missingness, and data schema',
    },
    quality: {
      title: 'DATA QUALITY CONTROL',
      subtitle: 'Deterministic quality scoring (0–100), automated health audit, and remediation',
    },
    explore: {
      title: 'AI ANALYSIS & STATISTICAL ENGINE',
      subtitle: '5-number summaries, Pearson correlation matrix, and multi-variable pivot engine',
    },
    visualizations: {
      title: 'INTELLIGENCE VISUALIZATIONS',
      subtitle: 'Multi-dimensional visual matrix with exact dataset aggregations and custom builder',
    },
    insights: {
      title: 'SBMA AI INSIGHTS',
      subtitle: 'Autonomous pattern discovery separating deterministic facts from AI interpretation',
    },
    analyst: {
      title: 'SBMA AI ANALYST',
      subtitle: 'Natural language query planner with row-level deterministic execution & Gemini reasoning',
    },
    reports: {
      title: 'EXECUTIVE DOSSIER & REPORTS',
      subtitle: 'Validated business intelligence dossier export and audit reporting',
    },
    workflows: {
      title: 'INTELLIGENCE WORKFLOWS',
      subtitle: 'End-to-end multi-stage autonomous analytical pipeline monitor',
    },
    alerts: {
      title: 'SYSTEM ALERTS & HEALTH ANOMALIES',
      subtitle: 'Critical quality alerts, distributional shifts, and threshold telemetry',
    },
    monitor: {
      title: 'OPERATIONS & TELEMETRY MONITOR',
      subtitle: 'Deterministic engine throughput, in-memory cache, and Gemini proxy latency',
    },
    settings: {
      title: 'PLATFORM CONFIGURATION & AUDIT',
      subtitle: 'Data sanitization exports, engine parameter inspect, and session state memory',
    },
  };

  const { title, subtitle } = titles[currentTab] || {
    title: 'SBMA COMMAND ZONE',
    subtitle: 'AI-Powered Business Intelligence Command Center',
  };

  return (
    <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-[#050813]/90 backdrop-blur-md flex items-center justify-between sticky top-0 z-30 select-none">
      {/* Left: Mobile hamburger & Context Header */}
      <div className="flex items-center gap-3 min-w-0">
        {onOpenMobileSidebar && (
          <button
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            title="Open Navigation"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase hidden sm:inline">
              SBMA COMMAND ZONE
            </span>
            <span className="text-slate-600 hidden sm:inline">/</span>
            <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
              {title}
            </h1>
          </div>
          <p className="text-[11px] text-slate-400 truncate hidden md:block">{subtitle}</p>
        </div>
      </div>

      {/* Center / Right: Global Command Status Displays (Requirement 6) */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Current Dataset Indicator */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
          <Database className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <div className="flex items-center gap-1.5 font-mono">
            <span className="text-slate-400 text-[10px] uppercase">Dataset:</span>
            <span className="font-semibold text-white truncate max-w-[130px]">
              {dataset ? dataset.name : 'None'}
            </span>
          </div>
        </div>

        {/* Rows & Columns Counter */}
        {dataset && (
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] font-mono">
            <div className="flex items-center gap-1">
              <span className="text-slate-400">Rows:</span>
              <span className="font-bold text-cyan-300">{dataset.profile.rowCount.toLocaleString()}</span>
            </div>
            <span className="text-slate-600">•</span>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">Cols:</span>
              <span className="font-bold text-purple-300">{dataset.profile.columnCount}</span>
            </div>
          </div>
        )}

        {/* Data Engine Status Indicator */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-[10px] font-mono">
          <span className="text-slate-400 uppercase">Engine:</span>
          {dataEngineStatus === 'PROCESSING' || isAiLoading ? (
            <span className="inline-flex items-center gap-1 text-cyan-400 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              PROCESSING
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              READY
            </span>
          )}
        </div>

        {/* AI Status Indicator (Strict truthfulness: ONLINE or TEMPORARILY UNAVAILABLE) */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-[10px] font-mono">
          <span className="text-slate-400 uppercase">AI Status:</span>
          {aiAvailable ? (
            <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#10b981]" />
              ONLINE
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              TEMPORARILY UNAVAILABLE
            </span>
          )}
        </div>

        {/* Ask AI Analyst Quick Link */}
        <button
          onClick={() => onNavigate('analyst')}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/40 hover:bg-purple-900/60 border border-purple-500/40 text-purple-200 text-xs font-semibold transition-all shadow-[0_0_12px_rgba(168,85,247,0.2)] cursor-pointer"
        >
          <Bot className="w-3.5 h-3.5 text-cyan-300" />
          <span>Ask Analyst</span>
        </button>

        {/* Toggle SBMA AI CORE Right Panel Button */}
        {onToggleAiCore && (
          <button
            onClick={onToggleAiCore}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              isAiCoreOpen
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700/80'
            }`}
            title="Toggle SBMA AI CORE contextual operations panel"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden xl:inline">AI CORE</span>
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </header>
  );
};
