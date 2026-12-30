import { DatasetProfile, RequestedMetric, StructuredQueryPlan } from '../types/dataset';

/**
 * Normalizes a string for column matching (strips punctuation and whitespace)
 */
function cleanToken(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

  // 1b. Singular / Plural variation (e.g. "airlines" -> "Airline", "departments" -> "Department", "categories" -> "Category")
  if (target.endsWith('ies') && target.length > 4) {
    const singularIes = target.slice(0, -3) + 'y';
    for (const col of allColumns) {
      if (cleanToken(col) === singularIes) {
        return col;
      }
    }
  }
  if (target.endsWith('s') && target.length > 3) {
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
    salary: ['monthlyincome', 'salary', 'compensation', 'income', 'monthlywage'],
    income: ['monthlyincome', 'income', 'salary', 'compensation', 'monthlywage'],
    pay: ['monthlyincome', 'salary', 'compensation', 'income'],
    compensation: ['monthlyincome', 'compensation', 'salary', 'income'],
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
    delay: ['delayminutes', 'delay', 'flightdelay', 'delay_minutes', 'flightdelayminutes', 'customsdelaydays'],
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
    revenue: ['revenue', 'sales', 'mrr'],
    profit: ['profit', 'margin', 'netprofit'],
    discount: ['discount', 'discounts'],
    quantity: ['quantity', 'qty', 'units'],
    category: ['category', 'categories'],
    region: ['region', 'regions', 'territory'],
    segment: ['segment', 'segments'],
    product: ['product', 'products'],
    churn: ['churnratepct', 'churnrate', 'churn', 'churnedaccounts', 'attrition'],
    churnrate: ['churnratepct', 'churnrate', 'churn'],
    ontime: ['ontime', 'status', 'flightstatus'],
    ontimerate: ['ontime', 'status', 'flightstatus'],
    ontimedelivery: ['ontime', 'status', 'flightstatus'],
    ontimedeliveryrate: ['ontime', 'status', 'flightstatus'],
    deliveryrate: ['ontime'],
  };

  if (synonyms[target]) {
    for (const syn of synonyms[target]) {
      const found = allColumns.find((c) => cleanToken(c) === syn);
      if (found) return found;
    }
  }

  // 3. Safe substring match (word-boundary aware so "update" doesn't match "Date")
  const lowerCandidate = candidateText.toLowerCase().trim();
  for (const col of allColumns) {
    const colClean = cleanToken(col);
    if (target.length >= 4 && colClean.includes(target)) {
      return col;
    }
    if (
      colClean.length >= 4 &&
      new RegExp(`\\b${escapeRegex(col.toLowerCase())}\\b`, 'i').test(lowerCandidate)
    ) {
      return col;
    }
  }

  return null;
}

const STOPWORDS_AND_SKIP_VALUES = new Set([
  'a', 'an', 'the', 'in', 'on', 'at', 'to', 'for', 'of', 'by', 'per', 'with', 'from', 'as', 'is', 'are',
  'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'and', 'or', 'not',
  'no', 'yes', 'true', 'false', 'all', 'each', 'every', 'any', 'some', 'many', 'much', 'more', 'most',
  'less', 'least', 'other', 'such', 'what', 'which', 'who', 'whom', 'how', 'when', 'where', 'why',
  'total', 'average', 'mean', 'avg', 'median', 'min', 'max', 'minimum', 'maximum', 'sum', 'count',
  'highest', 'lowest', 'top', 'bottom', 'rate', 'percentage', 'percent', 'pct', 'trend', 'trends',
  'month', 'months', 'monthly', 'year', 'years', 'yearly', 'day', 'days', 'daily', 'week', 'weeks',
  'weekly', 'quarter', 'quarters', 'quarterly', 'time', 'timeline', 'dataset', 'data', 'table',
  'column', 'columns', 'row', 'rows', 'record', 'records', 'value', 'values', 'missing', 'null',
  'dollars', 'usd', 'minutes', 'hours', 'km', 'ascending', 'descending', 'order', 'general', 'summary',
  'both', 'between', 'across', 'than', 'above', 'below', 'over', 'under', 'only', 'there',
]);

function isAdditiveMoneyOrQuantityColumn(colName: string): boolean {
  return /\b(sales|revenue|profit|amount|price|cost|spend|budget|income|mrr|gmv|quantity|qty|units|passengers|distance|fuel|weight|tons|volume)\b/i.test(
    colName
  );
}

interface ParsedFiltersResult {
  filters: Array<{ column: string; operator: string; value: any }>;
  remainingQuery: string;
  unmappedErrors: string[];
}

function normalizeComparisonOp(rawOp: string): '>' | '<' | '>=' | '<=' {
  const op = rawOp.toLowerCase().replace(/\s+/g, ' ').trim();
  if (
    op === '>=' ||
    op === 'at least' ||
    op === 'no less than' ||
    op === 'greater than or equal to' ||
    op === 'more than or equal to'
  ) {
    return '>=';
  }
  if (
    op === '<=' ||
    op === 'at most' ||
    op === 'no more than' ||
    op === 'less than or equal to' ||
    op === 'fewer than or equal to'
  ) {
    return '<=';
  }
  if (
    op === '>' ||
    op === 'above' ||
    op === 'over' ||
    op === 'greater than' ||
    op === 'more than' ||
    op === 'higher than' ||
    op === 'larger than' ||
    op === 'exceeding' ||
    op === 'exceeds'
  ) {
    return '>';
  }
  return '<';
}

function parseFilterNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/^[$€£¥₹]/, '').replace(/,/g, '').replace(/%$/, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return isNaN(n) ? null : n;
}

/**
 * Extracts explicit value filters and numeric conditions from the query
 * and returns the remaining query with filter spans stripped so they do not
 * pollute metric/dimension resolution or missing-column checks.
 */
