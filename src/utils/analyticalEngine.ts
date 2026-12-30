import {
  DatasetProfile,
  ChartDataPoint,
  ChartType,
  CalculationDetails,
  TableResult,
  StructuredQueryPlan,
  RequestedMetric,
  CalculationItem,
  AnalyticalResultObject,
} from '../types/dataset';
import { isMissing, parseNumericValue, calculateQuantile, pearsonCorrelation, calculateDatasetProfile } from './dataProfiler';
import { parseDateSafe } from './columnClassifier';
import { generateQueryPlan } from './queryPlanner';
import { SAMPLE_DATASETS } from './sampleDatasets';

export interface ValidationResult {
  valid: boolean;
  validMetrics: RequestedMetric[];
  failedMetrics: Array<{ metric: RequestedMetric; reason: string }>;
  reason?: string;
}

export interface QueryExecutionResult {
  success: boolean;
  intent: StructuredQueryPlan['intent'];
  directAnswer: string;
  tableResult?: TableResult;
  analyticalResult: AnalyticalResultObject;
  chartSuggestion?: {
    type: ChartType;
    title: string;
    data: ChartDataPoint[];
    xAxisLabel?: string;
    yAxisLabel?: string;
  };
  calculationDetails: CalculationDetails;
  recommendation?: string;
  errorMessage?: string;
}

/**
 * Standardize any aggregation keyword (case-insensitive) into an internal enum:
 */
export function normalizeAggregation(
  agg: string
):
  | 'COUNT'
  | 'DISTINCT_COUNT'
  | 'SUM'
  | 'AVG'
  | 'MEDIAN'
  | 'MIN'
  | 'MAX'
  | 'STDDEV'
  | 'VARIANCE'
  | 'MISSING_COUNT'
  | 'MISSING_RATE'
  | 'PERCENTAGE'
  | 'RATE'
  | 'CORRELATION' {
  const clean = String(agg || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  if (clean === 'avg' || clean === 'mean' || clean === 'average') return 'AVG';
  if (clean === 'median' || clean === 'p50') return 'MEDIAN';
  if (clean === 'min' || clean === 'minimum' || clean === 'lowest' || clean === 'shortest') return 'MIN';
  if (clean === 'max' || clean === 'maximum' || clean === 'highest' || clean === 'longest') return 'MAX';
  if (clean === 'count' || clean === 'row_count' || clean === 'conditional_count') return 'COUNT';
  if (clean === 'distinct_count' || clean === 'unique_count' || clean === 'distinct' || clean === 'unique') return 'DISTINCT_COUNT';
  if (clean === 'sum' || clean === 'total') return 'SUM';
  if (clean === 'stddev' || clean === 'standard_deviation' || clean === 'std_dev' || clean === 'std') return 'STDDEV';
  if (clean === 'variance' || clean === 'var') return 'VARIANCE';
  if (clean === 'missing_count' || clean === 'null_count') return 'MISSING_COUNT';
  if (clean === 'missing_rate' || clean === 'missing_pct' || clean === 'missing_percentage') return 'MISSING_RATE';
  if (clean === 'rate' || clean === 'conditional_rate') return 'RATE';
  if (clean === 'percentage' || clean === 'pct' || clean === 'percent') return 'PERCENTAGE';
  if (clean === 'correlation' || clean === 'pearson_r' || clean === 'pearson') return 'CORRELATION';
  return 'AVG';
}

/**
 * Validate query plan against actual dataset schema
 */
export function validateQueryPlan(
  plan: StructuredQueryPlan,
  profile: DatasetProfile
): ValidationResult {
  if (plan.intent === 'unsupported') {
    return {
      valid: false,
      validMetrics: [],
      failedMetrics: [],
      reason: plan.unsupportedReason || 'Query is not supported by available columns.',
    };
  }

  const allColNames = profile.columns.map((c) => c.name);

  // Validate correlation columns
  if (plan.intent === 'correlation' && plan.correlationPair) {
    const { colA, colB } = plan.correlationPair;
    if (!allColNames.includes(colA) || !allColNames.includes(colB)) {
      return {
        valid: false,
        validMetrics: [],
        failedMetrics: [],
        reason: `Cannot calculate correlation: one or both columns ("${colA}", "${colB}") do not exist in the dataset.`,
      };
    }
    return { valid: true, validMetrics: [], failedMetrics: [] };
  }

  // 1. Enforce Query Plan Dimension & GroupBy Integrity (Requirement 8)
  if (!plan.dimensions || plan.dimensions.length === 0) {
    plan.dimensions = [];
    plan.groupBy = [];
    delete plan.dimension;
    if (plan.intent === 'grouped_breakdown' || plan.intent === 'grouped_aggregation') {
      plan.intent = plan.metrics.length > 1 ? 'metric_calculation' : 'single_aggregation';
    }
  } else {
    plan.groupBy = [...plan.dimensions];
    plan.dimension = plan.dimensions[0];
    plan.intent = 'grouped_breakdown';
  }

  // Validate dimensions
  const dimsToValidate = plan.dimension ? [plan.dimension] : plan.dimensions;
  for (const dim of dimsToValidate) {
    if (!allColNames.includes(dim)) {
      return {
        valid: false,
        validMetrics: [],
        failedMetrics: [],
        reason: `Dimension column "${dim}" does not exist in the dataset. Available columns: ${allColNames.join(', ')}`,
      };
    }
  }

  // Validate metrics
  const validMetrics: RequestedMetric[] = [];
  const failedMetrics: Array<{ metric: RequestedMetric; reason: string }> = [];

  for (const m of plan.metrics) {
    // Row count does not require a column
    if (m.operation === 'row_count' || m.column === null || m.column === '*' || m.column === 'rows' || m.column === 'records') {
      validMetrics.push(m);
      continue;
    }

    if (!allColNames.includes(m.column)) {
      failedMetrics.push({
        metric: m,
        reason: `Cannot calculate "${m.label}": column "${m.column}" does not exist.`,
      });
      continue;
    }

    const colProf = profile.columns.find((c) => c.name === m.column);
    const normAgg = normalizeAggregation(m.aggregation);
    const requiresNumeric = ['SUM', 'AVG', 'MEDIAN', 'MIN', 'MAX', 'STDDEV', 'VARIANCE'].includes(normAgg);

    if (requiresNumeric && colProf && colProf.type !== 'numeric') {
      failedMetrics.push({
        metric: m,
        reason: `Column "${m.column}" is not numeric (${colProf.type}), cannot calculate ${m.aggregation}.`,
      });
      continue;
    }

    validMetrics.push(m);
  }

  if (plan.metrics.length > 0 && validMetrics.length === 0) {
    return {
      valid: false,
      validMetrics: [],
      failedMetrics,
      reason: failedMetrics.map((f) => f.reason).join(' '),
    };
  }

  // Validate filters
  if (plan.filters && plan.filters.length > 0) {
    for (const f of plan.filters) {
      if (f.column === '__ANY_CATEGORICAL__') continue;
      if (!allColNames.includes(f.column)) {
        return {
          valid: false,
          validMetrics: [],
          failedMetrics: [],
          reason: `Filter column "${f.column}" does not exist in the dataset. Available columns: ${allColNames.join(', ')}`,
        };
      }
      if (['>', '<', '>=', '<='].includes(f.operator)) {
        const colProf = profile.columns.find((c) => c.name === f.column);
        if (colProf && colProf.type !== 'numeric') {
          return {
            valid: false,
            validMetrics: [],
            failedMetrics: [],
            reason: `Cannot apply numeric condition "${f.operator} ${f.value}" on non-numeric column "${f.column}".`,
          };
        }
      }
    }
  }

  return {
    valid: true,
    validMetrics,
    failedMetrics,
  };
}

/**
 * Detect positive values for binary flags dynamically
 */
export function detectPositiveValue(uniqueValues: any[]): any {
  const strings = uniqueValues.map((v) => String(v).trim().toLowerCase());

  const positiveTokens = ['yes', 'y', 'true', '1', 'admitted', 'delayed', 'churned', 'positive', 'admit', 'inpatient'];
  for (const token of positiveTokens) {
    const idx = strings.findIndex((s) => s === token);
    if (idx !== -1) return uniqueValues[idx];
  }

  const numIdx = uniqueValues.findIndex((v) => v === 1 || v === '1' || v === true);
  if (numIdx !== -1) return uniqueValues[numIdx];

  return uniqueValues[0];
}

/**
 * Strict Deterministic Calculation of a Single User-Requested Metric
 */
export function calculateSingleMetric(
  metric: RequestedMetric,
  rows: Record<string, any>[]
): CalculationItem {
  const col = metric.column;
  const rawAgg = String(metric.aggregation || metric.operation || 'COUNT');
  const normAgg = normalizeAggregation(rawAgg);
  const label = metric.label || metric.metric || 'Metric';
  const totalRows = rows.length;

  // 1. ROW COUNT (Requirement 3: Authoritative row/entity count, NOT SUM(Employee Count)!)
  if (
    metric.operation === 'row_count' ||
    col === null ||
    col === '*' ||
    col === 'rows' ||
    col === 'records' ||
    (!col && normAgg === 'COUNT')
  ) {
    return {
      metricName: label,
      metric: metric.metric || label,
      column: 'Dataset Rows',
      columnUsed: 'None (Row Count)',
      aggregation: 'COUNT',
      operation: 'row_count',
      value: totalRows,
      formattedValue: totalRows.toLocaleString(),
      formula: 'COUNT(*)',
      rowsAnalyzed: totalRows,
      status: 'success',
    };
  }

  // 2. CONDITIONAL COUNT (Requirement 5: e.g. Employees with Over Time = Yes, supports negation)
  if (metric.operation === 'conditional_count') {
    const condition = metric.condition ?? 'Yes';
    const negate = Boolean(metric.negate);
    const condStr = String(condition).trim().toLowerCase();
    const condNorm = condStr.replace(/[- _]/g, '');
    const isGenderCol = /gender|sex/i.test(col || '');
    let count = 0;

    for (const r of rows) {
      const val = r[col!];
      if (isMissing(val)) continue;
      const valStr = String(val).trim().toLowerCase();
      const valNorm = valStr.replace(/[- _]/g, '');
      const matches =
        valStr === condStr ||
        valNorm === condNorm ||
        (condition === 'Yes' && (val === 1 || val === true || valStr === 'true')) ||
        (condition === 'No' && (val === 0 || val === false || valStr === 'false')) ||
        (isGenderCol && (condStr === 'female' || condStr === 'f') && (valStr === 'female' || valStr === 'f')) ||
        (isGenderCol && (condStr === 'male' || condStr === 'm') && (valStr === 'male' || valStr === 'm'));

      if (negate ? !matches : matches) {
        count++;
      }
    }

    return {
      metricName: label,
      metric: metric.metric || label,
      column: col!,
      columnUsed: col!,
      aggregation: 'COUNT',
      operation: 'conditional_count',
      condition,
      value: count,
      formattedValue: count.toLocaleString(),
      formula: negate ? `COUNT(${col} != ${condition})` : `COUNT(${col} = ${condition})`,
      rowsAnalyzed: totalRows,
      status: 'success',
    };
  }

  // 3. CONDITIONAL RATE / ATTRITION RATE (Requirement 4: COUNT(Attrition = Yes) / COUNT(valid Attrition) * 100)
  if (metric.operation === 'conditional_rate' || normAgg === 'RATE' || normAgg === 'PERCENTAGE') {
    const allUnique = Array.from(new Set(rows.map((r) => r[col!]).filter((v) => !isMissing(v))));
    const condition = metric.condition ?? detectPositiveValue(allUnique);
    const condNorm = String(condition).trim().toLowerCase().replace(/[- _]/g, '');

    let numerator = 0;
    let validCount = 0;

    for (const r of rows) {
      const val = r[col!];
      if (isMissing(val)) continue;
      validCount++;

      const valNorm = String(val).trim().toLowerCase().replace(/[- _]/g, '');
      if (
        String(val).trim().toLowerCase() === String(condition).trim().toLowerCase() ||
        valNorm === condNorm ||
        (condition === 'Yes' && (val === 1 || val === true || String(val).toLowerCase() === 'true')) ||
        (typeof val === 'string' && val.toLowerCase() === 'yes')
      ) {
        numerator++;
      }
    }

    const rate = validCount > 0 ? (numerator / validCount) * 100 : 0;
    const roundedRate = Math.round(rate * 100) / 100;

    return {
      metricName: label,
      metric: metric.metric || label,
      column: col!,
      columnUsed: col!,
      aggregation: 'RATE',
      operation: 'conditional_rate',
      value: roundedRate,
      numerator,
      denominator: validCount,
      formattedValue: `${roundedRate.toFixed(2)}% (${numerator.toLocaleString()} / ${validCount.toLocaleString()})`,
      formula: `COUNT(${col} = ${condition}) / COUNT(valid ${col}) × 100`,
      rowsAnalyzed: validCount,
      status: 'success',
    };
  }

  // 4. DISTINCT COUNT
  if (normAgg === 'DISTINCT_COUNT') {
    const set = new Set();
    for (const r of rows) {
      const v = r[col!];
      if (!isMissing(v)) set.add(String(v));
    }
    return {
      metricName: label,
      metric: metric.metric || label,
      column: col!,
      columnUsed: col!,
      aggregation: 'DISTINCT_COUNT',
      operation: 'distinct_count',
      value: set.size,
      formattedValue: set.size.toLocaleString(),
      formula: `COUNT(DISTINCT ${col})`,
      rowsAnalyzed: totalRows,
      status: 'success',
    };
  }

  // 5. NUMERIC AGGREGATIONS (mean, median, min, max, sum, stddev, variance)
  const nums: number[] = [];
  for (const r of rows) {
    const n = parseNumericValue(r[col!]);
    if (n !== null) nums.push(n);
  }

  if (nums.length === 0) {
    return {
      metricName: label,
      metric: metric.metric || label,
      column: col!,
      columnUsed: col!,
      aggregation: rawAgg,
      value: 'N/A',
      formattedValue: 'N/A',
      formula: `${rawAgg}(${col})`,
      rowsAnalyzed: 0,
      status: 'failed',
      error: `No non-null numeric values found in column "${col}".`,
    };
  }

  nums.sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const count = nums.length;
  const mean = sum / count;

  let val = 0;
  let formula = '';

  switch (normAgg) {
    case 'COUNT':
      val = count;
      formula = `COUNT(valid ${col})`;
      break;
    case 'SUM':
      val = sum;
      formula = `SUM(${col})`;
      break;
    case 'AVG':
      val = mean;
      formula = `SUM(${col}) / COUNT(valid ${col})`;
      break;
    case 'MEDIAN':
      val = calculateQuantile(nums, 0.5);
      formula = `MEDIAN(${col})`;
      break;
    case 'MIN':
      val = nums[0];
      formula = `MIN(${col})`;
      break;
    case 'MAX':
      val = nums[nums.length - 1];
      formula = `MAX(${col})`;
      break;
    case 'STDDEV': {
      const variance = nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (count > 1 ? count - 1 : 1);
      val = Math.sqrt(variance);
      formula = `STDDEV_SAMP(${col})`;
      break;
    }
    case 'VARIANCE': {
      val = nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (count > 1 ? count - 1 : 1);
      formula = `VAR_SAMP(${col})`;
      break;
    }
    default:
      val = mean;
      formula = `AVG(${col})`;
  }

  const rounded = Math.round(val * 100) / 100;
  return {
    metricName: label,
    metric: metric.metric || label,
    column: col!,
    columnUsed: col!,
    aggregation: rawAgg,
    operation: metric.operation || (normAgg === 'AVG' ? 'mean' : normAgg.toLowerCase()),
    value: rounded,
    formattedValue: rounded.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 }),
    formula,
    rowsAnalyzed: count,
    status: 'success',
  };
}

