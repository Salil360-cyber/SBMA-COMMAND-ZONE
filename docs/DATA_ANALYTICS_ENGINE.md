# SBMA COMMAND ZONE — Deterministic Analytics Engine
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Engine Philosophy

The deterministic analytics engine (`src/utils/analyticalEngine.ts`) is the computational core of SBMA COMMAND ZONE. 

The engine was architected around a non-negotiable principle: **exact numerical calculations must be computed deterministically by verified software algorithms, never by stochastic language models.** While generative models excel at contextual explanation, language translation, and strategic interpretation, they do not possess execution logic for exact mathematics. Entrusting business metrics to probabilistic token generation introduces unacceptable variance and hallucination risks.

In SBMA COMMAND ZONE, every metric, count, average, median, quartile, and outlier is calculated directly from the in-memory canonical dataset using pure TypeScript.

---

## 2. Engine Architecture

The analytics engine processes data through an eight-stage execution pipeline:

```
Canonical In-Memory Dataset (Array of Record<string, any>)
               │
               ▼
Structured Query Plan (from queryPlanner.ts)
               │
               ▼
Schema Validation & Type Verification (validateQueryPlan)
               │
               ▼
Row Filtering & Predicate Evaluation
               │
               ▼
Dimensional Partitioning (if dimensions exist)
               │
               ▼
Mathematical Aggregations & Distribution Calculations
               │
               ▼
Result Formatting, Rounding & Formula Generation
               │
               ▼
Validated Analytical Output (QueryExecutionResult)
```

1. **Input Intake**: Receives normalized tabular rows and the active `DatasetProfile`.
2. **Plan Validation**: Verifies that requested columns and metric types exist and are mathematically valid.
3. **Filter Pipeline**: Evaluates filter conditions, pruning non-matching rows.
4. **Partitioning**: If a grouping dimension is specified, splits rows into partition buckets.
5. **Aggregation**: Applies arithmetic operations over active records.
6. **Output Structuring**: Constructs structured tables, calculation audit records, and SVG chart data points.

---

## 3. Data Representation

The engine operates on standardized in-memory data structures:

- **Record Structure**: Represented as `Array<Record<string, any>>` where each element is an object mapping column names to cell values.
- **Null & Missing Handling**: Missing values are identified via `isMissing(val)`, which flags `null`, `undefined`, empty strings (`""`), whitespace-only strings, and literal string tokens (`"null"`, `"undefined"`, `"n/a"`, `"nan"`).
- **Numeric Conversion**: Implemented via `parseNumericValue(val)`. Strips currency symbols (`$`, `€`, `£`), commas, percent signs, and whitespace before evaluating `Number(cleaned)`. If parsing fails, returns `null`.
- **Categorical Handling**: String values are normalized using case-insensitive trimming. Missing entries in grouping dimensions default to a configurable placeholder (default: `"Unknown"`).
- **Date Handling**: Evaluated via `parseDateSafe(val)`. Standardizes dates across ISO strings, standard date formats, and timestamps using native JavaScript `Date` instances.

---

## 4. Aggregation Operations

The engine defines standardized normalization for all aggregation keywords (`normalizeAggregation`):

### 1. Row Count (`row_count` / `COUNT(*)`)
- **Purpose**: Authoritative entity/row count of the dataset or active partition.
- **Input**: Complete record set or active group.
- **Output**: Integer.
- **Logic**: Evaluates `rows.length`. Does not sum an existing "count" column.
- **Null Handling**: Counts all records regardless of individual field nullness.
- **Formula**: `COUNT(*)`

### 2. Conditional Count (`conditional_count`)
- **Purpose**: Counts records satisfying a specific categorical or boolean state.
- **Input**: Target column and target condition value (e.g., column `Status`, condition `'Delayed'`).
- **Output**: Integer count of matching records.
- **Logic**: Iterates over records; increments when normalized string or boolean matches condition.
- **Null Handling**: Null or missing values are skipped.
- **Formula**: `COUNT(column = condition)`

### 3. Conditional Rate (`conditional_rate` / `RATE`)
- **Purpose**: Computes the percentage of records matching a condition against all non-null records in that column.
- **Input**: Target column and condition (e.g., `Attrition` = `'Yes'`).
- **Output**: Percentage rounded to 2 decimal places, along with numerator and denominator counts.
- **Logic**: $\text{Rate} = \frac{\text{Matching Records}}{\text{Valid Records}} \times 100$
- **Null Handling**: Records with missing values in the target column are excluded from the denominator.
- **Formula**: `COUNT(col = condition) / COUNT(valid col) * 100`

### 4. Arithmetic Sum (`SUM`)
- **Purpose**: Computes the numerical sum of a metric column.
- **Input**: Numeric column.
- **Output**: Accumulated float/integer.
- **Logic**: $\sum_{i=1}^{n} x_i$ for all parsed numeric values.
- **Null Handling**: Non-numeric and missing cells are omitted from the sum.
- **Formula**: `SUM(column)`

