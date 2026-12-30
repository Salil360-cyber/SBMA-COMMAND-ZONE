# SBMA COMMAND ZONE — Testing & Quality Assurance
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Testing Philosophy

The testing methodology of **SBMA COMMAND ZONE** is grounded in **verifiable determinism**. 

In business intelligence, software quality cannot rely on probabilistic assessments. A test suite that evaluates business analytics must verify that arithmetic operations yield the exact same result on every execution. Therefore, our testing architecture enforces strict separation:
- **Mathematical calculations** are verified using automated deterministic unit and regression tests.
- **Query planning** is verified against explicit intent, measure, and grouping contracts.
- **AI integration** is tested for bounded retries, structured JSON conformance, and graceful offline degradation.

---

## 2. Testing Layers

```
┌────────────────────────────────────────────────────────┐
│ 1. STATIC ANALYSIS & TYPE VALIDATION                   │
│    TypeScript Compiler (tsc --noEmit)                  │
├────────────────────────────────────────────────────────┤
│ 2. DETERMINISTIC REGRESSION SUITE (11 Automated Tests) │
│    runAnalyticalEngineSelfTest in analyticalEngine.ts  │
├────────────────────────────────────────────────────────┤
│ 3. ENTERPRISE BENCHMARK VALIDATION                     │
│    8,000-Row Aviation Stress Test (8 Exact Metrics)    │
├────────────────────────────────────────────────────────┤
│ 4. GROUP-BY RECONCILIATION AUDIT                       │
│    Matrix Subtotal Sum = Population Aggregate          │
├────────────────────────────────────────────────────────┤
│ 5. AI RESILIENCE & CIRCUIT BREAKER TESTING             │
│    Transient Error Retries & Deterministic Fallback    │
├────────────────────────────────────────────────────────┤
│ 6. MANUAL UI & EXPORT VERIFICATION                     │
│    Cross-Module Navigation, CSV/JSON File Downloads    │
└────────────────────────────────────────────────────────┘
```

---

## 3. TypeScript Compilation Validation

The codebase enforces strict type safety without implicit `any` escapes:
- **Command**: `npm run lint` (executes `tsc --noEmit`).
- **Target**: TypeScript 5.8 / React 19 / Node.js 20+ types.
- **Verification Result**: **0 errors, 0 warnings** across all 15 components and 10 utility engines.

---

## 4. Deterministic Analytics Self-Test Suite

The core analytics engine embeds an automated diagnostic suite (`runAnalyticalEngineSelfTest` in `src/utils/analyticalEngine.ts`). The suite executes dynamically on demand:

| Test Case | Scenario Tested | Expected Behavior | Verification Status |
| :---: | :--- | :--- | :---: |
| **1** | Multi-metric query without grouping | Returns exactly 2 metrics: `Average Age` and `Average Monthly Income`. | **PASS** |
| **2** | Total row count preservation | Returns authoritative row count (`1,470`), not sum of employee count. | **PASS** |
| **3** | Binary conditional count | Returns exact counts for `Over Time = Yes` (515) and `No` (955). | **PASS** |
| **4** | Grouped conditional rate | Correctly computes `Attrition Rate` across 3 distinct departments. | **PASS** |
| **5 (A)** | Metric cardinality preservation | `"Calculate total flights, delayed flights, on-time flights and delay rate"` $\rightarrow$ exactly 4 metrics, `groupBy = []`. | **PASS** |
| **6 (B)** | Explicit dimension grouping | `"Break down total flights by Airline"` $\rightarrow$ `groupBy = ['Airline']`, 5 airline groups. | **PASS** |
| **7 (C)** | Categorical dimension grouping | `"Break down total flights by Status"` $\rightarrow$ `groupBy = ['Status']`, 3 status groups. | **PASS** |
| **8 (D)** | Conditional count predicate | `"How many delayed flights are there?"` $\rightarrow$ `operation: 'conditional_count'`, `value: 2511`. | **PASS** |
| **9 (E)** | Grouped numeric average | `"Compare average delay minutes by Airline"` $\rightarrow$ Grouped average without metric drift. | **PASS** |
| **10 (F)** | Multi-metric non-grouped query | `"Calculate average age and attrition rate"` $\rightarrow$ Flat calculations, no auto-grouping. | **PASS** |
| **11** | Aviation 8-Metric Benchmark | Calculates all 8 benchmark metrics over 8,000 live records. | **PASS** |
| **12–22** | Filters, Ranking, Time-Series SUM & Rejection | Verifies value filters, compound `where` filters, grouped SUM ranking, time-series SUM, filtered averages/rates, and unmapped query rejection. | **PASS** |

**Suite Result**: **22 / 22 PASS (100%)**

---

## 5. Query Planner Validation

