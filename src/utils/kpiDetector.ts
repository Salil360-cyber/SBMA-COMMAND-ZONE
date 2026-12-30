import { DatasetProfile, KPI } from '../types/dataset';
import { parseNumericValue, isMissing } from './dataProfiler';
import { detectPositiveValue } from './analyticalEngine';

export function formatMetricNumber(
  val: number,
  type: 'currency' | 'number' | 'percentage' | 'time',
  unitLabel?: string
): string {
  if (type === 'currency') {
    if (Math.abs(val) >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
    if (Math.abs(val) >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
    if (Math.abs(val) >= 1_000) return `$${(val / 1_000).toFixed(1)}k`;
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }
  if (type === 'percentage') {
    return `${val.toFixed(1)}%`;
  }
  if (type === 'time') {
    return unitLabel ? `${val.toFixed(1)} ${unitLabel}` : `${val.toFixed(1)} mins`;
  }
  if (Math.abs(val) >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (Math.abs(val) >= 1_000) return `${(val / 1_000).toFixed(1)}k`;
  return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function detectKPIs(rows: Record<string, any>[], profile: DatasetProfile): KPI[] {
  if (!rows || rows.length === 0) return [];

  const kpis: KPI[] = [];
  const allCols = profile.columns.map(c => c.name);

  const findCol = (...keywords: string[]): string | undefined => {
    for (const kw of keywords) {
      const match = allCols.find(c => c.toLowerCase().includes(kw.toLowerCase()));
      if (match) return match;
    }
    return undefined;
  };

  // ========================================================
  // 1. HEALTHCARE SPECIFIC KPIS
  // ========================================================
  if (profile.domain === 'healthcare') {
    // KPI 1: Total Patients
    const patientIdCol = findCol('patient id', 'patientid', 'id', 'mrn') || profile.identifierCols[0];
    const totalPatients = patientIdCol
      ? profile.columns.find(c => c.name === patientIdCol)?.uniqueCount || profile.rowCount
      : profile.rowCount;
    kpis.push({
      id: 'kpi-hc-patients',
      label: 'Total Patients',
      value: totalPatients,
      formattedValue: totalPatients.toLocaleString(),
      category: 'Census',
      type: 'number',
      description: `Count of unique patients in dataset`,
      column: patientIdCol || 'Patient Records',
      secondaryInfo: `${profile.rowCount.toLocaleString()} total clinical encounters logged`,
      trend: 'neutral',
    });

    // KPI 2: Average Wait Time
    const waitCol = findCol('waittime', 'wait time', 'wait_time');
    if (waitCol) {
      const colProf = profile.columns.find(c => c.name === waitCol);
      if (colProf && colProf.mean !== undefined) {
        kpis.push({
          id: 'kpi-hc-waittime',
          label: 'Average Wait Time',
          value: colProf.mean,
          formattedValue: `${colProf.mean.toFixed(1)} mins`,
          category: 'Operations',
          type: 'time',
          description: `Mean patient wait time across ${colProf.count - colProf.missingCount} records`,
          column: waitCol,
          secondaryInfo: `Median: ${colProf.median ?? '-'} mins (Min: ${colProf.min}, Max: ${colProf.max})`,
          trend: colProf.mean > 45 ? 'down' : 'up',
        });
      }
    }

    // KPI 3: Admission Rate
    const admitCol = findCol('admission flag', 'admit', 'admission');
    if (admitCol) {
      const allUnique = Array.from(new Set(rows.map(r => r[admitCol]).filter(v => !isMissing(v))));
      const posVal = detectPositiveValue(allUnique);
      let posCount = 0;
      let validCount = 0;
      for (const r of rows) {
        const v = r[admitCol];
        if (isMissing(v)) continue;
        validCount++;
        if (v === posVal || String(v).toLowerCase() === 'yes' || String(v).toLowerCase() === 'true' || v === 1) {
          posCount++;
        }
      }
      if (validCount > 0) {
        const rate = (posCount / validCount) * 100;
        kpis.push({
          id: 'kpi-hc-admit-rate',
          label: 'Admission Rate',
          value: Math.round(rate * 10) / 10,
          formattedValue: `${rate.toFixed(1)}%`,
          category: 'Clinical',
          type: 'percentage',
          description: `${posCount.toLocaleString()} admitted patients out of ${validCount.toLocaleString()} total`,
          column: admitCol,
          secondaryInfo: `${posCount.toLocaleString()} admitted to department`,
          trend: 'neutral',
        });
      }
    }

    // KPI 4: Average Satisfaction or Average Age
    const satCol = findCol('satisfaction', 'score');
    if (satCol) {
      const colProf = profile.columns.find(c => c.name === satCol);
      if (colProf && colProf.mean !== undefined) {
        kpis.push({
          id: 'kpi-hc-satisfaction',
          label: 'Patient Satisfaction',
          value: colProf.mean,
          formattedValue: `${colProf.mean.toFixed(1)} / ${(colProf.max ?? 10) <= 5 ? 5 : 10}`,
          category: 'Experience',
          type: 'number',
          description: `Mean rating across surveyed patients`,
          column: satCol,
          secondaryInfo: `${colProf.missingCount} survey respondents skipped`,
          trend: colProf.mean >= ((colProf.max ?? 10) <= 5 ? 3.5 : 7) ? 'up' : 'down',
        });
      }
    } else {
      const ageCol = findCol('age', 'patient age');
      if (ageCol) {
        const colProf = profile.columns.find(c => c.name === ageCol);
        if (colProf && colProf.mean !== undefined) {
          kpis.push({
            id: 'kpi-hc-age',
            label: 'Average Patient Age',
            value: colProf.mean,
            formattedValue: `${colProf.mean.toFixed(1)} yrs`,
            category: 'Demographics',
            type: 'number',
            description: `Mean patient demographic age`,
            column: ageCol,
            secondaryInfo: `Median: ${colProf.median ?? '-'} yrs (Min: ${colProf.min}, Max: ${colProf.max})`,
            trend: 'neutral',
          });
        }
      }
    }

    return kpis.slice(0, 4);
  }

  // ========================================================
  // 2. AVIATION SPECIFIC KPIS
  // ========================================================
  if (profile.domain === 'aviation') {
    // Total Flights
    kpis.push({
      id: 'kpi-av-flights',
      label: 'Total Flight Legs',
      value: profile.rowCount,
      formattedValue: profile.rowCount.toLocaleString(),
      category: 'Operations',
      type: 'number',
      description: `Total logged commercial legs`,
      column: 'Flights',
      trend: 'neutral',
    });

    // Average Delay
    const delayCol = findCol('delayminutes', 'delay minutes', 'delay');
    if (delayCol) {
      const colProf = profile.columns.find(c => c.name === delayCol);
      if (colProf && colProf.mean !== undefined) {
        kpis.push({
          id: 'kpi-av-delay',
          label: 'Average Delay',
          value: colProf.mean,
          formattedValue: `${colProf.mean.toFixed(1)} mins`,
          category: 'Performance',
          type: 'time',
          description: `Mean flight departure/arrival delay`,
          column: delayCol,
          trend: colProf.mean > 15 ? 'down' : 'up',
        });
      }
    }

    // On-Time Rate
    const statusCol = findCol('status', 'ontime', 'on-time');
    if (statusCol) {
      let onTimeCount = 0;
      let validCount = 0;
      for (const r of rows) {
        const v = String(r[statusCol] ?? '').toLowerCase();
        if (v) {
          validCount++;
          if (v.includes('on-time') || v.includes('ontime') || v === 'yes' || v === '1') {
            onTimeCount++;
          }
        }
      }
      if (validCount > 0) {
        const rate = (onTimeCount / validCount) * 100;
        kpis.push({
          id: 'kpi-av-ontime',
          label: 'On-Time Performance',
          value: Math.round(rate * 10) / 10,
          formattedValue: `${rate.toFixed(1)}%`,
          category: 'Punctuality',
          type: 'percentage',
          description: `${onTimeCount.toLocaleString()} out of ${validCount.toLocaleString()} flights on schedule`,
          column: statusCol,
          trend: rate >= 80 ? 'up' : 'down',
        });
      }
    }

    // Total Passengers
    const paxCol = findCol('passengers', 'pax');
    if (paxCol) {
      const colProf = profile.columns.find(c => c.name === paxCol);
      if (colProf && colProf.sum !== undefined) {
        kpis.push({
          id: 'kpi-av-pax',
          label: 'Total Passengers',
          value: colProf.sum,
          formattedValue: formatMetricNumber(colProf.sum, 'number'),
          category: 'Volume',
          type: 'number',
          description: `Cumulative passenger traffic`,
          column: paxCol,
          trend: 'up',
        });
      }
    }

    return kpis.slice(0, 4);
  }

  // ========================================================
  // 3. E-COMMERCE & GENERAL FINANCIAL KPIS
  // ========================================================
  const revenueCol = findCol('revenue', 'sales', 'turnover', 'gmv');
  if (revenueCol && profile.numericCols.includes(revenueCol)) {
    const colProf = profile.columns.find(c => c.name === revenueCol);
    if (colProf && colProf.sum !== undefined) {
      kpis.push({
        id: 'kpi-revenue',
        label: 'Total Revenue',
        value: colProf.sum,
        formattedValue: formatMetricNumber(colProf.sum, 'currency'),
        category: 'Financial',
        type: 'currency',
        description: `Sum of ${revenueCol} across records`,
        column: revenueCol,
        secondaryInfo: `Avg: ${formatMetricNumber(colProf.mean || 0, 'currency')} / record`,
        trend: 'up',
      });
    }
  }

  const profitCol = findCol('profit', 'netincome', 'margin');
  if (profitCol && profile.numericCols.includes(profitCol)) {
    const colProf = profile.columns.find(c => c.name === profitCol);
    if (colProf && colProf.sum !== undefined) {
      const isMargin = (colProf.mean !== undefined && colProf.mean <= 100 && colProf.min !== undefined && colProf.min >= -100);
      kpis.push({
        id: 'kpi-profit',
        label: isMargin ? 'Avg Profit Margin' : 'Total Profit',
        value: isMargin ? (colProf.mean || 0) : colProf.sum,
        formattedValue: formatMetricNumber(isMargin ? (colProf.mean || 0) : colProf.sum, isMargin ? 'percentage' : 'currency'),
        category: 'Financial',
        type: isMargin ? 'percentage' : 'currency',
        description: `Cumulative return from ${profitCol}`,
        column: profitCol,
        trend: (colProf.sum ?? 0) >= 0 ? 'up' : 'down',
      });
    }
  }

  // Generic fallback: Record count & first true metric
  if (kpis.length < 3) {
    kpis.push({
      id: 'kpi-records',
      label: 'Total Processed Records',
      value: profile.rowCount,
      formattedValue: profile.rowCount.toLocaleString(),
      category: 'Data Scale',
      type: 'number',
      description: `Complete row count in loaded dataset`,
      column: 'Rows',
      trend: 'neutral',
    });

    const trueMetric = profile.metricCols.find(c => !kpis.some(k => k.column === c));
    if (trueMetric) {
      const colProf = profile.columns.find(c => c.name === trueMetric);
      if (colProf && colProf.mean !== undefined) {
        kpis.push({
          id: 'kpi-metric-avg',
          label: `Average ${colProf.name}`,
          value: colProf.mean,
          formattedValue: formatMetricNumber(colProf.mean, 'number'),
          category: 'Statistics',
          type: 'number',
          description: `Mean value for ${colProf.name}`,
          column: colProf.name,
          trend: 'neutral',
        });
      }
    }
  }

  return kpis.slice(0, 4);
}