### 5. Arithmetic Average (`AVG` / `mean`)
- **Purpose**: Computes the central arithmetic mean.
- **Input**: Numeric column.
- **Output**: Float rounded to 2 decimal places.
- **Logic**: $\frac{\sum x_i}{n_{\text{valid}}}$
- **Null Handling**: Denominator reflects only valid numeric entries.
- **Formula**: `SUM(column) / COUNT(valid column)`

### 6. Median (`MEDIAN`)
- **Purpose**: Computes the 50th percentile order statistic.
- **Input**: Numeric column.
- **Output**: Float or integer.
- **Logic**: Sorts valid numeric array ascending; interpolates middle value for even lengths.
- **Null Handling**: Nulls excluded prior to sorting.
- **Formula**: `MEDIAN(column)`

### 7. Minimum & Maximum (`MIN`, `MAX`)
- **Purpose**: Identifies boundary extremes.
- **Input**: Numeric column.
- **Output**: Lowest or highest valid numeric value.
- **Formula**: `MIN(column)`, `MAX(column)`

---

## 5. Group-By Engine

The group-by engine operates strictly when explicit dimensions are supplied in the query plan:

1. **Partitioning**: Iterates over rows, populating a `Map<string, Record<string, any>[]>` keyed by the dimension string. Missing values map to `"Unknown"`.
2. **Subtotal Evaluation**: For each partition bucket, applies the requested metrics (e.g., row count, sum, average, rate).
3. **Reconciliation Guarantee**: Subtotals across all groups sum exactly to the global population aggregate.

### Group-By Validation Example
**Query**: *"Break down total flight distance by Status."*
- **Grouping Dimension**: `Status`
- **Target Measure**: `Flight Distance KM` (Aggregation: `SUM`)
- **Calculated Results**:
  - `On-Time`: 5,350 flights | **5,510,208 km**
  - `Delayed`: 2,511 flights | **2,581,318 km**
  - `Cancelled`: 139 flights | **141,757 km**
- **Reconciliation**:
  $$5,510,208 + 2,581,318 + 141,757 = \mathbf{8,233,283\text{ km}}$$
  *(Reconciles 100% with global Total Flight Distance).*

---

## 6. Filtering & Predicate Evaluation

The engine supports multi-predicate filtering prior to aggregation:
- **Categorical Equality**: `col = value` (case-insensitive normalized matching).
- **Numeric Comparisons**: Greater than (`>`), less than (`<`), greater-or-equal (`>=`), less-or-equal (`<=`).
- **Missing Value Filtering**: Filtering for explicit missing or non-missing entries (`is null`, `is not null`).
- **Chain Evaluation**: Filters are joined with logical `AND` semantics.

---

## 7. Sorting

Result tables and grouped distributions support automated and user-defined sorting:
- **Categorical / Dimension Sorting**: Natural alphanumeric ordering (`a.localeCompare(b)`).
- **Measure-Based Sorting**: Numerical descending sort (highest volume or total at top).
- **Quantile Sorting**: Ascending numeric sorting required for median and quartile evaluation.

---

## 8. Date-Based Aggregation

The engine detects date columns and aggregates time series using calendar buckets:
- **Temporal Extraction**: Uses `parseDateSafe` to extract year, month, day.
- **Monthly Aggregation**: Buckets rows by `YYYY-MM` (`TO_CHAR(dateCol, 'YYYY-MM')`).
- **Time-Series Metrics**: Aggregates metric sums, monthly averages, or monthly record volumes.
- **Output Mapping**: Automatically generates chronologically sorted table rows and SVG area chart data points.

---

## 9. Statistical Analysis & Quantiles

Descriptive statistical calculations are implemented in `src/utils/dataProfiler.ts`:

- **Quartile Algorithm**: Computes percentiles using linear interpolation over sorted arrays:
  $$\text{Index} = p \times (n - 1)$$
  - First Quartile ($Q_1$): $p = 0.25$
  - Second Quartile / Median: $p = 0.50$
  - Third Quartile ($Q_3$): $p = 0.75$
- **Interquartile Range**: $\text{IQR} = Q_3 - Q_1$
- **Standard Deviation ($\sigma$)**:
  $$\sigma = \sqrt{\frac{1}{n} \sum_{i=1}^{n} (x_i - \bar{x})^2}$$

---

## 10. Missing Data Treatment

- In sums and averages, missing values are excluded; the denominator represents non-null cells.
- In completeness metrics, missing values are counted to determine column missing percentages:
  $$\text{Missing Pct} = \frac{\text{Missing Count}}{\text{Total Rows}} \times 100$$
