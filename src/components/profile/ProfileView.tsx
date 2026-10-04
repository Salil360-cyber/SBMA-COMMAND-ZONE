import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Search,
  ArrowUpDown,
  Filter,
  Calendar,
  Hash,
  Type,
  ToggleLeft,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  Key,
  Layers,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { Dataset, ColumnProfile, ColumnType, ColumnSemanticRole } from '../../types/dataset';

interface ProfileViewProps {
  dataset: Dataset;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ dataset }) => {
  const { profile, data } = dataset;

  // Search & Filters for Columns table
  const [colSearch, setColSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [activeSection, setActiveSection] = useState<'all' | 'schema' | 'numeric' | 'categorical' | 'missingness' | 'preview'>('all');

  // Preview table state
  const [previewSearch, setPreviewSearch] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  // Filter columns
  const filteredColumns = useMemo(() => {
    return profile.columns.filter((c) => {
      const matchesSearch = c.name.toLowerCase().includes(colSearch.toLowerCase());
      const matchesType =
        typeFilter === 'all' ||
        c.type === typeFilter ||
        (typeFilter === 'identifier' && c.isIdentifier);
      return matchesSearch && matchesType;
    });
  }, [profile.columns, colSearch, typeFilter]);

  // Numeric Fields
  const numericColumns = useMemo(
    () => profile.columns.filter((c) => c.type === 'numeric'),
    [profile.columns]
  );

  // Categorical Fields
  const categoricalColumns = useMemo(
    () => profile.columns.filter((c) => c.type === 'categorical'),
    [profile.columns]
  );

  // Date Fields
  const dateColumns = useMemo(
    () => profile.columns.filter((c) => c.type === 'date'),
    [profile.columns]
  );

  // Identifiers
  const identifierColumns = useMemo(
    () => profile.columns.filter((c) => c.isIdentifier),
    [profile.columns]
  );

  // Filter & Sort Preview Data
  const filteredRows = useMemo(() => {
    let rows = [...data];
    if (previewSearch.trim()) {
      const q = previewSearch.toLowerCase();
      rows = rows.filter((r) =>
        Object.values(r).some((v) => String(v).toLowerCase().includes(q))
      );
    }
    if (sortColumn) {
      rows.sort((a, b) => {
        const valA = a[sortColumn];
        const valB = b[sortColumn];
        if (valA === valB) return 0;
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortDirection === 'asc' ? valA - valB : valB - valA;
        }
        return sortDirection === 'asc'
          ? String(valA).localeCompare(String(valB))
          : String(valB).localeCompare(String(valA));
      });
    }
    return rows;
  }, [data, previewSearch, sortColumn, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const paginatedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, page]);

  const handleSort = (colName: string) => {
    if (sortColumn === colName) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortColumn(null);
      }
    } else {
      setSortColumn(colName);
      setSortDirection('asc');
    }
  };

  const getRoleBadge = (col: ColumnProfile) => {
    if (col.isIdentifier) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20">
          <Key className="w-3 h-3" />
          <span>Identifier</span>
        </span>
      );
    }

    switch (col.type) {
      case 'numeric':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Hash className="w-3 h-3" />
            <span>Metric</span>
          </span>
        );
      case 'categorical':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Type className="w-3 h-3" />
            <span>Dimension</span>
          </span>
        );
      case 'date':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Calendar className="w-3 h-3" />
            <span>Date</span>
          </span>
        );
      case 'boolean':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <ToggleLeft className="w-3 h-3" />
            <span>Boolean</span>
          </span>
        );
    }
  };

  return (
    <div className="flex-1 p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full select-text">
      {/* 1. DATASET OVERVIEW (Requirement 10) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 uppercase tracking-widest px-1">
          <span>DATASET OVERVIEW</span>
          <span className="text-cyan-400 font-semibold">{dataset.name}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
          <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">Total Rows</span>
            <p className="text-xl font-bold text-white mt-1">{profile.rowCount.toLocaleString()}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">Total Columns</span>
            <p className="text-xl font-bold text-white mt-1">{profile.columnCount}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-cyan-400 flex items-center gap-1">
              <Hash className="w-3 h-3" /> Numeric Fields
            </span>
            <p className="text-xl font-bold text-white mt-1">{profile.numericCols.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-purple-400 flex items-center gap-1">
              <Type className="w-3 h-3" /> Categorical
            </span>
            <p className="text-xl font-bold text-white mt-1">{profile.categoricalCols.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Date Fields
            </span>
            <p className="text-xl font-bold text-white mt-1">{profile.dateCols.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#090e1f]/85 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-amber-400">Missing Cells</span>
            <p className="text-xl font-bold text-white mt-1">
              {profile.totalMissingCells.toLocaleString()}{' '}
              <span className="text-[10px] text-slate-400 font-normal">
                ({(profile.missingRatio * 100).toFixed(1)}%)
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* 2. SCHEMA & COLUMN TYPES (Requirement 10) */}
      <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest">
                SCHEMA
              </span>
              <span className="text-slate-600">/</span>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                COLUMN TYPES & CARDINALITY
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Mathematical schema, cardinality, missingness ratio, and 5-number moments
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search schema..."
                value={colSearch}
                onChange={(e) => setColSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-purple-500 w-40 sm:w-48 font-mono"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-500 font-mono cursor-pointer"
            >
              <option value="all">All Roles ({profile.columns.length})</option>
              <option value="numeric">Metrics ({profile.metricCols.length})</option>
              <option value="categorical">Dimensions ({profile.dimensionCols.length})</option>
              <option value="date">Dates ({profile.dateCols.length})</option>
              <option value="identifier">Identifiers ({profile.identifierCols.length})</option>
            </select>
          </div>
        </div>

        {/* Compact Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800/80">
          <table className="w-full text-left text-xs text-slate-300 border-collapse">
            <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px] font-mono">
              <tr>
                <th className="py-3 px-4">Column</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Missing</th>
                <th className="py-3 px-4">Cardinality</th>
                <th className="py-3 px-4">Min</th>
                <th className="py-3 px-4">Max</th>
                <th className="py-3 px-4">Mean</th>
                <th className="py-3 px-4">Median</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {filteredColumns.map((col) => (
                <tr key={col.name} className="hover:bg-slate-900/50 transition-colors">
                  <td className="py-2.5 px-4 font-semibold text-white truncate max-w-[180px]">
                    {col.name}
                  </td>
                  <td className="py-2.5 px-4">{getRoleBadge(col)}</td>
                  <td className="py-2.5 px-4">
                    {col.missingCount > 0 ? (
                      <span className="text-amber-400 font-semibold">
                        {col.missingCount} ({col.missingPct.toFixed(1)}%)
                      </span>
                    ) : (
                      <span className="text-emerald-400">0 (0.0%)</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="text-slate-200">{col.uniqueCount}</span>
                    <span className="text-slate-400 text-[10px] ml-1">
                      ({((col.uniqueCount / profile.rowCount) * 100).toFixed(1)}%)
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-400">
                    {col.min !== undefined && col.min !== null ? String(col.min) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-slate-400">
                    {col.max !== undefined && col.max !== null ? String(col.max) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-cyan-300">
                    {col.mean !== undefined && col.mean !== null ? col.mean.toFixed(2) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-purple-300">
                    {col.median !== undefined && col.median !== null ? col.median.toFixed(2) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. CARDINALITY, IDENTIFIERS, & MISSINGNESS BREAKDOWN (Requirement 10) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* IDENTIFIERS CARD */}
        <div className="p-5 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-[10px] font-mono font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5" /> IDENTIFIERS ({identifierColumns.length})
            </span>
            <span className="text-[9px] font-mono text-slate-500">EXCLUDED FROM CHARTS</span>
          </div>
          {identifierColumns.length === 0 ? (
            <p className="text-xs text-slate-500">No primary identifier columns detected.</p>
          ) : (
            <div className="space-y-2">
              {identifierColumns.map((col) => (
                <div
                  key={col.name}
                  className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs font-mono flex items-center justify-between"
                >
                  <span className="text-white font-semibold">{col.name}</span>
                  <span className="text-[10px] text-rose-400">100% Unique ID</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* NUMERIC FIELDS CARD */}
        <div className="p-5 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5" /> NUMERIC FIELDS ({numericColumns.length})
            </span>
            <span className="text-[9px] font-mono text-slate-500">MEASURES</span>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {numericColumns.map((col) => (
              <div
                key={col.name}
                className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-xs font-mono flex items-center justify-between"
              >
                <span className="text-slate-200 truncate max-w-[130px]">{col.name}</span>
                <span className="text-[10px] text-cyan-300 font-semibold">
                  μ={col.mean !== undefined ? col.mean.toFixed(1) : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* CATEGORICAL & DATE FIELDS CARD */}
        <div className="p-5 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-[10px] font-mono font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" /> CATEGORICAL & DATES
            </span>
            <span className="text-[9px] font-mono text-slate-500">{categoricalColumns.length + dateColumns.length} TOTAL</span>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {categoricalColumns.concat(dateColumns).map((col) => (
              <div
                key={col.name}
                className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-xs font-mono flex items-center justify-between"
              >
                <span className="text-slate-200 truncate max-w-[130px]">{col.name}</span>
                <span className="text-[10px] text-purple-300 font-semibold">
                  {col.uniqueCount} values
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. RAW DATA PREVIEW TABLE */}
      <div className="p-6 rounded-2xl bg-[#090e1f]/85 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                RAW DATASET PREVIEW
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing records {((page - 1) * pageSize + 1).toLocaleString()}–
              {Math.min(page * pageSize, filteredRows.length).toLocaleString()} of {filteredRows.length.toLocaleString()}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search raw rows..."
                value={previewSearch}
                onChange={(e) => {
                  setPreviewSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-purple-500 w-44 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800/80">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px] font-mono">
              <tr>
                {profile.columns.map((c) => (
                  <th
                    key={c.name}
                    onClick={() => handleSort(c.name)}
                    className="py-2.5 px-3 whitespace-nowrap cursor-pointer hover:text-white transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{c.name}</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-500" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px] text-slate-300">
              {paginatedRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-900/50 transition-colors">
                  {profile.columns.map((c) => (
                    <td key={c.name} className="py-2 px-3 whitespace-nowrap">
                      {row[c.name] === null || row[c.name] === undefined ? (
                        <span className="text-slate-600 italic">null</span>
                      ) : (
                        String(row[c.name])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs font-mono text-slate-400">
          <div>
            Page {page} of {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
