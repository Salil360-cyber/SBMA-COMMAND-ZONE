import { ColumnSemanticRole, ColumnType, DatasetDomain } from '../types/dataset';
import { isMissing, parseNumericValue } from './dataProfiler';

/**
 * Robust date detection supporting multiple date string patterns:
 * ISO 8601, MM/DD/YYYY, DD/MM/YYYY, YYYY-MM-DD, Month Names, Timestamps, etc.
 */
export function isDateValue(val: any, colNameHint?: string): boolean {
  if (isMissing(val)) return false;

  // 1. Direct JS Date
  if (val instanceof Date) {
    return !isNaN(val.getTime());
  }

  // 2. Numeric timestamps or Excel serial numbers (only if column name implies date)
  if (typeof val === 'number') {
    if (colNameHint) {
      const hint = colNameHint.toLowerCase();
      if (hint.includes('date') || hint.includes('time') || hint.includes('admit') || hint.includes('admission')) {
        // Plausible Excel serial date range (approx 1990 to 2050: 32874 to 55153)
        // or Unix timestamp in ms
        if ((val > 30000 && val < 60000) || (val > 946684800000 && val < 2524608000000)) {
          return true;
        }
      }
    }
    return false;
  }

  if (typeof val !== 'string') return false;
  const str = val.trim();
  if (str.length < 4) return false;

  // If it's a pure number without any date delimiters, do not treat as date string
  if (/^\d+$/.test(str) && str.length < 8) return false;

  // Common date regex patterns
  // Pattern 1: YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD (with optional time)
  if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}([T\s].*)?$/.test(str)) {
    const parsed = Date.parse(str);
    return !isNaN(parsed);
  }

  // Pattern 2: MM/DD/YYYY or DD/MM/YYYY or M/D/YY (with optional time and AM/PM)
  if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}([T\s].*)?$/i.test(str)) {
    // Try native parse
    const parsed = Date.parse(str);
    if (!isNaN(parsed)) return true;

    // Try converting dashes or dots to slashes for Safari/V8 compatibility
    const normalized = str.replace(/[-.]/g, '/');
    const parsedNorm = Date.parse(normalized);
    if (!parsedNorm) return true;

    // Check year and month components
    const parts = str.split(/[-/.\s]/);
    if (parts.length >= 3) {
      const p0 = parseInt(parts[0], 10);
      const p1 = parseInt(parts[1], 10);
      const p2 = parseInt(parts[2], 10);
      if (p0 >= 1 && p0 <= 31 && p1 >= 1 && p1 <= 31 && p2 >= 1900 && p2 <= 2100) {
        return true;
      }
    }
  }

  // Pattern 3: Named months e.g. "15-Jan-2024", "January 15, 2024", "15 Jan 2024"
  if (/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(str)) {
    const parsed = Date.parse(str);
    return !isNaN(parsed);
  }

  // Check column name hint with general date parse
  if (colNameHint) {
    const hint = colNameHint.toLowerCase();
    if (hint.includes('date') || hint.includes('time') || hint.includes('admit') || hint.includes('admission')) {
      const parsed = Date.parse(str);
      if (!isNaN(parsed)) return true;
    }
  }

  return false;
}

/**
 * Standardize any date string into a Date object or null
 */
export function parseDateSafe(val: any): Date | null {
  if (isMissing(val)) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;

  if (typeof val === 'number') {
    // Excel serial date to JS Date
    if (val > 30000 && val < 60000) {
      const epoch = new Date(1899, 11, 30);
      return new Date(epoch.getTime() + val * 86400000);
    }
    // Timestamp
    if (val > 946684800000) {
      return new Date(val);
    }
  }

  if (typeof val === 'string') {
    const str = val.trim();
    const parsed = Date.parse(str);
    if (!isNaN(parsed)) return new Date(parsed);

    // Try normalized
    const normalized = str.replace(/[-.]/g, '/');
    const parsedNorm = Date.parse(normalized);
    if (!isNaN(parsedNorm)) return new Date(parsedNorm);

    // Try DD/MM/YYYY swap to MM/DD/YYYY
    const match = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(.*)$/);
    if (match) {
      const swapped = `${match[2]}/${match[1]}/${match[3]}${match[4] || ''}`;
      const parsedSwapped = Date.parse(swapped);
      if (!isNaN(parsedSwapped)) return new Date(parsedSwapped);
    }
  }

  return null;
}

/**
 * Check if a column represents an identifier (e.g. Patient Id, EmployeeID, FlightID)
 */