- In group-by breakdowns, records with null dimensions are assigned to the `"Unknown"` bucket rather than silently dropped.

---

## 11. Outlier Detection Engine

The engine identifies numerical anomalies using John Tukey's Fences method:
- **Lower Threshold**: $T_{\text{lower}} = Q_1 - 1.5 \times \text{IQR}$
- **Upper Threshold**: $T_{\text{upper}} = Q_3 + 1.5 \times \text{IQR}$
- **Outlier Flagging**: Any value $x < T_{\text{lower}}$ or $x > T_{\text{upper}}$ is counted as a statistical outlier. Outlier counts are aggregated into column profiles and factor into the overall Data Quality Score.

---

## 12. Pearson Correlation ($r$)

Bivariate correlation is evaluated directly over paired numerical observations:

$$r = \frac{\sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})}{\sqrt{\sum_{i=1}^{n} (x_i - \bar{x})^2 \sum_{i=1}^{n} (y_i - \bar{y})^2}}$$

### Null Exclusion & Strength Thresholds
- **Pairwise Exclusion**: Any record where either column $A$ or column $B$ is null is excluded.
- **Minimum Threshold**: Requires at least 3 valid pairs to compute correlation.
- **Strength Categorization**:
  - $|r| \ge 0.7$: **Strong**
  - $0.4 \le |r| < 0.7$: **Moderate**
  - $0.2 \le |r| < 0.4$: **Weak**
  - $|r| < 0.2$: **Negligible**
- **Direction**: $r > 0$ positive, $r < 0$ inverse (negative).

---

## 13. Numeric Precision & Rounding Rules

To ensure visual clarity and consistency across reports:
- **Rates and Percentages**: Rounded to two decimal places (`toFixed(2)`), e.g., `31.39%`.
- **Averages / Means**: Rounded to two decimal places, e.g., `7.85`.
- **Large Totals and Counts**: Formatted with standard comma thousand-separators, e.g., `8,233,283`.
- **Raw Numerical Preservation**: The internal `CalculationItem.value` retains the unrounded numeric float for subsequent programmatic verification.

---

## 14. Deterministic Self-Test Suite

The engine includes an automated diagnostic test suite (`runAnalyticalEngineSelfTest`):

- **Suite Execution**: Executable directly from `SystemMonitorView.tsx` or via command-line script.
- **Total Tests**: Exactly 22 regression test cases.
- **Coverage Areas**:
  1. *Regression 1*: Exact 2-metric preservation (Average Age and Monthly Income).
  2. *Regression 2*: Total rows preservation for total employee counts.
  3. *Regression 3*: Binary conditional counts (Overtime Yes vs. No).
  4. *Regression 4*: Grouped conditional rates across multiple departments.
  5. *Test A*: Multi-metric summary without grouping injection (`groupBy = []`).
  6. *Test B*: Categorical group-by over Airlines.
  7. *Test C*: Categorical group-by over Status.
  8. *Test D*: Conditional count predicate evaluation (`Status = 'Delayed'`).
  9. *Test E*: Grouped numerical averages by Airline.
  10. *Test F*: Non-grouped multi-metric queries.
  11. *Aviation Benchmark*: 8-metric regression over 8,000 live records.
  12. *Tests 12–22*: Value filters, compound `where` filters, grouped SUM ranking, time-series SUM aggregation, filtered rates, and unmapped-query rejection.

**Current Status**: **22 / 22 PASS**

---

## 15. Commercial Aviation Benchmark (8,000 Records)

Validated against the 8,000-row commercial flight operations dataset:

| Benchmark Metric | Calculated Value | Raw Value | Status |
| :--- | :--- | :--- | :---: |
| **Total Flights** | `8,000` | `8000` | **PASS** |
| **Delayed Flights** | `2,511` | `2511` | **PASS** |
| **On-Time Flights** | `5,350` | `5350` | **PASS** |
| **Cancelled Flights** | `139` | `139` | **PASS** |
| **Delay Rate** | `31.39%` | `31.39` | **PASS** |
| **Average Delay Minutes** | `7.85` | `7.85` | **PASS** |
| **Average Flight Distance KM** | `1,029.16` | `1029.16` | **PASS** |
| **Total Flight Distance KM** | `8,233,283` | `8233283` | **PASS** |

*Verification Note: These values are computed dynamically from the dataset in memory during validation. They are not hardcoded.*

---

## 16. Performance & Scalability

- **Execution Environment**: In-memory JavaScript/TypeScript on the V8 engine.
- **Observed Benchmark**: The 8-metric benchmark over 8,000 records executes in $<15\text{ ms}$.
- **Dataset Capacity**: Optimized for datasets up to ~100,000 rows within standard browser heap limits.
- **Future Scalability**: Multi-million row enterprise warehouse processing requires external database computation or WebAssembly compilation, which are planned for future roadmap releases.
