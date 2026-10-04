import React, { useState } from 'react';
import {
  LayoutDashboard,
  UploadCloud,
  FileSpreadsheet,
  ShieldCheck,
  Compass,
  BarChart2,
  Sparkles,
  BotMessageSquare,
  FileText,
  GitBranch,
  Bell,
  Activity,
  Settings2,
  Database,
  Cpu,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';

export type NavTab =
  | 'dashboard'
  | 'upload'
  | 'profile'
  | 'quality'
  | 'explore'
  | 'insights'
  | 'visualizations'
  | 'analyst'
  | 'reports'
  | 'workflows'
  | 'alerts'
  | 'monitor'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  dataset: Dataset | null;
  aiConnected?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  dataset,
  aiConnected = true,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; badge: string | null }[] = [
    { id: 'dashboard', label: 'COMMAND CENTER', icon: LayoutDashboard, badge: null },
    { id: 'upload', label: 'DATA INTAKE', icon: UploadCloud, badge: dataset ? `${dataset.profile.rowCount}` : null },
    { id: 'profile', label: 'DATA PROFILE', icon: FileSpreadsheet, badge: dataset ? `${dataset.profile.columnCount}c` : null },
    { id: 'quality', label: 'DATA QUALITY', icon: ShieldCheck, badge: dataset ? `${dataset.quality.score}` : null },
    { id: 'explore', label: 'AI ANALYSIS', icon: Compass, badge: null },
    { id: 'insights', label: 'AI INSIGHTS', icon: Sparkles, badge: dataset?.insights.length ? `${dataset.insights.length}` : 'AI' },
    { id: 'visualizations', label: 'VISUALIZATIONS', icon: BarChart2, badge: null },
    { id: 'analyst', label: 'AI ANALYST', icon: BotMessageSquare, badge: 'LIVE' },
    { id: 'reports', label: 'REPORTS', icon: FileText, badge: null },
    { id: 'workflows', label: 'WORKFLOWS', icon: GitBranch, badge: 'OPS' },
    { id: 'alerts', label: 'ALERTS', icon: Bell, badge: dataset?.quality.totalIssues ? `${dataset.quality.totalIssues}` : null },
    { id: 'monitor', label: 'SYSTEM MONITOR', icon: Activity, badge: 'OK' },
    { id: 'settings', label: 'SETTINGS', icon: Settings2, badge: null },
  ];

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const sidebarContent = (
    <aside
      className={`h-screen bg-[#050813] border-r border-slate-800/80 flex flex-col shrink-0 select-none transition-all duration-300 relative z-40 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 bg-[#070b19]/80 backdrop-blur">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-cyan-400 flex items-center justify-center shrink-0 shadow-lg shadow-purple-600/30 border border-purple-400/30">
            <Sparkles className="w-5 h-5 text-white" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#22d3ee]" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black tracking-wider text-white text-sm uppercase">SBMA AI</span>
                <span className="text-[9px] uppercase font-mono font-bold px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  v3.8
                </span>
              </div>
              <span className="text-[10px] text-cyan-400 font-mono font-semibold tracking-wider uppercase truncate">
                COMMAND ZONE
              </span>
              <span className="text-[8px] text-slate-500 font-medium tracking-tight uppercase">
                AI Business Intelligence
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse / Mobile Close Button */}
        <div className="flex items-center gap-1">
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto custom-scrollbar">
        {!isCollapsed && (
          <div className="px-3 pb-1.5 text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
            <span>OPERATIONAL MODULES</span>
            <span className="text-cyan-400/80 text-[8px]">13 ACTIVE</span>
          </div>
        )}

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center rounded-xl text-xs font-semibold tracking-wide transition-all group relative cursor-pointer ${
                isCollapsed
                  ? 'justify-center p-3'
                  : 'justify-between px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-gradient-to-r from-purple-900/60 to-indigo-950/70 text-white border border-purple-500/40 shadow-[0_0_20px_rgba(168,85,247,0.25)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
              }`}
            >
              {/* Left active cyan/purple glow bar */}
              {isActive && (
                <div className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-gradient-to-b from-cyan-400 to-purple-500 shadow-[0_0_10px_#06b6d4]" />
              )}

              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 transition-transform group-hover:scale-110 shrink-0 ${
                    isActive ? 'text-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </div>

              {!isCollapsed && item.badge && (
                <span
                  className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Dataset & Engine Status Card */}
      <div className="p-3 border-t border-slate-800/80 bg-[#050813]/90">
        {!isCollapsed ? (
          <>
            {dataset ? (
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-purple-500/20 space-y-1.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <Database className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-xs font-bold text-white truncate max-w-[130px]" title={dataset.name}>
                      {dataset.name}
                    </span>
                  </div>
                  {dataset.isDemo ? (
                    <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
                      BENCHMARK
                    </span>
                  ) : (
                    <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                      ENTERPRISE
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>{dataset.profile.rowCount.toLocaleString()} rows</span>
                  <span className="text-purple-400 font-semibold">{dataset.profile.columnCount} cols</span>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-900/40 border border-slate-800/80 text-center">
                <p className="text-[11px] text-slate-400">No active dataset</p>
                <button
                  onClick={() => handleNavClick('upload')}
                  className="mt-1 text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold underline cursor-pointer"
                >
                  Data Intake →
                </button>
              </div>
            )}

            {/* AI Architecture Indicator */}
            <div className="mt-2.5 flex items-center justify-between px-1 text-[10px] font-mono">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
                <span>Deterministic</span>
              </div>
              <div className="flex items-center gap-1 text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#10b981]" />
                <span>LOCKED</span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-10 h-10 rounded-xl bg-slate-900/80 border border-purple-500/30 flex items-center justify-center text-cyan-400 cursor-pointer"
              title={dataset ? `${dataset.name} (${dataset.profile.rowCount} rows)` : 'No dataset'}
              onClick={() => handleNavClick('upload')}
            >
              <Database className="w-4 h-4" />
            </div>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:block shrink-0">{sidebarContent}</div>

      {/* Mobile Drawer Sheet */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