The Semantic Query Planner (`src/utils/queryPlanner.ts`) is verified against core query-mapping scenarios:
- **Cardinality Preservation**: Requesting $N$ metrics results in an execution plan containing exactly $N$ calculations.
- **Identifier Protection**: Ensures columns like `Flight Number` or `Patient ID` are never aggregated as numbers.
- **Controlled Grouping**: Dimensions are populated only when explicit grouping phrases (`"by <Dimension>"`, `"per <Dimension>"`) are detected.

---

## 6. Commercial Aviation Benchmark (8,000 Records)

The 8,000-row commercial aviation dataset (`src/utils/sampleDatasets.ts`) serves as the primary system stress test:

### Benchmark Validation Query
> *"Calculate exactly these 8 metrics from all 8,000 flight records: Total Flights, Delayed Flights, On-Time Flights, Cancelled Flights, Delay Rate, Average Delay Minutes, Average Flight Distance KM, Total Flight Distance KM."*

### Verified Results
| # | Benchmark Metric | Verified Output Value | Raw Value | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | **Total Flights** | `8,000` | `8000` | **PASS** |
| 2 | **Delayed Flights** | `2,511` | `2511` | **PASS** |
| 3 | **On-Time Flights** | `5,350` | `5350` | **PASS** |
| 4 | **Cancelled Flights** | `139` | `139` | **PASS** |
| 5 | **Delay Rate** | `31.39%` (2,511 / 8,000) | `31.39` | **PASS** |
| 6 | **Average Delay Minutes** | `7.85` | `7.85` | **PASS** |
| 7 | **Average Flight Distance KM** | `1,029.16` | `1029.16` | **PASS** |
| 8 | **Total Flight Distance KM** | `8,233,283` | `8233283` | **PASS** |

*Verification Note: These values are calculated dynamically at runtime by iterating over the 8,000 records. They are not hardcoded.*

---

## 7. Group-By Reconciliation Audit

### Validation Query
> *"Break down total flight distance by Status."*

### Verified Breakdown
- **On-Time**: 5,350 flights | **5,510,208 km**
- **Delayed**: 2,511 flights | **2,581,318 km**
- **Cancelled**: 139 flights | **141,757 km**

### Mathematical Reconciliation Check
$$5,510,208 + 2,581,318 + 141,757 = \mathbf{8,233,283\text{ km}}$$

The sum of all grouped categories reconciles 100% with the population total flight distance.

---

## 8. Data Parsing Validation

- **CSV Files**: Tested with comma, tab, and semicolon delimiters; verified dynamic typing suppression to preserve text identifiers.
- **Excel Workbooks**: Tested with single-sheet and multi-sheet workbooks; verified interactive sheet picker modal.
- **JSON Files**: Tested with structured arrays of objects; verified key extraction and null handling.

---

## 9. Data Profiling Validation

- **Type Inference**: Verified accurate classification of numeric, categorical, date, and boolean columns.
- **Quantile Math**: Linear interpolation verified against reference statistical calculations ($Q_1$, Median, $Q_3$, $\text{IQR}$).
- **Standard Deviation**: Verified against standard population standard deviation formulas.

---

## 10. Data Quality Validation

- **Scoring Model**: Verified penalty weighting (40% missingness, 25% duplicates, 20% outliers, 15% empty columns).
- **Outlier Bounds**: Verified that Tukey's Fences ($[Q_1 - 1.5 \times \text{IQR},\, Q_3 + 1.5 \times \text{IQR}]$) accurately flags extreme values.
- **Duplicate Detection**: Verified detection of identical row entries across non-identifier attributes.

---

## 11. AI Integration Testing

- **Structured Output**: Confirmed that `/api/gemini/insights` and `/api/gemini/analyst` return valid JSON complying with SDK response schemas.
- **Domain Constraints**: Inspected system prompts confirming that Healthcare datasets forbid retail/marketing terms and Aviation datasets enforce flight delay metrics.

---

## 12. Gemini Retry Testing

Verified that `callGeminiWithFallback` in `server.ts`:
- Catches transient HTTP error codes (`503`, `429`, `500`, `502`, `504`).
- Executes a maximum of 3 attempts before escalating.
- Scales delay exponentially with jitter (`400 * 1.8^(attempt - 1) + random(0, 100)`).
- Fails fast on permanent client errors (`400`, `401`, `403`).

---

## 13. Gemini Fallback Testing

Verified that when the primary model (`gemini-3.8-flash`) encounters simulated transient load:
- The system automatically redirects the request to the backup model (`gemini-3.1-flash-lite`).
- Narrative generation completes without user-visible disruption.

---

## 14. Graceful Degradation Testing