export function isIdentifierColumn(name: string, uniqueRatio: number, count: number): boolean {
  const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
  const tokens = cleanName.split(/\s+/);

  // Explicit ID names
  const explicitIdWords = ['id', 'uuid', 'guid', 'mrn', 'ssn', 'patientid', 'flightid', 'employeeid', 'customerid', 'orderid'];
  if (tokens.some(t => explicitIdWords.includes(t)) || explicitIdWords.some(w => cleanName === w)) {
    return true;
  }

  // Name patterns like "patient id", "patient _id", "flight code"
  if (/(\b|_)(id|mrn|uuid|ssn|key|number|code)(\b|_)/i.test(name)) {
    // Avoid columns like "phone number" if low unique, or "satisfaction score number"
    if (cleanName.includes('patient') || cleanName.includes('flight') || cleanName.includes('employee') ||
        cleanName.includes('customer') || cleanName.includes('order') || cleanName.includes('transaction') ||
        cleanName.includes('user') || cleanName.includes('member')) {
      return true;
    }
    if (uniqueRatio > 0.7 && count > 10) {
      return true;
    }
  }

  // Very high cardinality with ID-like pattern
  if (count > 20 && uniqueRatio > 0.90) {
    if (name.toLowerCase().includes('id') || name.toLowerCase().includes('code') || name.toLowerCase().includes('key')) {
      return true;
    }
  }

  return false;
}

/**
 * Classify a column into semantic role
 */
export function classifyColumnSemanticRole(
  name: string,
  type: ColumnType,
  uniqueCount: number,
  totalCount: number,
  sampleValues: any[]
): { role: ColumnSemanticRole; isIdentifier: boolean } {
  const uniqueRatio = totalCount > 0 ? uniqueCount / totalCount : 0;
  const cleanName = name.toLowerCase();

  // 1. Identifier Check
  if (isIdentifierColumn(name, uniqueRatio, totalCount)) {
    return { role: 'identifier', isIdentifier: true };
  }

  // 2. Date / Datetime Check
  if (type === 'date') {
    // Check if sample values contain time component
    const hasTime = sampleValues.some(v => typeof v === 'string' && (v.includes(':') || v.includes('T')));
    return { role: hasTime ? 'datetime' : 'date', isIdentifier: false };
  }

  // 3. Boolean Check
  if (type === 'boolean') {
    return { role: 'boolean', isIdentifier: false };
  }

  // 4. Geographic Check
  if (/(\b|_)(country|state|city|postal|zip|zipcode|lat|lon|latitude|longitude|region|continent)(\b|_)/i.test(cleanName)) {
    return { role: 'geographic', isIdentifier: false };
  }

  // 5. Numeric Metric Check
  if (type === 'numeric') {
    // Exclude zip codes, years, or IDs that parsed as numbers
    if (cleanName === 'year' || cleanName === 'yr') {
      return { role: 'dimension', isIdentifier: false };
    }
    return { role: 'metric', isIdentifier: false };
  }

  // 6. Text vs Categorical Dimension
  if (type === 'categorical') {
    // Binary flags (e.g. "Patient Admission Flag", "OverTime", "Status")
    if (uniqueCount <= 3 && totalCount >= 5) {
      return { role: 'boolean', isIdentifier: false };
    }

    // High uniqueness text like First Name, Last Name, Description, Address
    if (uniqueRatio > 0.4 && totalCount > 50) {
      if (cleanName.includes('name') || cleanName.includes('initial') || cleanName.includes('desc') || cleanName.includes('address')) {
        return { role: 'text', isIdentifier: false };
      }
    }

    return { role: 'dimension', isIdentifier: false };
  }

  return { role: 'unknown', isIdentifier: false };
}

/**
 * Infer the dataset domain from column names
 */
export function detectDatasetDomain(columnNames: string[]): DatasetDomain {
  const joined = columnNames.map(c => c.toLowerCase()).join(' ');

  // Healthcare
  if (
    joined.includes('patient') ||
    joined.includes('admission') ||
    joined.includes('hospital') ||
    joined.includes('clinical') ||
    joined.includes('waittime') ||
    joined.includes('wait time') ||
    joined.includes('doctor') ||
    joined.includes('treatment') ||
    joined.includes('readmitted') ||
    joined.includes('systolic')
  ) {
    return 'healthcare';
  }

  // Logistics / Supply Chain (checked before Aviation so CustomsDelayDays doesn't misclassify as aviation)
  if (
    joined.includes('shipment') ||
    joined.includes('carrier') ||
    joined.includes('cargo') ||
    joined.includes('freight') ||
    joined.includes('transit') ||
    joined.includes('port')
  ) {
    return 'logistics';
  }

  // Aviation
  if (
    joined.includes('flight') ||
    joined.includes('airline') ||
    joined.includes('airport') ||
    joined.includes('passenger') ||
    joined.includes('route')
  ) {
    return 'aviation';
  }

  // HR
  if (
    joined.includes('employee') ||
    joined.includes('attrition') ||
    joined.includes('salary') ||
    joined.includes('jobtitle') ||
    joined.includes('workforce') ||
    joined.includes('overtime')
  ) {
    return 'hr';
  }

  // E-commerce / Retail
  if (
    joined.includes('product') ||
    joined.includes('sales') ||
    joined.includes('profit') ||
    joined.includes('discount') ||
    joined.includes('order') ||
    joined.includes('revenue') ||
    joined.includes('customer')
  ) {
    return 'ecommerce';
  }

  // Finance / SaaS
  if (
    joined.includes('mrr') ||
    joined.includes('arr') ||
    joined.includes('churn') ||
    joined.includes('cac') ||
    joined.includes('ltv') ||
    joined.includes('subscription')
  ) {
    return 'finance';
  }

  return 'general';
}
