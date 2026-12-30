export type ColumnType = 'numeric' | 'categorical' | 'date' | 'boolean';

export type ColumnSemanticRole =
  | 'identifier'
  | 'metric'
  | 'dimension'
  | 'date'
  | 'datetime'
  | 'boolean'
  | 'text'
  | 'geographic'
  | 'unknown';

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  role: ColumnSemanticRole;
  isIdentifier: boolean;
  count: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  uniquePct: number;
  sampleValues: (string | number | boolean)[];
  categoryValues?: string[]; // all distinct values for low-cardinality columns (<= 50)
  // Numeric metrics
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  sum?: number;
  q1?: number;
  q3?: number;
  iqr?: number;
  outliersCount?: number;
  // Date metrics
  minDate?: string;
  maxDate?: string;
}

export type DatasetDomain =
  | 'healthcare'
  | 'aviation'
  | 'ecommerce'
  | 'hr'
  | 'finance'
  | 'logistics'
  | 'general';

export interface DatasetProfile {
  rowCount: number;
  columnCount: number;
  numericCols: string[];
  categoricalCols: string[];
  dateCols: string[];
  booleanCols: string[];
  identifierCols: string[];
  metricCols: string[]; // Numeric columns that are true measurable metrics (NOT identifiers)
  dimensionCols: string[]; // Categorical columns suitable for grouping (NOT identifiers)
  domain: DatasetDomain;
  totalCells: number;
  totalMissingCells: number;
  missingRatio: number;
  duplicateRowsCount: number;
  duplicateRatio: number;
  columns: ColumnProfile[];
}

export type IssueSeverity = 'critical' | 'warning' | 'info';

export interface DataQualityIssue {
  id: string;
  category: 'missing' | 'duplicates' | 'outliers' | 'constant_cols' | 'type_mismatch' | 'empty_cols';
  severity: IssueSeverity;
  title: string;
  description: string;
  affectedColumns: string[];
  count: number;
  percentage?: number;
  recommendedAction: string;
}

export interface DataQualityReport {
  score: number; // 0 - 100
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  cleanCellsPct: number;
  totalIssues: number;
  criticalCount: number;
  warningCount: number;
  issues: DataQualityIssue[];
}

export interface KPI {
  id: string;
  label: string;
  value: number;
  formattedValue: string;
  category: string;
  type: 'currency' | 'number' | 'percentage' | 'time';
  changePct?: number;
  trend?: 'up' | 'down' | 'neutral';
  description: string;
  column: string;
  secondaryInfo?: string;
}

export type ChartType = 'bar' | 'line' | 'area' | 'donut' | 'histogram' | 'scatter' | 'heatmap';
export type AggregationType =
  | 'sum'
  | 'avg'
  | 'count'
  | 'min'
  | 'max'
  | 'median'
  | 'distinct_count'
  | 'rate';

export interface ChartConfig {
  id: string;
  title: string;
  type: ChartType;
  xAxis: string;
  yAxis?: string;
  aggregation?: AggregationType;
  color?: string;
  limit?: number;
  sortBy?: 'asc' | 'desc' | 'natural';
}

export interface ChartDataPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
  percentage?: number;
}

export interface HeatmapCell {
  x: string;
  y: string;
  value: number;
}

export type InsightCategory = 'TREND' | 'ANOMALY' | 'PERFORMANCE' | 'COMPARISON' | 'DATA QUALITY';

export interface AIInsight {
  id: string;
  category: InsightCategory;
  title: string;
  explanation: string;
  supportingMetric: string;
  calculationBasis: string;
  recommendation: string;
  fieldsUsed?: string[];
  whyItMatters?: string;
  confidence?: number;
  impact: 'high' | 'medium' | 'low';
}

export type AggregationMethod =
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
  | 'count'
  | 'distinct_count'
  | 'sum'
  | 'mean'
  | 'avg'
  | 'median'
  | 'min'
  | 'max'
  | 'stddev'
  | 'variance'
  | 'missing_count'
  | 'missing_rate'
  | 'percentage'
  | 'rate'
  | string;

export interface RequestedMetric {
  id?: string;
  metric?: string; // semantic metric name (e.g. "Total Employees", "Attrition Rate")
  label: string;
  column: string | null;
  operation?:
    | 'row_count'
    | 'conditional_rate'
    | 'conditional_count'
    | 'mean'
    | 'median'
    | 'min'
    | 'max'
    | 'sum'
    | 'distinct_count'
    | 'stddev'
    | 'variance'
    | string;
  condition?: any;
  negate?: boolean;
  aggregation: AggregationMethod;
  targetValue?: any;
}

export interface StructuredQueryPlan {
  intent:
    | 'multi_metric_analysis'
    | 'metric_calculation'
    | 'grouped_aggregation'
    | 'grouped_breakdown'
    | 'single_aggregation'
    | 'correlation'
    | 'time_series'
    | 'data_quality'
    | 'unsupported';
  dimension?: string;
  metric?: string;
  aggregation?: AggregationMethod;
  metrics: RequestedMetric[];
  dimensions: string[];
  groupBy?: string[];
  correlationPair?: { colA: string; colB: string };
  timeGrouping?: 'day' | 'week' | 'month' | 'quarter' | 'year';
  dateColumn?: string;
  filters: Array<{ column: string; operator: string; value: any }>;
  sort?: { column?: string; direction: 'asc' | 'desc' } | null;
  limit?: number | null;
  includeMissingAs?: string;
  followUpContext?: boolean;
  unsupportedReason?: string;
}

export interface CalculationItem {
  metricName: string;
  metric?: string;
  column: string;
  columnUsed?: string;
  aggregation: string;
  operation?: string;
  value: number | string;
  formattedValue: string;
  numerator?: number;
  denominator?: number;
  condition?: any;
  formula: string;
  rowsAnalyzed: number;
  status: 'success' | 'failed';
  error?: string;
}

export interface AnalyticalResultObject {
  type: 'metric_summary' | 'table' | 'correlation' | 'timeseries' | 'quality';
  columns: string[];
  rows: (string | number)[][];
  calculations: CalculationItem[];
  rowCount: number;
  sourceColumns: string[];
  filters: string[];
  executionStatus: 'success' | 'partial' | 'failed';
  requestedMetricsCount?: number;
  returnedMetricsCount?: number;
}

export interface CalculationDetails {
  intent: string;
  dimension?: string;
  metric?: string;
  aggregation?: string;
  rowsAnalyzed: number;
  filters?: string;
  formula?: string;
  multiMetrics?: CalculationItem[];
}

export interface TableResult {
  headers: string[];
  rows: (string | number)[][];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  calculationBasis?: string;
  dataBasis?: string;
  recommendation?: string;
  calculationDetails?: CalculationDetails;
  tableResult?: TableResult;
  analyticalResult?: AnalyticalResultObject;
  aiExplanationStatus?: 'available' | 'unavailable' | 'none';
  chartSuggestion?: {
    type: ChartType;
    title: string;
    data: ChartDataPoint[];
    xAxisLabel?: string;
    yAxisLabel?: string;
  };
}

export interface Dataset {
  id: string;
  name: string;
  fileName: string;
  fileSize: number;
  fileType: 'csv' | 'xlsx' | 'json';
  uploadTime: string;
  isDemo: boolean;
  rawData: any[]; // original immutable records
  data: Record<string, any>[]; // working parsed records
  profile: DatasetProfile;
  quality: DataQualityReport;
  kpis: KPI[];
  insights: AIInsight[];
  availableSheets?: string[];
  activeSheet?: string;
}
