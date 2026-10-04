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

  // 2. CONDITIONAL COUNT (Requirement 5: e.g. Employees with Over Time = Yes)
  if (metric.operation === 'conditional_count') {
    const condition = metric.condition ?? 'Yes';
    const condNorm = String(condition).trim().toLowerCase().replace(/[- _]/g, '');
    let count = 0;
    for (const r of rows) {
      const val = r[col!];
      if (isMissing(val)) continue;
      const valNorm = String(val).trim().toLowerCase().replace(/[- _]/g, '');
      if (
        String(val).trim().toLowerCase() === String(condition).trim().toLowerCase() ||
        valNorm === condNorm ||
        (condition === 'Yes' && (val === 1 || val === true || String(val).toLowerCase() === 'true')) ||
        (condition === 'No' && (val === 0 || val === false || String(val).toLowerCase() === 'false'))
      ) {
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
      formula: `COUNT(${col} = ${condition})`,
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
  const totalRows = rows.length;

  // 1. UNSUPPORTED QUERY
  if (plan.intent === 'unsupported' || !plan) {
    const reason = plan.unsupportedReason || 'Cannot calculate this metric because the required column does not exist.';
    const resultObj: AnalyticalResultObject = {
      type: 'metric_summary',
      columns: ['Status', 'Message'],
      rows: [['Unsupported', reason]],
      calculations: [],
      rowCount: totalRows,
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
        rowsAnalyzed: totalRows,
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
      rowCount: totalRows,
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
        rowsAnalyzed: totalRows,
        filters: 'All columns evaluated',
        formula: 'COUNT(null) / COUNT(*) for each column',
        multiMetrics: calcs,
      },
      recommendation: missingSummary.length > 0
        ? `Review data intake for ${missingSummary[0].name} to reduce null field entries.`
        : 'Dataset is fully complete for production modeling.',
    };
  }

  // 3. CORRELATION
  if (plan.intent === 'correlation' && plan.correlationPair) {
    const { colA, colB } = plan.correlationPair;
    const validPairs: [number, number][] = [];

    for (const r of rows) {
      const vA = parseNumericValue(r[colA]);
      const vB = parseNumericValue(r[colB]);
      if (vA !== null && vB !== null) {
        validPairs.push([vA, vB]);
      }
    }

    if (validPairs.length < 3) {
      const err = `Insufficient non-null numeric pairs between "${colA}" and "${colB}" (found ${validPairs.length} pairs).`;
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
          filters: [],
          executionStatus: 'failed',
        },
        calculationDetails: {
          intent: 'Pearson Correlation',
          metric: `${colA}, ${colB}`,
          rowsAnalyzed: validPairs.length,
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
    const directAnswer = `The Pearson correlation coefficient between **${colA}** and **${colB}** is **r = ${r.toFixed(4)}** (**${strength} ${direction} correlation** based on **${validPairs.length.toLocaleString()} valid paired observations**; ${totalRows - validPairs.length} rows with nulls excluded).`;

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
      filters: ['Non-null pairs only'],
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
        filters: `Excluding nulls (${totalRows - validPairs.length} rows excluded)`,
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
          filters: [],
          executionStatus: 'failed',
        },
        calculationDetails: { intent: 'Time Series', rowsAnalyzed: totalRows },
      };
    }

    const timeBuckets = new Map<string, { count: number; sum: number }>();
    let parsedCount = 0;

    for (const r of rows) {
      const rawDate = r[dateCol];
      const parsed = parseDateSafe(rawDate);
      if (!parsed) continue;

      parsedCount++;
      const year = parsed.getFullYear();
      const month = String(parsed.getMonth() + 1).padStart(2, '0');
      const key = `${year}-${month}`;

      let val = 1;
      if (metric && metric.column && metric.column !== '*' && metric.column !== 'rows') {
        const num = parseNumericValue(r[metric.column]);
        if (num !== null) val = num;
      }

      if (!timeBuckets.has(key)) {
        timeBuckets.set(key, { count: 0, sum: 0 });
      }
      const b = timeBuckets.get(key)!;
      b.count++;
      b.sum += val;
    }

    const sortedBuckets = Array.from(timeBuckets.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const metricHeader = metric ? metric.label : 'Volume Count';
    const normAgg = metric ? normalizeAggregation(metric.aggregation) : 'COUNT';
    const headers = ['Period (Month)', metricHeader];
    const tableRows = sortedBuckets.map(([period, data]) => [
      period,
      (normAgg === 'AVG'
        ? (data.sum / data.count).toFixed(2)
        : normAgg === 'SUM'
        ? Math.round(data.sum * 100) / 100
        : data.count
      ).toLocaleString(),
    ]);

    const chartData: ChartDataPoint[] = sortedBuckets.map(([period, data]) => ({
      label: period,
      value: normAgg === 'AVG' ? Math.round((data.sum / data.count) * 100) / 100 : data.count,
    }));

    const resultObj: AnalyticalResultObject = {
      type: 'timeseries',
      columns: headers,
      rows: tableRows,
      calculations: [
        {
          metricName: metricHeader,
          column: dateCol,
          columnUsed: dateCol,
          aggregation: 'MONTHLY_COUNT',
          value: parsedCount,
          formattedValue: parsedCount.toLocaleString(),
          formula: `COUNT(*) GROUP BY DATE_TRUNC('month', ${dateCol})`,
          rowsAnalyzed: parsedCount,
          status: 'success',
        },
      ],
      rowCount: totalRows,
      sourceColumns: [dateCol],
      filters: ['Valid date strings'],
      executionStatus: 'success',
    };

    return {
      success: true,
      intent: 'time_series',
      directAnswer: `Monthly breakdown of **${metricHeader}** using date column **${dateCol}** across **${sortedBuckets.length} months** (${parsedCount.toLocaleString()} total dates analyzed).`,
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
        intent: 'Monthly Time Series',
        dimension: dateCol,
        metric: metricHeader,
        aggregation: 'COUNT_BY_MONTH',
        rowsAnalyzed: parsedCount,
        filters: 'Valid date values only',
        formula: `COUNT(*) GROUP BY TO_CHAR(${dateCol}, 'YYYY-MM')`,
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
          filters: [],
          executionStatus: 'failed',
        },
        calculationDetails: { intent: 'Grouped Aggregation', rowsAnalyzed: totalRows },
      };
    }

    // Partition rows by dimension value
    const groups = new Map<string, Record<string, any>[]>();

    for (const r of rows) {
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
      profile.domain === 'hr' ? 'Total Employees' : profile.domain === 'healthcare' ? 'Patient Count' : profile.domain === 'aviation' ? 'Flight Count' : 'Record Count';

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
      filters: plan.includeMissingAs ? [`Missing ${dim} labeled as "${missingPlaceholder}"`] : [],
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
        : 'records';

    const directAnswer = `Breakdown by **${dim}** across **${groups.size} categories** (${totalRows.toLocaleString()} total ${entityLabel} analyzed). **${effectiveRows[0]?.[0]}** leads with **${effectiveRows[0]?.[effectiveRows[0]?.length - 1]}**.`;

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
        filters: plan.includeMissingAs ? `Missing values mapped to "${missingPlaceholder}"` : 'None',
        formula: `${metricsToCompute.map((m) => `${m.operation || m.aggregation}(${m.column || '*'})`).join(', ')} GROUP BY ${dim}`,
      },
      recommendation: `Potential next analysis: examine metric distributions across ${effectiveRows[0]?.[0]} and ${effectiveRows[1]?.[0] || 'other categories'} where corresponding operational data is available.`,
    };
  }

  // 6. STRICT REQUESTED-METRIC EXECUTION (Requirement 1, 2, 6, 8)
  // ONLY iterate over plan.metrics.
  // NEVER loop through profile.numericCols or auto-generate unrequested metrics!
  let calculations: CalculationItem[] = [];

  const metricsToRun = plan.metrics.length > 0
    ? plan.metrics
    : plan.metric
    ? [{ metric: `${plan.aggregation || 'Metric'} ${plan.metric}`, label: `${plan.aggregation || 'Metric'} ${plan.metric}`, column: plan.metric, aggregation: plan.aggregation || 'mean' }]
    : [{ metric: 'Total Records', label: 'Total Records', column: null, operation: 'row_count', aggregation: 'count' as const }];

  for (const metric of metricsToRun) {
    try {
      const calcItem = calculateSingleMetric(metric, rows);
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

  // REQUIREMENT 8: RESULT VALIDATION
  // Before returning, enforce: requestedMetrics.length === returnedMetrics.length
  // No returned metric exists that was not requested!
  const requestedCount = metricsToRun.length;
  if (calculations.length !== requestedCount) {
    const requestedLabels = new Set(metricsToRun.map((m) => m.label));
    calculations = calculations.filter((c) => requestedLabels.has(c.metricName));
  }

  // Exact requested headers: Metric | Value | Column Used | Calculation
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
    filters: [],
    executionStatus,
    requestedMetricsCount: requestedCount,
    returnedMetricsCount: calculations.length,
  };

  // Requirement 7: Calculation Details must describe ONLY the requested calculations
  const summaryBullets = calculations
    .map((c) => {
      if (c.status === 'success') {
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
      : 'records';

  const directAnswer = `Calculated exactly **${calculations.length} requested metrics** deterministically from all **${totalRows.toLocaleString()} ${domainEntity}** analyzed:\n\n${summaryBullets}`;

  return {
    success: executionStatus !== 'failed',
    intent: 'multi_metric_analysis',
    directAnswer,
    tableResult: { headers, rows: tableRows },
    analyticalResult: resultObj,
    calculationDetails: {
      intent: 'Strict Requested-Metric Execution',
      rowsAnalyzed: totalRows,
      filters: `All valid ${domainEntity} analyzed`,
      formula: calculations.map((c) => `${c.metricName}: ${c.formula}`).join(' | '),
      multiMetrics: calculations,
    },
    recommendation: 'Potential next analysis: compare delay rates and average delay minutes across route-distance bands and investigate operational factors where corresponding data is available.',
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

  const passedTests = testResults.filter((t) => t.status === 'PASS').length;
  return {
    passed: passedTests === testResults.length,
    totalTests: testResults.length,
    passedTests,
    results: testResults,
  };
}
