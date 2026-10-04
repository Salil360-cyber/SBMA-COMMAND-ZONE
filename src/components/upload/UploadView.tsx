import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  FileCode,
  FileText,
  CheckCircle2,
  AlertCircle,
  Database,
  ArrowRight,
  Layers,
  Sparkles,
  Loader2,
  Cpu,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import { Dataset } from '../../types/dataset';
import { SAMPLE_DATASETS } from '../../utils/sampleDatasets';
import { parseCSV, parseExcel, parseJSON, buildDatasetFromRecords } from '../../utils/dataParser';
import { generateDeterministicInsights } from '../../utils/localInsights';

interface UploadViewProps {
  onDatasetLoaded: (dataset: Dataset) => void;
  activeDataset: Dataset | null;
}

export const UploadView: React.FC<UploadViewProps> = ({
  onDatasetLoaded,
  activeDataset,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [activeStage, setActiveStage] = useState<'upload' | 'validate' | 'profile' | 'analyze' | 'insights'>('upload');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Multi-sheet Excel handling
  const [pendingExcelFile, setPendingExcelFile] = useState<File | null>(null);
  const [availableSheets, setAvailableSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Process File
  const handleFile = async (file: File, sheetName?: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    setActiveStage('upload');
    setLoadingStep('Ingesting raw bytes...');

    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let parseResult: any;

      if (ext === 'csv' || file.type.includes('csv') || file.type.includes('text/plain')) {
        setActiveStage('validate');
        setLoadingStep('Validating CSV schema and record delimiters...');
        parseResult = await parseCSV(file);
      } else if (ext === 'xlsx' || ext === 'xls' || file.type.includes('spreadsheet') || file.type.includes('excel')) {
        setActiveStage('validate');
        setLoadingStep('Inspecting Excel workbook worksheets...');
        parseResult = await parseExcel(file, sheetName);

        // If multiple sheets detected and not chosen yet
        if (parseResult.sheets && parseResult.sheets.length > 1 && !sheetName) {
          setPendingExcelFile(file);
          setAvailableSheets(parseResult.sheets);
          setSelectedSheet(parseResult.sheets[0]);
          setIsLoading(false);
          return;
        }
      } else if (ext === 'json' || file.type.includes('json')) {
        setActiveStage('validate');
        setLoadingStep('Validating JSON tabular structure...');
        const text = await file.text();
        parseResult = parseJSON(text);
      } else {
        setErrorMessage(`Unsupported file format ".${ext || 'unknown'}". SBMA AI supports CSV, XLSX, and JSON files.`);
        setIsLoading(false);
        return;
      }

      if (parseResult.error || !parseResult.data || parseResult.data.length === 0) {
        setErrorMessage(parseResult.error || "SBMA AI couldn't analyze this file because no readable tabular data was detected.");
        setIsLoading(false);
        return;
      }

      setActiveStage('profile');
      setLoadingStep('Profiling columns, calculating types, missingness & cardinality...');
      const dataset = buildDatasetFromRecords(parseResult.data, {
        name: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
        fileName: file.name,
        fileSize: file.size,
        fileType: ext === 'xlsx' || ext === 'xls' ? 'xlsx' : ext === 'json' ? 'json' : 'csv',
        sheets: parseResult.sheets,
        activeSheet: parseResult.activeSheet || sheetName,
      });

      setActiveStage('analyze');
      setLoadingStep('Running deterministic quality & mathematical aggregations...');

      setActiveStage('insights');
      setLoadingStep('Synthesizing initial grounded operational insights...');
      const initialInsights = generateDeterministicInsights(dataset.data, dataset.profile, dataset.kpis);
      dataset.insights = initialInsights;

      setPendingExcelFile(null);
      setAvailableSheets([]);
      onDatasetLoaded(dataset);
    } catch (err: any) {
      setErrorMessage(`Unexpected error during ingestion: ${err.message || 'Unknown error'}`);
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  };

  // Load Sample Dataset
  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_DATASETS.find((s) => s.id === sampleId);
    if (!sample) return;

    setIsLoading(true);
    setActiveStage('upload');
    setLoadingStep(`Connecting verified benchmark ${sample.name}...`);
    setTimeout(() => {
      setActiveStage('profile');
      setLoadingStep(`Executing deterministic mathematical profiling...`);
      setTimeout(() => {
        const ext = sample.fileName.split('.').pop() as 'csv' | 'xlsx' | 'json';
        const dataset = buildDatasetFromRecords(sample.data, {
          name: sample.name,
          fileName: sample.fileName,
          fileSize: JSON.stringify(sample.data).length,
          fileType: ext,
          isDemo: true,
        });

        dataset.insights = generateDeterministicInsights(dataset.data, dataset.profile, dataset.kpis);
        setIsLoading(false);
        setLoadingStep('');
        onDatasetLoaded(dataset);
      }, 150);
    }, 150);
  };

  const timelineSteps = [
    { id: 'upload', label: 'UPLOAD', desc: 'Raw file intake' },
    { id: 'validate', label: 'VALIDATE', desc: 'Schema audit' },
    { id: 'profile', label: 'PROFILE', desc: 'Types & moments' },
    { id: 'analyze', label: 'ANALYZE', desc: 'Deterministic math' },
    { id: 'insights', label: 'INSIGHTS', desc: 'Grounded reasoning' },
  ];

  return (
    <div className="flex-1 p-6 md:p-8 space-y-8 max-w-6xl mx-auto w-full">
      {/* 1. Header with futuristic timeline (Requirement 9) */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-indigo-950/40 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase">
                SBMA COMMAND ZONE
              </span>
              <span className="text-slate-600">/</span>
              <span className="text-[10px] font-mono text-purple-300 uppercase">INGESTION PIPELINE</span>
            </div>
            <h2 className="text-xl font-black text-white tracking-tight uppercase font-mono mt-0.5">
              DATA INTAKE
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-md">
            Ingest structured enterprise records (CSV, XLSX, JSON). The deterministic engine parses records in-memory with zero numerical hallucination.
          </p>
        </div>

        {/* Futuristic Process Timeline */}
        <div className="pt-2 border-t border-slate-800/80">
          <div className="grid grid-cols-5 gap-2 font-mono">
            {timelineSteps.map((step, idx) => {
              const isCurrent = isLoading && activeStage === step.id;
              return (
                <div
                  key={step.id}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    isCurrent
                      ? 'bg-purple-900/40 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.3)]'
                      : 'bg-slate-950/60 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <span className="text-[9px] text-slate-500 font-bold">0{idx + 1}</span>
                    <span
                      className={`text-[10px] font-bold tracking-wider ${
                        isCurrent ? 'text-cyan-300' : 'text-slate-300'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 block truncate">{step.desc}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Drag & Drop Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative p-8 md:p-12 rounded-3xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center space-y-4 group ${
          isDragging
            ? 'border-cyan-400 bg-cyan-950/20 shadow-[0_0_30px_rgba(6,182,212,0.25)]'
            : 'border-slate-800 hover:border-purple-500/50 bg-[#090e1f]/70 hover:bg-[#0d142b]/80'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls,.json"
          onChange={handleFileInputChange}
          className="hidden"
        />

        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-900/60 to-indigo-900/60 border border-purple-500/30 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
          {isLoading ? (
            <Loader2 className="w-8 h-8 text-cyan-300 animate-spin" />
          ) : (
            <UploadCloud className="w-8 h-8 text-cyan-400 group-hover:text-cyan-300 transition-colors" />
          )}
        </div>

        <div className="space-y-1 max-w-md">
          <h3 className="text-base font-bold text-white tracking-tight">
            {isLoading ? loadingStep : 'Drop enterprise file here, or click to browse'}
          </h3>
          <p className="text-xs text-slate-400">
            Supports CSV, Excel (.xlsx, .xls), and JSON tabular data up to 20MB
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-300">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>.CSV / .XLSX</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-300">
            <FileCode className="w-3.5 h-3.5 text-cyan-400" />
            <span>.JSON</span>
          </span>
        </div>
      </div>

      {/* Error Message Alert */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center gap-3 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Multi-Sheet Excel Selector Modal */}
      {pendingExcelFile && availableSheets.length > 1 && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-purple-500/30 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <h4 className="text-sm font-bold text-white font-mono">
                Multi-Sheet Workbook Detected: {pendingExcelFile.name}
              </h4>
            </div>
            <span className="text-xs text-slate-400 font-mono">{availableSheets.length} sheets found</span>
          </div>

          <p className="text-xs text-slate-400">
            Select which Excel worksheet you would like SBMA AI to ingest and analyze:
          </p>

          <div className="flex flex-wrap gap-2">
            {availableSheets.map((sheet) => (
              <button
                key={sheet}
                onClick={() => setSelectedSheet(sheet)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                  selectedSheet === sheet
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {sheet}
              </button>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => {
                setPendingExcelFile(null);
                setAvailableSheets([]);
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => handleFile(pendingExcelFile, selectedSheet)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/25 cursor-pointer"
            >
              Load Worksheet "{selectedSheet}" →
            </button>
          </div>
        </div>
      )}

      {/* 3. Verified Benchmark Datasets Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              VERIFIED BENCHMARK DATASETS
            </h3>
          </div>
          <span className="text-[10px] text-slate-500 font-mono uppercase">Instant Loading</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_DATASETS.map((sample) => (
            <div
              key={sample.id}
              onClick={() => handleLoadSample(sample.id)}
              className="p-5 rounded-2xl bg-[#090e1f]/85 border border-slate-800/80 hover:border-purple-500/40 cursor-pointer transition-all hover:translate-y-[-2px] group space-y-3 shadow-sm relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                    sample.id.includes('hospital')
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      : sample.id.includes('aviation')
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                      : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  }`}
                >
                  {sample.id.includes('hospital')
                    ? 'HEALTHCARE'
                    : sample.id.includes('aviation')
                    ? 'TRANSPORTATION'
                    : 'COMMERCE'}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {sample.data.length.toLocaleString()} rows
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {sample.name}
                </h4>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {sample.description}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-purple-300 font-semibold group-hover:text-cyan-300">
                <span>Load Dataset</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
