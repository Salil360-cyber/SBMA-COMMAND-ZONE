# SBMA COMMAND ZONE — System Architecture
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Architecture Overview

SBMA COMMAND ZONE is engineered as a decoupled, layered software architecture. The platform separates human-computer interaction, deterministic mathematical processing, and generative AI reasoning into distinct operational layers:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. PRESENTATION LAYER (React 19, Tailwind CSS 4, Motion)     │
│    Command Shell, Sidebar, Monospace Telemetry, SVG Charts   │
├─────────────────────────────────────────────────────────────┤
│ 2. APPLICATION & WORKFLOW LAYER (App.tsx State Orchestrator)│
│    Tab Routing, Dataset Context, Ingestion Pipelines         │
├─────────────────────────────────────────────────────────────┤
│ 3. QUERY PLANNING LAYER (queryPlanner.ts, columnClassifier) │
│    NLP Tokenizer, Cardinality Preserver, Metric/Dim Mapper   │
├─────────────────────────────────────────────────────────────┤
│ 4. DETERMINISTIC ANALYTICS LAYER (analyticalEngine.ts)       │
│    Pure TypeScript Arithmetic, Tukey Outliers, Correlation   │
├─────────────────────────────────────────────────────────────┤
│ 5. AI INTERPRETATION LAYER (server.ts Proxy, Gemini SDK)    │
│    Model Tiering, Exponential Backoff, Grounded Narratives   │
├─────────────────────────────────────────────────────────────┤
│ 6. EXPORT & REPORTING LAYER (dataExporter.ts, ReportsView)   │
│    Validated CSV Download, JSON Audit Dossier Generation     │
└─────────────────────────────────────────────────────────────┘
```

1. **Presentation Layer**: Handles user interaction, responsive layouts, data visualization, and real-time state presentation using React 19 and Tailwind CSS v4.
2. **Application & Workflow Layer**: Coordinates dataset loading, maintains canonical in-memory state, and directs routing across the 12 command modules.
3. **Query Planning Layer**: Converts unstructured natural-language requests into deterministic execution plans, preserving requested metric counts and identifying dimensions.
4. **Deterministic Analytics Layer**: Executes exact mathematical aggregations, group-by matrices, distributions, and outlier filters directly over in-memory dataset arrays.
5. **AI Interpretation Layer**: Interfaces with Google's Gemini models via a secure backend proxy to generate contextual summaries and domain-appropriate insights.
6. **Export & Reporting Layer**: Packages computed analytical tables and quality audits into formatted CSV and JSON files for external stakeholder consumption.

---

## 2. Runtime Architecture

The verified runtime topology consists of a lightweight Node.js/Express application acting as both an application server and a secure API proxy:

- **Client Runtime**: Single Page Application (SPA) built with React 19 and TypeScript, bundled using Vite 8.
- **Server Runtime**: Node.js 20+ executing an Express 4 server (`server.ts`) via `tsx`.
- **Development Serving**: In development mode (`NODE_ENV !== 'production'`), Vite is mounted as an internal middleware within Express (`createViteServer({ server: { middlewareMode: true }, appType: 'spa' })`), allowing API routes and HMR assets to be served on a single port (`3000`).
- **Production Serving**: In production mode, Express serves compiled static client assets directly from the `dist/` directory and exposes a wildcard catch-all route redirecting navigation to `index.html`.
- **In-Memory JavaScript Execution**: All analytical operations run in the JavaScript heap memory of the client or local Node environment; there is no intermediate database query translation step.

---

## 3. High-Level Architecture Diagram

```mermaid
flowchart TD
    USER([User / Analyst])
    UI["SBMA Command Zone UI\n(React 19 SPA)"]
    INGEST["Data Intake Pipeline\n(PapaParse / SheetJS)"]
    PROFILE["Data Profiling Engine\n(dataProfiler.ts)"]
    QUALITY["Data Quality Engine\n(dataQuality.ts)"]
    PLANNER["Semantic Query Planner\n(queryPlanner.ts)"]
    ENGINE["Deterministic Analytics Engine\n(analyticalEngine.ts)"]
    RESULT[("Validated Analytical Result\n(Exact TypeScript Math)")]
    VIZ["Native SVG Visualizations\n& Executive Reports"]
    SERVER["Express Server Proxy Boundary\n(/api/gemini/analyst, /api/gemini/insights)"]
    AI["Gemini Interpretation Layer\n(gemini-3.8-flash / gemini-3.1-flash-lite)"]

    USER -->|File Upload / Queries| UI
    UI --> INGEST
    INGEST --> PROFILE
    PROFILE --> QUALITY
    QUALITY --> PLANNER
    PLANNER --> ENGINE
    ENGINE --> RESULT
    RESULT --> VIZ
    RESULT -->|Aggregates & Formulas Only\n(No Raw Rows)| SERVER
    SERVER --> AI
    AI -->|Structured Narrative JSON| SERVER
    SERVER --> UI
