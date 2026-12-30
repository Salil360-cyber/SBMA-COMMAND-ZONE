import {
  ColumnProfile,
  ColumnType,
  DatasetProfile,
  AggregationType,
  ChartDataPoint,
} from '../types/dataset';
import { isDateValue, parseDateSafe, classifyColumnSemanticRole, detectDatasetDomain } from './columnClassifier';

/**
 * Checks if a value is effectively null or undefined or empty string
 */
export function isMissing(val: any): boolean {
  return (
    val === null ||
    val === undefined ||
    val === '' ||
    (typeof val === 'number' && isNaN(val)) ||
    val === 'NaN' ||
    val === 'null' ||
    val === 'undefined' ||
    val === 'N/A' ||
    val === 'NA'
  );
}

/**
 * Clean numeric string e.g. "$1,234.50" or "85%"
 */
export function parseNumericValue(val: any): number | null {
  if (isMissing(val)) return null;
  if (typeof val === 'number') return isNaN(val) ? null : val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/^[$€£¥₹]/, '').replace(/,/g, '').replace(/%$/, '');
    if (cleaned === '') return null;
    const num = Number(cleaned);
    return isNaN(num) ? null : num;
  }
  return null;
}

/**
 * Detect date format safely
 */
export function isDateString(val: any, colName?: string): boolean {
  return isDateValue(val, colName);
}

/**
 * Infer column data type based on non-missing sample values
 */
export function inferColumnType(values: any[], colName?: string): ColumnType {
  const nonMissing = values.filter(v => !isMissing(v));
  if (nonMissing.length === 0) return 'categorical';

  let numericCount = 0;
  let dateCount = 0;
  let booleanCount = 0;

  for (const v of nonMissing) {
    if (typeof v === 'boolean' || v === 'true' || v === 'false' || v === 'TRUE' || v === 'FALSE') {
      booleanCount++;
      continue;
    }
    // Check date first if column name suggests date or contains date formatting
    if (isDateValue(v, colName)) {
      dateCount++;
    } else {
      const num = parseNumericValue(v);
      if (num !== null) {
        numericCount++;
      }
    }
  }

  const total = nonMissing.length;
  // If column name has "date", lower threshold for date
  const isNameDate = colName && /date|time|admit|admission|timestamp|dob/i.test(colName);
  if (dateCount >= (isNameDate ? total * 0.4 : total * 0.6)) return 'date';

  if (numericCount >= total * 0.75) return 'numeric';
  if (booleanCount >= total * 0.75) return 'boolean';
  if (dateCount >= total * 0.5) return 'date';

  return 'categorical';
}

/**
 * Compute quantile using standard linear interpolation
 */
export function calculateQuantile(sortedNumbers: number[], q: number): number {
  if (sortedNumbers.length === 0) return 0;
  if (sortedNumbers.length === 1) return sortedNumbers[0];
  const pos = (sortedNumbers.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sortedNumbers[base + 1] !== undefined) {
    return sortedNumbers[base] + rest * (sortedNumbers[base + 1] - sortedNumbers[base]);
  }
  return sortedNumbers[base];
}

/**
 * Profile an individual column
 */
export function profileColumn(name: string, rows: Record<string, any>[]): ColumnProfile {
  const values = rows.map(r => r[name]);
  const totalCount = values.length;
  let missingCount = 0;
  const nonMissingValues: any[] = [];
  const uniqueSet = new Set<string>();

  for (const val of values) {
    if (isMissing(val)) {
      missingCount++;
    } else {
      nonMissingValues.push(val);
      uniqueSet.add(String(val));
    }
  }

  const type = inferColumnType(values, name);
  const missingPct = totalCount > 0 ? (missingCount / totalCount) * 100 : 0;
  const uniqueCount = uniqueSet.size;
  const uniquePct = totalCount > 0 ? (uniqueCount / totalCount) * 100 : 0;
  const sampleValues = nonMissingValues.slice(0, 5);

  const { role, isIdentifier } = classifyColumnSemanticRole(
    name,
    type,
    uniqueCount,
    totalCount,
    sampleValues
  );

  const profile: ColumnProfile = {
    name,
    type,
    role,
    isIdentifier,
    count: totalCount,
    missingCount,
    missingPct: Math.round(missingPct * 10) / 10,
    uniqueCount,
    uniquePct: Math.round(uniquePct * 10) / 10,
    sampleValues,
    ...(uniqueCount > 0 && uniqueCount <= 50 ? { categoryValues: Array.from(uniqueSet) } : {}),
  };

  if (type === 'numeric' && nonMissingValues.length > 0) {
    const nums: number[] = [];
    for (const v of nonMissingValues) {
      const n = parseNumericValue(v);
      if (n !== null) nums.push(n);
    }

    if (nums.length > 0) {
      nums.sort((a, b) => a - b);
      const min = nums[0];
      const max = nums[nums.length - 1];
      const sum = nums.reduce((acc, curr) => acc + curr, 0);
      const mean = sum / nums.length;
      const median = calculateQuantile(nums, 0.5);
      const q1 = calculateQuantile(nums, 0.25);
      const q3 = calculateQuantile(nums, 0.75);
      const iqr = q3 - q1;

      // Sample standard deviation
      const variance =
        nums.reduce((acc, curr) => acc + Math.pow(curr - mean, 2), 0) /
        (nums.length > 1 ? nums.length - 1 : 1);
      const stdDev = Math.sqrt(variance);

      // Outliers via Tukey's fences (1.5 * IQR)
      const lowerFence = q1 - 1.5 * iqr;
      const upperFence = q3 + 1.5 * iqr;
      const outliersCount = nums.filter(n => n < lowerFence || n > upperFence).length;

      profile.min = Math.round(min * 100) / 100;
      profile.max = Math.round(max * 100) / 100;
      profile.sum = Math.round(sum * 100) / 100;
      profile.mean = Math.round(mean * 100) / 100;
      profile.median = Math.round(median * 100) / 100;
      profile.q1 = Math.round(q1 * 100) / 100;
      profile.q3 = Math.round(q3 * 100) / 100;
      profile.iqr = Math.round(iqr * 100) / 100;
      profile.stdDev = Math.round(stdDev * 100) / 100;
      profile.outliersCount = outliersCount;
    }
  } else if (type === 'date' && nonMissingValues.length > 0) {
    const dates = nonMissingValues
      .map(v => parseDateSafe(v)?.getTime())
      .filter((d): d is number => d !== undefined && !isNaN(d))
      .sort((a, b) => a - b);
    if (dates.length > 0) {
      try {
        profile.minDate = new Date(dates[0]).toISOString().split('T')[0];
        profile.maxDate = new Date(dates[dates.length - 1]).toISOString().split('T')[0];
      } catch {
        profile.minDate = String(nonMissingValues[0]);
        profile.maxDate = String(nonMissingValues[nonMissingValues.length - 1]);
      }
    }
  }

  return profile;
}

