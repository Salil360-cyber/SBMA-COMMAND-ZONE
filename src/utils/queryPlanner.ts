import { DatasetProfile, RequestedMetric, StructuredQueryPlan } from '../types/dataset';

/**
 * Normalizes a string for column matching (strips punctuation and whitespace)
 */
function cleanToken(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Semantic Column Resolver
 * Resolves natural language column names or synonyms against dataset columns
 */
export function resolveColumnName(
  candidateText: string,
  allColumns: string[]
): string | null {
  const target = cleanToken(candidateText);
  if (!target) return null;

  // 1. Exact normalized match (e.g. "Monthly Income" -> "MonthlyIncome" or "Monthly Income")
  for (const col of allColumns) {
    if (cleanToken(col) === target) {
      return col;
    }
  }

  // 1b. Singular / Plural variation (e.g. "airlines" -> "Airline", "departments" -> "Department")
  if (target.endsWith('s')) {
    const singular = target.slice(0, -1);
    for (const col of allColumns) {
      if (cleanToken(col) === singular) {
        return col;
      }
    }
  }

  // 2. Synonyms mapping
  const synonyms: Record<string, string[]> = {
    age: ['age', 'patientage', 'employeeage'],
    monthlyincome: ['monthlyincome', 'income', 'salary', 'monthlywage', 'compensation'],
    totalworkingyears: ['totalworkingyears', 'workingyears', 'workexperience', 'totalworkyears'],
    yearsatcompany: ['yearsatcompany', 'companytenure', 'tenure', 'yearsatfirm'],
    overtime: ['overtime', 'overtimework'],
    attrition: ['attrition', 'churn', 'turnover', 'resignation'],
    department: ['department', 'departmentreferral', 'dept', 'division', 'departments'],
    departmentreferral: ['departmentreferral', 'department', 'dept', 'division'],
    waittime: ['patientwaittime', 'waittime', 'waitingtime', 'waitduration'],
    satisfaction: ['patientsatisfactionscore', 'satisfactionscore', 'satisfaction', 'jobsatisfaction'],
    admissionflag: ['patientadmissionflag', 'admissionflag', 'admissionstatus'],
    delayminutes: ['delayminutes', 'delay', 'flightdelay', 'delay_minutes', 'flightdelayminutes'],
    delay: ['delayminutes', 'delay', 'flightdelay', 'delay_minutes', 'flightdelayminutes'],
    flightdistancekm: ['flightdistancekm', 'flightdistance', 'distancekm', 'distance', 'flight_distance_km'],
    flightdistance: ['flightdistancekm', 'flightdistance', 'distancekm', 'distance'],
    distancekm: ['flightdistancekm', 'flightdistance', 'distancekm', 'distance'],
    distance: ['flightdistancekm', 'flightdistance', 'distancekm', 'distance'],
    status: ['status', 'flightstatus', 'flight_status'],
    flightstatus: ['status', 'flightstatus', 'flight_status'],
    airline: ['airline', 'carrier', 'airlines', 'carriers'],
    route: ['route', 'flightroute', 'routes'],
    origincity: ['origincity', 'origin', 'departurecity', 'fromcity'],
    destcity: ['destcity', 'destination', 'arrivalcity', 'tocity'],
    gender: ['gender', 'sex'],
    race: ['race', 'ethnicity'],
    jobrole: ['jobrole', 'role', 'position', 'job'],
    flightdate: ['flightdate', 'date', 'departuredate'],
    admissiondate: ['patientadmissiondate', 'admissiondate'],
    patientid: ['patientid', 'id', 'mrn'],
    flightid: ['flightid', 'id'],
    employeeid: ['employeeid', 'employeenumber', 'id'],
    sales: ['sales', 'revenue', 'turnover'],
    profit: ['profit', 'margin', 'netprofit'],
  };

  if (synonyms[target]) {
    for (const syn of synonyms[target]) {
      const found = allColumns.find((c) => cleanToken(c) === syn);
      if (found) return found;
    }
  }

  // 3. Substring match
  for (const col of allColumns) {
    const colClean = cleanToken(col);
    if (colClean.includes(target) || (target.length >= 4 && target.includes(colClean))) {
      return col;
    }
  }

  return null;
}

/**
 * Strict Semantic Metric Parser
 * Converts natural-language user metric requests into structured RequestedMetric objects.
 * MUST NOT automatically aggregate unrequested numeric columns!
 */
export function extractRequestedMetrics(
  query: string,
  profile: DatasetProfile
): RequestedMetric[] {
  const q = query.toLowerCase();
  const allCols = profile.columns.map((c) => c.name);
  const metrics: RequestedMetric[] = [];
  const addedKeys = new Set<string>();

  const addMetric = (m: RequestedMetric) => {
    const key = `${m.metric || m.label}:${m.column || 'null'}:${m.operation || m.aggregation}:${m.condition ?? ''}`;
    if (!addedKeys.has(key)) {
      addedKeys.add(key);
      metrics.push(m);
    }
  };

  // 1. OVER TIME DUAL REQUEST (Requirement 5 & 12: "employees with Over Time Yes and No")
  const hasOverTimeYesAndNo =
    /\b(over\s*time|overtime)\b.*?\b(yes\s+and\s+no|both\s+yes\s+and\s+no|yes\s*,\s*no|yes\s*\/\s*no)\b/i.test(q) ||
    (/\b(over\s*time|overtime)\b/i.test(q) && /\byes\b/i.test(q) && /\bno\b/i.test(q) && !/=\s*yes/i.test(q));

  const overTimeCol = resolveColumnName('Over Time', allCols) || resolveColumnName('OverTime', allCols);

  if (hasOverTimeYesAndNo && overTimeCol) {
    addMetric({
      metric: 'Employees with Over Time = Yes',
      label: 'Employees with Over Time = Yes',
      operation: 'conditional_count',
      column: overTimeCol,
      condition: 'Yes',
      aggregation: 'count',
    });
    addMetric({
      metric: 'Employees with Over Time = No',
      label: 'Employees with Over Time = No',
      operation: 'conditional_count',
      column: overTimeCol,
      condition: 'No',
      aggregation: 'count',
    });
  }

  // 2. BREAK INTO CLAUSES / REQUESTED PHRASES
  // Split query by commas, newlines, semicolons, numbered bullets, or conjunctions
  // Pre-clean boilerplate instructions
  let cleanedQuery = q
    .replace(/analyze the uploaded.*?calculate:?/gi, '')
    .replace(/calculate:?/gi, '')
    .replace(/please calculate:?/gi, '')
    .replace(/return exactly.*?table\.?/gi, '')
    .replace(/do not calculate.*?metrics\.?/gi, '')
    .replace(/show:?\s*metric.*?analyzed\.?/gi, '')
    .replace(/also show rows analyzed\.?/gi, '');

  const clauses = cleanedQuery
    .split(/\n+|\r+|,|;|\b(?:\d+\.|\*|-)\s+|(?<!yes\s+)and(?!\s+no)/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 2);

  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    if (!clause) continue;

    // A. TOTAL EMPLOYEES / TOTAL PATIENTS / TOTAL FLIGHTS / ROW COUNT (Requirement 3: Authoritative row count)
    if (
      /\b(total\s+employees|number\s+of\s+employees|count\s+of\s+employees|employee\s+count|headcount|all\s+\d+\s+employees)\b/i.test(clause) ||
      (profile.domain === 'hr' && /\btotal\s+(staff|workforce|employees|headcount)\b/i.test(clause))
    ) {
      addMetric({
        metric: 'Total Employees',
        label: 'Total Employees',
        operation: 'row_count',
        column: null,
        aggregation: 'count',
      });
      continue;
    }

    if (
      /\b(total\s+patients|number\s+of\s+patients|patient\s+count|count\s+of\s+patients)\b/i.test(clause) ||
      (profile.domain === 'healthcare' && /\btotal\s+patients\b/i.test(clause))
    ) {
      addMetric({
        metric: 'Total Patients',
        label: 'Total Patients',
        operation: 'row_count',
        column: null,
        aggregation: 'count',
      });
      continue;
    }

    if (
      /\b(total\s+flights|number\s+of\s+flights|flight\s+count|count\s+of\s+flights|all\s+\d+\s+flights)\b/i.test(clause) ||
      (profile.domain === 'aviation' && /\btotal\s+flights\b/i.test(clause))
    ) {
      addMetric({
        metric: 'Total Flights',
        label: 'Total Flights',
        operation: 'row_count',
        column: null,
        aggregation: 'count',
      });
      continue;
    }

    if (/\b(total\s+rows|total\s+records|row\s+count|record\s+count)\b/i.test(clause)) {
      addMetric({
        metric: 'Total Records',
        label: 'Total Records',
        operation: 'row_count',
        column: null,
        aggregation: 'count',
      });
      continue;
    }

    // B. ATTRITION RATE (Requirement 4: COUNT(Attrition = Yes) / COUNT(valid Attrition) * 100)
    if (/\b(attrition\s+rate|rate\s+of\s+attrition|attrition\s+percentage|percentage\s+attrition)\b/i.test(clause)) {
      const attCol = resolveColumnName('Attrition', allCols);
      if (attCol) {
        addMetric({
          metric: 'Attrition Rate',
          label: 'Attrition Rate',
          operation: 'conditional_rate',
          column: attCol,
          condition: 'Yes',
          aggregation: 'rate',
        });
      }
      continue;
    }

    // C. ADMISSION RATE (Requirement 4 pattern for ER)
    if (
      /\b(admission\s+rate|admit\s+rate|rate\s+of\s+admission|percentage\s+admitted|percentage\s+of\s+patients\s+(?:were\s+)?admitted)\b/i.test(clause)
    ) {
      const admCol = resolveColumnName('Patient Admission Flag', allCols) || resolveColumnName('Admission Flag', allCols);
      if (admCol) {
        addMetric({
          metric: 'Admission Rate',
          label: 'Admission Rate',
          operation: 'conditional_rate',
          column: admCol,
          condition: 'Yes',
          aggregation: 'rate',
        });
      }
      continue;
    }

    // D. DELAY RATE (Flight operations)
    if (/\b(delay\s+rate|rate\s+of\s+delay|flight\s+delay\s+rate|percentage\s+delayed)\b/i.test(clause)) {
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      if (statusCol) {
        addMetric({
          metric: 'Delay Rate',
          label: 'Delay Rate',
          operation: 'conditional_rate',
          column: statusCol,
          condition: 'Delayed',
          aggregation: 'rate',
        });
      }
      continue;
    }

    // E. CONDITIONAL COUNTS (Requirement 5)
    // Delayed Flights
    if (/\b(delayed\s+flights|flights\s+delayed|delayed\s+flight\s+count)\b/i.test(clause)) {
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      if (statusCol) {
        addMetric({
          metric: 'Delayed Flights',
          label: 'Delayed Flights',
          operation: 'conditional_count',
          column: statusCol,
          condition: 'Delayed',
          aggregation: 'count',
        });
      }
      continue;
    }

    // On-Time Flights
    if (/\b(on[- ]time\s+flights|flights\s+on[- ]time|ontime\s+flights)\b/i.test(clause)) {
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      if (statusCol) {
        addMetric({
          metric: 'On-Time Flights',
          label: 'On-Time Flights',
          operation: 'conditional_count',
          column: statusCol,
          condition: 'On-Time',
          aggregation: 'count',
        });
      }
      continue;
    }

    // Cancelled Flights
    if (/\b(cancelled\s+flights|canceled\s+flights|flights\s+cancelled|flights\s+canceled)\b/i.test(clause)) {
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      if (statusCol) {
        addMetric({
          metric: 'Cancelled Flights',
          label: 'Cancelled Flights',
          operation: 'conditional_count',
          column: statusCol,
          condition: 'Cancelled',
          aggregation: 'count',
        });
      }
      continue;
    }

    // D. CONDITIONAL COUNTS (Requirement 5)
    // 1. Over Time = Yes
    if (
      /\b(over\s*time|overtime)\b.*?\b(=|is)?\s*yes\b/i.test(clause) ||
      /\bemployees\s+with\s+over\s*time\s*(=|is)?\s*yes\b/i.test(clause)
    ) {
      const otCol = resolveColumnName('Over Time', allCols) || resolveColumnName('OverTime', allCols);
      if (otCol) {
        addMetric({
          metric: 'Employees with Over Time = Yes',
          label: 'Employees with Over Time = Yes',
          operation: 'conditional_count',
          column: otCol,
          condition: 'Yes',
          aggregation: 'count',
        });
      }
      continue;
    }

    // 2. Over Time = No
    if (
      /\b(over\s*time|overtime)\b.*?\b(=|is)?\s*no\b/i.test(clause) ||
      /\bemployees\s+with\s+over\s*time\s*(=|is)?\s*no\b/i.test(clause)
    ) {
      const otCol = resolveColumnName('Over Time', allCols) || resolveColumnName('OverTime', allCols);
      if (otCol) {
        addMetric({
          metric: 'Employees with Over Time = No',
          label: 'Employees with Over Time = No',
          operation: 'conditional_count',
          column: otCol,
          condition: 'No',
          aggregation: 'count',
        });
      }
      continue;
    }

    // 3. Attrition = Yes
    if (/\battrition\s*(=|is)?\s*yes\b/i.test(clause)) {
      const attCol = resolveColumnName('Attrition', allCols);
      if (attCol) {
        addMetric({
          metric: 'Employees with Attrition = Yes',
          label: 'Employees with Attrition = Yes',
          operation: 'conditional_count',
          column: attCol,
          condition: 'Yes',
          aggregation: 'count',
        });
      }
      continue;
    }

    // 4. Attrition = No
    if (/\battrition\s*(=|is)?\s*no\b/i.test(clause)) {
      const attCol = resolveColumnName('Attrition', allCols);
      if (attCol) {
        addMetric({
          metric: 'Employees with Attrition = No',
          label: 'Employees with Attrition = No',
          operation: 'conditional_count',
          column: attCol,
          condition: 'No',
          aggregation: 'count',
        });
      }
      continue;
    }

    // E. EXPLICIT AGGREGATIONS ON SPECIFIC COLUMNS (Requirement 2 & 6)
    // Check for "Average <Column>", "Median <Column>", "Min <Column>", "Max <Column>", "Total <Column>"
    const aggPatterns: Array<{
      op: 'mean' | 'median' | 'min' | 'max' | 'sum' | 'stddev' | 'variance';
      agg: string;
      prefix: string;
      regex: RegExp;
    }> = [
      {
        op: 'mean',
        agg: 'mean',
        prefix: 'Average',
        regex: /\b(average|mean|avg)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
      {
        op: 'median',
        agg: 'median',
        prefix: 'Median',
        regex: /\b(median)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
      {
        op: 'min',
        agg: 'min',
        prefix: 'Minimum',
        regex: /\b(minimum|min|lowest|shortest)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
      {
        op: 'max',
        agg: 'max',
        prefix: 'Maximum',
        regex: /\b(maximum|max|highest|longest)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
      {
        op: 'sum',
        agg: 'sum',
        prefix: 'Total',
        regex: /\b(sum|total)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
      {
        op: 'stddev',
        agg: 'stddev',
        prefix: 'Std Dev',
        regex: /\b(standard\s+deviation|std\s+dev|stddev)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
      {
        op: 'variance',
        agg: 'variance',
        prefix: 'Variance',
        regex: /\b(variance)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
    ];

    // Strip grouping prepositions ("for each", "by", "per", "in each") from clause when isolating the metric part
    const metricPart = clause
      .replace(/\b(?:broken\s+down\s+by|break\s+down\s+by|breakdown\s+by|grouped\s+by|group\s+by|categorized\s+by|for\s+each|across\s+each|per\s+each|using\s+all|across|by|per)\s+[a-z0-9_\s/&-]+/i, ' ')
      .trim();

    let matchedPattern = false;
    for (const pat of aggPatterns) {
      const match = metricPart.match(pat.regex);
      if (match && match[2]) {
        const potentialCol = match[2].trim();
        // Skip if target is "employees", "patients", "flights", "rows", "records"
        if (/^(employees|patients|flights|rows|records|staff|people|all)/i.test(potentialCol)) {
          continue;
        }

        const resolved = resolveColumnName(potentialCol, allCols);
        if (resolved) {
          const metricLabel = `${pat.prefix} ${resolved}`;
          addMetric({
            metric: metricLabel,
            label: metricLabel,
            operation: pat.op,
            column: resolved,
            aggregation: pat.agg,
          });
          matchedPattern = true;
          break;
        }
      }
    }

    if (matchedPattern) continue;

    // Check inverted pattern: "<Column> <Aggregation>" e.g. "Age average", "Monthly Income mean"
    const invertedPatterns = [
      { op: 'mean' as const, agg: 'mean', prefix: 'Average', regex: /\b([a-z0-9_\s]+)\s+(average|mean|avg)\b/i },
      { op: 'median' as const, agg: 'median', prefix: 'Median', regex: /\b([a-z0-9_\s]+)\s+(median)\b/i },
      { op: 'min' as const, agg: 'min', prefix: 'Minimum', regex: /\b([a-z0-9_\s]+)\s+(minimum|min|lowest)\b/i },
      { op: 'max' as const, agg: 'max', prefix: 'Maximum', regex: /\b([a-z0-9_\s]+)\s+(maximum|max|highest)\b/i },
    ];

    for (const inv of invertedPatterns) {
      const match = metricPart.match(inv.regex);
      if (match && match[1]) {
        const resolved = resolveColumnName(match[1].trim(), allCols);
        // Only allow numeric columns for inverted patterns to avoid false matches on string dimensions
        if (resolved && profile.metricCols.includes(resolved)) {
          const metricLabel = `${inv.prefix} ${resolved}`;
          addMetric({
            metric: metricLabel,
            label: metricLabel,
            operation: inv.op,
            column: resolved,
            aggregation: inv.agg,
          });
          break;
        }
      }
    }
  }

  // 3. FALLBACK ONLY IF ZERO METRICS FOUND:
  // Check if query is a simple single-column request like "What is the average age?"
  if (metrics.length === 0) {
    if (/\b(average|mean|avg)\b/i.test(q)) {
      for (const col of profile.columns.filter((c) => c.type === 'numeric' && !c.isIdentifier)) {
        if (new RegExp(`\\b${col.name.toLowerCase()}\\b`, 'i').test(q)) {
          addMetric({
            metric: `Average ${col.name}`,
            label: `Average ${col.name}`,
            operation: 'mean',
            column: col.name,
            aggregation: 'mean',
          });
          break;
        }
      }
    }
  }

  return metrics;
}

/**
 * Extracts explicitly requested grouping dimensions from user query.
 * NEVER infers an unrequested grouping dimension!
 */
export function extractExplicitDimensions(
  query: string,
  profile: DatasetProfile
): string[] {
  const q = query.trim().toLowerCase();
  const allCols = profile.columns.map((c) => c.name);
  const foundDimensions: string[] = [];

  // Grouping keywords that introduce an explicit dimension:
  // "by Airline"
  // "for each Airline"
  // "per each Airline" / "per Airline"
  // "across each Airline" / "across Airline"
  // "broken down by Airline" / "break down by Airline" / "breakdown by Airline"
  // "grouped by Airline" / "group by Airline"
  // "categorized by Airline"
  // "compare all airlines by average delay"
  // "which airline has the highest delay"
  const groupingRegexes = [
    /\b(?:broken\s+down\s+by|break\s+down\s+by|breakdown\s+by|grouped\s+by|group\s+by|categorized\s+by|segmented\s+by)\s+([a-z0-9_\s/&-]+)/i,
    /\b(?:compare|show|break\s+down)\s+(?:all\s+)?([a-z0-9_\s/&-]+)\s+by\b/i,
    /\bwhich\s+([a-z0-9_\s/&-]+)\s+(?:has|have|had|is|are)\b/i,
    /\b(?:for\s+each|across\s+each|per\s+each|by\s+each)\s+([a-z0-9_\s/&-]+)/i,
    /\b(?:per|across)\s+([a-z0-9_\s/&-]+)/i,
    /\bby\s+([a-z0-9_\s/&-]+)/i,
  ];

  for (const regex of groupingRegexes) {
    const match = q.match(regex);
    if (match && match[1]) {
      // Clean candidate phrase: stop at punctuation, conjunctions, or filler words
      const rawCandidate = match[1]
        .split(/[.,;:?!]|\b(?:where|with|and|using|having|sorted|order|limit|top)\b/i)[0]
        .trim();

      if (rawCandidate) {
        // Resolve candidate against all columns
        const resolved = resolveColumnName(rawCandidate, allCols);
        if (
          resolved &&
          !profile.identifierCols.includes(resolved) &&
          !foundDimensions.includes(resolved)
        ) {
          // Verify that this is not a numeric metric mistakenly caught (e.g. "by average delay", "by distance", "by monthly income")
          const isNumericMetric =
            profile.metricCols.includes(resolved) ||
            /\b(?:average|avg|mean|sum|total|median|min|max|count|rate|percentage|pct|delay|distance|income|salary|cost|revenue|score)\b/i.test(rawCandidate);

          if (!isNumericMetric) {
            foundDimensions.push(resolved);
            break; // Primary explicit grouping dimension
          }
        }
      }
    }
  }

  return foundDimensions;
}

/**
 * Semantic Query Planner
 * Generates an authoritative StructuredQueryPlan representing user analytical intent.
 */
export function generateQueryPlan(
  question: string,
  profile: DatasetProfile,
  previousPlan?: StructuredQueryPlan
): StructuredQueryPlan {
  const q = question.toLowerCase().trim();
  const allCols = profile.columns.map((c) => c.name);

  // 1. DATA QUALITY QUESTIONS
  if (
    (q.includes('missing') && (q.includes('every column') || q.includes('all column') || q.includes('percentage'))) ||
    q.includes('data quality problems') ||
    q.includes('data quality issue') ||
    q.includes('missing values and missing percentages')
  ) {
    return {
      intent: 'data_quality',
      metrics: [],
      dimensions: [],
      filters: [],
      sort: null,
      limit: null,
    };
  }

  // 2. CORRELATION QUESTIONS
  if (
    q.includes('correlat') ||
    q.includes('relationship between') ||
    q.includes('association between')
  ) {
    const matchedCols: string[] = [];
    for (const col of profile.numericCols) {
      if (new RegExp(`\\b${col.toLowerCase()}\\b`, 'i').test(q)) {
        if (!matchedCols.includes(col)) matchedCols.push(col);
      }
    }

    if (matchedCols.length >= 2) {
      return {
        intent: 'correlation',
        metrics: [],
        dimensions: [],
        correlationPair: { colA: matchedCols[0], colB: matchedCols[1] },
        filters: [],
        sort: null,
        limit: null,
      };
    }

    // Default healthcare/general correlation candidates
    if (q.includes('age') && (q.includes('waittime') || q.includes('wait time'))) {
      const ageCol = resolveColumnName('Age', allCols) || resolveColumnName('Patient Age', allCols);
      const waitCol = resolveColumnName('Waittime', allCols) || resolveColumnName('Patient Waittime', allCols);
      if (ageCol && waitCol) {
        return {
          intent: 'correlation',
          metrics: [],
          dimensions: [],
          correlationPair: { colA: ageCol, colB: waitCol },
          filters: [],
          sort: null,
          limit: null,
        };
      }
    }

    if (q.includes('satisfaction') && (q.includes('waittime') || q.includes('wait time'))) {
      const satCol = resolveColumnName('Satisfaction', allCols) || resolveColumnName('Patient Satisfaction Score', allCols);
      const waitCol = resolveColumnName('Waittime', allCols) || resolveColumnName('Patient Waittime', allCols);
      if (satCol && waitCol) {
        return {
          intent: 'correlation',
          metrics: [],
          dimensions: [],
          correlationPair: { colA: satCol, colB: waitCol },
          filters: [],
          sort: null,
          limit: null,
        };
      }
    }

    if (profile.metricCols.length >= 2) {
      return {
        intent: 'correlation',
        metrics: [],
        dimensions: [],
        correlationPair: { colA: profile.metricCols[0], colB: profile.metricCols[1] },
        filters: [],
        sort: null,
        limit: null,
      };
    }
  }

  // 3. TIME SERIES / MONTHLY AGGREGATIONS
  if (
    q.includes('monthly') ||
    q.includes('by month') ||
    q.includes('by year') ||
    q.includes('by day') ||
    q.includes('over time') ||
    q.includes('timeline') ||
    q.includes('volume over time') ||
    q.includes('admissions over time')
  ) {
    const dateCol =
      profile.dateCols.find((c) => new RegExp(`\\b${c.toLowerCase()}\\b`, 'i').test(q)) ||
      profile.dateCols[0];

    const timeGrouping = q.includes('day') || q.includes('daily')
      ? 'day'
      : q.includes('year') || q.includes('yearly')
      ? 'year'
      : q.includes('quarter')
      ? 'quarter'
      : 'month';

    const metricCandidate = profile.metricCols.find((c) => new RegExp(`\\b${c.toLowerCase()}\\b`, 'i').test(q));

    if (dateCol) {
      return {
        intent: 'time_series',
        metrics: metricCandidate
          ? [{ metric: `Average ${metricCandidate}`, label: `Average ${metricCandidate}`, column: metricCandidate, operation: 'mean', aggregation: 'mean' }]
          : [{ metric: 'Count', label: 'Count', column: '*', operation: 'row_count', aggregation: 'count' }],
        dimensions: [dateCol],
        dateColumn: dateCol,
        timeGrouping,
        filters: [],
        sort: null,
        limit: null,
      };
    }
  }

  // 4. CHECK FOR EXPLICITLY MISSING BUSINESS COLUMNS
  const missingChecks = [
    { token: 'revenue', name: 'Revenue', cols: ['revenue', 'sales', 'turnover', 'gmv'] },
    { token: 'sales', name: 'Sales', cols: ['sales', 'revenue'] },
    { token: 'profit', name: 'Profit', cols: ['profit', 'margin', 'netincome'] },
    { token: 'salary', name: 'Salary', cols: ['salary', 'compensation', 'monthlyincome'] },
    { token: 'delay', name: 'Delay', cols: ['delay', 'delayminutes'] },
    { token: 'waittime', name: 'Waittime', cols: ['waittime', 'wait time'] },
  ];

  for (const mc of missingChecks) {
    if (new RegExp(`\\b${mc.token}\\b`, 'i').test(q)) {
      const exists = allCols.some((c) =>
        mc.cols.some((colPattern) => cleanToken(c).includes(cleanToken(colPattern)))
      );
      if (!exists) {
        return {
          intent: 'unsupported',
          metrics: [],
          dimensions: [],
          filters: [],
          sort: null,
          limit: null,
          unsupportedReason: `Cannot calculate ${mc.name.toLowerCase()} because the required column does not exist in the dataset. Available columns are: ${allCols.join(', ')}.`,
        };
      }
    }
  }

  // 5. EXTRACT EXPLICIT GROUPING DIMENSIONS (Requirement 1 & 2)
  // Dimensions MUST remain empty unless explicitly requested by the user!
  const explicitDimensions = extractExplicitDimensions(q, profile);

  // 6. EXTRACT EXACT USER REQUESTED METRICS (Requirement 3 & 4)
  const requestedMetrics = extractRequestedMetrics(q, profile);

  let includeMissingAs: string | undefined = undefined;
  if (q.includes('missing') || q.includes('unknown') || (explicitDimensions[0] && /department/i.test(explicitDimensions[0]))) {
    includeMissingAs = 'Unknown';
  }

  // 7. FOLLOW-UP QUERY HANDLING (If previous plan had metrics and user now provides an explicit dimension)
  if (explicitDimensions.length > 0 && requestedMetrics.length === 0 && previousPlan && previousPlan.metrics.length > 0) {
    return {
      intent: 'grouped_breakdown',
      dimension: explicitDimensions[0],
      dimensions: explicitDimensions,
      groupBy: explicitDimensions,
      metric: previousPlan.metrics[0]?.column || undefined,
      metrics: previousPlan.metrics,
      aggregation: previousPlan.metrics[0]?.aggregation || 'mean',
      filters: previousPlan.filters || [],
      sort: null,
      limit: null,
      includeMissingAs,
      followUpContext: true,
    };
  }

  // 8. EXPLICIT GROUP-BY INTENT (Requirement 1 & 5: User explicitly requested grouping)
  if (explicitDimensions.length > 0) {
    const primaryDim = explicitDimensions[0];

    // If Attrition Rate by Department
    if (q.includes('attrition') && requestedMetrics.length === 0) {
      const attCol = resolveColumnName('Attrition', allCols);
      return {
        intent: 'grouped_breakdown',
        dimension: primaryDim,
        dimensions: explicitDimensions,
        groupBy: explicitDimensions,
        metric: attCol || 'Attrition',
        metrics: [
          {
            metric: 'Attrition Rate',
            label: 'Attrition Rate',
            operation: 'conditional_rate',
            column: attCol || 'Attrition',
            condition: 'Yes',
            aggregation: 'rate',
          },
        ],
        aggregation: 'rate',
        filters: [],
        includeMissingAs,
        sort: null,
        limit: null,
      };
    }

    // Default or requested metric by dimension
    const defaultCountLabel =
      profile.domain === 'aviation'
        ? 'Total Flights'
        : profile.domain === 'healthcare'
        ? 'Total Patients'
        : profile.domain === 'hr'
        ? 'Total Employees'
        : 'Count';

    const defaultMetric: RequestedMetric = {
      metric: defaultCountLabel,
      label: defaultCountLabel,
      column: '*',
      operation: 'row_count',
      aggregation: 'count',
    };

    const isTopOne =
      q.includes('top 1') ||
      q.includes('highest average') ||
      q.includes('highest') ||
      q.includes('lowest');

    return {
      intent: 'grouped_breakdown',
      dimension: primaryDim,
      dimensions: explicitDimensions,
      groupBy: explicitDimensions,
      metric: requestedMetrics[0]?.column || undefined,
      metrics: requestedMetrics.length > 0 ? requestedMetrics : [defaultMetric],
      aggregation: requestedMetrics[0]?.aggregation || 'mean',
      filters: [],
      includeMissingAs,
      sort:
        q.includes('highest') || q.includes('top')
          ? { direction: 'desc' }
          : q.includes('lowest')
          ? { direction: 'asc' }
          : null,
      limit: isTopOne ? 1 : null,
    };
  }

  // 9. MULTI-METRIC INTENT (Requirement 3 & 4: User requested multiple metrics with NO grouping)
  if (requestedMetrics.length > 1) {
    return {
      intent: 'metric_calculation',
      metrics: requestedMetrics,
      dimensions: [],
      groupBy: [],
      filters: [],
      sort: null,
      limit: null,
    };
  }

  // 10. SINGLE METRIC INTENT (User requested 1 metric with NO grouping)
  if (requestedMetrics.length === 1) {
    return {
      intent: 'metric_calculation',
      metric: requestedMetrics[0].column || undefined,
      metrics: requestedMetrics,
      aggregation: requestedMetrics[0].aggregation,
      dimensions: [],
      groupBy: [],
      filters: [],
      sort: null,
      limit: null,
    };
  }

  // 11. FALLBACK / UNSUPPORTED
  return {
    intent: 'unsupported',
    metrics: [],
    dimensions: [],
    groupBy: [],
    filters: [],
    sort: null,
    limit: null,
    unsupportedReason: `Cannot calculate this metric because the requested operation could not be determined. Available columns: ${allCols.join(', ')}.`,
  };
}