export function extractFiltersAndCleanQuery(
  query: string,
  profile: DatasetProfile
): ParsedFiltersResult {
  const allCols = profile.columns.map((c) => c.name);
  const filters: Array<{ column: string; operator: string; value: any }> = [];
  const unmappedErrors: string[] = [];
  let working = query.trim();

  const hasOverTimeYesAndNo =
    /\b(over\s*time|overtime)\b.*?\b(yes\s+and\s+no|both\s+yes\s+and\s+no|yes\s*,\s*no|yes\s*\/\s*no)\b/i.test(working) ||
    (/\b(over\s*time|overtime)\b/i.test(working) && /\byes\b/i.test(working) && /\bno\b/i.test(working) && !/=\s*yes/i.test(working));

  const addFilter = (column: string, operator: string, value: any) => {
    const dup = filters.some(
      (f) =>
        f.column === column &&
        f.operator === operator &&
        String(f.value).toLowerCase() === String(value).toLowerCase()
    );
    if (!dup) {
      filters.push({ column, operator, value });
    }
  };

  // 1. NUMERIC CONDITIONS (Fix 6): above / below / greater than / less than / at least / at most / >= / <= / > / <
  const numCondRegex =
    /(?:^|\b)(?:(?:where|with|had|having|whose|that\s+have|that\s+had)\s+)?([a-z0-9_\s-]+?)\s+(?:is\s+|are\s+|was\s+|were\s+|of\s+|with\s+)?(greater\s+than\s+or\s+equal\s+to|less\s+than\s+or\s+equal\s+to|more\s+than\s+or\s+equal\s+to|fewer\s+than\s+or\s+equal\s+to|at\s+least|at\s+most|no\s+more\s+than|no\s+less\s+than|greater\s+than|more\s+than|higher\s+than|larger\s+than|exceeding|exceeds|above|over|less\s+than|lower\s+than|fewer\s+than|smaller\s+than|below|under|>=|<=|>|<)\s+([$€£¥₹]?-?\d[\d,]*(?:\.\d+)?%?)(?=\s|[?.!,;]|$)/gi;

  const numReplacements: Array<{ full: string; keepPrefix: string }> = [];
  let numMatch: RegExpExecArray | null;
  while ((numMatch = numCondRegex.exec(working)) !== null) {
    const fullMatch = numMatch[0];
    const rawLeft = numMatch[1].trim();
    const rawOp = numMatch[2];
    const rawVal = numMatch[3];
    const numVal = parseFilterNumber(rawVal);

    if (numVal === null) {
      unmappedErrors.push(`Could not parse numeric threshold "${rawVal}" in condition "${fullMatch.trim()}".`);
      continue;
    }

    // Try resolving trailing words of rawLeft against numericCols/allCols (preferring rightmost exact/synonym match so leading "How many orders had" stays intact)
    const leftWords = rawLeft.split(/\s+/);
    let resolvedCol: string | null = null;
    let colWordStartIdx = 0;

    // First pass: check rightmost to leftmost for exact normalized or plural/synonym match without relying on broad substring containment
    for (let i = leftWords.length - 1; i >= 0; i--) {
      const slice = leftWords.slice(i).join(' ');
      if (/^(?:a|an|the|of|with|had|have|having|where|that|and|or|how|many|orders|records|rows|flights|employees|patients|items|transactions)$/i.test(slice)) {
        continue;
      }
      // Prefer exact token match on candidate slice
      const cleanSlice = cleanToken(slice);
      const exactNum = profile.numericCols.find((c) => cleanToken(c) === cleanSlice);
      if (exactNum) {
        resolvedCol = exactNum;
        colWordStartIdx = i;
        break;
      }
      // Check if an earlier multi-word column name starts before i (e.g. "Delay Minutes")
      const candidate = resolveColumnName(slice, profile.numericCols) || resolveColumnName(slice, allCols);
      if (candidate) {
        // Check if extending left by 1-2 words gives an even more specific exact match (e.g. "Delay Minutes" vs "Minutes")
        let bestIdx = i;
        for (let j = Math.max(0, i - 3); j < i; j++) {
          const wider = leftWords.slice(j).join(' ');
          if (cleanToken(wider) === cleanToken(candidate)) {
            bestIdx = j;
            break;
          }
        }
        resolvedCol = candidate;
        colWordStartIdx = bestIdx;
        break;
      }
    }

    if (!resolvedCol) {
      unmappedErrors.push(`Numeric condition "${rawLeft} ${rawOp} ${rawVal}" could not be mapped to any column in the dataset.`);
      continue;
    }

    if (!profile.numericCols.includes(resolvedCol)) {
      unmappedErrors.push(`Cannot apply numeric condition "${rawOp} ${rawVal}" to non-numeric column "${resolvedCol}".`);
      continue;
    }

    const op = normalizeComparisonOp(rawOp);
    addFilter(resolvedCol, op, numVal);

    // Preserve any leading words before the column name (e.g. "How many orders had" in "How many orders had sales above 1000")
    const leadWords = leftWords.slice(0, colWordStartIdx);
    // Strip trailing connector ("had", "with", "where", "having", "whose") if it directly introduced the column? Keep "how many orders"
    const leadText = leadWords.join(' ');
    const origLeadPrefixMatch = fullMatch.match(/^(\s*(?:(?:where|with|had|having|whose|that\s+have|that\s+had)\s+)?)/i);
    const leadingConnector = leadWords.length > 0 && origLeadPrefixMatch ? origLeadPrefixMatch[1] : '';
    numReplacements.push({
      full: fullMatch,
      keepPrefix: `${leadingConnector}${leadText ? leadText + ' ' : ''}`,
    });
  }

  for (const rep of numReplacements) {
    working = working.replace(rep.full, ` ${rep.keepPrefix} `);
  }

  // 2. EXPLICIT "where <Col> (= | is | equals) <Val> [and <Col2> (= | is | equals) <Val2>]"
  const whereClauseRegex =
    /\bwhere\s+(.+?)(?=\s+(?:grouped\s+by|group\s+by|broken\s+down\s+by|sorted\s+by|order\s+by)\b|[?.!;]|$)/i;
  const whereMatch = working.match(whereClauseRegex);
  if (whereMatch) {
    const whereBody = whereMatch[1].trim();
    if (/\bor\b/i.test(whereBody)) {
      unmappedErrors.push(`OR filter conditions in "where ${whereBody}" are not supported; please ask separately or combine conditions with AND.`);
    } else {
      const subConditions = whereBody.split(/\band\b/i).map((s) => s.trim()).filter(Boolean);
      for (const cond of subConditions) {
        // Check equality: "<Col> = <Val>" or "<Col> is <Val>" or "<Col> equals <Val>"
        const eqMatch = cond.match(/^([a-z0-9_\s-]+?)\s*(?:=|\bis\b|\bequals\b)\s*(?:"([^"]+)"|'([^']+)'|([a-z0-9_&\s.-]+))$/i);
        if (eqMatch) {
          const colRaw = eqMatch[1].trim();
          const valRaw = (eqMatch[2] || eqMatch[3] || eqMatch[4] || '').trim();
          const resolvedCol = resolveColumnName(colRaw, allCols);
          if (!resolvedCol) {
            unmappedErrors.push(`Filter column "${colRaw}" in "where ${cond}" does not exist in the dataset.`);
          } else if (!valRaw) {
            unmappedErrors.push(`Filter condition "where ${cond}" is missing a comparison value.`);
          } else {
            const finalVal = profile.numericCols.includes(resolvedCol)
              ? parseFilterNumber(valRaw) ?? valRaw
              : valRaw;
            addFilter(resolvedCol, '=', finalVal);
          }
        } else {
          unmappedErrors.push(`Filter condition "${cond}" in "where ${whereBody}" could not be understood.`);
        }
      }
    }
    working = working.replace(whereMatch[0], ' ');
  }

  // 3. EXPLICIT "<preposition> <Value> <ColumnNoun>" (e.g. "for Sales department", "for Europe region")
  const catColNouns = Array.from(
    new Set([
      ...profile.dimensionCols.map((c) => c.toLowerCase()),
      ...profile.categoricalCols.map((c) => c.toLowerCase()),
      'region',
      'department',
      'category',
      'segment',
      'airline',
      'route',
      'status',
      'flight status',
      'gender',
      'race',
      'tier',
      'carrier',
      'role',
      'job role',
      'product',
    ])
  ).sort((a, b) => b.length - a.length);

  if (catColNouns.length > 0) {
    const nounGroup = catColNouns.map(escapeRegex).join('|');
    const valColRegex = new RegExp(
      `\\b(?:in|for|from|of)\\s+(?:the\\s+)?(?:"([^"]+)"|'([^']+)'|([a-z0-9_&-]+(?:\\s+[a-z0-9_&-]+)?))\\s+(${nounGroup})\\b`,
      'gi'
    );
    working = working.replace(valColRegex, (full, q1, q2, unq, colNoun) => {
      const valRaw = (q1 || q2 || unq || '').trim();
      const lowerVal = valRaw.toLowerCase();
      if (!valRaw || /^(?:each|every|all|any|the|this|that|which|what)$/i.test(lowerVal)) {
        return full;
      }
      const resolvedCol = resolveColumnName(colNoun, allCols);
      if (resolvedCol && !profile.numericCols.includes(resolvedCol)) {
        addFilter(resolvedCol, '=', valRaw);
        return ' ';
      }
      return full;
    });
  }

  // 4. EXPLICIT "with <Column> [= | is] <Value>"
  if (!hasOverTimeYesAndNo) {
    const withColValRegex =
      /\bwith\s+([a-z0-9_\s-]+?)\s*(?:=|\bis\b|\bequals\b|\s)\s*(?:"([^"]+)"|'([^']+)'|([a-z0-9_&-]+))(?=\s+(?:and|or|in|for|by|per|where)\b|[?.!,;]|$)/gi;
    working = working.replace(withColValRegex, (full, colRaw, q1, q2, unq) => {
      const colTrim = colRaw.trim();
      const valRaw = (q1 || q2 || unq || '').trim();
      if (!colTrim || !valRaw || STOPWORDS_AND_SKIP_VALUES.has(valRaw.toLowerCase())) {
        return full;
      }
      // Do not consume standalone metric requests like "employees with Over Time = Yes" if no other metric exists
      if (/^(?:over\s*time|overtime|attrition)$/i.test(colTrim) && !/\b(?:average|mean|avg|median|min|max|sum|total|rate)\b/i.test(working.replace(full, ''))) {
        return full;
      }
      const resolvedCol = resolveColumnName(colTrim, profile.dimensionCols) || resolveColumnName(colTrim, profile.categoricalCols) || resolveColumnName(colTrim, profile.booleanCols);
      if (resolvedCol) {
        addFilter(resolvedCol, '=', valRaw);
        return ' ';
      }
      return full;
    });
  }

  // 5. CATEGORICAL VALUE MATCHING (case-insensitive, whole-word, longest match first)
  const candidatePairs: Array<{ col: string; val: string; canonical?: string }> = [];
  for (const colProf of profile.columns) {
    if (colProf.isIdentifier || colProf.type === 'numeric' || colProf.type === 'date') continue;
    for (const sv of colProf.sampleValues || []) {
      const s = String(sv).trim();
      if (!s || s.length < 2) continue;
      if (STOPWORDS_AND_SKIP_VALUES.has(s.toLowerCase())) continue;
      candidatePairs.push({ col: colProf.name, val: s, canonical: s });
    }
    // Support full gender words ("female"/"male") when dataset stores abbreviated 'F'/'M'
    if (/gender|sex/i.test(colProf.name)) {
      const sampleLower = (colProf.sampleValues || []).map((v) => String(v).trim().toLowerCase());
      if (sampleLower.includes('f') && !sampleLower.includes('female')) {
        candidatePairs.push({ col: colProf.name, val: 'female', canonical: 'F' });
      }
      if (sampleLower.includes('m') && !sampleLower.includes('male')) {
        candidatePairs.push({ col: colProf.name, val: 'male', canonical: 'M' });
      }
    }
  }

  // Ensure standard aviation flight statuses are matchable for "for delayed/on-time/cancelled flights"
  const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
  if (statusCol) {
    for (const s of ['Delayed', 'On-Time', 'Cancelled', 'Canceled']) {
      if (!candidatePairs.some((p) => p.col === statusCol && p.val.toLowerCase() === s.toLowerCase())) {
        candidatePairs.push({ col: statusCol, val: s, canonical: s === 'Canceled' ? 'Cancelled' : s });
      }
    }
  }

  // Sort by value length descending (prefer longest match)
  candidatePairs.sort((a, b) => b.val.length - a.val.length);

  // First pass: prepositional value filters ("in Europe", "for Electronics", "for delayed flights", "for female patients")
  for (const pair of candidatePairs) {
    const valEsc = escapeRegex(pair.val);
    const prepRegex = new RegExp(
      `\\b(?:in|for|among|from|with)\\s+(not\\s+)?(?:the\\s+)?${valEsc}(?:\\s+(?:flights|employees|patients|orders|shipments|records|items|products))?(?=$|[^a-z0-9_-])`,
      'gi'
    );
    if (prepRegex.test(working)) {
      prepRegex.lastIndex = 0;
      working = working.replace(prepRegex, (_full, neg) => {
        const canonicalVal = pair.canonical ?? (pair.val.toLowerCase() === 'canceled' ? 'Cancelled' : pair.val);
        addFilter(pair.col, neg ? '!=' : '=', canonicalVal);
        return ' ';
      });
    }
  }

  // Second pass: bare exact categorical values remaining (e.g. "and Electronics" after "in Europe")
  // Skip bare aviation statuses and standalone gender counts ("How many [not] female patients?") so they become conditional_count metrics with formula!
  const isStandaloneGenderCount =
    /\b(?:how\s+many\s+|count\s+(?:of\s+)?|number\s+of\s+)(?:non[- ]?)?(?:not\s+)?(?:female|male)\s+(?:patients?|employees?|customers?|users?|people|staff|records?)(?:\s+(?:are\s+there|in\s+total|total|overall|exist))?[?.!\s]*$/i.test(working) ||
    /\b(?:how\s+many\s+|count\s+(?:of\s+)?|number\s+of\s+)(?:patients?|employees?|customers?|users?|people|staff|records?)\s+(?:are|were|is|was)\s+(?:not\s+)?(?:female|male)(?:\s+(?:in\s+total|total|overall))?[?.!\s]*$/i.test(working);
  for (const pair of candidatePairs) {
    if (
      /status/i.test(pair.col) &&
      /^(delayed|on-time|cancelled|canceled)$/i.test(pair.val)
    ) {
      continue;
    }
    if (
      isStandaloneGenderCount &&
      /gender|sex/i.test(pair.col) &&
      /^(female|male)$/i.test(pair.val)
    ) {
      continue;
    }
    const valEsc = escapeRegex(pair.val);
    const bareNegRegex = new RegExp(
      `\\b(?:not|isn't|aren't|wasn't|weren't)\\s+(?:a\\s+|an\\s+|the\\s+)?(${valEsc})(?=$|[^a-z0-9_-])`,
      'gi'
    );
    if (bareNegRegex.test(working)) {
      bareNegRegex.lastIndex = 0;
      const canonicalVal = pair.canonical ?? pair.val;
      working = working.replace(bareNegRegex, ' ');
      addFilter(pair.col, '!=', canonicalVal);
      continue;
    }
    const bareRegex = new RegExp(`(?:^|[^a-z0-9_-])(${valEsc})(?=$|[^a-z0-9_-])`, 'gi');
    if (bareRegex.test(working)) {
      bareRegex.lastIndex = 0;
      const isColNameInQuery = allCols.some(
        (c) => c.toLowerCase() === pair.val.toLowerCase() && !profile.categoricalCols.includes(c)
      );
      if (!isColNameInQuery) {
        const canonicalVal = pair.canonical ?? pair.val;
        working = working.replace(bareRegex, (m, g1) => m.replace(g1, ' '));
        addFilter(pair.col, '=', canonicalVal);
      }
    }
  }

  // 6. UNRESOLVED PREPOSITIONAL VALUE FILTERS (e.g. "in Mumbai", "in West" where value wasn't in sampleValues)
  // Wait: skip "for each X", "in each X", "for <metric>", "in <unit/time>", "for <existing column>"
  const unresolvedPrepRegex =
    /\b(in|for|among|from)\s+(?:the\s+)?([a-z0-9][a-z0-9_&\s-]{1,35}?)(?=\s+(?:in|for|with|where|by|per|across|and|or|over|above|below|greater|less|at|is|are|was|were|has|have|had)\b|[?.!,;]|$)/gi;

  working = working.replace(unresolvedPrepRegex, (full: string, _prep: string, rawTarget: string) => {
    const target = rawTarget.trim();
    const lowerTarget = target.toLowerCase();
    const words = lowerTarget.split(/\s+/);

    if (
      STOPWORDS_AND_SKIP_VALUES.has(lowerTarget) ||
      words.every((w: string) => STOPWORDS_AND_SKIP_VALUES.has(w)) ||
      /^(?:each|every|all)\b/i.test(lowerTarget) ||
      /^(?:delayed|on-time|cancelled|canceled)\s+flights$/i.test(lowerTarget) ||
      /^\d+(?:\s+(?:rows|records|months|days|years))?$/i.test(lowerTarget) ||
      /^(?:last|past|next)\s+\d+/i.test(lowerTarget)
    ) {
      return full;
    }

    // If target resolves to an existing column name (e.g. "for Sales", "for Delay Minutes", "for every column"), do NOT treat it as a filter value
    if (resolveColumnName(target, allCols)) {
      return full;
    }

    // Also skip if target looks like a dataset entity count ("for all orders", "for 40 rows")
    if (/^(?:orders|employees|patients|flights|rows|records|items|transactions|shipments|accounts)$/i.test(lowerTarget)) {
      return full;
    }

    addFilter('__ANY_CATEGORICAL__', '=', target);
    return ' ';
  });

  // 7. CHECK CONFLICTING "=" FILTERS ON THE SAME COLUMN
  const eqByCol = new Map<string, string[]>();
  for (const f of filters) {
    if (f.operator === '=' && f.column !== '__ANY_CATEGORICAL__') {
      const arr = eqByCol.get(f.column) || [];
      arr.push(String(f.value));
      eqByCol.set(f.column, arr);
    }
  }
  for (const [col, vals] of eqByCol.entries()) {
    if (vals.length > 1) {
      unmappedErrors.push(
        `Conflicting filters on column "${col}" (${vals.map((v) => `"${v}"`).join(' and ')}) cannot both be matched simultaneously.`
      );
    }
  }

  const remainingQuery = working.replace(/\s+/g, ' ').trim();
  return { filters, remainingQuery, unmappedErrors };
}

