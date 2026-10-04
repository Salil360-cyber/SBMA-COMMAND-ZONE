import React from 'react';
import {
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Database,
  Sliders,
  Check,
  Zap,
} from 'lucide-react';
import { Dataset, DataQualityIssue, IssueSeverity } from '../../types/dataset';

interface QualityViewProps {
  dataset: Dataset;
  onApplyCleanup?: (cleanedData: Record<string, any>[]) => void;
}

export const QualityView: React.FC<QualityViewProps> = ({ dataset, onApplyCleanup }) => {
  const { quality, profile, data } = dataset;

  const getSeverityBadge = (severity: IssueSeverity) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/25 uppercase tracking-wider">
            <AlertOctagon className="w-3 h-3" /> Critical
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/25 uppercase tracking-wider">
            <AlertTriangle className="w-3 h-3" /> Warning
          </span>
        );
      case 'info':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 uppercase tracking-wider">
            <Info className="w-3 h-3" /> Informational
          </span>
        );
    }
  };

  // Status Level: HEALTHY, WARNING, CRITICAL derived directly from score
  const overallStatus: 'HEALTHY' | 'WARNING' | 'CRITICAL' =
    quality.score >= 80 ? 'HEALTHY' : quality.score >= 60 ? 'WARNING' : 'CRITICAL';

  const overallStatusColor =
    overallStatus === 'HEALTHY'
      ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
      : overallStatus === 'WARNING'
      ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
      : 'text-red-400 bg-red-500/10 border-red-500/30';

  // Perform client-side non-destructive cleanup
  const handleAutoClean = () => {
    if (!onApplyCleanup) return;
    // 1. Remove duplicate rows
    const seen = new Set<string>();
    let clean = data.filter((row) => {
      const key = JSON.stringify(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // 2. Drop columns with >90% missing
    const emptyCols = new Set(profile.columns.filter((c) => c.missingPct > 90).map((c) => c.name));
    if (emptyCols.size > 0) {
      clean = clean.map((r) => {
        const copy = { ...r };
        emptyCols.forEach((col) => delete copy[col]);
        return copy;
      });
    }

    onApplyCleanup(clean);
  };

  return (
    <div className="flex-1 p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full select-text">
      {/* 1. Header: DATA QUALITY CONTROL (Requirement 11) */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-indigo-950/40 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-purple-950/20">
        <div className="flex items-center gap-6 w-full md:w-auto">
          {/* Radial score gauge */}
          <div className="relative w-24 h-24 rounded-3xl bg-slate-950/90 border border-purple-500/30 flex flex-col items-center justify-center shrink-0 shadow-lg shadow-purple-500/20">
            <span className="text-3xl font-black text-white font-mono leading-none tracking-tight">
              {quality.score}
            </span>
            <span className="text-[9px] uppercase font-bold text-cyan-400 mt-1 font-mono">/ 100 Score</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
                SBMA COMMAND ZONE
              </span>
              <span className="text-slate-600">/</span>
              <h2 className="text-lg font-black text-white tracking-tight uppercase font-mono">
                DATA QUALITY CONTROL
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${overallStatusColor}`}>
                STATUS: {overallStatus}
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 font-mono">
                <CheckCircle2 className="w-3.5 h-3.5" /> Grade {quality.grade} • {quality.cleanCellsPct}% Clean Cells
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
              Calculated deterministically from actual dataset properties: missing rates, duplicate records,
              statistical outliers, and column cardinality.
            </p>
          </div>
        </div>

        {quality.totalIssues > 0 && onApplyCleanup && (
          <button
            onClick={handleAutoClean}
            className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-lg shadow-purple-600/30 transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-cyan-300" />
            <span>Remediate Identified Issues</span>
          </button>
        )}
      </div>

      {/* 2. Key Audit Metrics Grid (Requirement 11: missing, duplicates, type issues, anomalies) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono">
        <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Missing Values</span>
          <div className="text-xl font-black text-white mt-1">
            {profile.totalMissingCells.toLocaleString()}
          </div>
          <span className="text-[10px] text-slate-400">
            {(profile.missingRatio * 100).toFixed(1)}% of total data cells
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Duplicate Records</span>
          <div className="text-xl font-black text-white mt-1">
            {profile.duplicateRowsCount}
          </div>
          <span className="text-[10px] text-slate-400">
            {profile.duplicateRowsCount === 0 ? 'Zero duplicates verified' : 'Candidate duplicate rows'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Statistical Outliers</span>
          <div className="text-xl font-black text-cyan-300 mt-1">
            {profile.columns.reduce((acc, c) => acc + (c.outliersCount || 0), 0)}
          </div>
          <span className="text-[10px] text-slate-400">Values exceeding 1.5x IQR</span>
        </div>

        <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Identified Issues</span>
          <div className="text-xl font-black text-purple-300 mt-1">
            {quality.totalIssues}
          </div>
          <span className="text-[10px] text-slate-400">
            {quality.criticalCount} critical • {quality.warningCount} warnings
          </span>
        </div>
      </div>

      {/* 3. Identified Quality Findings Feed */}
      <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            IDENTIFIED QUALITY FINDINGS & REMEDIATION
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">
            {quality.issues.length} finding(s)
          </span>
        </div>

        {quality.issues.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-xs text-white font-semibold">Zero data quality defects detected.</p>
            <p className="text-[11px] text-slate-400">Dataset meets enterprise data health standards.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {quality.issues.map((issue) => (
              <div
                key={issue.id}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-purple-500/30 transition-all space-y-2"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {getSeverityBadge(issue.severity)}
                    <span className="text-xs font-bold text-white font-mono">{issue.description}</span>
                  </div>
                  {issue.affectedColumns && issue.affectedColumns.length > 0 && (
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      Column: {issue.affectedColumns.join(', ')}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 pl-1 font-mono">
                  Severity: {issue.severity.toUpperCase()} • Affected: {issue.count} instances
                </p>

                <div className="pt-2 border-t border-slate-800/60 flex items-center gap-2 text-[11px] font-mono text-purple-300 pl-1">
                  <span className="text-slate-500">Directive:</span>
                  <span>{issue.recommendedAction}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Column-Level Quality Health Breakdown (Requirement 11) */}
      <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            COLUMN-LEVEL QUALITY AUDIT
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">
            {profile.columns.length} columns inspected
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800/80">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px] font-mono">
              <tr>
                <th className="py-2.5 px-3">Column Name</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Clean Records %</th>
                <th className="py-2.5 px-3">Missing Cells</th>
                <th className="py-2.5 px-3">Outliers</th>
                <th className="py-2.5 px-3">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px] text-slate-300">
              {profile.columns.map((col) => {
                const cleanPct = ((1 - col.missingPct / 100) * 100).toFixed(1);
                const isHealthy = col.missingPct === 0 && (col.outliersCount || 0) < 5;
                const isCritical = col.missingPct > 20;
                const status = isHealthy ? 'HEALTHY' : isCritical ? 'CRITICAL' : 'WARNING';
                const statusColor =
                  status === 'HEALTHY'
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                    : status === 'WARNING'
                    ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                    : 'text-red-400 bg-red-500/10 border-red-500/20';

                return (
                  <tr key={col.name} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-2 px-3 font-semibold text-white truncate max-w-[180px]">
                      {col.name}
                    </td>
                    <td className="py-2 px-3 text-slate-400 uppercase text-[10px]">{col.type}</td>
                    <td className="py-2 px-3 text-cyan-300">{cleanPct}%</td>
                    <td className="py-2 px-3">
                      {col.missingCount > 0 ? (
                        <span className="text-amber-400 font-semibold">{col.missingCount}</span>
                      ) : (
                        <span className="text-slate-500">0</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-slate-400">{col.outliersCount || 0}</td>
                    <td className="py-2 px-3">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${statusColor}`}>
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