function normFilterStr(v: any): string {
  return String(v).trim().toLowerCase().replace(/[- _]+/g, ' ');
}

function resolveAndApplyFilters(
  filters: Array<{ column: string; operator: string; value: any }>,
  rows: Record<string, any>[],
  profile: DatasetProfile
): {
  success: boolean;
  filteredRows: Record<string, any>[];
  resolvedFilters: Array<{ column: string; operator: string; value: any }>;
  filterDesc: string;
  filterBanner: string;
  filterLabels: string[];
  errorMessage?: string;
} {
  if (!filters || filters.length === 0) {
    return {
      success: true,
      filteredRows: rows,
      resolvedFilters: [],
      filterDesc: '',
      filterBanner: '',
      filterLabels: [],
    };
  }

  const resolvedFilters: Array<{ column: string; operator: string; value: any }> = [];
  const candidateCatCols = Array.from(
    new Set([
      ...profile.dimensionCols,
      ...profile.categoricalCols.filter((c) => !profile.identifierCols.includes(c)),
      ...profile.booleanCols.filter((c) => !profile.identifierCols.includes(c)),
    ])
  );

  for (const f of filters) {
    if (f.column === '__ANY_CATEGORICAL__') {
      const targetStr = String(f.value).trim();
      const targetLower = targetStr.toLowerCase();
      const targetNorm = normFilterStr(targetStr);
      const matchedCols: Array<{ col: string; canonicalValue: any }> = [];

      for (const col of candidateCatCols) {
        let foundVal: any = null;
        for (const r of rows) {
          const cell = r[col];
          if (isMissing(cell)) continue;
          const cellStr = String(cell).trim();
          if (cellStr.toLowerCase() === targetLower || normFilterStr(cellStr) === targetNorm) {
            foundVal = cellStr;
            break;
          }
        }
        if (foundVal !== null) {
          matchedCols.push({ col, canonicalValue: foundVal });
        }
      }

      if (matchedCols.length === 0) {
        return {
          success: false,
          filteredRows: [],
          resolvedFilters: [],
          filterDesc: '',
          filterBanner: '',
          filterLabels: [],
          errorMessage: `Filter value "${targetStr}" could not be matched to any categorical column in the dataset.`,
        };
      }

      // Prefer dimension column if multiple matches exist
      const chosen =
        matchedCols.length === 1
          ? matchedCols[0]
          : matchedCols.find((m) => profile.dimensionCols.includes(m.col)) || matchedCols[0];

      resolvedFilters.push({
        column: chosen.col,
        operator: f.operator || '=',
        value: chosen.canonicalValue,
      });
      continue;
    }

    // Explicit column filter: verify categorical '=' value exists in that column
    const colProf = profile.columns.find((c) => c.name === f.column);
    if (!colProf) {
      return {
        success: false,
        filteredRows: [],
        resolvedFilters: [],
        filterDesc: '',
        filterBanner: '',
        filterLabels: [],
        errorMessage: `Filter column "${f.column}" does not exist in the dataset.`,
      };
    }

    if ((f.operator === '=' || f.operator === '==' || f.operator === 'is' || f.operator === '!=' || f.operator === '<>') && colProf.type !== 'numeric') {
      const targetLower = String(f.value).trim().toLowerCase();
      const targetNorm = normFilterStr(f.value);
      const isGenderCol = /gender|sex/i.test(f.column);
      let canonicalVal: any = null;
      const sampleSet = new Set<string>();

      for (const r of rows) {
        const cell = r[f.column];
        if (isMissing(cell)) continue;
        const cellStr = String(cell).trim();
        const cellLower = cellStr.toLowerCase();
        if (sampleSet.size < 8) sampleSet.add(cellStr);
        if (
          cellLower === targetLower ||
          normFilterStr(cellStr) === targetNorm ||
          (isGenderCol && (targetLower === 'female' || targetLower === 'f') && (cellLower === 'female' || cellLower === 'f')) ||
          (isGenderCol && (targetLower === 'male' || targetLower === 'm') && (cellLower === 'male' || cellLower === 'm'))
        ) {
          canonicalVal = cellStr;
          break;
        }
      }

      if (canonicalVal === null) {
        return {
          success: false,
          filteredRows: [],
          resolvedFilters: [],
          filterDesc: '',
          filterBanner: '',
          filterLabels: [],
          errorMessage: `Filter value "${f.value}" does not exist in column "${f.column}". Available values include: ${Array.from(sampleSet).join(', ')}.`,
        };
      }

      const normOp = f.operator === '!=' || f.operator === '<>' ? '!=' : '=';
      resolvedFilters.push({ column: f.column, operator: normOp, value: canonicalVal });
    } else {
      resolvedFilters.push({ column: f.column, operator: f.operator || '=', value: f.value });
    }
  }

  // Apply all resolved filters with AND semantics
  const filteredRows = rows.filter((row) => {
    for (const f of resolvedFilters) {
      const cell = row[f.column];
      if (isMissing(cell)) return false;

      if (['>', '<', '>=', '<='].includes(f.operator)) {
        const numCell = parseNumericValue(cell);
        const numTarget = parseNumericValue(f.value);
        if (numCell === null || numTarget === null) return false;
        if (f.operator === '>' && !(numCell > numTarget)) return false;
        if (f.operator === '<' && !(numCell < numTarget)) return false;
        if (f.operator === '>=' && !(numCell >= numTarget)) return false;
        if (f.operator === '<=' && !(numCell <= numTarget)) return false;
      } else if (f.operator === '!=' || f.operator === '<>') {
        if (
          String(cell).trim().toLowerCase() === String(f.value).trim().toLowerCase() ||
          normFilterStr(cell) === normFilterStr(f.value)
        ) {
          return false;
        }
      } else {
        // Equality '='
        const numTarget = parseNumericValue(f.value);
        const numCell = parseNumericValue(cell);
        if (numTarget !== null && numCell !== null && typeof f.value === 'number') {
          if (numCell !== numTarget) return false;
        } else {
          const cellStr = String(cell).trim().toLowerCase();
          const valStr = String(f.value).trim().toLowerCase();
          if (cellStr !== valStr && normFilterStr(cell) !== normFilterStr(f.value)) {
            return false;
          }
        }
      }
    }
    return true;
  });

  const filterLabels = resolvedFilters.map((f) => `${f.column} ${f.operator} ${f.value}`);
  const filterDesc = filterLabels.join(' AND ');
  const filterBanner = `Filter applied: ${filterDesc} (${filteredRows.length.toLocaleString()} of ${rows.length.toLocaleString()} records)`;

  return {
    success: true,
    filteredRows,
    resolvedFilters,
    filterDesc,
    filterBanner,
    filterLabels,
  };
}

