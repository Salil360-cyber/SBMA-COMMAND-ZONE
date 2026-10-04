import React, { useRef } from 'react';
import {
  FileText,
  Download,
  Printer,
  ShieldCheck,
  Sparkles,
  BarChart3,
  Calendar,
  Layers,
  CheckCircle2,
  AlertCircle,
  Database,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';
import { NavTab } from '../layout/Sidebar';
import { exportDatasetToCSV, exportDatasetToJSON } from '../../utils/dataExporter';

interface ReportsViewProps {
  dataset: Dataset | null;
  onNavigate: (tab: NavTab) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ dataset, onNavigate }) => {
  const printRef = useRef<HTMLDivElement>(null);

  if (!dataset) {
    return (
      <div className="flex-1 p-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
          <FileText className="w-6 h-6 text-purple-400" />
        </div>
        <h3 className="text-lg font-bold text-white">No Dataset Connected for Report Generation</h3>
        <p className="text-xs text-slate-400 max-w-md">
          Please upload an enterprise dataset or select a benchmark to generate a validated executive intelligence dossier.
        </p>
        <button
          onClick={() => onNavigate('upload')}
          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/25 transition-all cursor-pointer"
        >
          Connect Data Intake →
        </button>
      </div>
    );
  }

  const { profile, quality, kpis, insights } = dataset;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCSV = () => {
    exportDatasetToCSV(dataset.data, `${dataset.name.toLowerCase().replace(/\s+/g, '_')}_validated_report.csv`);
  };

  const handleDownloadJSON = () => {
    exportDatasetToJSON(dataset.data, `${dataset.name.toLowerCase().replace(/\s+/g, '_')}_executive_dossier.json`);
  };

  return (
    <div className="flex-1 p-6 lg:p-8 space-y-6 max-w-6xl mx-auto w-full">
      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
              SBMA COMMAND ZONE
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-[10px] font-mono font-bold tracking-widest text-purple-400 uppercase">
              EXECUTIVE DOSSIER
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
            Executive Intelligence Report
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Deterministic audit & executive findings generated from canonical data.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-cyan-400" />
            <span>Print Dossier</span>
          </button>
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md shadow-purple-600/20 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleDownloadJSON}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-purple-500/30 text-purple-300 hover:text-white text-xs font-medium transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Printable Report Document Body */}
      <div ref={printRef} className="space-y-6">
        {/* Section 1: Report Overview */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 text-xs text-slate-400">
            <span className="font-mono uppercase tracking-wider text-[11px] text-purple-300 font-semibold">
              01. Report Overview & Provenance
            </span>
            <span>Generated: {new Date().toLocaleDateString()}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-xs">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <span className="text-[10px] text-slate-500 block uppercase">Target Dataset</span>
              <span className="text-white font-semibold truncate block mt-0.5" title={dataset.name}>{dataset.name}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <span className="text-[10px] text-slate-500 block uppercase">Canonical Records</span>
              <span className="text-cyan-400 font-semibold block mt-0.5">{profile.rowCount.toLocaleString()} rows</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <span className="text-[10px] text-slate-500 block uppercase">Schema Fields</span>
              <span className="text-purple-400 font-semibold block mt-0.5">{profile.columnCount} columns</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <span className="text-[10px] text-slate-500 block uppercase">Quality Rating</span>
              <span className="text-emerald-400 font-semibold block mt-0.5">{quality.score} / 100 ({quality.grade})</span>
            </div>
          </div>
        </div>

        {/* Section 2: Executive Summary */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-3">
          <div className="text-[11px] font-mono font-semibold text-purple-300 uppercase tracking-wider">
            02. Executive Summary
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            This executive dossier aggregates deterministically computed metrics across all <strong className="text-white font-semibold">{profile.rowCount.toLocaleString()} rows</strong> of the <strong className="text-white font-semibold">{dataset.name}</strong> dataset. Analytical operations were executed directly against in-memory canonical tables to guarantee 100% mathematical integrity with zero LLM hallucination.
          </p>
        </div>

        {/* Section 3: Key Calculated Metrics */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
          <div className="text-[11px] font-mono font-semibold text-purple-300 uppercase tracking-wider">
            03. Core Validated Metrics (KPI Summary)
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {kpis.slice(0, 8).map((kpi, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/70">
                <span className="text-[10px] text-slate-400 block truncate" title={kpi.label}>{kpi.label}</span>
                <span className="text-base sm:text-lg font-bold text-white font-mono mt-1 block">
                  {kpi.formattedValue}
                </span>
                <span className="text-[9px] text-slate-500 block mt-0.5 uppercase tracking-wider font-mono">
                  {kpi.category}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Data Quality & Completeness Audit */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-mono font-semibold text-purple-300 uppercase tracking-wider">
              04. Data Quality & Integrity Audit
            </div>
            <span className="text-xs font-mono text-emerald-400 font-bold">
              Grade: {quality.grade}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <span className="text-slate-400 text-[11px] block">Completeness Ratio</span>
              <span className="text-sm font-bold text-white font-mono mt-1 block">
                {((1 - profile.missingRatio) * 100).toFixed(1)}% complete
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block font-mono">
                {profile.totalMissingCells.toLocaleString()} missing cells
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <span className="text-slate-400 text-[11px] block">Row Deduplication</span>
              <span className="text-sm font-bold text-white font-mono mt-1 block">
                {profile.duplicateRowsCount === 0 ? 'Zero Duplicates' : `${profile.duplicateRowsCount} Duplicates`}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block font-mono">
                {(profile.duplicateRatio * 100).toFixed(1)}% duplication rate
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <span className="text-slate-400 text-[11px] block">Field Cardinality</span>
              <span className="text-sm font-bold text-white font-mono mt-1 block">
                {profile.columnCount} total dimensions
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block font-mono">
                {profile.numericCols.length} numeric · {profile.categoricalCols.length} categorical
              </span>
            </div>
          </div>
        </div>

        {/* Section 5: Grounded Business Intelligence Findings */}
        {insights.length > 0 && (
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
            <div className="text-[11px] font-mono font-semibold text-purple-300 uppercase tracking-wider">
              05. Key Analytical Findings & Opportunities
            </div>

            <div className="space-y-3">
              {insights.slice(0, 4).map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">{item.title}</span>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 uppercase">
                      {item.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.explanation}</p>
                  {item.recommendation && (
                    <div className="pt-1.5 border-t border-slate-800/40 text-[11px] text-cyan-300 flex items-start gap-1.5">
                      <span className="font-semibold text-cyan-400">Directive:</span>
                      <span>{item.recommendation}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
