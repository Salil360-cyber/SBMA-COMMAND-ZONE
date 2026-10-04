import React, { useState, useMemo } from 'react';
import {
  Bell,
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Filter,
  Activity,
  Database,
  ExternalLink,
} from 'lucide-react';
import { Dataset, IssueSeverity } from '../../types/dataset';
import { NavTab } from '../layout/Sidebar';

interface AlertsViewProps {
  dataset: Dataset | null;
  onNavigate: (tab: NavTab) => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({ dataset, onNavigate }) => {
  const [severityFilter, setSeverityFilter] = useState<'ALL' | IssueSeverity>('ALL');

  if (!dataset) {
    return (
      <div className="flex-1 p-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
          <Bell className="w-6 h-6 text-amber-400" />
        </div>
        <h3 className="text-lg font-bold text-white">No Dataset Ingested for Alert Telemetry</h3>
        <p className="text-xs text-slate-400 max-w-md">
          Connect an enterprise dataset through Data Intake to initialize continuous health, anomaly, and threshold monitoring.
        </p>
        <button
          onClick={() => onNavigate('upload')}
          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/25 transition-all cursor-pointer"
        >
          Data Intake →
        </button>
      </div>
    );
  }

  const { quality, profile, insights } = dataset;

  // Build unified alert stream derived strictly from real dataset properties
  const allAlerts = useMemo(() => {
    const list: {
      id: string;
      title: string;
      severity: IssueSeverity;
      category: 'DATA_QUALITY' | 'STATISTICAL_ANOMALY' | 'SCHEMA_HEALTH';
      description: string;
      impact: string;
      targetColumn?: string;
      recommendation: string;
      timestamp: string;
    }[] = [];

    // 1. Data Quality Issues
    quality.issues.forEach((issue) => {
      const colLabel = issue.affectedColumns.length > 0 ? issue.affectedColumns.join(', ') : 'Dataset Wide';
      list.push({
        id: issue.id,
        title: `${issue.category.replace(/_/g, ' ').toUpperCase()}: ${colLabel}`,
        severity: issue.severity,
        category: 'DATA_QUALITY',
        description: issue.description,
        impact: `Severity: ${issue.severity.toUpperCase()}`,
        targetColumn: colLabel,
        recommendation: issue.recommendedAction,
        timestamp: 'Real-time Ingestion Audit',
      });
    });

    // 2. Statistical Anomaly Insights
    insights
      .filter((i) => i.category === 'ANOMALY')
      .forEach((ins) => {
        list.push({
          id: ins.id,
          title: `STATISTICAL ANOMALY: ${ins.title}`,
          severity: ins.impact === 'high' ? 'critical' : 'warning',
          category: 'STATISTICAL_ANOMALY',
          description: ins.explanation,
          impact: `Detected via ${ins.calculationBasis}`,
          targetColumn: ins.fieldsUsed?.[0],
          recommendation: ins.recommendation,
          timestamp: 'Deterministic Synthesis',
        });
      });

    // 3. Outlier alerts for numeric columns
    profile.columns
      .filter((c) => (c.outliersCount || 0) > 0)
      .slice(0, 3)
      .forEach((c) => {
        list.push({
          id: `outlier-${c.name}`,
          title: `DISTRIBUTION SHIFT: ${c.name}`,
          severity: (c.outliersCount || 0) > 20 ? 'warning' : 'info',
          category: 'SCHEMA_HEALTH',
          description: `Identified ${c.outliersCount} statistical outlier values outside IQR (1.5x threshold). Range: ${c.min} to ${c.max}.`,
          impact: 'May skew arithmetic averages and linear regression parameters.',
          targetColumn: c.name,
          recommendation: 'Evaluate median metric instead of mean for skewed distributions.',
          timestamp: 'Moments Audit',
        });
      });

    return list;
  }, [quality.issues, insights, profile.columns]);

  const filteredAlerts = useMemo(() => {
    if (severityFilter === 'ALL') return allAlerts;
    return allAlerts.filter((a) => a.severity === severityFilter);
  }, [allAlerts, severityFilter]);

  const criticalCount = allAlerts.filter((a) => a.severity === 'critical').length;
  const warningCount = allAlerts.filter((a) => a.severity === 'warning').length;
  const infoCount = allAlerts.filter((a) => a.severity === 'info').length;

  return (
    <div className="flex-1 p-6 lg:p-8 space-y-6 max-w-6xl mx-auto w-full">
      {/* Alert Header Summary */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-indigo-950/40 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
              COMMAND TELEMETRY
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-xs font-semibold text-purple-300">INCIDENT & THRESHOLD AUDIT</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <span>Active Dataset Alerts & Anomalies</span>
          </h2>
          <p className="text-xs text-slate-400 max-w-xl">
            Derived directly from deterministic inspection of {dataset.name} ({profile.rowCount.toLocaleString()} rows).
            Monitors missingness rates, duplicate rows, zero-variance columns, and statistical anomalies.
          </p>
        </div>

        {/* Severity Count Grid */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-red-950/40 border border-red-500/30 text-center">
            <span className="text-base font-black font-mono text-red-400 block leading-tight">{criticalCount}</span>
            <span className="text-[9px] uppercase font-bold text-red-300">Critical</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-amber-950/40 border border-amber-500/30 text-center">
            <span className="text-base font-black font-mono text-amber-400 block leading-tight">{warningCount}</span>
            <span className="text-[9px] uppercase font-bold text-amber-300">Warnings</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-center">
            <span className="text-base font-black font-mono text-cyan-400 block leading-tight">{infoCount}</span>
            <span className="text-[9px] uppercase font-bold text-cyan-300">Info</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Remediation Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          {(['ALL', 'critical', 'warning', 'info'] as const).map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                severityFilter === sev
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {sev === 'ALL' ? 'All Alerts' : sev} ({sev === 'ALL' ? allAlerts.length : allAlerts.filter(a => a.severity === sev).length})
            </button>
          ))}
        </div>

        <button
          onClick={() => onNavigate('quality')}
          className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <span>Open Data Quality Control</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Alert Feed */}
      {filteredAlerts.length === 0 ? (
        <div className="p-12 rounded-2xl bg-slate-900/40 border border-slate-800 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
          <h4 className="text-sm font-bold text-white">No Active Alerts In Current Filter</h4>
          <p className="text-xs text-slate-400">All audit parameters within normal baseline limits.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-xl border transition-all ${
                alert.severity === 'critical'
                  ? 'bg-red-950/20 border-red-500/30 hover:border-red-500/50'
                  : alert.severity === 'warning'
                  ? 'bg-amber-950/20 border-amber-500/30 hover:border-amber-500/50'
                  : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  {alert.severity === 'critical' ? (
                    <AlertOctagon className="w-4 h-4 text-red-400 shrink-0" />
                  ) : alert.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                  )}
                  <h4 className="text-xs font-bold text-white font-mono tracking-tight">
                    {alert.title}
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                      alert.severity === 'critical'
                        ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                        : alert.severity === 'warning'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    }`}
                  >
                    {alert.severity}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono hidden md:inline">
                    {alert.timestamp}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed pl-6.5">
                {alert.description}
              </p>

              <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] pl-6.5 text-slate-400 font-mono">
                <div>
                  <span className="text-slate-500">Impact: </span>
                  <span className="text-slate-300">{alert.impact}</span>
                </div>
                <div className="text-purple-300">
                  <span className="text-slate-500">Directive: </span>
                  {alert.recommendation}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