/**
 * Strict Semantic Metric Parser
 * Converts natural-language user metric requests into structured RequestedMetric objects.
 * MUST NOT automatically aggregate unrequested numeric columns!
 */
/**
 * Matches a free-text word (e.g. "approved", "approval", "rejection") against the distinct
 * values of low-cardinality categorical columns. Uses exact match first, then a shared
 * 5+ letter stem ("approv", "reject"). Identifier, numeric and date columns are skipped.
 */
function findCategoryValueMatch(
  word: string,
  profile: DatasetProfile
): { column: string; value: string } | null {
  const w = String(word || '').toLowerCase().replace(/[^a-z-]/g, '');
  if (w.length < 4 || /^(rate|ratio|share|percent|percentage|total|count|number|average|records?|rows?)$/.test(w)) return null;
  const stem = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/(ation|ion|als?|ed|ing|es|s)$/, '');
  const candidates = profile.columns.filter(
    (c) => !c.isIdentifier && c.type !== 'numeric' && c.type !== 'date' && Array.isArray(c.categoryValues) && c.categoryValues.length > 0 && c.categoryValues.length <= 50
  );
  for (const c of candidates) {
    const exact = c.categoryValues!.find((v) => String(v).toLowerCase() === w);
    if (exact && String(exact).length >= 3) return { column: c.name, value: String(exact) };
  }
  const ws = stem(w);
  if (ws.length < 5) return null;
  for (const c of candidates) {
    const v = c.categoryValues!.find((val) => {
      const vs = stem(String(val));
      return vs.length >= 5 && (vs === ws || vs.startsWith(ws) || ws.startsWith(vs));
    });
    if (v) return { column: c.name, value: String(v) };
  }
  return null;
}

export function extractRequestedMetrics(
  query: string,
  profile: DatasetProfile,
  options?: { hasGroupingDimension?: boolean; hasFilters?: boolean }
): RequestedMetric[] {
  const { metrics } = extractRequestedMetricsDetailed(query, profile, options);
  return metrics;
}