```

---

## 4. Data Lifecycle

Every dataset imported into SBMA COMMAND ZONE traverses an explicit, eleven-stage pipeline:

1. **Upload**: User drags-and-drops or selects a file (CSV, XLSX, or JSON) in `UploadView.tsx`.
2. **Parse**: The file buffer is parsed into raw JavaScript objects using PapaParse (CSV) or SheetJS (XLSX).
3. **Normalize**: Record fields are cleaned, string values trimmed, and missing entries coerced to standardized `null` representations.
4. **Profile**: The profiling engine computes statistical distributions (min, max, mean, median, standard deviation, quartiles $Q_1$ and $Q_3$) and semantic roles.
5. **Quality Analysis**: Column health is audited, calculating completeness ratios, duplicate rows, and statistical outliers via Tukey's Fences ($1.5 \times \text{IQR}$).
6. **Query Planning**: User submits an analytical question. The query planner identifies the requested measures, grouping dimensions, and filter predicates.
7. **Deterministic Execution**: The analytics engine runs arithmetic operations directly against the canonical in-memory array.
8. **Result Validation**: The engine formats numerical outputs and reconciles group-by subtotals against global totals.
9. **Visualization**: SVG chart components map validated results into visual representations (bars, lines, areas, donuts, heatmaps).
10. **AI Interpretation**: Pre-calculated metrics and formulas are transmitted to the backend proxy for Gemini narrative generation.
11. **Export**: The user downloads validated data records as CSV or exports an audit dossier in formatted JSON.

---

## 5. Data Ingestion Architecture

The ingestion subsystem (`src/utils/dataParser.ts`) handles multi-format parsing and normalization:

- **CSV Parsing**: Implemented via `PapaParse` with dynamic typing disabled during initial intake to prevent silent data truncation. Headers are sanitized and normalized.
- **Excel Ingestion (`.xlsx`, `.xls`)**: Implemented via SheetJS (`xlsx`). The parser detects all available worksheets:
  - If a workbook contains multiple sheets, ingestion pauses and opens an interactive Sheet Picker modal allowing the user to select the target worksheet.
  - Worksheets are converted to JSON records using `{ defval: null, raw: false, dateNF: 'yyyy-mm-dd' }`.
- **JSON Parsing**: Ingests JSON arrays of objects. Validates that the payload represents structured tabular records and extracts common keys as columns.

---

## 6. Data Profiling Layer

The profiling engine (`src/utils/dataProfiler.ts`) inspects every column in the dataset to construct a comprehensive `ColumnProfile`:

- **Data Type Inference**: Categorizes columns into `'numeric'`, `'categorical'`, `'date'`, or `'boolean'`.
- **Semantic Role Classification**: Maps columns to roles (`'identifier'`, `'metric'`, `'dimension'`, `'date'`, `'geographic'`, `'text'`). Identifier detection prevents keys from being used as measures.
- **Descriptive Statistics**: Calculates count, missing count, missing percentage, unique count (cardinality), and unique percentage.
- **Distribution Measures (Numeric Columns)**:
  - Minimum, Maximum, Arithmetic Mean, Standard Deviation ($\sigma$), and Sum.
  - Median ($50\text{th}$ percentile), First Quartile ($Q_1$, $25\text{th}$ percentile), and Third Quartile ($Q_3$, $75\text{th}$ percentile) using linear interpolation.
  - Interquartile Range ($\text{IQR} = Q_3 - Q_1$).

---

## 7. Data Quality Layer

The quality engine (`src/utils/dataQuality.ts`) establishes an objective audit of dataset cleanliness:

- **Quality Score**: Computed on a 0–100 scale using a weighted penalty model:
  - Penalty for overall missing cell ratio ($40\%$ weight).
  - Penalty for duplicate row frequency ($25\%$ weight).
  - Penalty for extreme statistical outliers ($20\%$ weight).
  - Penalty for completely empty or constant columns ($15\%$ weight).
- **Quality Grade**: Maps score to a standard academic rating: `A+` ($\ge 95$), `A` ($\ge 85$), `B` ($\ge 75$), `C` ($\ge 65$), `D` ($\ge 50$), `F` ($< 50$).
- **Duplicate Detection**: Identifies exact row duplicates across all non-identifier columns.
- **Outlier Analysis**: Applies Tukey's Fences method to identify values falling outside $[Q_1 - 1.5 \times \text{IQR},\, Q_3 + 1.5 \times \text{IQR}]$.

---

## 8. Query Planning Layer

The semantic query planner (`src/utils/queryPlanner.ts`) translates unstructured English inquiries into structured `QueryPlan` specifications:

```
Natural Language String
       │
       ▼