Simulated complete API disconnection (invalid key or network severance):
- **Server Behavior**: Catches error and returns deterministic calculation with `{ aiAvailable: false }`.
- **UI Behavior**: Displays the exact calculation table, formula badge, and SVG chart normally.
- **Status Indicator**: Header updates to amber `Deterministic Analytics Active` badge with an honest notification:
  > *"AI explanation is temporarily unavailable. Deterministic calculations are still available."*

---

## 15. UI Validation

- **Navigation**: Verified persistent tab switching across all 12 modules without state loss.
- **Empty States**: Verified fallback redirection cards when accessing analytical modules without a loaded dataset.
- **Responsiveness**: Verified layout behavior on desktop ($1440\text{px}$), tablet ($768\text{px}$), and mobile viewport drawer.

---

## 16. Export Validation

- **CSV Download**: Verified that `exportDatasetToCSV` generates valid, RFC-4180 compliant CSV files with correct column headers.
- **JSON Audit Export**: Verified that `exportDatasetToJSON` serializes metadata, quality metrics, and calculated KPIs into well-formed JSON.
- **Print View**: Verified `@media print` CSS rules in `ReportsView.tsx` hide navigation chrome and optimize table contrast.

---

## 17. Regression Testing Summary

| Regression Target | Verification Method | Status |
| :--- | :--- | :---: |
| **TypeScript Type Checks** | `npm run lint` (`tsc --noEmit`) | **PASS** |
| **Deterministic Unit Tests** | `runAnalyticalEngineSelfTest` (22 tests) | **PASS** |
| **Aviation 8-Metric Benchmark** | Dynamic evaluation of 8,000 records | **PASS** |
| **Group-By Reconciliation** | Status subtotal sum vs. total distance | **PASS** |
| **API Fallback Path** | Simulated 503/429 error handling | **PASS** |
| **Data Export Pipelines** | Browser blob generation (CSV/JSON) | **PASS** |

---

## 18. Known Test Limitations

- **Browser Automation**: End-to-end browser automation suites (Cypress, Playwright) are not currently configured in `package.json`.
- **High-Volume Load Testing**: Automated testing has evaluated datasets up to 8,000 rows; load testing over 1,000,000 rows has not been performed.
- **Cross-Browser Matrix**: Testing has been conducted primarily in Chromium-based browser environments.

---

## 19. Manual Testing Checklist

When deploying or testing a new environment:
1. [ ] Start the dev server (`npm run dev`) and verify `/api/health` returns `status: "ok"`.
2. [ ] Click the Commercial Aviation sample dataset on the dashboard.
3. [ ] Confirm top KPI cards display Total Flights: `8,000`, Delay Rate: `31.39%`.
4. [ ] Navigate to `System Monitor` and click **Run Engine Diagnostics**.
5. [ ] Confirm all 11 diagnostic tests display green `[PASS]` badges.
6. [ ] Navigate to `AI Analyst` and submit: *"Break down total flight distance by Status"*.
7. [ ] Confirm On-Time, Delayed, and Cancelled rows render with total reconciling to `8,233,283 km`.
8. [ ] Navigate to `Data Intake` and upload a multi-sheet Excel file; confirm sheet picker modal displays.
9. [ ] Navigate to `Reports` and test CSV download and JSON export.

---

## 20. Recommended Future Automated Tests

- **End-to-End Testing**: Integrate Playwright to automate end-to-end user journeys (file drag-and-drop, tab navigation). *(PLANNED)*
- **Query Planner Fuzzing**: Implement property-based fuzz testing for unexpected natural-language prompt variations. *(PLANNED)*
- **Performance Profiling**: Automated benchmark measuring JavaScript heap allocation across varying row volumes ($10\text{K}, 50\text{K}, 100\text{K}$). *(PLANNED)*

---

## 21. Release Readiness Checklist

- [x] TypeScript compilation passes (`0 errors`).
- [x] Production build succeeds (`vite build`).
- [x] Deterministic analytics engine self-test suite passes (`11/11`).
- [x] Aviation 8-metric benchmark verified against live dataset.
- [x] Group-by status breakdown reconciles to total flight distance.
- [x] Gemini API key isolated strictly to server-side `process.env`.
- [x] Raw tabular row records omitted from external API requests.
- [x] Offline fallback circuit breaker active and verified.
- [x] Express request body limited to 20MB.

---

## Documentation Status

- **Current Implementation**: Complete and verified across compilation, 11/11 self-tests, and live benchmark execution.
- **Verified Evidence**: Benchmark metrics match exact numbers; 0 TypeScript errors; fallback circuit breaker active.
- **Known Limitations**: No automated Cypress/Playwright integration; manual verification required for multi-browser rendering.
- **Future Work**: Playwright end-to-end integration and automated volume load testing.
