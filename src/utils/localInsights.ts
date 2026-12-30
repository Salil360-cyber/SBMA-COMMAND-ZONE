import { AIInsight, DatasetProfile, KPI } from '../types/dataset';
import { calculateCorrelationMatrix, aggregateData } from './dataProfiler';

export function generateDeterministicInsights(
  rows: Record<string, any>[],
  profile: DatasetProfile,
  kpis: KPI[]
): AIInsight[] {
  const insights: AIInsight[] = [];

  if (!rows || rows.length === 0 || profile.rowCount === 0) return [];

  const domain = profile.domain;

  // 1. Performance / Group Distribution Insight
  // Pick meaningful non-identifier dimension and non-identifier metric
  const validDims = profile.dimensionCols.filter(c => !profile.identifierCols.includes(c));
  const validMetrics = profile.metricCols.filter(c => !profile.identifierCols.includes(c));

  if (validDims.length > 0 && (validMetrics.length > 0 || profile.rowCount > 0)) {
    const catCol = validDims[0];
    const numCol = validMetrics[0];

    // If wait time or delay, use AVG. If revenue or count, use SUM or COUNT
    const isRateOrTime = numCol && /time|delay|age|score|satisfaction|rate/i.test(numCol);
    const aggType = numCol ? (isRateOrTime ? 'avg' : 'sum') : 'count';
    const agg = aggregateData(rows, catCol, numCol || undefined, aggType, 6, 'desc');

    if (agg.length > 1) {
      const top = agg[0];
      const second = agg[1];
      const diffPct = second.value > 0 ? (((top.value - second.value) / second.value) * 100).toFixed(1) : '100';

      let title = '';
      let explanation = '';
      let recommendation = '';
      let whyItMatters = '';

      if (domain === 'healthcare') {
        const metricName = numCol || 'Patient Volume';
        title = `${top.label} Records Highest ${metricName}`;
        explanation = `Across departments, ${catCol} "${top.label}" registered the highest ${isRateOrTime ? 'average' : 'total'} ${metricName} at ${top.value.toLocaleString()}${isRateOrTime && /time|delay/i.test(metricName) ? ' mins' : ''}, exceeding "${second.label}" by ${diffPct}%.`;
        recommendation = `Audit staffing allocation and patient triage pathways in ${top.label} to address service bottlenecks.`;
        whyItMatters = `Disparities in clinical department loading directly impact patient throughput and clinical care quality.`;
      } else if (domain === 'aviation') {
        title = `${top.label} Displays Highest ${numCol || 'Traffic'}`;
        explanation = `Within ${catCol}, "${top.label}" holds the highest ${isRateOrTime ? 'average' : 'cumulative'} ${numCol || 'flights'} with ${top.value.toLocaleString()}, leading secondary carrier "${second.label}" by ${diffPct}%.`;
        recommendation = `Examine gate management and turnaround scheduling for ${top.label}.`;
        whyItMatters = `Concentration of delays or flight density leads to cascading network schedule disruptions.`;
      } else if (domain === 'ecommerce') {
        title = `${top.label} Dominates ${numCol || 'Orders'}`;
        explanation = `Within ${catCol}, "${top.label}" achieved the highest total ${numCol} (${top.value.toLocaleString()}), surpassing "${second.label}" by ${diffPct}%.`;
        recommendation = `Optimize supplier reordering schedules and inventory depth for ${top.label}.`;
        whyItMatters = `Product category performance drives regional revenue contribution and working capital efficiency.`;
      } else {
        title = `${top.label} Leads in ${numCol || 'Volume'}`;
        explanation = `Grouped by ${catCol}, "${top.label}" accounts for ${top.value.toLocaleString()} in ${numCol || 'records'}, ${diffPct}% higher than "${second.label}".`;
        recommendation = `Focus operational oversight on ${top.label} as the primary contributing cluster.`;
        whyItMatters = `Understanding group concentration enables targeted resource planning.`;
      }

      insights.push({
        id: 'insight-perf-top',
        category: 'PERFORMANCE',
        title,
        explanation,
        supportingMetric: `${top.label}: ${top.value.toLocaleString()} (${aggType.toUpperCase()})`,
        calculationBasis: `${aggType.toUpperCase()}(${numCol || 'Records'}) GROUP BY ${catCol} ORDER BY DESC`,
        recommendation,
        fieldsUsed: numCol ? [catCol, numCol] : [catCol],
        whyItMatters,
        impact: 'high',
      });
    }
  }

  // 2. Trend Insight - Time Series Progression (if date column exists)
  if (profile.dateCols.length > 0) {
    const dateCol = profile.dateCols[0];
    const numCol = validMetrics[0];

    // Monthly record volume (same basis as the dashboard "Volume Over Time" chart)
    const monthCounts = new Map<string, number>();
    for (const r of rows) {
      const raw = r[dateCol];
      if (raw === null || raw === undefined || raw === '') continue;
      const d = new Date(raw);
      if (isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthCounts.set(key, (monthCounts.get(key) || 0) + 1);
    }
    const timeAgg = Array.from(monthCounts.entries())
      .sort((x, y) => x[0].localeCompare(y[0]))
      .map(([label, value]) => ({ label, value }));
    if (timeAgg.length >= 3) {
      const firstVal = timeAgg[0].value;
      const lastVal = timeAgg[timeAgg.length - 1].value;
      const changePct = firstVal !== 0 ? (((lastVal - firstVal) / Math.abs(firstVal)) * 100) : 0;
      const isPositive = changePct >= 0;

      let title = '';
      let explanation = '';
      let recommendation = '';

      if (domain === 'healthcare') {
        title = `${isPositive ? 'Increasing' : 'Decreasing'} Patient Intake Over Time`;
        explanation = `Monthly patient volume (by ${dateCol}) moved from ${firstVal.toLocaleString()} in ${timeAgg[0].label} to ${lastVal.toLocaleString()} in ${timeAgg[timeAgg.length - 1].label} (net ${Math.abs(changePct).toFixed(1)}% ${isPositive ? 'rise' : 'decline'}).`;
        recommendation = isPositive
          ? 'Prepare emergency department surge capacity for seasonal patient influx.'
          : 'Monitor department utilization rates during volume troughs.';
      } else {
        title = `${isPositive ? 'Upward' : 'Downward'} Trajectory Across ${dateCol}`;
        explanation = `Monthly record volume (by ${dateCol}) moved from ${firstVal.toLocaleString()} in ${timeAgg[0].label} to ${lastVal.toLocaleString()} in ${timeAgg[timeAgg.length - 1].label}, representing a net ${Math.abs(changePct).toFixed(1)}% shift.`;
        recommendation = isPositive
          ? 'Analyze drivers behind peak intervals to sustain positive velocity.'
          : 'Investigate operational bottlenecks during interval contractions.';
      }

      insights.push({
        id: 'insight-trend-time',
        category: 'TREND',
        title,
        explanation,
        supportingMetric: `Net Delta: ${changePct > 0 ? '+' : ''}${changePct.toFixed(1)}% across ${timeAgg.length} intervals`,
        calculationBasis: `COUNT(*) per month of ${dateCol}, first vs last month`,
        recommendation,
        fieldsUsed: [dateCol],
        whyItMatters: 'Chronological trend identification allows proactive scheduling and capacity adjustments.',
        impact: 'high',
      });
    }
  }

  // 3. Anomaly / Dispersion Insight - Outliers in Metrics
  const outlierCol = profile.columns.find(c => !c.isIdentifier && (c.outliersCount ?? 0) > 0);
  if (outlierCol && outlierCol.mean !== undefined && outlierCol.stdDev !== undefined) {
    const cv = outlierCol.mean !== 0 ? (outlierCol.stdDev / Math.abs(outlierCol.mean)) * 100 : 0;
    const isHealthcare = domain === 'healthcare';

    insights.push({
      id: 'insight-anomaly-variance',
      category: 'ANOMALY',
      title: `Distribution Skewness in ${outlierCol.name}`,
      explanation: `${outlierCol.name} has ${outlierCol.outliersCount?.toLocaleString()} observation(s) outside 1.5x IQR boundaries. Mean is ${outlierCol.mean.toLocaleString()} vs median ${outlierCol.median?.toLocaleString() ?? 'N/A'}, showing right-tail dispersion.`,
      supportingMetric: `${outlierCol.outliersCount} outliers detected | Std Dev: ${outlierCol.stdDev.toLocaleString()} (CV: ${cv.toFixed(1)}%)`,
      calculationBasis: `Tukey's Fences: Values outside [Q1 - 1.5*IQR (${outlierCol.q1}), Q3 + 1.5*IQR (${outlierCol.q3})]`,
      recommendation: isHealthcare
        ? `Review extreme clinical records to determine if severe clinical presentations or extended triage delays explain high values.`
        : `Inspect isolated outlier cases to verify measurement accuracy and prevent statistical distortion.`,
      fieldsUsed: [outlierCol.name],
      whyItMatters: 'Extreme values can heavily distort arithmetic averages and lead to inaccurate staffing conclusions.',
      impact: 'medium',
    });
  }

  // 4. Comparison & Correlation Insight (Valid numeric pairs, non-identifiers)
  if (validMetrics.length >= 2) {
    const corr = calculateCorrelationMatrix(rows, validMetrics, profile.identifierCols);
    let strongestPair: { colA: string; colB: string; val: number } | null = null;
    let highestAbs = 0;

    for (let i = 0; i < corr.columns.length; i++) {
      for (let j = i + 1; j < corr.columns.length; j++) {
        const val = corr.matrix[i][j];
        if (Math.abs(val) > highestAbs && Math.abs(val) < 0.999) {
          highestAbs = Math.abs(val);
          strongestPair = { colA: corr.columns[i], colB: corr.columns[j], val };
        }
      }
    }

    if (strongestPair && highestAbs >= 0.15) {
      const isPositive = strongestPair.val > 0;
      const strength = highestAbs > 0.6 ? 'Strong' : highestAbs > 0.3 ? 'Moderate' : 'Mild';

      insights.push({
        id: 'insight-comp-corr',
        category: 'COMPARISON',
        title: `${strength} ${isPositive ? 'Positive' : 'Inverse'} Association: ${strongestPair.colA} & ${strongestPair.colB}`,
        explanation: `Pearson correlation coefficient r = ${strongestPair.val.toFixed(2)}. ${isPositive ? `Higher ${strongestPair.colA} co-occurs with higher ${strongestPair.colB}.` : `Increases in ${strongestPair.colA} systematically associate with lower ${strongestPair.colB}.`} Note: Correlation reflects statistical association across ${profile.rowCount.toLocaleString()} observations, not confirmed causation.`,
        supportingMetric: `Pearson r = ${strongestPair.val.toFixed(2)} across non-null pairs`,
        calculationBasis: `Pearson Correlation Formula r = Σ((x - x̄)(y - ȳ)) / (σ_x * σ_y * N)`,
        recommendation: `Evaluate whether workflow interventions in ${strongestPair.colA} directly improve outcomes in ${strongestPair.colB}.`,
        fieldsUsed: [strongestPair.colA, strongestPair.colB],
        whyItMatters: 'Identifying paired variables highlights operational interdependencies across the organization.',
        impact: 'medium',
      });
    }
  }

  // 5. Data Quality Insight
  const missingCols = profile.columns.filter(c => c.missingCount > 0);
  if (missingCols.length > 0) {
    insights.push({
      id: 'insight-quality-completeness',
      category: 'DATA QUALITY',
      title: `Field Missingness in ${missingCols[0].name}`,
      explanation: `${profile.totalMissingCells.toLocaleString()} missing values identified (${(profile.missingRatio * 100).toFixed(1)}% overall missingness). Concentration: ${missingCols.map(c => `${c.name} (${c.missingCount.toLocaleString()} missing / ${c.missingPct}%)`).join(', ')}.`,
      supportingMetric: `${(100 - profile.missingRatio * 100).toFixed(1)}% Clean Cells | ${missingCols.length} affected column(s)`,
      calculationBasis: `Exhaustive null/NaN audit across ${profile.columnCount} columns`,
      recommendation: domain === 'healthcare'
        ? `Standardize digital questionnaire intake at patient discharge to eliminate gaps in survey responses.`
        : `Apply imputation or mandatory field validation at data entry to prevent analytical gaps.`,
      fieldsUsed: missingCols.map(c => c.name),
      whyItMatters: 'Systematic missing values can introduce bias if missingness is non-random.',
      impact: missingCols.some(c => c.missingPct > 15) ? 'high' : 'low',
    });
  } else {
    insights.push({
      id: 'insight-quality-perfect',
      category: 'DATA QUALITY',
      title: 'Complete Data Integrity (100% Filled)',
      explanation: `Zero missing cells detected across all ${profile.rowCount.toLocaleString()} rows and ${profile.columnCount} columns.`,
      supportingMetric: `100.0% Completeness across ${profile.totalCells.toLocaleString()} total data cells`,
      calculationBasis: `Exhaustive null checks across all columns`,
      recommendation: 'The dataset has complete observational coverage and is ready for production queries.',
      fieldsUsed: profile.columns.map(c => c.name),
      whyItMatters: 'High data completeness eliminates imputation artifacts in statistical reporting.',
      impact: 'low',
    });
  }

  return insights;
}
