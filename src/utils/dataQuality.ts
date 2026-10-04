import { DatasetProfile, DataQualityIssue, DataQualityReport, IssueSeverity } from '../types/dataset';

export function calculateDataQuality(profile: DatasetProfile): DataQualityReport {
  const issues: DataQualityIssue[] = [];
  let score = 100;

  // 1. Check Missing Values
  if (profile.totalMissingCells > 0) {
    const missingPct = profile.missingRatio * 100;
    const affectedCols = profile.columns.filter(c => c.missingCount > 0).map(c => c.name);
    let severity: IssueSeverity = 'info';
    let penalty = 0;

    if (missingPct > 20) {
      severity = 'critical';
      penalty = Math.min(25, Math.round(missingPct * 0.8));
    } else if (missingPct > 5) {
      severity = 'warning';
      penalty = Math.min(15, Math.round(missingPct * 0.6));
    } else {
      severity = 'info';
      penalty = Math.min(5, Math.round(missingPct * 0.4));
    }

    score -= penalty;

    issues.push({
      id: 'issue-missing',
      category: 'missing',
      severity,
      title: `${profile.totalMissingCells.toLocaleString()} Missing Values Detected`,
      description: `${missingPct.toFixed(1)}% of total data cells are empty across ${affectedCols.length} columns.`,
      affectedColumns: affectedCols,
      count: profile.totalMissingCells,
      percentage: Math.round(missingPct * 10) / 10,
      recommendedAction: affectedCols.length <= 2 
        ? 'Impute missing values using column median/mode or filter incomplete records.'
        : 'Review data ingestion pipeline to prevent null fields in critical dimensions.',
    });
  }

  // 2. Check Completely Empty Columns
  const emptyCols = profile.columns.filter(c => c.missingPct > 90);
  if (emptyCols.length > 0) {
    score -= Math.min(15, emptyCols.length * 5);
    issues.push({
      id: 'issue-empty-cols',
      category: 'empty_cols',
      severity: 'warning',
      title: `${emptyCols.length} Column${emptyCols.length > 1 ? 's' : ''} Mostly Empty`,
      description: `Columns (${emptyCols.map(c => c.name).join(', ')}) contain over 90% missing values.`,
      affectedColumns: emptyCols.map(c => c.name),
      count: emptyCols.length,
      recommendedAction: 'Drop these sparse columns to reduce noise and optimize analysis speed.',
    });
  }

  // 3. Check Duplicate Rows
  if (profile.duplicateRowsCount > 0) {
    const dupPct = profile.duplicateRatio * 100;
    let severity: IssueSeverity = 'warning';
    let penalty = 0;

    if (dupPct > 10) {
      severity = 'critical';
      penalty = Math.min(20, Math.round(dupPct * 1.0));
    } else if (dupPct > 2) {
      severity = 'warning';
      penalty = Math.min(10, Math.round(dupPct * 0.7));
    } else {
      severity = 'info';
      penalty = 3;
    }

    score -= penalty;

    issues.push({
      id: 'issue-duplicates',
      category: 'duplicates',
      severity,
      title: `${profile.duplicateRowsCount.toLocaleString()} Duplicate Records Found`,
      description: `${dupPct.toFixed(1)}% of rows have identical values across all columns.`,
      affectedColumns: ['(All Columns)'],
      count: profile.duplicateRowsCount,
      percentage: Math.round(dupPct * 10) / 10,
      recommendedAction: 'Deduplicate rows to prevent skewed aggregation totals and inflated metrics.',
    });
  }

  // 4. Check Potential Outliers in Numeric Columns
  const outlierCols = profile.columns.filter(c => (c.outliersCount ?? 0) > 0);
  const totalOutliers = outlierCols.reduce((acc, c) => acc + (c.outliersCount ?? 0), 0);
  if (totalOutliers > 0) {
    const outlierPct = (totalOutliers / (profile.rowCount * Math.max(1, profile.numericCols.length))) * 100;
    let severity: IssueSeverity = 'info';
    let penalty = 0;

    if (outlierPct > 8) {
      severity = 'warning';
      penalty = 8;
    } else {
      penalty = Math.min(5, Math.ceil(outlierPct * 0.5));
    }

    score -= penalty;

    issues.push({
      id: 'issue-outliers',
      category: 'outliers',
      severity,
      title: `${totalOutliers.toLocaleString()} Statistical Outliers Detected`,
      description: `Values exceeding 1.5x Interquartile Range (IQR) detected in ${outlierCols.map(c => c.name).join(', ')}.`,
      affectedColumns: outlierCols.map(c => c.name),
      count: totalOutliers,
      percentage: Math.round(outlierPct * 10) / 10,
      recommendedAction: 'Inspect extreme values to verify if they represent data entry errors or valid high-value transactions.',
    });
  }

  // 5. Check Constant Columns (Zero Variance)
  const constantCols = profile.columns.filter(c => c.count > 1 && c.uniqueCount === 1);
  if (constantCols.length > 0) {
    score -= Math.min(8, constantCols.length * 2);
    issues.push({
      id: 'issue-constant',
      category: 'constant_cols',
      severity: 'info',
      title: `${constantCols.length} Single-Value (Constant) Column${constantCols.length > 1 ? 's' : ''}`,
      description: `Column(s) ${constantCols.map(c => c.name).join(', ')} contain only 1 unique value across all rows.`,
      affectedColumns: constantCols.map(c => c.name),
      count: constantCols.length,
      recommendedAction: 'Constant columns provide zero variance for predictive analytics and can be safely removed.',
    });
  }

  // 6. Check High Cardinality in Categoricals (ID-like columns)
  const idLikeCols = profile.columns.filter(c => c.type === 'categorical' && c.uniquePct > 98 && c.count > 20);
  if (idLikeCols.length > 0) {
    issues.push({
      id: 'issue-id-cols',
      category: 'type_mismatch',
      severity: 'info',
      title: `High Cardinality Column Detected`,
      description: `${idLikeCols.map(c => c.name).join(', ')} has near 100% unique values and behaves like an Identifier.`,
      affectedColumns: idLikeCols.map(c => c.name),
      count: idLikeCols.length,
      recommendedAction: 'Use this column for indexing or row identification rather than grouping/aggregations.',
    });
  }

  // Bound score between 10 and 100
  score = Math.max(10, Math.min(100, Math.round(score)));

  let grade: DataQualityReport['grade'] = 'A+';
  if (score >= 95) grade = 'A+';
  else if (score >= 88) grade = 'A';
  else if (score >= 75) grade = 'B';
  else if (score >= 60) grade = 'C';
  else if (score >= 45) grade = 'D';
  else grade = 'F';

  const cleanCellsPct = profile.totalCells > 0
    ? Math.round(((profile.totalCells - profile.totalMissingCells) / profile.totalCells) * 1000) / 10
    : 100;

  const criticalCount = issues.filter(i => i.severity === 'critical').length;
  const warningCount = issues.filter(i => i.severity === 'warning').length;

  return {
    score,
    grade,
    cleanCellsPct,
    totalIssues: issues.length,
    criticalCount,
    warningCount,
    issues,
  };
}
