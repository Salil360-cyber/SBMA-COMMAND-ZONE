import React from 'react';
import {
  Settings2,
  Download,
  Database,
  Shield,
  Cpu,
  Trash2,
  FileSpreadsheet,
  FileCode,
  CheckCircle2,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';
import Papa from 'papaparse';

interface SettingsViewProps {
  dataset: Dataset | null;
  onClearDataset: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  dataset,
  onClearDataset,
}) => {
  // Download CSV
  const handleDownloadCSV = () => {
    if (!dataset) return;
    const csv = Papa.unparse(dataset.data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SBMA_${dataset.name.replace(/\s+/g, '_')}_cleaned.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Download JSON
  const handleDownloadJSON = () => {
    if (!dataset) return;
    const jsonStr = JSON.stringify(dataset.data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SBMA_${dataset.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Download Complete Profile Audit
  const handleDownloadAudit = () => {
    if (!dataset) return;
    const audit = {
      dataset: dataset.name,
      fileName: dataset.fileName,
      profile: dataset.profile,
      qualityScore: dataset.quality,
      kpis: dataset.kpis,
      generatedInsights: dataset.insights,
      exportedAt: new Date().toISOString(),
    };
    const jsonStr = JSON.stringify(audit, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SBMA_Audit_Report_${dataset.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 p-8 space-y-8 max-w-5xl mx-auto w-full">
      {/* 1. Active Dataset Information Card */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Active Dataset Overview</h3>
              <p className="text-xs text-slate-400">Current session metadata and memory footprint</p>
            </div>
          </div>
          {dataset && (
            <button
              onClick={onClearDataset}
              className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Unload Dataset</span>
            </button>
          )}
        </div>

        {dataset ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[10px] text-slate-400 font-sans uppercase">Filename</span>
              <p className="text-white font-semibold mt-1 truncate" title={dataset.fileName}>
                {dataset.fileName}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[10px] text-slate-400 font-sans uppercase">Record Count</span>
              <p className="text-cyan-400 font-bold mt-1">{dataset.profile.rowCount.toLocaleString()} rows</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[10px] text-slate-400 font-sans uppercase">Column Count</span>
              <p className="text-indigo-400 font-bold mt-1">{dataset.profile.columnCount} dimensions</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[10px] text-slate-400 font-sans uppercase">Quality Score</span>
              <p className="text-emerald-400 font-bold mt-1">{dataset.quality.score} / 100</p>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-slate-400">
            No dataset loaded in current session. Upload a file from the Data Upload tab.
          </div>
        )}
      </div>

      {/* 2. Data Export Suite */}
      {dataset && (
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-400" />
              <span>Export Processed Data & Reports</span>
            </h3>
            <p className="text-xs text-slate-400">Download sanitized data tables or full mathematical audit logs</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <button
              onClick={handleDownloadCSV}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-indigo-500/40 text-left transition-all group cursor-pointer"
            >
              <FileSpreadsheet className="w-5 h-5 text-cyan-400 mb-2" />
              <h4 className="text-xs font-bold text-white group-hover:text-indigo-300">Cleaned CSV Dataset</h4>
              <p className="text-[11px] text-slate-400 mt-1">Export formatted table for Excel, Tableau, or Power BI.</p>
            </button>

            <button
              onClick={handleDownloadJSON}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-indigo-500/40 text-left transition-all group cursor-pointer"
            >
              <FileCode className="w-5 h-5 text-amber-400 mb-2" />
              <h4 className="text-xs font-bold text-white group-hover:text-amber-300">JSON Record Array</h4>
              <p className="text-[11px] text-slate-400 mt-1">Export structured JSON objects for developer APIs.</p>
            </button>

            <button
              onClick={handleDownloadAudit}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-indigo-500/40 text-left transition-all group cursor-pointer"
            >
              <Download className="w-5 h-5 text-emerald-400 mb-2" />
              <h4 className="text-xs font-bold text-white group-hover:text-emerald-300">Complete Audit Report</h4>
              <p className="text-[11px] text-slate-400 mt-1">Schema, moments, quality penalties, and AI insights.</p>
            </button>
          </div>
        </div>
      )}

      {/* 3. AI Architecture & Security Verification */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="text-sm font-bold text-white">Security & Zero-Data-Leakage Architecture</h3>
            <p className="text-xs text-slate-400">Strict adherence to enterprise privacy and deterministic analytics</p>
          </div>
        </div>

        <div className="space-y-3 pt-2 text-xs text-slate-300 leading-relaxed">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Local-First Mathematical Profiling: </span>
              <span>All sums, medians, standard deviations, correlations, and outliers are computed locally in high-performance Web Worker / memory. Raw rows are never bulk-streamed to third-party endpoints.</span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Model Tier: Gemini 3.8 Flash: </span>
              <span>Gemini is invoked exclusively via secure server-side Express proxy endpoints (<code className="text-indigo-400">/api/gemini/*</code>) using pre-calculated aggregation summaries.</span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Zero Persistence of Raw Files: </span>
              <span>Uploaded CSV, XLSX, and JSON files exist strictly in temporary browser and server memory for the duration of your session.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
