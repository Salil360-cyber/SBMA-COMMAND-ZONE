import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Dataset } from '../types/dataset';
import { calculateDatasetProfile } from './dataProfiler';
import { calculateDataQuality } from './dataQuality';
import { detectKPIs } from './kpiDetector';

export interface ParseResult {
  data: Record<string, any>[];
  rawData: any[];
  sheets?: string[];
  activeSheet?: string;
  error?: string;
}

/**
 * Clean and normalize record keys and values
 */
export function normalizeRecords(records: Record<string, any>[]): Record<string, any>[] {
  if (!records || records.length === 0) return [];

  // Filter out completely empty rows
  const cleanRows = records.filter(row => {
    if (!row || typeof row !== 'object') return false;
    const values = Object.values(row);
    return values.some(v => v !== null && v !== undefined && String(v).trim() !== '');
  });

  return cleanRows.map(row => {
    const cleanRow: Record<string, any> = {};
    for (const [key, val] of Object.entries(row)) {
      const cleanKey = String(key).trim();
      if (!cleanKey) continue;
      cleanRow[cleanKey] = val;
    }
    return cleanRow;
  });
}

/**
 * Parse CSV file or text
 */
export function parseCSV(fileOrText: File | string): Promise<ParseResult> {
  return new Promise((resolve) => {
    const config: any = {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header: string) => header.trim(),
      complete: (results: any) => {
        if (results.errors && results.errors.length > 0 && (!results.data || results.data.length === 0)) {
          resolve({
            data: [],
            rawData: [],
            error: results.errors[0]?.message || 'Failed to parse CSV file.',
          });
          return;
        }

        const normalized = normalizeRecords(results.data as Record<string, any>[]);
        if (normalized.length === 0) {
          resolve({
            data: [],
            rawData: [],
            error: "SBMA AI couldn't analyze this file because no readable tabular data was detected.",
          });
          return;
        }

        resolve({
          data: normalized,
          rawData: JSON.parse(JSON.stringify(normalized)),
        });
      },
      error: (err: any) => {
        resolve({
          data: [],
          rawData: [],
          error: `CSV parsing error: ${err?.message || 'Failed to read file'}`,
        });
      },
    };

    Papa.parse(fileOrText as any, config);
  });
}

/**
 * Parse Excel XLSX / XLS file with multi-sheet support
 */
export async function parseExcel(file: File, targetSheetName?: string): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        data: [],
        rawData: [],
        error: 'The uploaded Excel file contains no valid sheets.',
      };
    }

    const sheets = workbook.SheetNames;
    const selectedSheet = targetSheetName && sheets.includes(targetSheetName)
      ? targetSheetName
      : sheets[0];

    const worksheet = workbook.Sheets[selectedSheet];
    if (!worksheet) {
      return {
        data: [],
        rawData: [],
        sheets,
        error: `Sheet "${selectedSheet}" could not be read.`,
      };
    }

    const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, {
      defval: null,
      raw: false,
      dateNF: 'yyyy-mm-dd',
    });

    const normalized = normalizeRecords(rawJson);
    if (normalized.length === 0) {
      return {
        data: [],
        rawData: [],
        sheets,
        activeSheet: selectedSheet,
        error: `Sheet "${selectedSheet}" contains no data rows.`,
      };
    }

    return {
      data: normalized,
      rawData: JSON.parse(JSON.stringify(normalized)),
      sheets,
      activeSheet: selectedSheet,
    };
  } catch (err: any) {
    return {
      data: [],
      rawData: [],
      error: `Excel parsing failed: ${err.message || 'Corrupted or unsupported format.'}`,
    };
  }
}

/**
 * Parse JSON dataset
 */
export function parseJSON(jsonString: string): ParseResult {
  try {
    const parsed = JSON.parse(jsonString);
    let candidateArray: any[] = [];

    if (Array.isArray(parsed)) {
      candidateArray = parsed;
    } else if (parsed && typeof parsed === 'object') {
      // Check common keys like data, records, rows, items
      for (const key of ['data', 'records', 'rows', 'items', 'results']) {
        if (Array.isArray(parsed[key])) {
          candidateArray = parsed[key];
          break;
        }
      }
      if (candidateArray.length === 0) {
        // Maybe an object of arrays (columnar format)
        const keys = Object.keys(parsed);
        if (keys.length > 0 && Array.isArray(parsed[keys[0]])) {
          const rowCount = parsed[keys[0]].length;
          const rows: Record<string, any>[] = [];
          for (let i = 0; i < rowCount; i++) {
            const row: Record<string, any> = {};
            for (const k of keys) {
              row[k] = parsed[k][i];
            }
            rows.push(row);
          }
          candidateArray = rows;
        }
      }
    }

    const normalized = normalizeRecords(candidateArray);
    if (normalized.length === 0) {
      return {
        data: [],
        rawData: [],
        error: "SBMA AI couldn't analyze this file because no readable tabular data was detected.",
      };
    }

    return {
      data: normalized,
      rawData: JSON.parse(JSON.stringify(normalized)),
    };
  } catch (err: any) {
    return {
      data: [],
      rawData: [],
      error: `Invalid JSON syntax: ${err.message}`,
    };
  }
}

/**
 * Assemble complete Dataset instance from raw parsed records
 */
export function buildDatasetFromRecords(
  records: Record<string, any>[],
  metadata: {
    name: string;
    fileName: string;
    fileSize: number;
    fileType: 'csv' | 'xlsx' | 'json';
    isDemo?: boolean;
    sheets?: string[];
    activeSheet?: string;
  }
): Dataset {
  const profile = calculateDatasetProfile(records);
  const quality = calculateDataQuality(profile);
  const kpis = detectKPIs(records, profile);

  return {
    id: `ds-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: metadata.name,
    fileName: metadata.fileName,
    fileSize: metadata.fileSize,
    fileType: metadata.fileType,
    uploadTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    isDemo: !!metadata.isDemo,
    rawData: JSON.parse(JSON.stringify(records)),
    data: records,
    profile,
    quality,
    kpis,
    insights: [],
    availableSheets: metadata.sheets,
    activeSheet: metadata.activeSheet,
  };
}