/**
 * Profile entire dataset
 */
export function calculateDatasetProfile(rows: Record<string, any>[]): DatasetProfile {
  if (!rows || rows.length === 0) {
    return {
      rowCount: 0,
      columnCount: 0,
      numericCols: [],
      categoricalCols: [],
      dateCols: [],
      booleanCols: [],
      identifierCols: [],
      metricCols: [],
      dimensionCols: [],
      domain: 'general',
      totalCells: 0,
      totalMissingCells: 0,
      missingRatio: 0,
      duplicateRowsCount: 0,
      duplicateRatio: 0,
      columns: [],
    };
  }

  const columnNames = Object.keys(rows[0]);
  const columns: ColumnProfile[] = columnNames.map(col => profileColumn(col, rows));

  const numericCols = columns.filter(c => c.type === 'numeric').map(c => c.name);
  const categoricalCols = columns.filter(c => c.type === 'categorical').map(c => c.name);
  const dateCols = columns.filter(c => c.type === 'date').map(c => c.name);
  const booleanCols = columns.filter(c => c.type === 'boolean').map(c => c.name);

  // Identifier columns
  const identifierCols = columns.filter(c => c.isIdentifier).map(c => c.name);

  // True measurable numeric metrics (excluding IDs)
  const metricCols = columns
    .filter(c => c.type === 'numeric' && !c.isIdentifier)
    .map(c => c.name);

  // Categorical dimensions suitable for grouping (excluding identifiers and raw text)
  const dimensionCols = columns
    .filter(c => (c.type === 'categorical' || c.type === 'boolean') && !c.isIdentifier && c.role !== 'text')
    .map(c => c.name);

  const domain = detectDatasetDomain(columnNames);

  const rowCount = rows.length;
  const columnCount = columnNames.length;
  const totalCells = rowCount * columnCount;
  const totalMissingCells = columns.reduce((acc, c) => acc + c.missingCount, 0);
  const missingRatio = totalCells > 0 ? totalMissingCells / totalCells : 0;

  // Detect duplicate rows
  const seenRows = new Set<string>();
  let duplicateRowsCount = 0;
  for (const row of rows) {
    const key = JSON.stringify(row);
    if (seenRows.has(key)) {
      duplicateRowsCount++;
    } else {
      seenRows.add(key);
    }
  }
  const duplicateRatio = rowCount > 0 ? duplicateRowsCount / rowCount : 0;

  return {
    rowCount,
    columnCount,
    numericCols,
    categoricalCols,
    dateCols,
    booleanCols,
    identifierCols,
    metricCols,
    dimensionCols,
    domain,
    totalCells,
    totalMissingCells,
    missingRatio,
    duplicateRowsCount,
    duplicateRatio,
    columns,
  };
}

/**
 * Compute Pearson Correlation Coefficient between two numeric arrays
 */
export function pearsonCorrelation(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length < 2) return 0;
  const n = x.length;
  const avgX = x.reduce((a, b) => a + b, 0) / n;
  const avgY = y.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < n; i++) {
    const diffX = x[i] - avgX;
    const diffY = y[i] - avgY;
    numerator += diffX * diffY;
    denomX += diffX * diffX;
    denomY += diffY * diffY;
  }

  const denominator = Math.sqrt(denomX * denomY);
  if (denominator === 0) return 0;
  return Math.max(-1, Math.min(1, Math.round((numerator / denominator) * 100) / 100));
}

