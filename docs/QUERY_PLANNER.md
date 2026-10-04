# SBMA COMMAND ZONE — Query Planner
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Query Planner Overview

The **Semantic Query Planner** (`src/utils/queryPlanner.ts`) serves as the compiler between human natural-language questions and the deterministic analytics engine. 

Instead of passing user queries directly to a language model to guess numerical answers, the query planner deterministically analyzes the inquiry, identifies the analytical intent, resolves referenced columns against the dataset schema, and constructs an executable `StructuredQueryPlan`:

```
User Natural Language Question
              │
              ▼
Tokenization & Synonym Resolution
              │
              ▼
Intent Classification & Semantic Mapping (columnClassifier.ts)
              │
              ▼
Requested Metric Extraction & Cardinality Preservation
              │
              ▼
Filter Predicate & Condition Extraction
              │
              ▼
Explicit Dimension & Group-By Detection ("by <Dimension>")
              │
              ▼
Validated StructuredQueryPlan Object
              │
              ▼
Deterministic Analytics Engine (analyticalEngine.ts)
```

---

## 2. Planner Responsibilities

The query planner is strictly responsible for semantic parsing and execution planning:

1. **Metric Extraction**: Identifies explicit mathematical metrics requested by the user (e.g., row count, average delay, distinct counts).
2. **Semantic Column Mapping**: Resolves business terms and colloquial synonyms to exact column names in the active dataset.
3. **Metric Cardinality Preservation**: Guarantees that if a user requests $N$ metrics, exactly $N$ metrics are produced in the final plan.
4. **Identifier Safeguards**: Classifies columns representing unique keys or identifiers, preventing them from being aggregated as mathematical numbers.
5. **Grouping Detection**: Identifies whether a query requires a multi-dimensional breakdown or a flat population summary.
6. **Filter Parsing**: Detects equality, inequality, and threshold conditions.
7. **Schema Validation**: Rejects queries referencing non-existent business metrics with helpful error explanations.

---

## 3. Metric Cardinality Preservation

A major failure mode in conventional generative analytics is **uncontrolled metric drift**—where an AI model presented with a question like *"Calculate total flights and average delay"* generates twenty unrelated calculations or automatically partitions the data by an unrequested dimension.

### The Cardinality Rule
**If the user asks for exactly $N$ metrics, the Query Planner constructs an execution plan with exactly $N$ calculations.**

### Verified Example
**User Query**:  
> *"Calculate total flights, delayed flights, on-time flights and delay rate."*

- **Extracted Metrics**: Exactly 4 operations:
  1. `Total Flights` $\rightarrow$ `row_count` on all rows.
  2. `Delayed Flights` $\rightarrow$ `conditional_count` where `Status = 'Delayed'`.
  3. `On-Time Flights` $\rightarrow$ `conditional_count` where `Status = 'On-Time'`.
  4. `Delay Rate` $\rightarrow$ `conditional_rate` of delayed flights.
- **Grouping Dimensions**: `dimensions: []`, `groupBy: []`.
- **Result**: The engine calculates exactly those 4 values without injecting an automatic `GROUP BY` clause or summarizing unrequested numeric columns (such as flight distance).

---

## 4. Semantic Column Mapping

The resolver (`resolveColumnName`) matches user terms to active dataset columns using a tiered resolution strategy:

1. **Exact Normalized Match**: Strips whitespace, case, and special characters (e.g., `"Monthly Income"` $\rightarrow$ `"MonthlyIncome"`).
2. **Singular / Plural Disambiguation**: Resolves trailing `'s'` variations (e.g., `"airlines"` $\rightarrow$ `"Airline"`, `"departments"` $\rightarrow$ `"Department"`).
3. **Synonym Dictionary**: Maps business synonyms to standard enterprise field names:
   - `"delay"`, `"flight delay"`, `"delay minutes"` $\rightarrow$ `DelayMinutes` / `Flight Delay`
   - `"distance"`, `"flight distance"`, `"distance km"` $\rightarrow$ `DistanceKM` / `Flight Distance KM`
   - `"salary"`, `"income"`, `"compensation"` $\rightarrow$ `MonthlyIncome`
   - `"churn"`, `"turnover"`, `"attrition"` $\rightarrow$ `Attrition`
   - `"carrier"`, `"airlines"` $\rightarrow$ `Airline`
   - `"waittime"`, `"wait duration"` $\rightarrow$ `WaitTime`
4. **Substring Proximity Match**: Resolves partial strings if unambiguous.

---

## 5. Identifier Protection

To protect analytical validity, the query planner consults the `ColumnProfile` to identify key columns:

- Columns classified as `'identifier'` (e.g., `Patient_ID`, `Flight_Number`, `Employee_Number`) are blocked from numeric operations such as `SUM` or `AVG`.
- If a user inquires about an identifier, the planner coerces the operation to `COUNT` or `DISTINCT_COUNT`.
- Prevents nonsensical calculations such as summing flight numbers or computing the average employee ID.

---

## 6. Grouping Detection

The planner enforces strict rules regarding when to group records:

- **Explicit Grouping Syntax**: The planner searches for explicit dimensional phrases such as `"by <Dimension>"`, `"broken down by <Dimension>"`, `"per <Dimension>"`, or `"grouped by <Dimension>"`.
- **Dimension Isolation**: If an explicit grouping phrase exists, the dimension is extracted into `plan.dimensions` and `plan.groupBy`.
- **Default Behavior**: If no grouping keyword is present, `dimensions` remains an empty array (`[]`). Unrequested categorical breakdowns are never introduced automatically.

### Verified Grouping Example
**User Query**:  
> *"Break down total flight distance by Status."*

- **Intent**: `grouped_breakdown`
- **Grouping Dimension**: `['Status']`
- **Target Measure**: `Flight Distance KM`
- **Aggregation**: `SUM`
- **Execution**: The engine partitions the dataset into `On-Time`, `Delayed`, and `Cancelled` groups and aggregates total distance for each.

---

## 7. Filter Extraction

The planner parses filtering conditions from natural-language text:

- **Categorical Equality**: Matches expressions like `where Department is Sales` or `for delayed flights`.
- **Binary Conditions**: Identifies positive/negative flags (e.g., `Over Time Yes and No`).
- **Threshold Comparisons**: Extracts numerical operators (e.g., `delay > 30`, `income greater than 5000`).
- **Filter Representation**: Emitted as a structured `QueryFilter` object:
  ```typescript
  export interface QueryFilter {
    column: string;
    operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains';
    value: any;
  }
  ```

---

## 8. Query Plan Structure

The query planner emits a formal TypeScript interface (`StructuredQueryPlan` in `src/types/dataset.ts`):

```typescript
export interface StructuredQueryPlan {
  intent:
    | 'single_aggregation'
    | 'metric_calculation'
    | 'grouped_aggregation'
    | 'grouped_breakdown'
    | 'distribution'
    | 'correlation'
    | 'time_series'
    | 'data_quality'
    | 'filter_subset'
    | 'unsupported';
  metric?: string;
  metrics: RequestedMetric[];
  aggregation?: string;
  dimension?: string;
  dimensions: string[];
  groupBy?: string[];
  filters: QueryFilter[];
  dateColumn?: string;
  timeGrouping?: 'day' | 'month' | 'quarter' | 'year';
  sort?: { column: string; direction: 'asc' | 'desc' } | null;
  limit?: number | null;
  includeMissingAs?: string;
  unsupportedReason?: string;
  followUpContext?: boolean;
}
```

---

## 9. Query Validation Layer

Before a plan is passed to the analytics engine, it is validated by `validateQueryPlan` in `src/utils/analyticalEngine.ts`:

- **Column Existence Check**: Confirms that every referenced measure and dimension exists in the active dataset.
- **Type Compatibility**: Rejects numeric aggregations (`SUM`, `AVG`, `MEDIAN`) requested on non-numeric (string/categorical) columns.
- **Unsupported Intent Handling**: If a user asks for a metric whose corresponding column is absent (e.g., asking for *"Sales"* on an aviation dataset), the plan intent is flagged as `unsupported` and returns a clear explanation of missing columns.

---

## 10. Regression Test Verification

The query planner is validated by automated regression test cases inside the self-test suite:

### Test A: Cardinality Preservation Without Grouping
- **Query**: *"Calculate total flights, delayed flights, on-time flights and delay rate."*
- **Verified Plan**: `groupBy: []`, `metrics: 4`, `intent: 'metric_calculation'`.
- **Status**: **PASS**

### Test B: Explicit Single-Dimension Grouping
- **Query**: *"Break down total flights by Airline."*
- **Verified Plan**: `groupBy: ['Airline']`, `metrics: 1` (`row_count`), `intent: 'grouped_breakdown'`.
- **Status**: **PASS**

### Test C: Categorical Grouping over Status
- **Query**: *"Break down total flights by Status."*
- **Verified Plan**: `groupBy: ['Status']`, `rows: 3` (`On-Time`, `Delayed`, `Cancelled`).
- **Status**: **PASS**

### Test D: Conditional Count Predicate
- **Query**: *"How many delayed flights are there?"*
- **Verified Plan**: `operation: 'conditional_count'`, `condition: 'Delayed'`, `groupBy: []`.
- **Status**: **PASS**

---

## 11. Planner Limitations

- **English Language Focus**: Semantic synonym matching and NLP token extraction are currently tuned for English business queries. Multi-lingual support is not implemented.
- **Complex Nested Boolean Logic**: Multi-clause queries involving mixed `AND`/`OR` conditions are flattened into sequential filters.
- **Free-Form Mathematical Expressions**: Direct calculation of arbitrary algebraic formulas (e.g., `(colA * 2) + log(colB)`) is not supported via natural language; queries must use standard aggregation operators.

---

## 12. Design Principles

1. **Explicit Intent Over Implicit Guessing**: Do not group records unless explicitly requested.
2. **Preserve Requested Metric Counts**: Never drop or add metrics arbitrarily.
3. **Semantic Column Mapping**: Reconcile common business synonyms without requiring exact database column syntax.
4. **Identifier Awareness**: Guard against aggregating entity keys.
5. **Deterministic Execution**: The query planner plans; the analytics engine calculates.