Tokenization & Normalization
       │
       ▼
Semantic Mapping (columnClassifier.ts)
       │
       ▼
Metric Identification (count, sum, avg, rate)
       │
       ▼
Filter & Condition Extraction
       │
       ▼
Dimension & Group-By Detection ("by <Dimension>")
       │
       ▼
Structured QueryPlan Object
```

### Cardinality Preservation Rule
If a user requests exactly $N$ metrics (e.g., *"Calculate total flights, delayed flights, on-time flights and delay rate"*), the query planner detects and retains exactly those 4 operational targets. It does not arbitrarily calculate other numerical columns and does not inject an unrequested `GROUP BY` clause.

---

## 9. Deterministic Analytics Engine

The analytics engine (`src/utils/analyticalEngine.ts`) is a frozen, pure TypeScript execution engine. It never delegates arithmetic or aggregation tasks to Gemini.

### Supported Operations
- **Row Count**: Exact record counting across the entire active dataset.
- **Conditional Count**: Evaluating count predicates (e.g., `Status = 'Delayed'`).
- **Conditional Rate**: Computing subset percentages against total population.
- **Sum & Average**: Accurate accumulation and arithmetic mean evaluation.
- **Median, Min & Max**: Exact sorting-based order statistics.
- **Group-By Aggregations**: Computing metric summaries partitioned across unique categorical values.
- **Pearson Correlation ($r$)**:
  $$r = \frac{\sum (x - \bar{x})(y - \bar{y})}{\sqrt{\sum (x - \bar{x})^2 \sum (y - \bar{y})^2}}$$
  Automatically filters out pairs containing null or undefined values.
- **Filtering & Predicate Chains**: Supports equality, inequality, and numeric threshold filters.

---

## 10. AI Interpretation Layer

The AI Interpretation layer (`server.ts`) interfaces with Google's Gemini generative models to provide executive commentary:

- **Role Definition**: Gemini acts as a narrative synthesizer and business strategist. It explains the operational implications of calculated metrics but does not compute them.
- **Primary Model**: `gemini-3.8-flash`
- **Fallback Model**: `gemini-3.1-flash-lite`
- **Structured JSON Schema**: Prompts enforce structured JSON output using `responseMimeType: 'application/json'` and strict response schemas.
- **Retry Mechanism**: Implements bounded retries (maximum 3 attempts) with randomized exponential backoff:
  $$\text{Delay} = \text{round}\left(400 \times 1.8^{(\text{attempt} - 1)} + \text{random}(0, 100)\right)\text{ ms}$$
- **Transient Error Detection**: Automatically retries on HTTP `503`, `429`, `500`, `502`, and `504`. Permanent client errors fail fast without retry loops.
- **Graceful Offline Fallback**: If Gemini is unreachable, the proxy catches the exception and returns the deterministic calculations with an explicit notice:
  `"AI explanation temporarily unavailable. Deterministic calculations are still available."`

---

## 11. Security Boundary

```
[ Browser / Client ]
        │  (HTTP / JSON payload <= 20MB)
        ▼
[ Node.js Express Proxy (server.ts) ]
        │  (Only aggregates & schema sent; GEMINI_API_KEY kept server-side)
        ▼