/**
 * Calculate correlation matrix for numeric columns (excluding identifiers)
 */
export function calculateCorrelationMatrix(
  rows: Record<string, any>[],
  numericCols: string[],
  identifierCols: string[] = []
): { columns: string[]; matrix: number[][] } {
  // Filter out any identifier columns from correlation
  const validCols = numericCols.filter(c => !identifierCols.includes(c)).slice(0, 10);
  const matrix: number[][] = [];

  for (let i = 0; i < validCols.length; i++) {
    matrix[i] = [];
    for (let j = 0; j < validCols.length; j++) {
      if (i === j) {
        matrix[i][j] = 1;
      } else if (j < i) {
        matrix[i][j] = matrix[j][i];
      } else {
        const colA = validCols[i];
        const colB = validCols[j];
        const validPairs: [number, number][] = [];
        for (const r of rows) {
          const valA = parseNumericValue(r[colA]);
          const valB = parseNumericValue(r[colB]);
          if (valA !== null && valB !== null) {
            validPairs.push([valA, valB]);
          }
        }
        if (validPairs.length > 2) {
          const arrA = validPairs.map(p => p[0]);
          const arrB = validPairs.map(p => p[1]);
          matrix[i][j] = pearsonCorrelation(arrA, arrB);
        } else {
          matrix[i][j] = 0;
        }
      }
    }
  }

  return { columns: validCols, matrix };
}

/**
 * Group by and calculate aggregation
 */
export function aggregateData(
  rows: Record<string, any>[],
  xCol: string,
  yCol?: string,
  agg: AggregationType = 'sum',
  limit: number = 10,
  sortBy: 'desc' | 'asc' | 'natural' = 'desc'
): ChartDataPoint[] {
  if (!rows || rows.length === 0 || !xCol) return [];

  const groups = new Map<string, number[]>();

  for (const row of rows) {
    const rawX = row[xCol];
    if (isMissing(rawX)) continue;
    const groupKey = String(rawX);
    let numY = 1;
    if (yCol) {
      const parsedY = parseNumericValue(row[yCol]);
      if (parsedY !== null) {
        numY = parsedY;
      } else {
        continue;
      }
    }

    if (!groups.has(groupKey)) {
      groups.set(groupKey, []);
    }
    groups.get(groupKey)!.push(numY);
  }

  const results: ChartDataPoint[] = [];
  let totalSum = 0;

  for (const [key, vals] of groups.entries()) {
    let finalVal = 0;
    if (agg === 'count') {
      finalVal = vals.length;
    } else if (agg === 'sum') {
      finalVal = vals.reduce((a, b) => a + b, 0);
    } else if (agg === 'avg') {
      finalVal = vals.reduce((a, b) => a + b, 0) / vals.length;
    } else if (agg === 'min') {
      finalVal = Math.min(...vals);
    } else if (agg === 'max') {
      finalVal = Math.max(...vals);
    } else if (agg === 'median') {
      vals.sort((a, b) => a - b);
      finalVal = calculateQuantile(vals, 0.5);
    }

    finalVal = Math.round(finalVal * 100) / 100;
    totalSum += Math.abs(finalVal);
    results.push({
      label: key,
      value: finalVal,
    });
  }

  // Calculate percentages
  if (totalSum > 0) {
    results.forEach(r => {
      r.percentage = Math.round((Math.abs(r.value) / totalSum) * 1000) / 10;
    });
  }

  // Sort
  if (sortBy === 'desc') {
    results.sort((a, b) => b.value - a.value);
  } else if (sortBy === 'asc') {
    results.sort((a, b) => a.value - b.value);
  }

  return results.slice(0, limit);
}

/**
 * Generate histogram bins for a numeric column
 */
export function calculateHistogram(
  rows: Record<string, any>[],
  colName: string,
  binCount: number = 8
): ChartDataPoint[] {
  const nums: number[] = [];
  for (const r of rows) {
    const n = parseNumericValue(r[colName]);
    if (n !== null) nums.push(n);
  }

  if (nums.length === 0) return [];
  nums.sort((a, b) => a - b);
  const min = nums[0];
  const max = nums[nums.length - 1];

  if (min === max) {
    return [{ label: String(min), value: nums.length }];
  }

  const step = (max - min) / binCount;
  const bins: { label: string; count: number }[] = [];

  for (let i = 0; i < binCount; i++) {
    const start = min + i * step;
    const end = i === binCount - 1 ? max : start + step;
    const label = `${Math.round(start * 10) / 10} - ${Math.round(end * 10) / 10}`;
    bins.push({ label, count: 0 });
  }

  for (const n of nums) {
    let idx = Math.floor((n - min) / step);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    bins[idx].count++;
  }

  return bins.map(b => ({
    label: b.label,
    value: b.count,
  }));
}