function extractRequestedMetricsDetailed(
  query: string,
  profile: DatasetProfile,
  options?: { hasGroupingDimension?: boolean; hasFilters?: boolean }
): { metrics: RequestedMetric[]; unmappedClauses: string[] } {
  const q = query.toLowerCase();
  const allCols = profile.columns.map((c) => c.name);
  const metrics: RequestedMetric[] = [];
  const unmappedClauses: string[] = [];
  const addedKeys = new Set<string>();
  const hasGrouping = Boolean(options?.hasGroupingDimension);
  const hasFilters = Boolean(options?.hasFilters);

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
    return { metrics, unmappedClauses };
  }

  // 2. BREAK INTO CLAUSES / REQUESTED PHRASES
  let cleanedQuery = q
    .replace(/analyze the uploaded.*?calculate:?/gi, '')
    .replace(/calculate:?/gi, '')
    .replace(/please calculate:?/gi, '')
    .replace(/return exactly.*?table\.?/gi, '')
    .replace(/do not calculate.*?metrics\.?/gi, '')
    .replace(/show:?\s*metric.*?analyzed\.?/gi, '')
    .replace(/also show rows analyzed\.?/gi, '');

  const clauses = cleanedQuery
    .split(/\n+|\r+|,|;|\b(?:\d+\.|\*|-)\s+|\band\b/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 2 && !/^(?:yes|no)$/i.test(c));

  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    if (!clause) continue;

    // Helper: detect negation ("not", "n't", "never", "without", "non-")
    const hasNegation = /\b(?:not|never|didn't|did\s+not|weren't|were\s+not|wasn't|was\s+not|aren't|are\s+not|isn't|is\s+not|haven't|have\s+not|hasn't|has\s+not|don't|do\s+not|without|non-)\b/i.test(
      clause
    );

    // ------------------------------------------------------------------------
    // CONDITIONAL COUNTS & RATES FIRST (Must run BEFORE generic row_count!)
    // ------------------------------------------------------------------------

    // B. ATTRITION RATE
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
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // B2. CHURN RATE (Bug 3: maps to ChurnRatePct or ChurnedAccounts-based rate)
    if (/\b(churn\s+rate|rate\s+of\s+churn|churn\s+percentage|percentage\s+churn)\b/i.test(clause)) {
      const churnPctCol = allCols.find((c) => /churnrate|churn_rate|churnpct|churn_pct/i.test(cleanToken(c)));
      const churnedAccCol = allCols.find((c) => /churnedaccounts|churned_accounts/i.test(cleanToken(c)));
      const churnFlagCol = allCols.find((c) => cleanToken(c) === 'churn' || cleanToken(c) === 'attrition');
      if (churnPctCol && profile.numericCols.includes(churnPctCol)) {
        addMetric({
          metric: `Average ${churnPctCol}`,
          label: `Average ${churnPctCol}`,
          operation: 'mean',
          column: churnPctCol,
          aggregation: 'mean',
        });
        continue;
      } else if (churnFlagCol) {
        addMetric({
          metric: 'Churn Rate',
          label: 'Churn Rate',
          operation: 'conditional_rate',
          column: churnFlagCol,
          condition: 'Yes',
          aggregation: 'rate',
        });
        continue;
      } else if (churnedAccCol && profile.numericCols.includes(churnedAccCol)) {
        addMetric({
          metric: `Total ${churnedAccCol}`,
          label: `Total ${churnedAccCol}`,
          operation: 'sum',
          column: churnedAccCol,
          aggregation: 'sum',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // C. ADMISSION RATE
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
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // C2. ON-TIME DELIVERY RATE / ON-TIME RATE (Bug 3: maps to OnTime = Yes percentage or Status = On-Time)
    if (/\b(on[- ]?time\s+(?:delivery\s+)?rate|ontime\s+(?:delivery\s+)?rate|delivery\s+rate|rate\s+of\s+on[- ]?time|percentage\s+(?:of\s+shipments\s+)?on[- ]?time)\b/i.test(clause)) {
      const onTimeCol = allCols.find((c) => cleanToken(c) === 'ontime' || cleanToken(c) === 'ontimedelivery');
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      if (onTimeCol) {
        addMetric({
          metric: 'On-Time Delivery Rate',
          label: 'On-Time Delivery Rate',
          operation: 'conditional_rate',
          column: onTimeCol,
          condition: 'Yes',
          aggregation: 'rate',
        });
        continue;
      } else if (statusCol) {
        addMetric({
          metric: 'On-Time Rate',
          label: 'On-Time Rate',
          operation: 'conditional_rate',
          column: statusCol,
          condition: 'On-Time',
          aggregation: 'rate',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // D. DELAY RATE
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
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // E1. ADMITTED / READMITTED PATIENTS (Bug 1, supports negation)
    if (/\b(non[- ]?admitted|unadmitted|admitted|readmitted)\b/i.test(clause)) {
      const isReadmit = /\breadmitted\b/i.test(clause);
      const isNeg = hasNegation || /\b(non[- ]?admitted|unadmitted)\b/i.test(clause);
      const targetCol = isReadmit
        ? resolveColumnName('Readmitted', allCols)
        : resolveColumnName('Patient Admission Flag', allCols) || resolveColumnName('Admission Flag', allCols);
      if (targetCol) {
        const label = isReadmit
          ? isNeg
            ? 'Patients Not Readmitted'
            : 'Readmitted Patients'
          : isNeg
          ? 'Patients Not Admitted'
          : 'Admitted Patients';
        addMetric({
          metric: label,
          label,
          operation: 'conditional_count',
          column: targetCol,
          condition: 'Yes',
          negate: isNeg,
          aggregation: 'count',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // E2. EMPLOYEES WHO LEFT / STAYED (Attrition conditional count, supports negation)
    if (
      /\b(employees?|staff|people|workforce)\b.*\b(left|departed|quit|resigned|churned|exited|leave|stayed|remained|retained)\b/i.test(clause) ||
      /\b(left|departed|quit|resigned|stayed|remained|retained)\s+(?:employees?|staff)\b/i.test(clause)
    ) {
      const attCol = resolveColumnName('Attrition', allCols);
      if (attCol) {
        const isStayVerb = /\b(stayed|remained|retained)\b/i.test(clause);
        const isNeg = isStayVerb ? !hasNegation : hasNegation;
        const label = isNeg ? 'Employees Who Stayed' : 'Employees Who Left';
        addMetric({
          metric: label,
          label,
          operation: 'conditional_count',
          column: attCol,
          condition: 'Yes',
          negate: isNeg,
          aggregation: 'count',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // E3. DELAYED FLIGHTS / SHIPMENTS (supports negation)
    if (
      /\b(delayed\s+(?:flights?|shipments?|orders?)|(?:flights?|shipments?|orders?)\s+(?:were\s+|are\s+|was\s+)?(?:not\s+)?delayed|delayed\s+flight\s+count|late\s+shipments?|shipments?\s+(?:were\s+|are\s+)?(?:not\s+)?late)\b/i.test(clause) &&
      !/\b(average|avg|mean|median|min|minimum|max|maximum|sum|total)\s+/i.test(clause)
    ) {
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      const onTimeCol = allCols.find((c) => cleanToken(c) === 'ontime');
      if (/\bshipments?\b/i.test(clause) && onTimeCol) {
        const isNeg = !hasNegation; // late/delayed shipment means OnTime != Yes
        addMetric({
          metric: isNeg ? 'Late Shipments' : 'On-Time Shipments',
          label: isNeg ? 'Late Shipments' : 'On-Time Shipments',
          operation: 'conditional_count',
          column: onTimeCol,
          condition: 'Yes',
          negate: isNeg,
          aggregation: 'count',
        });
        continue;
      }
      if (statusCol) {
        addMetric({
          metric: hasNegation ? 'Non-Delayed Flights' : 'Delayed Flights',
          label: hasNegation ? 'Non-Delayed Flights' : 'Delayed Flights',
          operation: 'conditional_count',
          column: statusCol,
          condition: 'Delayed',
          negate: hasNegation,
          aggregation: 'count',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // E4. ON-TIME FLIGHTS / SHIPMENTS (supports negation)
    if (
      /\b(on[- ]?time\s+(?:flights?|shipments?|orders?|deliveries)|(?:flights?|shipments?|orders?|deliveries)\s+(?:were\s+|are\s+|was\s+)?(?:not\s+)?on[- ]?time|ontime\s+(?:flights?|shipments?))\b/i.test(clause) &&
      !/\b(average|avg|mean|median|min|minimum|max|maximum|sum|total)\s+/i.test(clause)
    ) {
      const onTimeCol = allCols.find((c) => cleanToken(c) === 'ontime');
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      if (onTimeCol) {
        const label = hasNegation ? 'Shipments Not On-Time' : 'On-Time Shipments';
        addMetric({
          metric: label,
          label,
          operation: 'conditional_count',
          column: onTimeCol,
          condition: 'Yes',
          negate: hasNegation,
          aggregation: 'count',
        });
        continue;
      }
      if (statusCol) {
        const label = hasNegation ? 'Flights Not On-Time' : 'On-Time Flights';
        addMetric({
          metric: label,
          label,
          operation: 'conditional_count',
          column: statusCol,
          condition: 'On-Time',
          negate: hasNegation,
          aggregation: 'count',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // E5. CANCELLED FLIGHTS (supports negation)
    if (
      /\b(cancelled\s+flights?|canceled\s+flights?|flights?\s+(?:were\s+|are\s+|was\s+)?(?:not\s+)?(?:cancelled|canceled))\b/i.test(clause) &&
      !/\b(average|avg|mean|median|min|minimum|max|maximum|sum|total)\s+/i.test(clause)
    ) {
      const statusCol = resolveColumnName('Status', allCols) || resolveColumnName('Flight Status', allCols);
      if (statusCol) {
        const label = hasNegation ? 'Non-Cancelled Flights' : 'Cancelled Flights';
        addMetric({
          metric: label,
          label,
          operation: 'conditional_count',
          column: statusCol,
          condition: 'Cancelled',
          negate: hasNegation,
          aggregation: 'count',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // E6. GENDER CONDITIONAL COUNT ("How many [not] female/male patients/employees?")
    const genderCountMatch = clause.match(
      /\b(?:how\s+many|count\s+(?:of\s+)?|number\s+of\s+)?(?:(?:patients?|employees?|customers?|users?|people|staff|records)\s+(?:are\s+|were\s+)?)?(not\s+)?(female|male)(?:\s+(?:patients?|employees?|customers?|users?|people|staff|records))?\b/i
    );
    if (
      genderCountMatch &&
      !/\b(average|avg|mean|median|min|minimum|max|maximum|sum|total|rate)\b/i.test(clause)
    ) {
      const genderCol =
        resolveColumnName('Gender', allCols) ||
        allCols.find((c) => /gender|sex/i.test(c)) ||
        null;
      if (genderCol) {
        const colProf = profile.columns.find((c) => c.name === genderCol);
        const sampleLower = (colProf?.sampleValues || []).map((v) => String(v).trim().toLowerCase());
        const targetWord = genderCountMatch[2].toLowerCase();
        const canonical =
          targetWord === 'female'
            ? sampleLower.includes('female')
              ? 'Female'
              : sampleLower.includes('f')
              ? 'F'
              : 'Female'
            : sampleLower.includes('male')
            ? 'Male'
            : sampleLower.includes('m')
            ? 'M'
            : 'Male';
        const isNeg = hasNegation || Boolean(genderCountMatch[1]);
        const entityName = /\bpatients?\b/i.test(clause)
          ? 'Patients'
          : /\bemployees?\b/i.test(clause)
          ? 'Employees'
          : 'Records';
        const label = isNeg
          ? `Non-${targetWord === 'female' ? 'Female' : 'Male'} ${entityName}`
          : `${targetWord === 'female' ? 'Female' : 'Male'} ${entityName}`;
        addMetric({
          metric: label,
          label,
          operation: 'conditional_count',
          column: genderCol,
          condition: canonical,
          negate: isNeg,
          aggregation: 'count',
        });
        continue;
      }
      unmappedClauses.push(clause);
      continue;
    }

    // E7. OVER TIME / ATTRITION EXPLICIT YES/NO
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
        continue;
      }
    }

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
        continue;
      }
    }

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
        continue;
      }
    }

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
        continue;
      }
    }

    // GENERIC CATEGORY RATE: "<value> rate" / "percentage of <value>" for any low-cardinality column
    // e.g. "approval rate" -> Claim Status = Approved, "rejection rate" -> Claim Status = Rejected
    {
      const rateMatch =
        clause.match(/\b([a-z][a-z-]{2,})\s+(?:rate|percentage|ratio|share)\b/i) ||
        clause.match(/\b(?:percentage|percent|share|proportion)\s+of\s+(?:\w+\s+){0,3}?(?:that\s+(?:were|are|was|is)\s+|which\s+(?:were|are)\s+)?([a-z][a-z-]{2,})\b/i);
      if (rateMatch) {
        const hit = findCategoryValueMatch(rateMatch[1], profile);
        if (hit) {
          const rw = String(rateMatch[1]);
          const label = `${rw.charAt(0).toUpperCase()}${rw.slice(1).toLowerCase()} Rate`;
          addMetric({
            metric: label,
            label,
            operation: 'conditional_rate',
            column: hit.column,
            condition: hit.value,
            negate: hasNegation,
            aggregation: 'rate',
          });
          continue;
        }
      }
    }

    // GENERIC CONDITIONAL COUNT: "how many claims were approved" -> COUNT(Claim Status = Approved)
    {
      const cleanCount = clause.replace(/[?.!]/g, '').trim();
      const countMatch = cleanCount.match(/^(?:how\s+many|count\s+of|number\s+of|total\s+number\s+of)\s+(.+)$/i);
      if (countMatch) {
        const words = countMatch[1].split(/\s+/).filter((w) => !/^(?:the|all|of|are|were|was|is|have|has|had|been|got|get|that|which|with|not|there)$/i.test(w));
        let hit: { column: string; value: string } | null = null;
        let nounWord = '';
        for (const w of words) {
          const h = findCategoryValueMatch(w, profile);
          if (h && !hit) hit = h;
          else if (!nounWord) nounWord = w;
        }
        if (hit) {
          const noun = nounWord ? nounWord.charAt(0).toUpperCase() + nounWord.slice(1).toLowerCase() : 'Records';
          const label = hasNegation ? `${noun} Not ${hit.value}` : `${hit.value} ${noun}`;
          addMetric({
            metric: label,
            label,
            operation: 'conditional_count',
            column: hit.column,
            condition: hit.value,
            negate: hasNegation,
            aggregation: 'count',
          });
          continue;
        }
        // A filter (e.g. "approved") was already extracted from this clause: plain filtered row count
        if (hasFilters && words.length <= 3) {
          const noun = words[0] ? words[0].charAt(0).toUpperCase() + words[0].slice(1).toLowerCase() : 'Records';
          addMetric({ metric: `Total ${noun}`, label: `Total ${noun}`, operation: 'row_count', column: null, aggregation: 'count' });
          continue;
        }
      }
    }

    // A. UNQUALIFIED TOTAL ROW COUNTS (Only match if NO condition words remain in clause!)
    const clauseNoPunct = clause.replace(/[?.!]/g, '').trim();
    const isUnqualifiedHowMany = (entityRe: string) =>
      new RegExp(
        `^(?:how\\s+many|what\\s+is\\s+the\\s+number\\s+of|count\\s+of|number\\s+of)\\s+(?:all\\s+|total\\s+|the\\s+)?(?:\\d+\\s+)?(?:${entityRe})(?:\\s+(?:are\\s+there|in\\s+total|total|overall|exist))?$`,
        'i'
      ).test(clauseNoPunct);

    if (
      /\b(total\s+employees|employee\s+count|headcount|all\s+\d+\s+employees)\b/i.test(clause) ||
      isUnqualifiedHowMany('employees?|staff|workforce|headcount') ||
      (profile.domain === 'hr' && /\btotal\s+(staff|workforce|employees|headcount)\b/i.test(clause)) ||
      (hasGrouping && /\bmost\s+employees\b/i.test(clause))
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
      /\b(total\s+patients|patient\s+count)\b/i.test(clause) ||
      isUnqualifiedHowMany('patients?') ||
      (profile.domain === 'healthcare' && /\btotal\s+patients\b/i.test(clause)) ||
      (hasGrouping && /\bmost\s+patients\b/i.test(clause))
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
      /\b(total\s+flights|flight\s+count|all\s+\d+\s+flights)\b/i.test(clause) ||
      isUnqualifiedHowMany('flights?') ||
      (profile.domain === 'aviation' && /\btotal\s+flights\b/i.test(clause)) ||
      (hasGrouping && /\bmost\s+flights\b/i.test(clause))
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

    if (
      /\b(total\s+shipments|shipment\s+count)\b/i.test(clause) ||
      isUnqualifiedHowMany('shipments?') ||
      (hasGrouping && /\bmost\s+shipments\b/i.test(clause))
    ) {
      addMetric({
        metric: 'Total Shipments',
        label: 'Total Shipments',
        operation: 'row_count',
        column: null,
        aggregation: 'count',
      });
      continue;
    }

    if (
      /\b(total\s+(?:rows|records|orders|transactions|entries)|(?:row|record|order)\s+count)\b/i.test(clause) ||
      isUnqualifiedHowMany('rows?|records?|orders?|transactions?|items?|entries') ||
      (hasGrouping && /\bmost\s+(?:rows|records|orders|transactions|shipments|items|entries)\b/i.test(clause)) ||
      (hasFilters && /^\s*(?:how\s+many(?:\s+(?:all|the|orders?|records?|rows?|employees?|patients?|flights?|shipments?|items?|transactions?|are|were|have|had|with|that))*|count(?:\s+of)?|number\s+of)\s*$/i.test(clauseNoPunct))
    ) {
      addMetric({
        metric: /\borders?\b/i.test(clause) ? 'Total Orders' : 'Total Records',
        label: /\borders?\b/i.test(clause) ? 'Total Orders' : 'Total Records',
        operation: 'row_count',
        column: null,
        aggregation: 'count',
      });
      continue;
    }

    // F. EXPLICIT AGGREGATIONS ON SPECIFIC COLUMNS
    // Bug 2: Handle "Compare all <Dimension> by <Metric>" before stripping "by ..."
    const compareDimByMetric = clause.match(
      /^(?:compare|show|break\s+down|rank|list)\s+(?:all\s+)?([a-z0-9_\s/&-]+?)\s+by\s+(.+)$/i
    );
    let metricPart: string;
    if (
      compareDimByMetric &&
      (() => {
        const dimRes = resolveColumnName(compareDimByMetric[1].trim(), allCols);
        return Boolean(dimRes && !profile.metricCols.includes(dimRes));
      })()
    ) {
      metricPart = compareDimByMetric[2].replace(/[?.!]/g, ' ').trim();
    } else {
      metricPart = clause
        .replace(/\b(?:broken\s+down\s+by|break\s+down\s+by|breakdown\s+by|grouped\s+by|group\s+by|categorized\s+by|segmented\s+by|for\s+each|across\s+each|per\s+each|using\s+all|across|by|per)\s+[a-z0-9_\s/&-]+/gi, ' ')
        .replace(/\b(?:which|what)\s+[a-z0-9_\s/&-]+?\s+(?:has|have|had|is|are)\s+(?:the\s+)?/gi, ' ')
        .replace(/[?.!]/g, ' ')
        .trim();
    }

    // Fix 4: When grouping is active, ranking adjectives ("highest", "lowest", "most", "least", "top", "largest", "smallest")
    // rank groups by SUM (or AVG if "average" is specified, which matches earlier in aggPatterns!).
    const aggPatterns: Array<{
      op: 'mean' | 'median' | 'min' | 'max' | 'sum' | 'stddev' | 'variance' | 'distinct_count';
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
      {
        op: 'sum',
        agg: 'sum',
        prefix: 'Total',
        regex: /\b(sum|total)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
      },
      {
        op: 'distinct_count',
        agg: 'distinct_count',
        prefix: 'Unique',
        regex: /\b(?:unique|distinct)\s+(?:count\s+of\s+|number\s+of\s+)?([a-z0-9_\s]+)/i,
      },
      hasGrouping
        ? {
            op: 'sum',
            agg: 'sum',
            prefix: 'Total',
            regex: /\b(highest|most|top|largest|best|maximum|max)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
          }
        : {
            op: 'max',
            agg: 'max',
            prefix: 'Maximum',
            regex: /\b(maximum|max|highest|longest|largest)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
          },
      hasGrouping
        ? {
            op: 'sum',
            agg: 'sum',
            prefix: 'Total',
            regex: /\b(lowest|least|bottom|smallest|worst|minimum|min)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
          }
        : {
            op: 'min',
            agg: 'min',
            prefix: 'Minimum',
            regex: /\b(minimum|min|lowest|shortest|smallest)\s+(?:of\s+)?([a-z0-9_\s]+)/i,
          },
    ];

    let matchedPattern = false;
    for (const pat of aggPatterns) {
      const match = metricPart.match(pat.regex);
      const rawTarget = pat.op === 'distinct_count' ? match?.[1] : match?.[2];
      if (match && rawTarget) {
        const potentialCol = rawTarget.trim();
        if (/^(employees|patients|flights|rows|records|orders|staff|people|all)/i.test(potentialCol)) {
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

    // Inverted pattern: "<Column> <Aggregation>" e.g. "Age average", "Monthly Income mean"
    const invertedPatterns = [
      { op: 'mean' as const, agg: 'mean', prefix: 'Average', regex: /\b([a-z0-9_\s]+)\s+(average|mean|avg)\b/i },
      { op: 'median' as const, agg: 'median', prefix: 'Median', regex: /\b([a-z0-9_\s]+)\s+(median)\b/i },
      { op: 'min' as const, agg: 'min', prefix: 'Minimum', regex: /\b([a-z0-9_\s]+)\s+(minimum|min|lowest)\b/i },
      { op: 'max' as const, agg: 'max', prefix: 'Maximum', regex: /\b([a-z0-9_\s]+)\s+(maximum|max|highest)\b/i },
    ];

    let matchedInverted = false;
    for (const inv of invertedPatterns) {
      const match = metricPart.match(inv.regex);
      if (match && match[1]) {
        const resolved = resolveColumnName(match[1].trim(), allCols);
        if (resolved && profile.metricCols.includes(resolved)) {
          const metricLabel = `${inv.prefix} ${resolved}`;
          addMetric({
            metric: metricLabel,
            label: metricLabel,
            operation: inv.op,
            column: resolved,
            aggregation: inv.agg,
          });
          matchedInverted = true;
          break;
        }
      }
    }

    if (matchedInverted) continue;

    // Bare numeric column mention with explicit grouping or multiple clauses? (e.g. "Break down sales by category" -> SUM(Sales))
    const cleanedMetricPart = metricPart
      .replace(/^(?:what\s+is|what\s+are|show\s+me|show|give\s+me|get|find|compare|break\s+down|breakdown|display|list|tell\s+me)\s+(?:the\s+)?/i, '')
      .trim();

    if (cleanedMetricPart) {
      const directMetricCol = resolveColumnName(cleanedMetricPart, profile.metricCols);
      if (directMetricCol && hasGrouping) {
        addMetric({
          metric: `Total ${directMetricCol}`,
          label: `Total ${directMetricCol}`,
          operation: 'sum',
          column: directMetricCol,
          aggregation: 'sum',
        });
        continue;
      }

      // Check if this clause was just grouping / conversational filler, or genuinely unmapped content
      const residualTokens = cleanedMetricPart
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t && !STOPWORDS_AND_SKIP_VALUES.has(t));

      // Filter out words that are pure grouping dimensions already extracted
      const dimTokens = new Set(
        profile.dimensionCols.flatMap((d) => d.toLowerCase().split(/\s+/))
      );
      const nonDimResidual = residualTokens.filter((t) => !dimTokens.has(t));

      if (nonDimResidual.length > 0) {
        // Ignore pure command fillers if we already have metrics from another clause? No:
        // If clause is "break down total flights by airline", "total flights" matched above.
        // If clause is "compare" or "show" alone, residualTokens is empty.
        // If clause has e.g. "weather" or "average bonus" or "customer lifetime value", record as unmapped!
        const isPureConversationalLead = /^(?:compare|break|breakdown|group|grouped|categorized|segmented|analyze|tell|give|please|can|could|would|you)$/i.test(
          nonDimResidual.join(' ')
        );
        if (!isPureConversationalLead) {
          unmappedClauses.push(rawClause);
        }
      }
    }
  }

  // 3. FALLBACK ONLY IF ZERO METRICS FOUND AND ZERO UNMAPPED CLAUSES
  if (metrics.length === 0 && unmappedClauses.length === 0) {
    if (/\b(average|mean|avg)\b/i.test(q)) {
      for (const col of profile.columns.filter((c) => c.type === 'numeric' && !c.isIdentifier)) {
        if (new RegExp(`\\b${escapeRegex(col.name.toLowerCase())}\\b`, 'i').test(q)) {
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

  return { metrics, unmappedClauses };
}

/**
 * Extracts explicitly requested grouping dimensions from user query.
 * NEVER infers an unrequested grouping dimension!
 */
export function extractExplicitDimensions(
  query: string,
  profile: DatasetProfile
): string[] {
  const { dimensions } = extractExplicitDimensionsDetailed(query, profile);
  return dimensions;
}

function extractExplicitDimensionsDetailed(
  query: string,
  profile: DatasetProfile
): { dimensions: string[]; unmappedGrouping: string | null } {
  const q = query.trim().toLowerCase();
  const allCols = profile.columns.map((c) => c.name);
  const foundDimensions: string[] = [];
  let unmappedGrouping: string | null = null;

  const groupingRegexes = [
    /\b(?:broken\s+down\s+by|break\s+down\s+by|breakdown\s+by|grouped\s+by|group\s+by|categorized\s+by|segmented\s+by)\s+([a-z0-9_\s/&-]+)/i,
    /\b(?:compare|show|break\s+down|top\s+(?:\d+\s+)?)\s*(?:all\s+)?([a-z0-9_\s/&-]+)\s+by\b/i,
    /\b(?:which|what)\s+([a-z0-9_\s/&-]+?)\s+(?:has|have|had|is|are)\b/i,
    /\b(?:for\s+each|across\s+each|per\s+each|by\s+each|for\s+every|in\s+each)\s+([a-z0-9_\s/&-]+)/i,
    /\b(?:per|across)\s+([a-z0-9_\s/&-]+)/i,
    /\bby\s+([a-z0-9_\s/&-]+)/i,
  ];

  for (const regex of groupingRegexes) {
    const match = q.match(regex);
    if (match && match[1]) {
      const rawCandidate = match[1]
        .split(/[.,;:?!]|\b(?:where|with|and|using|having|sorted|order|limit|top)\b/i)[0]
        .trim();

      if (rawCandidate) {
        // Ignore time-unit grouping words here (handled by time series)
        if (/^(?:month|months|year|years|day|days|week|weeks|quarter|quarters|date)$/i.test(rawCandidate)) {
          continue;
        }
        // Ignore "which <metric>" like "which is the average sales"
        if (/^(?:the|one|metric|value)$/i.test(rawCandidate)) {
          continue;
        }

        const resolved = resolveColumnName(rawCandidate, allCols);
        if (
          resolved &&
          !profile.identifierCols.includes(resolved) &&
          !foundDimensions.includes(resolved)
        ) {
          const isNumericMetric =
            profile.metricCols.includes(resolved) ||
            /\b(?:average|avg|mean|sum|total|median|min|max|count|rate|percentage|pct|delay|distance|income|salary|cost|revenue|score|sales|profit|discount|quantity)\b/i.test(rawCandidate);

          if (!isNumericMetric) {
            foundDimensions.push(resolved);
            break;
          }
        } else if (!resolved && regex !== groupingRegexes[1]) {
          // Track unmapped explicit grouping (e.g. "Total sales by country" when Country column doesn't exist)
          const isNumericPhrase =
            /\b(?:average|avg|mean|sum|total|median|min|max|count|rate|percentage|pct)\b/i.test(rawCandidate);
          if (!isNumericPhrase && !unmappedGrouping) {
            unmappedGrouping = rawCandidate;
          }
        }
      }
    }
  }

  return { dimensions: foundDimensions, unmappedGrouping };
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
  const qRaw = question.trim();
  const q = qRaw.toLowerCase();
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

  // 2. EXTRACT FILTERS & NUMERIC CONDITIONS FIRST (Fixes 1, 2, 6)
  const { filters, remainingQuery, unmappedErrors } = extractFiltersAndCleanQuery(qRaw, profile);
  const remLower = remainingQuery.toLowerCase();

  if (unmappedErrors.length > 0) {
    return {
      intent: 'unsupported',
      metrics: [],
      dimensions: [],
      filters: [],
      sort: null,
      limit: null,
      unsupportedReason: unmappedErrors.join(' '),
    };
  }

  // 3. CORRELATION QUESTIONS & MULTI-REQUEST CONFLICT DETECTION (Fix 5)
  const hasCorrelation =
    remLower.includes('correlat') ||
    remLower.includes('relationship between') ||
    remLower.includes('association between');

  if (hasCorrelation) {
    // Check if user also requested a separate summary metric or grouping or time series in the same question
    const nonCorrText = remLower
      .replace(
        /(?:what\s+is\s+)?(?:the\s+)?(?:pearson\s+)?(?:correlation|relationship|association)\s+(?:coefficient\s+)?(?:between\s+[a-z0-9_\s]+\s+and\s+[a-z0-9_\s]+)?/gi,
        ' '
      )
      .trim();

    const otherMetricsCheck = extractRequestedMetricsDetailed(nonCorrText, profile);
    const hasTimeSeriesConflict = /\b(monthly|by\s+month|by\s+year|by\s+day|over\s+time|timeline|trend)\b/i.test(nonCorrText);

    if (otherMetricsCheck.metrics.length > 0 || otherMetricsCheck.unmappedClauses.length > 0 || hasTimeSeriesConflict) {
      return {
        intent: 'unsupported',
        metrics: [],
        dimensions: [],
        filters: [],
        sort: null,
        limit: null,
        unsupportedReason:
          'Your question combines correlation analysis with another analytical request. Please ask for the summary metric and the correlation separately so neither part is omitted.',
      };
    }

    // Resolve explicit columns mentioned in correlation between A and B
    const matchedCols: string[] = [];
    const betweenMatch = remLower.match(/(?:between|of)\s+([a-z0-9_\s]+?)\s+and\s+([a-z0-9_\s]+?)(?=[?.!,;]|$)/i);
    if (betweenMatch) {
      const colA = resolveColumnName(betweenMatch[1].trim(), profile.numericCols);
      const colB = resolveColumnName(betweenMatch[2].trim(), profile.numericCols);
      if (!colA || !colB) {
        const missing = [!colA ? betweenMatch[1].trim() : null, !colB ? betweenMatch[2].trim() : null].filter(Boolean);
        return {
          intent: 'unsupported',
          metrics: [],
          dimensions: [],
          filters: [],
          sort: null,
          limit: null,
          unsupportedReason: `Cannot compute correlation because numeric column(s) "${missing.join('", "')}" could not be found. Available numeric columns: ${profile.numericCols.join(', ')}.`,
        };
      }
      matchedCols.push(colA, colB);
    } else {
      for (const col of profile.numericCols) {
        if (new RegExp(`\\b${escapeRegex(col.toLowerCase())}\\b`, 'i').test(remLower)) {
          if (!matchedCols.includes(col)) matchedCols.push(col);
        }
      }
    }

    if (matchedCols.length >= 2) {
      return {
        intent: 'correlation',
        metrics: [],
        dimensions: [],
        correlationPair: { colA: matchedCols[0], colB: matchedCols[1] },
        filters,
        sort: null,
        limit: null,
      };
    }

    if (remLower.includes('age') && (remLower.includes('waittime') || remLower.includes('wait time'))) {
      const ageCol = resolveColumnName('Age', allCols) || resolveColumnName('Patient Age', allCols);
      const waitCol = resolveColumnName('Waittime', allCols) || resolveColumnName('Patient Waittime', allCols);
      if (ageCol && waitCol) {
        return {
          intent: 'correlation',
          metrics: [],
          dimensions: [],
          correlationPair: { colA: ageCol, colB: waitCol },
          filters,
          sort: null,
          limit: null,
        };
      }
    }

    if (remLower.includes('satisfaction') && (remLower.includes('waittime') || remLower.includes('wait time'))) {
      const satCol = resolveColumnName('Satisfaction', allCols) || resolveColumnName('Patient Satisfaction Score', allCols);
      const waitCol = resolveColumnName('Waittime', allCols) || resolveColumnName('Patient Waittime', allCols);
      if (satCol && waitCol) {
        return {
          intent: 'correlation',
          metrics: [],
          dimensions: [],
          correlationPair: { colA: satCol, colB: waitCol },
          filters,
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
        filters,
        sort: null,
        limit: null,
      };
    }
  }

  // 4. CHECK FOR EXPLICITLY MISSING BUSINESS COLUMNS (on remainingQuery AFTER filters were stripped!)
  const missingChecks = [
    { token: 'revenue', name: 'Revenue', cols: ['revenue', 'sales', 'turnover', 'gmv', 'mrr'] },
    { token: 'sales', name: 'Sales', cols: ['sales', 'revenue'] },
    { token: 'profit', name: 'Profit', cols: ['profit', 'margin', 'netincome'] },
    { token: 'salary', name: 'Salary', cols: ['salary', 'compensation', 'monthlyincome'] },
    { token: 'delay', name: 'Delay', cols: ['delay', 'delayminutes'] },
    { token: 'waittime', name: 'Waittime', cols: ['waittime', 'wait time'] },
  ];

  for (const mc of missingChecks) {
    if (new RegExp(`\\b${mc.token}\\b`, 'i').test(remLower)) {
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

  // 5. TIME SERIES / MONTHLY AGGREGATIONS (Fix 3)
  // Mask out actual column names containing time keywords (e.g. "Monthly Income", "Daily Rate", "Over Time")
  // so they do not falsely trigger time-series detection.
  let tsCheckText = remLower;
  for (const col of allCols) {
    const colLower = col.toLowerCase();
    if (/\b(monthly|daily|yearly|weekly|quarterly|over\s*time|overtime)\b/i.test(colLower)) {
      tsCheckText = tsCheckText.replace(new RegExp(`\\b${escapeRegex(colLower)}\\b`, 'gi'), ' ');
    }
  }

  const isTimeSeriesQuery =
    tsCheckText.includes('monthly') ||
    tsCheckText.includes('by month') ||
    tsCheckText.includes('by year') ||
    tsCheckText.includes('yearly') ||
    tsCheckText.includes('by day') ||
    tsCheckText.includes('daily') ||
    tsCheckText.includes('by quarter') ||
    tsCheckText.includes('quarterly') ||
    tsCheckText.includes('by week') ||
    tsCheckText.includes('weekly') ||
    tsCheckText.includes('over time') ||
    tsCheckText.includes('timeline') ||
    tsCheckText.includes('volume over time') ||
    tsCheckText.includes('admissions over time') ||
    (/\btrend\b/i.test(tsCheckText) && profile.dateCols.length > 0);

  if (isTimeSeriesQuery) {
    const dateCol =
      profile.dateCols.find((c) => new RegExp(`\\b${escapeRegex(c.toLowerCase())}\\b`, 'i').test(remLower)) ||
      profile.dateCols[0];

    if (!dateCol) {
      return {
        intent: 'unsupported',
        metrics: [],
        dimensions: [],
        filters: [],
        sort: null,
        limit: null,
        unsupportedReason: `Cannot generate a time series because no date column was found in the dataset. Available columns: ${allCols.join(', ')}.`,
      };
    }

    const timeGrouping =
      remLower.includes('day') || remLower.includes('daily')
        ? 'day'
        : remLower.includes('week') || remLower.includes('weekly')
        ? 'week'
        : remLower.includes('year') || remLower.includes('yearly')
        ? 'year'
        : remLower.includes('quarter') || remLower.includes('quarterly')
        ? 'quarter'
        : 'month';

    // Find metric column by longest match or synonym
    const sortedMetricCols = [...profile.metricCols].sort((a, b) => b.length - a.length);
    let metricCandidate: string | null =
      sortedMetricCols.find((c) => new RegExp(`\\b${escapeRegex(c.toLowerCase())}\\b`, 'i').test(remLower)) || null;

    if (!metricCandidate) {
      // Check individual words / 2-word phrases via resolveColumnName
      const tokens = remLower
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t && !STOPWORDS_AND_SKIP_VALUES.has(t));
      for (const tok of tokens) {
        const resolved = resolveColumnName(tok, profile.metricCols);
        if (resolved) {
          metricCandidate = resolved;
          break;
        }
      }
    }

    // If user asked for a specific metric word that didn't map to any column or volume/count, fail rather than silently counting
    const strippedTimeWords = remLower
      .replace(/\b(show|display|plot|graph|what|is|the|by|month|months|monthly|year|years|yearly|day|days|daily|week|weeks|weekly|quarter|quarters|quarterly|over|time|timeline|trend|trends|total|sum|average|avg|mean|median|min|minimum|max|maximum|count|volume|admissions|orders|flights|patients|employees|records|rows|of)\b/gi, ' ')
      .replace(/[?.!,;]/g, ' ')
      .trim();

    if (!metricCandidate && strippedTimeWords.length > 0) {
      // Ensure strippedTimeWords wasn't just the dateCol name
      const isDateColName = dateCol.toLowerCase() === strippedTimeWords.toLowerCase();
      if (!isDateColName) {
        return {
          intent: 'unsupported',
          metrics: [],
          dimensions: [],
          filters: [],
          sort: null,
          limit: null,
          unsupportedReason: `Could not map "${strippedTimeWords}" in your time-series question to any numeric metric column. Available metrics: ${profile.metricCols.join(', ')}.`,
        };
      }
    }

    let tsMetric: RequestedMetric;
    if (metricCandidate) {
      if (/\b(average|avg|mean)\b/i.test(remLower)) {
        tsMetric = { metric: `Average ${metricCandidate}`, label: `Average ${metricCandidate}`, column: metricCandidate, operation: 'mean', aggregation: 'mean' };
      } else if (/\bmedian\b/i.test(remLower)) {
        tsMetric = { metric: `Median ${metricCandidate}`, label: `Median ${metricCandidate}`, column: metricCandidate, operation: 'median', aggregation: 'median' };
      } else if (/\b(min|minimum|lowest)\b/i.test(remLower)) {
        tsMetric = { metric: `Minimum ${metricCandidate}`, label: `Minimum ${metricCandidate}`, column: metricCandidate, operation: 'min', aggregation: 'min' };
      } else if (/\b(max|maximum|highest)\b/i.test(remLower)) {
        tsMetric = { metric: `Maximum ${metricCandidate}`, label: `Maximum ${metricCandidate}`, column: metricCandidate, operation: 'max', aggregation: 'max' };
      } else if (/\b(total|sum)\b/i.test(remLower)) {
        tsMetric = { metric: `Total ${metricCandidate}`, label: `Total ${metricCandidate}`, column: metricCandidate, operation: 'sum', aggregation: 'sum' };
      } else if (/\b(count|number\s+of|volume)\b/i.test(remLower)) {
        tsMetric = { metric: 'Count', label: 'Count', column: '*', operation: 'row_count', aggregation: 'count' };
      } else if (/\btrend\b/i.test(remLower) && isAdditiveMoneyOrQuantityColumn(metricCandidate)) {
        tsMetric = { metric: `Total ${metricCandidate}`, label: `Total ${metricCandidate}`, column: metricCandidate, operation: 'sum', aggregation: 'sum' };
      } else {
        tsMetric = { metric: `Average ${metricCandidate}`, label: `Average ${metricCandidate}`, column: metricCandidate, operation: 'mean', aggregation: 'mean' };
      }
    } else {
      tsMetric = { metric: 'Count', label: 'Count', column: '*', operation: 'row_count', aggregation: 'count' };
    }

    return {
      intent: 'time_series',
      metrics: [tsMetric],
      dimensions: [dateCol],
      dateColumn: dateCol,
      timeGrouping,
      filters,
      sort: null,
      limit: null,
    };
  }

  // 6. EXTRACT EXPLICIT GROUPING DIMENSIONS (on remainingQuery)
  const { dimensions: explicitDimensions, unmappedGrouping } = extractExplicitDimensionsDetailed(remainingQuery, profile);
  if (unmappedGrouping) {
    return {
      intent: 'unsupported',
      metrics: [],
      dimensions: [],
      filters: [],
      sort: null,
      limit: null,
      unsupportedReason: `Cannot group by "${unmappedGrouping}" because no matching dimension column exists in the dataset. Available dimensions: ${profile.dimensionCols.join(', ')}.`,
    };
  }

  // 7. EXTRACT EXACT USER REQUESTED METRICS (on remainingQuery)
  const { metrics: requestedMetrics, unmappedClauses } = extractRequestedMetricsDetailed(remainingQuery, profile, {
    hasGroupingDimension: explicitDimensions.length > 0,
    hasFilters: filters.length > 0,
  });

  // CORE RULE: Never return a number that ignores part of the user's question!
  if (unmappedClauses.length > 0) {
    return {
      intent: 'unsupported',
      metrics: [],
      dimensions: [],
      groupBy: [],
      filters: [],
      sort: null,
      limit: null,
      unsupportedReason: `Could not map part of your question (${unmappedClauses.map((c) => `"${c}"`).join(', ')}) to columns or operations in this dataset. Available columns: ${allCols.join(', ')}.`,
    };
  }

  let includeMissingAs: string | undefined = undefined;
  if (remLower.includes('missing') || remLower.includes('unknown') || (explicitDimensions[0] && /department/i.test(explicitDimensions[0]))) {
    includeMissingAs = 'Unknown';
  }

  // 8. FOLLOW-UP QUERY HANDLING
  if (explicitDimensions.length > 0 && requestedMetrics.length === 0 && previousPlan && previousPlan.metrics.length > 0) {
    return {
      intent: 'grouped_breakdown',
      dimension: explicitDimensions[0],
      dimensions: explicitDimensions,
      groupBy: explicitDimensions,
      metric: previousPlan.metrics[0]?.column || undefined,
      metrics: previousPlan.metrics,
      aggregation: previousPlan.metrics[0]?.aggregation || 'mean',
      filters: filters.length > 0 ? filters : previousPlan.filters || [],
      sort: null,
      limit: null,
      includeMissingAs,
      followUpContext: true,
    };
  }

  // 9. EXPLICIT GROUP-BY INTENT
  if (explicitDimensions.length > 0) {
    const primaryDim = explicitDimensions[0];

    if (remLower.includes('attrition') && requestedMetrics.length === 0) {
      const attCol = resolveColumnName('Attrition', allCols);
      const sortDir = /\b(lowest|least|bottom|smallest|worst)\b/i.test(remLower)
        ? ('asc' as const)
        : ('desc' as const);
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
        filters,
        includeMissingAs,
        sort: { direction: sortDir },
        limit: null,
      };
    }

    const defaultCountLabel =
      profile.domain === 'aviation'
        ? 'Total Flights'
        : profile.domain === 'healthcare'
        ? 'Total Patients'
        : profile.domain === 'hr'
        ? 'Total Employees'
        : profile.domain === 'logistics'
        ? 'Total Shipments'
        : 'Count';

    const defaultMetric: RequestedMetric = {
      metric: defaultCountLabel,
      label: defaultCountLabel,
      column: '*',
      operation: 'row_count',
      aggregation: 'count',
    };

    // Fix 4: Only limit when an explicit numeric "top N" or "bottom N" is specified;
    // "highest" / "lowest" / "most" / "least" must show ALL groups sorted!
    const topNMatch = remLower.match(/\b(?:top|bottom)\s+(\d+)\b/i);
    const explicitLimit = topNMatch ? parseInt(topNMatch[1], 10) : null;

    const sortDir = /\b(lowest|least|bottom|smallest|worst|min|minimum)\b/i.test(remLower)
      ? ('asc' as const)
      : /\b(highest|most|top|largest|best|max|maximum)\b/i.test(remLower)
      ? ('desc' as const)
      : null;

    return {
      intent: 'grouped_breakdown',
      dimension: primaryDim,
      dimensions: explicitDimensions,
      groupBy: explicitDimensions,
      metric: requestedMetrics[0]?.column || undefined,
      metrics: requestedMetrics.length > 0 ? requestedMetrics : [defaultMetric],
      aggregation: requestedMetrics[0]?.aggregation || 'mean',
      filters,
      includeMissingAs,
      sort: sortDir ? { direction: sortDir } : null,
      limit: explicitLimit,
    };
  }

  // 10. MULTI-METRIC INTENT (with NO grouping)
  if (requestedMetrics.length > 1) {
    return {
      intent: 'metric_calculation',
      metrics: requestedMetrics,
      dimensions: [],
      groupBy: [],
      filters,
      sort: null,
      limit: null,
    };
  }

  // 11. SINGLE METRIC INTENT (with NO grouping)
  if (requestedMetrics.length === 1) {
    return {
      intent: 'metric_calculation',
      metric: requestedMetrics[0].column || undefined,
      metrics: requestedMetrics,
      aggregation: requestedMetrics[0].aggregation,
      dimensions: [],
      groupBy: [],
      filters,
      sort: null,
      limit: null,
    };
  }

  // 12. FALLBACK / UNSUPPORTED
  return {
    intent: 'unsupported',
    metrics: [],
    dimensions: [],
    groupBy: [],
    filters: [],
    sort: null,
    limit: null,
    unsupportedReason: `Cannot calculate this metric because the requested operation or column could not be determined. Available columns: ${allCols.join(', ')}.`,
  };
}