[ Google Gemini API Endpoint ]
```

- **Zero Client-Side Credentials**: `GEMINI_API_KEY` is loaded exclusively in `server.ts` via `process.env`. It is never bundled into or transmitted to the client React application.
- **Data Confidentiality Firewall**: Raw tabular rows (individual customer, patient, or employee records) are **never sent to Gemini**. Only pre-aggregated summary metrics and schema metadata are transmitted.
- **Server Payload Limit**: Configured to reject payloads exceeding `20mb` (`express.json({ limit: '20mb' })`).
- **Execution Safety**: The codebase contains zero dynamic code evaluation (`eval`, `new Function`) and avoids unsafe HTML injection.

*Compliance Notice: The application has not undergone formal SOC 2, ISO 27001, or HIPAA certification.*

---

## 12. Export Architecture

Export capabilities (`src/utils/dataExporter.ts`) operate entirely client-side:

- **CSV Export (`exportDatasetToCSV`)**: Formats dataset records into CSV using PapaParse and triggers an automated browser blob download.
- **JSON Dossier Export (`exportDatasetToJSON`)**: Serializes the dataset profile, quality report, calculated KPIs, and audit metadata into formatted JSON.
- **Print / PDF Dossier**: Utilizes native `@media print` CSS rules in `ReportsView.tsx` to generate printer-ready executive dossiers.
- *Note: Automated SMTP email dispatch and webhook delivery are not currently implemented.*

---

## 13. Reliability Architecture

| Execution Path | Operational Flow | Outcome |
| :--- | :--- | :--- |
| **Normal Path** | `User Query` $\rightarrow$ `Deterministic Calculation` $\rightarrow$ `Gemini Proxy` $\rightarrow$ `Narrative` | Validated calculations table + Executive AI narrative. |
| **Failure Path (AI Down)** | `User Query` $\rightarrow$ `Deterministic Calculation` $\rightarrow$ `Gemini Proxy (Fails/Times out)` $\rightarrow$ `Catch Block` | Validated calculations table + Amber notice ("AI explanation temporarily unavailable"). |

The reliability architecture ensures that third-party AI outages never block an analyst from viewing exact data calculations.

---

## 14. Testing Architecture

System reliability is validated across multiple layers:

1. **Static Type Safety**: `npm run lint` executes `tsc --noEmit`, verifying zero type mismatches or broken imports.
2. **Automated Diagnostic Suite (`runAnalyticalEngineSelfTest`)**: An embedded 22-point regression suite in `src/utils/analyticalEngine.ts` verifying metric preservation, grouping logic, filter execution, and benchmark values.
3. **Commercial Aviation Benchmark**: Validates 8 distinct metrics over 8,000 live records against expected regression values.
4. **Group-By Matrix Reconciliation**: Verifies that grouped subtotals sum exactly to global population aggregates.
5. **Fallback Circuit Breaker Testing**: Verifies that simulated 503/429 errors gracefully return deterministic calculations without unhandled rejections.

**Current Test Status**: **22 / 22 PASS**

*(End-to-end browser automation suites such as Cypress or Playwright are not currently configured).*

---

## 15. Performance & Scalability

- **Execution Model**: Pure in-memory JavaScript array iteration.
- **Heap Footprint**: An 8,000-row tabular dataset requires approximately $1.8\text{ MB}$ of memory.
- **Latency**: Analytical aggregations over 8,000 rows execute in $<15\text{ ms}$ on standard consumer hardware.
- **Volume Boundaries**: Ideal for exploratory analysis up to ~100,000 rows. Multi-million row database warehouse querying is planned for future releases via dedicated server-side engines.

---

## 16. Current vs. Future Architecture

| Component / Capability | Current Implementation (v1.0.0) | Future Architecture (Roadmap) |
| :--- | :--- | :--- |
| **Data Storage** | In-Memory JavaScript Heap (Volatile) | Persistent PostgreSQL / Cloud SQL |
| **Authentication** | None (Open single-tenant session) | Firebase Auth / OAuth / Role-Based Access Control |
| **Multi-User** | Single-user local workspace | Real-time multi-tenant shared dashboards |
| **AI Streaming** | Single-turn JSON completion | Server-Sent Events (SSE) token streaming |
| **Database Connectors** | File upload (CSV, XLSX, JSON) | Direct SQL / Snowflake / BigQuery connectors |
| **Sheet Connectors** | Manual file drop | Live Google Sheets API sync |
| **Local LLM Support** | Cloud Gemini API proxy | Local Ollama / vLLM runtime endpoints |

*(All items in the Future Architecture column are PLANNED / NOT CURRENTLY IMPLEMENTED).*

---

## 17. Architectural Principles

1. **Deterministic Calculations First**: Mathematics must never be delegated to stochastic language models.
2. **Semantic Query Planning**: User natural language must be translated into validated execution plans.
3. **Grounded AI Interpretation**: Generative AI should only explain what has already been deterministically calculated.
4. **Resilience & Graceful Degradation**: External API failures must never cause white-screen or calculation failures.
5. **Server-Side Secret Isolation**: API keys must remain strictly on the backend proxy.
6. **Transparent Limitations**: Code and documentation must reflect only verified capabilities.