/**
 * Strict Deterministic Execution Engine
 * Executes ONLY the exact requested metrics in plan.metrics!
 * Never auto-generates SUM/AVG for unrequested numeric columns.
 */
export function executeQueryPlan(
  plan: StructuredQueryPlan,
  rows: Record<string, any>[],
  profile: DatasetProfile
): QueryExecutionResult {
  const unfilteredTotalRows = rows.length;

  // 1. UNSUPPORTED QUERY
  if (!plan || plan.intent === 'unsupported') {
    const reason = plan?.unsupportedReason || 'Cannot calculate this metric because the required column does not exist.';
    const resultObj: AnalyticalResultObject = {
      type: 'metric_summary',
      columns: ['Status', 'Message'],
      rows: [['Unsupported', reason]],
      calculations: [],
      rowCount: unfilteredTotalRows,
      sourceColumns: [],
      filters: [],
      executionStatus: 'failed',
    };
    return {
      success: false,
      intent: 'unsupported',
      directAnswer: reason,
      analyticalResult: resultObj,
      calculationDetails: {
        intent: 'Unsupported Query',
        rowsAnalyzed: unfilteredTotalRows,
        filters: 'None',
        formula: 'N/A',
      },
      errorMessage: reason,
    };
  }

  // 2. DATA QUALITY SUMMARY FOR ALL COLUMNS
  if (plan.intent === 'data_quality') {
    const headers = ['Column', 'Semantic Role', 'Data Type', 'Total Records', 'Missing Count', 'Missing %', 'Clean Cells'];
    const tableRows: (string | number)[][] = [];
    const calcs: CalculationItem[] = [];

    for (const c of profile.columns) {
      const cleanCount = c.count - c.missingCount;
      tableRows.push([
        c.name,
        c.role.toUpperCase(),
        c.type,
        c.count.toLocaleString(),
        c.missingCount.toLocaleString(),
        `${c.missingPct}%`,
        cleanCount.toLocaleString(),
      ]);

      calcs.push({
        metricName: `${c.name} Missingness`,
        column: c.name,
        columnUsed: c.name,
        aggregation: 'MISSING_RATE',
        value: c.missingPct,
        formattedValue: `${c.missingPct}% (${c.missingCount.toLocaleString()} missing)`,
        formula: `(${c.missingCount} / ${c.count}) * 100`,
        rowsAnalyzed: c.count,
        status: 'success',
      });
    }

    const missingSummary = profile.columns.filter((c) => c.missingCount > 0);
    const directAnswer = missingSummary.length > 0
      ? `Data Quality Audit evaluated **${profile.columnCount} columns** across **${profile.rowCount.toLocaleString()} rows**. Found **${profile.totalMissingCells.toLocaleString()} missing cells** (${(profile.missingRatio * 100).toFixed(1)}% total). Columns with missing data: ${missingSummary.map((c) => `**${c.name}** (${c.missingCount.toLocaleString()} / ${c.missingPct}%)`).join(', ')}.`
      : `Data Quality Audit evaluated all **${profile.columnCount} columns** across **${profile.rowCount.toLocaleString()} rows**. Zero missing values detected (100% complete dataset).`;

    const resultObj: AnalyticalResultObject = {
      type: 'quality',
      columns: headers,
      rows: tableRows,
      calculations: calcs,
      rowCount: unfilteredTotalRows,
      sourceColumns: profile.columns.map((c) => c.name),
      filters: [],
      executionStatus: 'success',
    };

    return {
      success: true,
      intent: 'data_quality',
      directAnswer,
      tableResult: { headers, rows: tableRows },
      analyticalResult: resultObj,
      calculationDetails: {
        intent: 'Data Quality Audit (All Columns)',
        rowsAnalyzed: unfilteredTotalRows,
        filters: 'All columns evaluated',
        formula: 'COUNT(null) / COUNT(*) for each column',
        multiMetrics: calcs,
      },
      recommendation: missingSummary.length > 0
        ? `Review data intake for ${missingSummary[0].name} to reduce null field entries.`
        : 'Dataset is fully complete for production modeling.',
    };
  }

  // APPLY FILTERS BEFORE ANY AGGREGATION (Fixes 1, 2, 6)
  const filterExec = resolveAndApplyFilters(plan.filters || [], rows, profile);
  if (!filterExec.success) {
    const errMsg = filterExec.errorMessage || 'Could not apply query filter.';
    return {
      success: false,
      intent: 'unsupported',
      directAnswer: errMsg,
      analyticalResult: {
        type: 'metric_summary',
        columns: ['Status', 'Message'],
        rows: [['Filter Error', errMsg]],
        calculations: [],
        rowCount: unfilteredTotalRows,
        sourceColumns: [],
        filters: [],
        executionStatus: 'failed',
      },
      calculationDetails: {
        intent: 'Filter Validation Error',
        rowsAnalyzed: unfilteredTotalRows,
        filters: 'Invalid filter',
        formula: 'N/A',
      },
      errorMessage: errMsg,
    };
  }

  const workingRows = filterExec.filteredRows;
  const totalRows = workingRows.length;
  const hasActiveFilters = filterExec.resolvedFilters.length > 0;
  const filterPrefix = hasActiveFilters ? `${filterExec.filterBanner}. ` : '';

  // 3. CORRELATION
  if (plan.intent === 'correlation' && plan.correlationPair) {
    const { colA, colB } = plan.correlationPair;
    const validPairs: [number, number][] = [];

    for (const r of workingRows) {
      const vA = parseNumericValue(r[colA]);
      const vB = parseNumericValue(r[colB]);
      if (vA !== null && vB !== null) {
        validPairs.push([vA, vB]);
      }
    }

    if (validPairs.length < 3) {
      const err = `${filterPrefix}Insufficient non-null numeric pairs between "${colA}" and "${colB}" (found ${validPairs.length} pairs).`;
      return {
        success: false,
        intent: 'correlation',
        directAnswer: err,
        analyticalResult: {
          type: 'correlation',
          columns: ['Pair', 'Status'],
          rows: [[`${colA} & ${colB}`, err]],
          calculations: [],
          rowCount: totalRows,
          sourceColumns: [colA, colB],
          filters: filterExec.filterLabels,
          executionStatus: 'failed',
        },
        calculationDetails: {
          intent: 'Pearson Correlation',
          metric: `${colA}, ${colB}`,
          rowsAnalyzed: validPairs.length,
          filters: hasActiveFilters ? filterExec.filterBanner : 'None',
        },
      };
    }

    const arrA = validPairs.map((p) => p[0]);
    const arrB = validPairs.map((p) => p[1]);
    const r = pearsonCorrelation(arrA, arrB);
    const absR = Math.abs(r);

    let strength = 'negligible';
    if (absR >= 0.7) strength = 'strong';
    else if (absR >= 0.4) strength = 'moderate';
    else if (absR >= 0.2) strength = 'weak';

    const direction = r > 0 ? 'positive' : r < 0 ? 'inverse (negative)' : 'neutral';
    const directAnswer = `${filterPrefix}The Pearson correlation coefficient between **${colA}** and **${colB}** is **r = ${r.toFixed(4)}** (**${strength} ${direction} correlation** based on **${validPairs.length.toLocaleString()} valid paired observations**; ${totalRows - validPairs.length} rows with nulls excluded).`;

    const sampleScatter: ChartDataPoint[] = validPairs.slice(0, 15).map((p, idx) => ({
      label: `Record ${idx + 1}`,
      value: p[0],
      secondaryValue: p[1],
    }));

    const resultObj: AnalyticalResultObject = {
      type: 'correlation',
      columns: ['Variable 1', 'Variable 2', 'Pearson r', 'Strength', 'Valid Pairs', 'Excluded Null Rows'],
      rows: [[colA, colB, r.toFixed(4), `${strength} ${direction}`, validPairs.length.toLocaleString(), (totalRows - validPairs.length).toLocaleString()]],
      calculations: [
        {
          metricName: `Correlation (${colA} vs ${colB})`,
          column: `${colA}, ${colB}`,
          columnUsed: `${colA}, ${colB}`,
          aggregation: 'PEARSON_R',
          value: r,
          formattedValue: r.toFixed(4),
          formula: `r = Σ((x - x̄)(y - ȳ)) / (σ_x * σ_y * N)`,
          rowsAnalyzed: validPairs.length,
          status: 'success',
        },
      ],
      rowCount: totalRows,
      sourceColumns: [colA, colB],
      filters: hasActiveFilters ? [...filterExec.filterLabels, 'Non-null pairs only'] : ['Non-null pairs only'],
      executionStatus: 'success',
    };

    return {
      success: true,
      intent: 'correlation',
      directAnswer,
      tableResult: {
        headers: resultObj.columns,
        rows: resultObj.rows,
      },
      analyticalResult: resultObj,
      chartSuggestion: {
        type: 'scatter',
        title: `Correlation: ${colA} vs ${colB} (r = ${r.toFixed(2)})`,
        data: sampleScatter,
        xAxisLabel: colA,
        yAxisLabel: colB,
      },
      calculationDetails: {
        intent: 'Pearson Linear Correlation',
        metric: `${colA} & ${colB}`,
        aggregation: 'PEARSON_R',
        rowsAnalyzed: validPairs.length,
        filters: hasActiveFilters
          ? `${filterExec.filterBanner}; excluding nulls (${totalRows - validPairs.length} rows excluded)`
          : `Excluding nulls (${totalRows - validPairs.length} rows excluded)`,
        formula: `r = Σ((x - x̄)(y - ȳ)) / (σ_x * σ_y * N) = ${r.toFixed(4)}`,
      },
      recommendation: absR < 0.2
        ? `Since correlation is near-zero (r = ${r.toFixed(4)}), variations in ${colA} do not linearly predict ${colB}.`
        : `Explore cohort segmentation to examine if the relationship holds across subgroups.`,
    };
  }

  // 4. TIME SERIES
  if (plan.intent === 'time_series') {
    const dateCol = plan.dateColumn || profile.dateCols[0];
    const metric = plan.metrics[0];
    const timeGrouping = plan.timeGrouping || 'month';

    if (!dateCol) {
      return {
        success: false,
        intent: 'time_series',
        directAnswer: 'No valid date column detected to build a chronological time series.',
        analyticalResult: {
          type: 'timeseries',
          columns: ['Error'],
          rows: [['Missing date column']],
          calculations: [],
          rowCount: totalRows,
          sourceColumns: [],
          filters: filterExec.filterLabels,
          executionStatus: 'failed',
        },
        calculationDetails: { intent: 'Time Series', rowsAnalyzed: totalRows },
      };
    }

    const timeBuckets = new Map<string, { count: number; values: number[]; sum: number }>();
    let parsedCount = 0;

    for (const r of workingRows) {
      const rawDate = r[dateCol];
      const parsed = parseDateSafe(rawDate);
      if (!parsed) continue;

      parsedCount++;
      const year = parsed.getFullYear();
      const monthNum = parsed.getMonth() + 1;
      const month = String(monthNum).padStart(2, '0');
      const day = String(parsed.getDate()).padStart(2, '0');
      let key = `${year}-${month}`;
      if (timeGrouping === 'day') {
        key = `${year}-${month}-${day}`;
      } else if (timeGrouping === 'year') {
        key = `${year}`;
      } else if (timeGrouping === 'quarter') {
        key = `${year}-Q${Math.ceil(monthNum / 3)}`;
      } else if (timeGrouping === 'week') {
        const startOfWeek = new Date(parsed);
        startOfWeek.setDate(parsed.getDate() - parsed.getDay());
        key = startOfWeek.toISOString().slice(0, 10);
      }

      if (!timeBuckets.has(key)) {
        timeBuckets.set(key, { count: 0, values: [], sum: 0 });
      }
      const b = timeBuckets.get(key)!;
      b.count++;

      if (metric && metric.column && metric.column !== '*' && metric.column !== 'rows') {
        const num = parseNumericValue(r[metric.column]);
        if (num !== null) {
          b.values.push(num);
          b.sum += num;
        }
      }
    }

    const sortedBuckets = Array.from(timeBuckets.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const metricHeader = metric ? metric.label : 'Volume Count';
    const normAgg = metric ? normalizeAggregation(metric.aggregation) : 'COUNT';
    const periodLabel =
      timeGrouping === 'day'
        ? 'Period (Day)'
        : timeGrouping === 'week'
        ? 'Period (Week)'
        : timeGrouping === 'quarter'
        ? 'Period (Quarter)'
        : timeGrouping === 'year'
        ? 'Period (Year)'
        : 'Period (Month)';
    const headers = [periodLabel, metricHeader];

    const computeBucketValue = (data: { count: number; values: number[]; sum: number }): number => {
      if (normAgg === 'COUNT') return data.count;
      if (data.values.length === 0) return 0;
      if (normAgg === 'SUM') return Math.round(data.sum * 100) / 100;
      if (normAgg === 'AVG') return Math.round((data.sum / data.values.length) * 100) / 100;
      const sortedVals = [...data.values].sort((a, b) => a - b);
      if (normAgg === 'MIN') return Math.round(sortedVals[0] * 100) / 100;
      if (normAgg === 'MAX') return Math.round(sortedVals[sortedVals.length - 1] * 100) / 100;
      if (normAgg === 'MEDIAN') return Math.round(calculateQuantile(sortedVals, 0.5) * 100) / 100;
      return Math.round((data.sum / data.values.length) * 100) / 100;
    };

    const tableRows = sortedBuckets.map(([period, data]) => {
      const val = computeBucketValue(data);
      const formatted =
        normAgg === 'COUNT'
          ? val.toLocaleString()
          : val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return [period, formatted];
    });

    const chartData: ChartDataPoint[] = sortedBuckets.map(([period, data]) => ({
      label: period,
      value: computeBucketValue(data),
    }));

    const grandNumericSum = Math.round(
      sortedBuckets.reduce((acc, [, d]) => acc + d.sum, 0) * 100
    ) / 100;
    const totalValidCount = sortedBuckets.reduce((acc, [, d]) => acc + d.values.length, 0);
    const overallValue =
      normAgg === 'SUM'
        ? grandNumericSum
        : normAgg === 'AVG' && totalValidCount > 0
        ? Math.round((grandNumericSum / totalValidCount) * 100) / 100
        : parsedCount;

    const overallFormatted =
      normAgg === 'COUNT'
        ? parsedCount.toLocaleString()
        : overallValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const aggLabel = normAgg === 'SUM' ? 'SUM' : normAgg === 'AVG' ? 'AVG' : normAgg;
    const calcFormula =
      normAgg === 'COUNT' || !metric?.column || metric.column === '*'
        ? `COUNT(*) GROUP BY DATE_TRUNC('${timeGrouping}', ${dateCol})`
        : `${aggLabel}(${metric.column}) GROUP BY DATE_TRUNC('${timeGrouping}', ${dateCol})`;

    const resultObj: AnalyticalResultObject = {
      type: 'timeseries',
      columns: headers,
      rows: tableRows,
      calculations: [
        {
          metricName: metricHeader,
          column: metric?.column && metric.column !== '*' ? metric.column : dateCol,
          columnUsed: metric?.column && metric.column !== '*' ? metric.column : dateCol,
          aggregation: `${timeGrouping.toUpperCase()}_${aggLabel}`,
          operation: metric?.operation || aggLabel.toLowerCase(),
          value: overallValue,
          formattedValue: overallFormatted,
          formula: calcFormula,
          rowsAnalyzed: parsedCount,
          status: 'success',
        },
      ],
      rowCount: totalRows,
      sourceColumns: Array.from(new Set([dateCol, ...(metric?.column && metric.column !== '*' ? [metric.column] : [])])),
      filters: hasActiveFilters ? [...filterExec.filterLabels, 'Valid date strings'] : ['Valid date strings'],
      executionStatus: 'success',
    };

    const summaryDetail =
      normAgg === 'SUM'
        ? ` using **SUM** aggregation (overall total: **${overallFormatted}**)`
        : normAgg === 'AVG'
        ? ` using **AVG** aggregation (overall average: **${overallFormatted}**)`
        : '';

    return {
      success: true,
      intent: 'time_series',
      directAnswer: `${filterPrefix}${timeGrouping.charAt(0).toUpperCase() + timeGrouping.slice(1)}ly breakdown of **${metricHeader}** using date column **${dateCol}** across **${sortedBuckets.length} ${timeGrouping}s** (${parsedCount.toLocaleString()} total dates analyzed)${summaryDetail}.`,
      tableResult: { headers, rows: tableRows },
      analyticalResult: resultObj,
      chartSuggestion: {
        type: 'area',
        title: `${metricHeader} Over Time (${dateCol})`,
        data: chartData,
        xAxisLabel: 'Period',
        yAxisLabel: metricHeader,
      },
      calculationDetails: {
        intent: `${timeGrouping.charAt(0).toUpperCase() + timeGrouping.slice(1)}ly Time Series`,
        dimension: dateCol,
        metric: metricHeader,
        aggregation: `${aggLabel}_BY_${timeGrouping.toUpperCase()}`,
        rowsAnalyzed: parsedCount,
        filters: hasActiveFilters ? `${filterExec.filterBanner}; valid date values only` : 'Valid date values only',
        formula: calcFormula,
      },
      recommendation: 'Track seasonal volume shifts to align operational capacity.',
    };
  }

  // 5. GROUP-BY QUERIES (Strictly ONLY when explicitly requested dimensions exist!)
  if (
    (plan.intent === 'grouped_aggregation' || plan.intent === 'grouped_breakdown') &&
    plan.dimensions &&
    plan.dimensions.length > 0
  ) {
    const dim = plan.dimensions[0];
    const missingPlaceholder = plan.includeMissingAs || 'Unknown';

    if (!dim) {
      return {
        success: false,
        intent: 'grouped_aggregation',
        directAnswer: 'Could not identify a valid dimension to group records by.',
        analyticalResult: {
          type: 'table',
          columns: ['Error'],
          rows: [['No dimension']],
          calculations: [],
          rowCount: totalRows,
          sourceColumns: [],
          filters: filterExec.filterLabels,
          executionStatus: 'failed',
        },
        calculationDetails: { intent: 'Grouped Aggregation', rowsAnalyzed: totalRows },
      };
    }

    // Partition rows by dimension value
    const groups = new Map<string, Record<string, any>[]>();

    for (const r of workingRows) {
      let key = r[dim];
      if (isMissing(key)) {
        key = missingPlaceholder;
      } else {
        key = String(key).trim();
      }

      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(r);
    }

    const metricsToCompute = plan.metrics.length > 0
      ? plan.metrics
      : plan.metric
      ? [{ metric: `${plan.aggregation || 'Average'} ${plan.metric}`, label: `${plan.aggregation || 'Average'} ${plan.metric}`, column: plan.metric, aggregation: plan.aggregation || 'mean' }]
      : [{ metric: 'Record Count', label: 'Record Count', column: '*', operation: 'row_count', aggregation: 'count' as const }];

    // Grouped conditional rate (e.g. Attrition Rate by Department, Admission Rate by Department Referral)
    const isGroupedRate = metricsToCompute.length === 1 && (metricsToCompute[0].operation === 'conditional_rate' || normalizeAggregation(metricsToCompute[0].aggregation) === 'RATE');

    let headers: string[] = [];
    const tableRows: (string | number)[][] = [];

    const defaultCountLabel =
      profile.domain === 'hr'
        ? 'Total Employees'
        : profile.domain === 'healthcare'
        ? 'Patient Count'
        : profile.domain === 'aviation'
        ? 'Flight Count'
        : profile.domain === 'logistics'
        ? 'Shipment Count'
        : 'Record Count';

    if (isGroupedRate) {
      const rateMetric = metricsToCompute[0];
      const rateCol = rateMetric.column || 'Attrition';
      const cond = rateMetric.condition ?? 'Yes';

      headers = [dim, defaultCountLabel, `${rateMetric.label} Count`, rateMetric.label];

      for (const [groupName, groupRows] of groups.entries()) {
        let num = 0;
        let valid = 0;
        for (const gr of groupRows) {
          const v = gr[rateCol];
          if (isMissing(v)) continue;
          valid++;
          if (
            String(v).trim().toLowerCase() === String(cond).trim().toLowerCase() ||
            (cond === 'Yes' && (v === 1 || v === true || String(v).toLowerCase() === 'true'))
          ) {
            num++;
          }
        }
        const rate = valid > 0 ? (num / valid) * 100 : 0;
        tableRows.push([
          groupName,
          valid.toLocaleString(),
          num.toLocaleString(),
          `${rate.toFixed(2)}%`,
        ]);
      }
    } else {
      // Standard Grouped Multi-metric
      const metricHeaders = metricsToCompute.map((m) => {
        const norm = normalizeAggregation(m.aggregation);
        if (norm === 'COUNT' && (m.column === '*' || m.column === null)) return defaultCountLabel;
        return m.label;
      });

      const hasCountHeader = metricHeaders.some((h) => h.toLowerCase().includes('count'));
      headers = hasCountHeader ? [dim, ...metricHeaders] : [dim, defaultCountLabel, ...metricHeaders];

      for (const [groupName, groupRows] of groups.entries()) {
        const rowCells: (string | number)[] = [groupName];
        if (!hasCountHeader) {
          rowCells.push(groupRows.length.toLocaleString());
        }

        for (const m of metricsToCompute) {
          const calc = calculateSingleMetric(m, groupRows);
          rowCells.push(calc.formattedValue);
        }
        tableRows.push(rowCells);
      }
    }

    // Sort table rows
    if (plan.sort?.direction === 'asc') {
      tableRows.sort((a, b) => {
        const valA = parseFloat(String(a[a.length - 1]).replace(/[^0-9.-]/g, '')) || 0;
        const valB = parseFloat(String(b[b.length - 1]).replace(/[^0-9.-]/g, '')) || 0;
        return valA - valB;
      });
    } else {
      tableRows.sort((a, b) => {
        const valA = parseFloat(String(a[a.length - 1]).replace(/[^0-9.-]/g, '')) || 0;
        const valB = parseFloat(String(b[b.length - 1]).replace(/[^0-9.-]/g, '')) || 0;
        return valB - valA;
      });
    }

    const effectiveRows = plan.limit ? tableRows.slice(0, plan.limit) : tableRows;

    const chartData: ChartDataPoint[] = effectiveRows.slice(0, 10).map((r) => {
      const numVal = parseFloat(String(r[r.length - 1]).replace(/[^0-9.-]/g, '')) || 0;
      return {
        label: String(r[0]),
        value: numVal,
      };
    });

    const resultFilters = [
      ...filterExec.filterLabels,
      ...(plan.includeMissingAs ? [`Missing ${dim} labeled as "${missingPlaceholder}"`] : []),
    ];

    const resultObj: AnalyticalResultObject = {
      type: 'table',
      columns: headers,
      rows: effectiveRows,
      calculations: metricsToCompute.map((m) => ({
        metricName: m.label,
        column: m.column || dim,
        columnUsed: m.column || dim,
        aggregation: String(m.aggregation),
        operation: m.operation,
        value: 'Grouped',
        formattedValue: `Grouped across ${groups.size} categories`,
        formula: `${m.aggregation || m.operation}(${m.column || '*'}) GROUP BY ${dim}`,
        rowsAnalyzed: totalRows,
        status: 'success',
      })),
      rowCount: totalRows,
      sourceColumns: [dim, ...metricsToCompute.map((m) => m.column || dim)],
      filters: resultFilters,
      executionStatus: 'success',
      requestedMetricsCount: metricsToCompute.length,
      returnedMetricsCount: metricsToCompute.length,
    };

    const entityLabel =
      profile.domain === 'aviation'
        ? 'flight records'
        : profile.domain === 'healthcare'
        ? 'patient records'
        : profile.domain === 'hr'
        ? 'employee records'
        : profile.domain === 'logistics'
        ? 'shipment records'
        : 'records';

    const topVerb = plan.sort?.direction === 'asc' ? 'is lowest with' : 'leads with';
    const directAnswer = `${filterPrefix}Breakdown by **${dim}** across **${groups.size} categories** (${totalRows.toLocaleString()} total ${entityLabel} analyzed). **${effectiveRows[0]?.[0] ?? 'N/A'}** ${topVerb} **${effectiveRows[0]?.[effectiveRows[0]?.length - 1] ?? 'N/A'}**.`;

    return {
      success: true,
      intent: 'grouped_aggregation',
      directAnswer,
      tableResult: { headers, rows: effectiveRows },
      analyticalResult: resultObj,
      chartSuggestion: {
        type: 'bar',
        title: `${headers[headers.length - 1]} by ${dim}`,
        data: chartData,
        xAxisLabel: dim,
        yAxisLabel: headers[headers.length - 1],
      },
      calculationDetails: {
        intent: `Grouped Breakdown by ${dim}`,
        dimension: dim,
        metric: metricsToCompute.map((m) => m.label).join(', '),
        aggregation: String(metricsToCompute[0]?.aggregation || 'GROUP_BY'),
        rowsAnalyzed: totalRows,
        filters: hasActiveFilters
          ? filterExec.filterBanner
          : plan.includeMissingAs
          ? `Missing values mapped to "${missingPlaceholder}"`
          : 'None',
        formula: `${metricsToCompute.map((m) => `${m.operation || m.aggregation}(${m.column || '*'})`).join(', ')} GROUP BY ${dim}`,
      },
      recommendation: `Potential next analysis: examine metric distributions across ${effectiveRows[0]?.[0]} and ${effectiveRows[1]?.[0] || 'other categories'} where corresponding operational data is available.`,
    };
  }

  // 6. STRICT REQUESTED-METRIC EXECUTION
  let calculations: CalculationItem[] = [];

  const metricsToRun = plan.metrics.length > 0
    ? plan.metrics
    : plan.metric
    ? [{ metric: `${plan.aggregation || 'Metric'} ${plan.metric}`, label: `${plan.aggregation || 'Metric'} ${plan.metric}`, column: plan.metric, aggregation: plan.aggregation || 'mean' }]
    : [{ metric: 'Total Records', label: 'Total Records', column: null, operation: 'row_count', aggregation: 'count' as const }];

  for (const metric of metricsToRun) {
    try {
      const calcItem = calculateSingleMetric(metric, workingRows);
      calculations.push(calcItem);
    } catch (err: any) {
      calculations.push({
        metricName: metric.label,
        metric: metric.metric || metric.label,
        column: metric.column || 'Dataset Rows',
        columnUsed: metric.column || 'Dataset Rows',
        aggregation: String(metric.aggregation),
        operation: metric.operation,
        value: 'Error',
        formattedValue: 'Error',
        formula: `${metric.operation || metric.aggregation}(${metric.column || '*'})`,
        rowsAnalyzed: 0,
        status: 'failed',
        error: err.message || 'Calculation error',
      });
    }
  }

  const requestedCount = metricsToRun.length;
  if (calculations.length !== requestedCount) {
    const requestedLabels = new Set(metricsToRun.map((m) => m.label));
    calculations = calculations.filter((c) => requestedLabels.has(c.metricName));
  }

  const headers = ['Metric', 'Value', 'Column Used', 'Calculation'];
  const tableRows: (string | number)[][] = calculations.map((c) => [
    c.metricName,
    c.formattedValue,
    c.columnUsed || c.column || 'Dataset Rows',
    c.formula,
  ]);

  const successCount = calculations.filter((c) => c.status === 'success').length;
  const executionStatus = successCount === calculations.length ? 'success' : successCount > 0 ? 'partial' : 'failed';

  const resultObj: AnalyticalResultObject = {
    type: 'metric_summary',
    columns: headers,
    rows: tableRows,
    calculations,
    rowCount: totalRows,
    sourceColumns: Array.from(new Set(calculations.map((c) => c.columnUsed || c.column))),
    filters: filterExec.filterLabels,
    executionStatus,
    requestedMetricsCount: requestedCount,
    returnedMetricsCount: calculations.length,
  };

  const summaryBullets = calculations
    .map((c) => {
      if (c.status === 'success') {
        if (c.operation === 'conditional_count' && c.rowsAnalyzed > 0) {
          return `• **${c.metricName}**: ${c.formattedValue} of ${c.rowsAnalyzed.toLocaleString()} (${c.formula})`;
        }
        return `• **${c.metricName}**: ${c.formattedValue} (${c.formula})`;
      } else {
        return `• **${c.metricName}**: Failed (${c.error || 'Execution error'})`;
      }
    })
    .join('\n');

  const domainEntity =
    profile.domain === 'aviation'
      ? 'flight records'
      : profile.domain === 'healthcare'
      ? 'patient records'
      : profile.domain === 'hr'
      ? 'employee records'
      : profile.domain === 'logistics'
      ? 'shipment records'
      : 'records';

  const directAnswer = `${filterPrefix}Calculated exactly **${calculations.length} requested ${calculations.length === 1 ? 'metric' : 'metrics'}** deterministically from **${totalRows.toLocaleString()} ${domainEntity}** analyzed:\n\n${summaryBullets}`;

  return {
    success: executionStatus !== 'failed',
    intent: 'multi_metric_analysis',
    directAnswer,
    tableResult: { headers, rows: tableRows },
    analyticalResult: resultObj,
    calculationDetails: {
      intent: 'Strict Requested-Metric Execution',
      rowsAnalyzed: totalRows,
      filters: hasActiveFilters ? filterExec.filterBanner : `All valid ${domainEntity} analyzed`,
      formula: calculations.map((c) => `${c.metricName}: ${c.formula}`).join(' | '),
      multiMetrics: calculations,
    },
    recommendation: 'Potential next analysis: compare segment performance and investigate operational factors where corresponding data is available.',
  };
}

/**
 * Automated Self-Test Function (Requirement 12)
 * Tests all regression scenarios specified by user:
 * 1. "Calculate Average Age and Average Monthly Income." -> exactly 2 metrics
 * 2. "Calculate Total Employees." -> exactly 1 metric
 * 3. "Calculate employees with Over Time Yes and No." -> exactly 2 metrics
 * 4. "Calculate Attrition Rate by Department." -> department-level grouped attrition rate only
 */
export function runAnalyticalEngineSelfTest(
  rows?: Record<string, any>[],
  profile?: DatasetProfile
): {
  passed: boolean;
  totalTests: number;
  passedTests: number;
  results: Array<{ test: string; status: 'PASS' | 'FAIL'; output: any }>;
} {
  const testResults: Array<{ test: string; status: 'PASS' | 'FAIL'; output: any }> = [];

  const effectiveRows = rows || (SAMPLE_DATASETS[0] ? SAMPLE_DATASETS[0].data : []);
  const effectiveProfile = profile || (SAMPLE_DATASETS[0] ? calculateDatasetProfile(SAMPLE_DATASETS[0].data) : ({} as any));

  // Load canonical HR dataset and profile for HR regression tests if needed
  const hrDataset = SAMPLE_DATASETS.find((d) => d.id === 'demo-hr');
  const hrRows = effectiveProfile.domain === 'hr' ? effectiveRows : (hrDataset ? hrDataset.data : effectiveRows);
  const hrProfile = effectiveProfile.domain === 'hr' ? effectiveProfile : (hrDataset ? calculateDatasetProfile(hrDataset.data) : effectiveProfile);

  // REGRESSION TEST 1: Exactly 2 metrics ("Calculate Average Age and Average Monthly Income.")
  try {
    const q1 = 'Calculate Average Age and Average Monthly Income.';
    const p1 = generateQueryPlan(q1, hrProfile);
    const r1 = executeQueryPlan(p1, hrRows, hrProfile);
    const pass1 = p1.metrics.length === 2 && r1.analyticalResult.calculations.length === 2;
    testResults.push({
      test: 'Regression 1: Exactly 2 metrics for "Average Age and Average Monthly Income"',
      status: pass1 ? 'PASS' : 'FAIL',
      output: `Returned ${r1.analyticalResult.calculations.length} metrics: ${r1.analyticalResult.calculations.map((c: any) => c.metricName).join(', ')}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Regression 1', status: 'FAIL', output: e.message });
  }

  // REGRESSION TEST 2: Exactly 1 metric ("Calculate Total Employees.")
  try {
    const q2 = 'Calculate Total Employees.';
    const p2 = generateQueryPlan(q2, hrProfile);
    const r2 = executeQueryPlan(p2, hrRows, hrProfile);
    const pass2 = p2.metrics.length === 1 && r2.analyticalResult.calculations.length === 1 && r2.analyticalResult.calculations[0].value === hrRows.length;
    testResults.push({
      test: 'Regression 2: Exactly 1 metric for "Total Employees" = total rows',
      status: pass2 ? 'PASS' : 'FAIL',
      output: `Returned ${r2.analyticalResult.calculations.length} metric: ${r2.analyticalResult.calculations[0]?.metricName} = ${r2.analyticalResult.calculations[0]?.value}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Regression 2', status: 'FAIL', output: e.message });
  }

  // REGRESSION TEST 3: Exactly 2 metrics ("Calculate employees with Over Time Yes and No.")
  try {
    const q3 = 'Calculate employees with Over Time Yes and No.';
    const p3 = generateQueryPlan(q3, hrProfile);
    const r3 = executeQueryPlan(p3, hrRows, hrProfile);
    const pass3 = p3.metrics.length === 2 && r3.analyticalResult.calculations.length === 2;
    testResults.push({
      test: 'Regression 3: Exactly 2 metrics for Over Time Yes and No',
      status: pass3 ? 'PASS' : 'FAIL',
      output: `Returned ${r3.analyticalResult.calculations.length} metrics: ${r3.analyticalResult.calculations.map((c: any) => `${c.metricName} = ${c.value}`).join(', ')}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Regression 3', status: 'FAIL', output: e.message });
  }

  // REGRESSION TEST 4: Department-level grouped attrition rate only ("Calculate Attrition Rate by Department.")
  try {
    const q4 = 'Calculate Attrition Rate by Department.';
    const p4 = generateQueryPlan(q4, hrProfile);
    const r4 = executeQueryPlan(p4, hrRows, hrProfile);
    const pass4 = (p4.intent === 'grouped_breakdown' || p4.intent === 'grouped_aggregation') && (r4.tableResult?.rows.length ?? 0) > 0 && r4.tableResult?.headers.includes('Attrition Rate');
    testResults.push({
      test: 'Regression 4: Grouped Attrition Rate by Department',
      status: pass4 ? 'PASS' : 'FAIL',
      output: `Headers: ${r4.tableResult?.headers.join(' | ')}, Groups: ${r4.tableResult?.rows.length}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Regression 4', status: 'FAIL', output: e.message });
  }

  // Load aviation profile and rows for aviation tests
  const aviationDataset = SAMPLE_DATASETS.find((d) => d.id === 'demo-aviation');
  const aviationRows = aviationDataset ? aviationDataset.data : effectiveRows;
  const aviationProfile = aviationDataset ? calculateDatasetProfile(aviationDataset.data) : effectiveProfile;

  // SEMANTIC TEST A: "Calculate total flights, delayed flights, on-time flights and delay rate." -> groupBy = []
  try {
    const qA = 'Calculate total flights, delayed flights, on-time flights and delay rate.';
    const pA = generateQueryPlan(qA, aviationProfile);
    const rA = executeQueryPlan(pA, aviationRows, aviationProfile);
    const passA = (!pA.groupBy || pA.groupBy.length === 0) && pA.dimensions.length === 0 && rA.analyticalResult.type === 'metric_summary' && rA.analyticalResult.calculations.length === 4;
    testResults.push({
      test: 'TEST A: "Calculate total flights, delayed flights, on-time flights and delay rate." (groupBy = [])',
      status: passA ? 'PASS' : 'FAIL',
      output: `groupBy: [${pA.groupBy?.join(', ') || ''}], metrics: ${pA.metrics.length}, returned: ${rA.analyticalResult.calculations.length}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'TEST A', status: 'FAIL', output: e.message });
  }

  // SEMANTIC TEST B: "Break down total flights by Airline." -> groupBy = ["Airline"]
  try {
    const qB = 'Break down total flights by Airline.';
    const pB = generateQueryPlan(qB, aviationProfile);
    const rB = executeQueryPlan(pB, aviationRows, aviationProfile);
    const passB = pB.groupBy?.length === 1 && pB.groupBy[0] === 'Airline' && rB.tableResult && rB.tableResult.headers[0] === 'Airline';
    testResults.push({
      test: 'TEST B: "Break down total flights by Airline." (groupBy = ["Airline"])',
      status: passB ? 'PASS' : 'FAIL',
      output: `groupBy: [${pB.groupBy?.join(', ') || ''}], rows: ${rB.tableResult?.rows.length}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'TEST B', status: 'FAIL', output: e.message });
  }

  // SEMANTIC TEST C: "Break down total flights by Status." -> groupBy = ["Status"]
  try {
    const qC = 'Break down total flights by Status.';
    const pC = generateQueryPlan(qC, aviationProfile);
    const rC = executeQueryPlan(pC, aviationRows, aviationProfile);
    const passC = pC.groupBy?.length === 1 && pC.groupBy[0] === 'Status' && rC.tableResult && rC.tableResult.headers[0] === 'Status';
    testResults.push({
      test: 'TEST C: "Break down total flights by Status." (groupBy = ["Status"])',
      status: passC ? 'PASS' : 'FAIL',
      output: `groupBy: [${pC.groupBy?.join(', ') || ''}], rows: ${rC.tableResult?.rows.length}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'TEST C', status: 'FAIL', output: e.message });
  }

  // SEMANTIC TEST D: "How many delayed flights are there?" -> conditional_count(Status = "Delayed"), groupBy = []
  try {
    const qD = 'How many delayed flights are there?';
    const pD = generateQueryPlan(qD, aviationProfile);
    const rD = executeQueryPlan(pD, aviationRows, aviationProfile);
    const metricD = pD.metrics[0];
    const passD =
      (!pD.groupBy || pD.groupBy.length === 0) &&
      pD.dimensions.length === 0 &&
      metricD &&
      metricD.operation === 'conditional_count' &&
      metricD.condition === 'Delayed' &&
      rD.analyticalResult.type === 'metric_summary';
    testResults.push({
      test: 'TEST D: "How many delayed flights are there?" (conditional_count Status = "Delayed", groupBy = [])',
      status: passD ? 'PASS' : 'FAIL',
      output: `operation: ${metricD?.operation}, condition: ${metricD?.condition}, value: ${rD.analyticalResult.calculations[0]?.value}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'TEST D', status: 'FAIL', output: e.message });
  }

  // SEMANTIC TEST E: "Compare average delay minutes by Airline." -> groupBy = ["Airline"], metric = AVG(DelayMinutes)
  try {
    const qE = 'Compare average delay minutes by Airline.';
    const pE = generateQueryPlan(qE, aviationProfile);
    const rE = executeQueryPlan(pE, aviationRows, aviationProfile);
    const passE =
      pE.groupBy?.length === 1 &&
      pE.groupBy[0] === 'Airline' &&
      pE.metrics.some((m) => /delay/i.test(m.column || '')) &&
      rE.tableResult &&
      rE.tableResult.headers.some((h) => /delay/i.test(h));
    testResults.push({
      test: 'TEST E: "Compare average delay minutes by Airline." (groupBy = ["Airline"], metric = AVG(DelayMinutes))',
      status: passE ? 'PASS' : 'FAIL',
      output: `groupBy: [${pE.groupBy?.join(', ') || ''}], headers: ${rE.tableResult?.headers.join(' | ')}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'TEST E', status: 'FAIL', output: e.message });
  }

  // SEMANTIC TEST F: "Calculate average age and attrition rate." -> groupBy = []
  try {
    const hrDataset = SAMPLE_DATASETS.find((d) => d.id === 'demo-hr');
    const hrRows = hrDataset ? hrDataset.data : effectiveRows;
    const hrProfile = hrDataset ? calculateDatasetProfile(hrDataset.data) : effectiveProfile;
    const qF = 'Calculate average age and attrition rate.';
    const pF = generateQueryPlan(qF, hrProfile);
    const rF = executeQueryPlan(pF, hrRows, hrProfile);
    const passF =
      (!pF.groupBy || pF.groupBy.length === 0) &&
      pF.dimensions.length === 0 &&
      rF.analyticalResult.type === 'metric_summary' &&
      rF.analyticalResult.calculations.length === 2;
    testResults.push({
      test: 'TEST F: "Calculate average age and attrition rate." (groupBy = [], no auto grouping)',
      status: passF ? 'PASS' : 'FAIL',
      output: `groupBy: [${pF.groupBy?.join(', ') || ''}], metrics: ${rF.analyticalResult.calculations.map((c) => c.metricName).join(', ')}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'TEST F', status: 'FAIL', output: e.message });
  }

  // FULL AVIATION 8-METRIC BENCHMARK REGRESSION TEST
  try {
    const qBench = 'Calculate total flights, delayed flights, on-time flights, cancelled flights, delay rate, average delay, average distance and total distance.';
    const pBench = generateQueryPlan(qBench, aviationProfile);
    const rBench = executeQueryPlan(pBench, aviationRows, aviationProfile);
    const calcs = rBench.analyticalResult.calculations;
    const passBench =
      (!pBench.groupBy || pBench.groupBy.length === 0) &&
      pBench.dimensions.length === 0 &&
      calcs.length === 8 &&
      rBench.analyticalResult.rowCount === 8000;
    testResults.push({
      test: 'Aviation 8-Metric Full Dataset Benchmark (8,000 rows, exactly 8 metrics, groupBy = [])',
      status: passBench ? 'PASS' : 'FAIL',
      output: `Returned ${calcs.length} metrics for ${rBench.analyticalResult.rowCount} rows: ${calcs.map((c) => `${c.metricName} = ${c.formattedValue}`).join(', ')}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Aviation Benchmark', status: 'FAIL', output: e.message });
  }

  // Load E-commerce dataset and profile for E-commerce tests
  const ecomDataset = SAMPLE_DATASETS.find((d) => d.id === 'demo-ecommerce');
  const ecomRows = ecomDataset ? ecomDataset.data : effectiveRows;
  const ecomProfile = ecomDataset ? calculateDatasetProfile(ecomDataset.data) : effectiveProfile;

  // NEW TEST 12: E-commerce "Total sales in Europe" = 8,355.50, filter Region = Europe, 12 rows
  try {
    const q12 = 'Total sales in Europe';
    const p12 = generateQueryPlan(q12, ecomProfile);
    const r12 = executeQueryPlan(p12, ecomRows, ecomProfile);
    const val12 = Number(r12.analyticalResult.calculations[0]?.value);
    const pass12 =
      r12.success &&
      Math.abs(val12 - 8355.5) < 0.01 &&
      p12.filters.some((f) => f.column === 'Region' && f.value === 'Europe') &&
      r12.analyticalResult.rowCount === 12 &&
      /Region = Europe/i.test(r12.directAnswer) &&
      /12 of 40/i.test(r12.directAnswer);
    testResults.push({
      test: 'Test 12: E-commerce "Total sales in Europe" = 8,355.50 (Region = Europe, 12 rows)',
      status: pass12 ? 'PASS' : 'FAIL',
      output: `val=${val12}, rows=${r12.analyticalResult.rowCount}, filters=${JSON.stringify(p12.filters)}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 12', status: 'FAIL', output: e.message });
  }

  // NEW TEST 13: E-commerce "Total sales where Region is Europe and Category is Electronics" = 3,545.00
  try {
    const q13 = 'Total sales where Region is Europe and Category is Electronics';
    const p13 = generateQueryPlan(q13, ecomProfile);
    const r13 = executeQueryPlan(p13, ecomRows, ecomProfile);
    const val13 = Number(r13.analyticalResult.calculations[0]?.value);
    const pass13 =
      r13.success &&
      Math.abs(val13 - 3545) < 0.01 &&
      p13.filters.length === 2 &&
      r13.analyticalResult.rowCount === 5;
    testResults.push({
      test: 'Test 13: E-commerce "Total sales where Region is Europe and Category is Electronics" = 3,545.00',
      status: pass13 ? 'PASS' : 'FAIL',
      output: `val=${val13}, rows=${r13.analyticalResult.rowCount}, filters=${JSON.stringify(p13.filters)}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 13', status: 'FAIL', output: e.message });
  }

  // NEW TEST 14: E-commerce "Average discount for Electronics in Europe" = 0.05
  try {
    const q14 = 'Average discount for Electronics in Europe';
    const p14 = generateQueryPlan(q14, ecomProfile);
    const r14 = executeQueryPlan(p14, ecomRows, ecomProfile);
    const val14 = Number(r14.analyticalResult.calculations[0]?.value);
    const pass14 =
      r14.success &&
      Math.abs(val14 - 0.05) < 0.001 &&
      p14.filters.length === 2 &&
      r14.analyticalResult.rowCount === 5;
    testResults.push({
      test: 'Test 14: E-commerce "Average discount for Electronics in Europe" = 0.05',
      status: pass14 ? 'PASS' : 'FAIL',
      output: `val=${val14}, rows=${r14.analyticalResult.rowCount}, filters=${JSON.stringify(p14.filters)}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 14', status: 'FAIL', output: e.message });
  }

  // NEW TEST 15: E-commerce "Which category has the highest sales?" = Electronics 13,520 + all 4 groups
  try {
    const q15 = 'Which category has the highest sales?';
    const p15 = generateQueryPlan(q15, ecomProfile);
    const r15 = executeQueryPlan(p15, ecomRows, ecomProfile);
    const rows15 = r15.tableResult?.rows || [];
    const parseCell = (rowIdx: number) =>
      parseFloat(String(rows15[rowIdx]?.[rows15[rowIdx].length - 1] ?? '').replace(/,/g, ''));
    const pass15 =
      r15.success &&
      p15.limit === null &&
      rows15.length === 4 &&
      rows15[0]?.[0] === 'Electronics' &&
      Math.abs(parseCell(0) - 13520) < 0.01 &&
      rows15[1]?.[0] === 'Furniture' &&
      Math.abs(parseCell(1) - 7327.25) < 0.01 &&
      rows15[2]?.[0] === 'Apparel' &&
      Math.abs(parseCell(2) - 1980) < 0.01 &&
      rows15[3]?.[0] === 'Office Supplies' &&
      Math.abs(parseCell(3) - 1475) < 0.01;
    testResults.push({
      test: 'Test 15: E-commerce "Which category has the highest sales?" ranks all 4 categories by SUM',
      status: pass15 ? 'PASS' : 'FAIL',
      output: `groups=${rows15.length}, top=${rows15[0]?.[0]}:${rows15[0]?.[rows15[0].length - 1]}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 15', status: 'FAIL', output: e.message });
  }

  // NEW TEST 16: E-commerce "Total sales by month" monthly values add up to 24,302.25
  try {
    const q16 = 'Total sales by month';
    const p16 = generateQueryPlan(q16, ecomProfile);
    const r16 = executeQueryPlan(p16, ecomRows, ecomProfile);
    const monthlySum = (r16.chartSuggestion?.data || []).reduce((acc, d) => acc + d.value, 0);
    const tableSum = (r16.tableResult?.rows || []).reduce(
      (acc, row) => acc + (parseFloat(String(row[1]).replace(/,/g, '')) || 0),
      0
    );
    const pass16 =
      r16.success &&
      p16.intent === 'time_series' &&
      Math.abs(monthlySum - 24302.25) < 0.01 &&
      Math.abs(tableSum - 24302.25) < 0.01;
    testResults.push({
      test: 'Test 16: E-commerce "Total sales by month" monthly values sum to 24,302.25',
      status: pass16 ? 'PASS' : 'FAIL',
      output: `chartSum=${monthlySum.toFixed(2)}, tableSum=${tableSum.toFixed(2)}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 16', status: 'FAIL', output: e.message });
  }

  // NEW TEST 17: E-commerce "What is the total sales?" = 24,302.25 with no filter
  try {
    const q17 = 'What is the total sales?';
    const p17 = generateQueryPlan(q17, ecomProfile);
    const r17 = executeQueryPlan(p17, ecomRows, ecomProfile);
    const val17 = Number(r17.analyticalResult.calculations[0]?.value);
    const pass17 =
      r17.success &&
      p17.filters.length === 0 &&
      Math.abs(val17 - 24302.25) < 0.01 &&
      r17.analyticalResult.rowCount === 40;
    testResults.push({
      test: 'Test 17: E-commerce "What is the total sales?" = 24,302.25 with no filter',
      status: pass17 ? 'PASS' : 'FAIL',
      output: `val=${val17}, filters=${p17.filters.length}, rows=${r17.analyticalResult.rowCount}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 17', status: 'FAIL', output: e.message });
  }

  // NEW TEST 18: HR "Attrition rate for Sales department" = 113 / 441 = 25.62%
  try {
    const q18 = 'Attrition rate for Sales department';
    const p18 = generateQueryPlan(q18, hrProfile);
    const r18 = executeQueryPlan(p18, hrRows, hrProfile);
    const c18 = r18.analyticalResult.calculations[0];
    const pass18 =
      r18.success &&
      c18?.numerator === 113 &&
      c18?.denominator === 441 &&
      Math.abs(Number(c18?.value) - 25.62) < 0.01;
    testResults.push({
      test: 'Test 18: HR "Attrition rate for Sales department" = 113 / 441 = 25.62%',
      status: pass18 ? 'PASS' : 'FAIL',
      output: `val=${c18?.value}% (${c18?.numerator}/${c18?.denominator}), filters=${JSON.stringify(p18.filters)}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 18', status: 'FAIL', output: e.message });
  }

  // NEW TEST 19: HR "What is the attrition rate?" = 298 / 1,470 = 20.27%
  try {
    const q19 = 'What is the attrition rate?';
    const p19 = generateQueryPlan(q19, hrProfile);
    const r19 = executeQueryPlan(p19, hrRows, hrProfile);
    const c19 = r19.analyticalResult.calculations[0];
    const pass19 =
      r19.success &&
      p19.filters.length === 0 &&
      c19?.numerator === 298 &&
      c19?.denominator === 1470 &&
      Math.abs(Number(c19?.value) - 20.27) < 0.01;
    testResults.push({
      test: 'Test 19: HR "What is the attrition rate?" = 298 / 1,470 = 20.27%',
      status: pass19 ? 'PASS' : 'FAIL',
      output: `val=${c19?.value}% (${c19?.numerator}/${c19?.denominator}), filters=${p19.filters.length}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 19', status: 'FAIL', output: e.message });
  }

  // NEW TEST 20: Aviation "Average delay minutes for delayed flights" = 25.01 over 2,511 rows
  try {
    const q20 = 'Average delay minutes for delayed flights';
    const p20 = generateQueryPlan(q20, aviationProfile);
    const r20 = executeQueryPlan(p20, aviationRows, aviationProfile);
    const c20 = r20.analyticalResult.calculations[0];
    const pass20 =
      r20.success &&
      Math.abs(Number(c20?.value) - 25.01) < 0.01 &&
      c20?.rowsAnalyzed === 2511 &&
      r20.analyticalResult.rowCount === 2511;
    testResults.push({
      test: 'Test 20: Aviation "Average delay minutes for delayed flights" = 25.01 over 2,511 rows',
      status: pass20 ? 'PASS' : 'FAIL',
      output: `val=${c20?.value}, rowsAnalyzed=${c20?.rowsAnalyzed}, filters=${JSON.stringify(p20.filters)}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 20', status: 'FAIL', output: e.message });
  }

  // NEW TEST 21: Aviation "What is the delay rate?" = 2,511 / 8,000 = 31.39%
  try {
    const q21 = 'What is the delay rate?';
    const p21 = generateQueryPlan(q21, aviationProfile);
    const r21 = executeQueryPlan(p21, aviationRows, aviationProfile);
    const c21 = r21.analyticalResult.calculations[0];
    const pass21 =
      r21.success &&
      p21.filters.length === 0 &&
      c21?.numerator === 2511 &&
      c21?.denominator === 8000 &&
      Math.abs(Number(c21?.value) - 31.39) < 0.01;
    testResults.push({
      test: 'Test 21: Aviation "What is the delay rate?" = 2,511 / 8,000 = 31.39%',
      status: pass21 ? 'PASS' : 'FAIL',
      output: `val=${c21?.value}% (${c21?.numerator}/${c21?.denominator}), filters=${p21.filters.length}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 21', status: 'FAIL', output: e.message });
  }

  // NEW TEST 22: Negative test "What is the weather in Mumbai?" on E-commerce must return success: false
  try {
    const q22 = 'What is the weather in Mumbai?';
    const p22 = generateQueryPlan(q22, ecomProfile);
    const r22 = executeQueryPlan(p22, ecomRows, ecomProfile);
    const pass22 = r22.success === false && p22.intent === 'unsupported';
    testResults.push({
      test: 'Test 22: Negative test "What is the weather in Mumbai?" returns success: false',
      status: pass22 ? 'PASS' : 'FAIL',
      output: `success=${r22.success}, intent=${p22.intent}, reason=${r22.directAnswer}`,
    });
  } catch (e: any) {
    testResults.push({ test: 'Test 22', status: 'FAIL', output: e.message });
  }

  const passedTests = testResults.filter((t) => t.status === 'PASS').length;
  return {
    passed: passedTests === testResults.length,
    totalTests: testResults.length,
    passedTests,
    results: testResults,
  };
}
