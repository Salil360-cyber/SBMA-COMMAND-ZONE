import React from 'react';
import {
  Sparkles,
  Cpu,
  Database,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Bot,
  Activity,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';
import { NavTab } from './Sidebar';

interface AiCorePanelProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: Dataset | null;
  isAiLoading: boolean;
  aiAvailable?: boolean;
  onTriggerAIInsights: () => void;
  onNavigate: (tab: NavTab) => void;
}

export const AiCorePanel: React.FC<AiCorePanelProps> = ({
  isOpen,
  onClose,
  dataset,
  isAiLoading,
  aiAvailable = true,
  onTriggerAIInsights,
  onNavigate,
}) => {
  if (!isOpen) return null;

  const statusLabel = isAiLoading
    ? 'ANALYZING...'
    : aiAvailable
    ? 'READY'
    : 'LIMITED';

  const statusColor = isAiLoading
    ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
    : aiAvailable
    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    : 'text-amber-400 bg-amber-500/10 border-amber-500/30';

  return (
    <aside className="w-80 sm:w-96 bg-[#050813]/95 border-l border-slate-800/80 flex flex-col h-screen shrink-0 backdrop-blur-2xl z-30 transition-all select-none shadow-2xl shadow-purple-950/30">
      {/* Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80 bg-[#070b19]/80">
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-purple-900/40 border border-purple-500/30">
            <Cpu className="w-4 h-4 text-purple-300" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cyan-400 animate-ping opacity-75" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-wider text-white uppercase">SBMA AI CORE</span>
              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${statusColor}`}>
                ● {statusLabel}
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Mission-Control Operations Center</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
          title="Close AI Core Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
        {/* Glowing Futuristic AI Core Orb / Neural Rings */}
        <div className="relative p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-purple-500/25 flex flex-col items-center text-center overflow-hidden">
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute inset-0 bg-radial from-purple-600/20 via-cyan-500/5 to-transparent pointer-events-none" />

          {/* Animated Core Graphics & Rings */}
          <div className="relative w-32 h-32 my-2 flex items-center justify-center">
            {/* Outer Orbital Dotted Ring */}
            <div className="absolute inset-0 rounded-full border border-purple-500/30 border-dashed animate-orb-slow" />
            {/* Middle Rotating Cyan Ring */}
            <div className="absolute inset-2.5 rounded-full border-2 border-cyan-400/40 border-t-transparent border-b-transparent animate-orb-reverse" />
            {/* Inner Purple Ring */}
            <div className="absolute inset-5 rounded-full border border-purple-400/40 border-l-transparent animate-orb-slow" />

            {/* Glowing Orb Center */}
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-all ${
                isAiLoading
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 shadow-cyan-500/50 scale-110 animate-pulse'
                  : aiAvailable
                  ? 'bg-gradient-to-br from-purple-500 via-indigo-600 to-cyan-500 shadow-[0_0_25px_rgba(168,85,247,0.5)]'
                  : 'bg-gradient-to-br from-amber-600 to-slate-800 shadow-[0_0_20px_rgba(245,158,11,0.3)]'
              }`}
            >
              {isAiLoading ? (
                <RefreshCw className="w-6 h-6 text-white animate-spin" />
              ) : (
                <Sparkles className="w-6 h-6 text-white" />
              )}
            </div>
          </div>

          <div className="mt-2 space-y-1 relative z-10">
            <h4 className="text-sm font-bold text-white tracking-wide">
              {isAiLoading
                ? 'Synthesizing Neural Reasoning...'
                : aiAvailable
                ? 'SBMA AI CORE ONLINE'
                : 'DETERMINISTIC FALLBACK ACTIVE'}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAiLoading
                ? 'Executing neural semantic synthesis grounded in row-level calculations.'
                : dataset
                ? `Operational context locked to ${dataset.name} (${dataset.profile.rowCount.toLocaleString()} records).`
                : 'Connect an enterprise dataset to activate automated analysis.'}
            </p>
          </div>
        </div>

        {/* Current Task & Status Section (Requirement 8 specification) */}
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
            <span className="text-[10px] uppercase font-bold text-slate-400">Current Task</span>
            <span className="text-[10px] text-cyan-400 font-semibold">
              {isAiLoading
                ? 'Synthesizing query insight'
                : dataset
                ? 'Analyzing uploaded dataset'
                : 'Standing by for dataset intake'}
            </span>
          </div>

          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Status:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Deterministic analysis complete</span>
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400">AI Explanation:</span>
              {aiAvailable ? (
                <span className="text-cyan-300 font-semibold">Available</span>
              ) : (
                <span className="text-amber-400 font-semibold">AI explanation temporarily unavailable</span>
              )}
            </div>
          </div>
        </div>

        {/* Engine Architecture Dual-Layer Badges */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
            <span>Engine Architecture</span>
            <span className="text-[10px] text-purple-400 font-mono">DUAL-LAYER</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-slate-200 font-medium">Deterministic Engine</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-semibold">100% FACTUAL</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-normal pl-5.5">
              Exact calculations executed in-memory against canonical dataset rows. Zero numerical hallucinations.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                {aiAvailable ? (
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span className="text-slate-200 font-medium">AI Reasoning Layer</span>
              </div>
              <span className={`text-[10px] font-mono font-semibold ${aiAvailable ? 'text-cyan-400' : 'text-amber-400'}`}>
                {aiAvailable ? 'GEMINI 3.8' : 'STANDBY FALLBACK'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-normal pl-5.5">
              {aiAvailable
                ? 'Translates natural language questions and synthesizes qualitative narrative.'
                : 'Deterministic calculations remain 100% operational while AI explanation reconnects.'}
            </p>
          </div>
        </div>

        {/* Quick Operations Directives */}
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
            Operational Directives
          </div>

          <div className="space-y-1.5">
            <button
              onClick={() => {
                onNavigate('analyst');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800/80 text-xs font-medium text-slate-200 transition-all group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Bot className="w-3.5 h-3.5 text-purple-400" />
                <span>Launch SBMA AI Analyst</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-purple-300 transition-transform group-hover:translate-x-0.5" />
            </button>

            {dataset && (
              <button
                onClick={() => {
                  onTriggerAIInsights();
                  onClose();
                }}
                disabled={isAiLoading}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/30 text-xs font-medium text-purple-200 transition-all group cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Synthesize Executive Insights</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-purple-400 group-hover:translate-x-0.5" />
              </button>
            )}

            <button
              onClick={() => {
                onNavigate('quality');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800/80 text-xs font-medium text-slate-200 transition-all group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Inspect Data Quality Health</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="p-3.5 border-t border-slate-800/80 bg-[#050813] text-center">
        <p className="text-[10px] text-slate-500 font-mono tracking-wider">
          SBMA COMMAND ZONE • ENTERPRISE CORE
        </p>
      </div>
    </aside>
  );
};
